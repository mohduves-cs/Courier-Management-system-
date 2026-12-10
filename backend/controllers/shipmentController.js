const pool = require('../config/db');
const {
  isValidTransition,
  AGENT_ALLOWED_NEXT,
  generateTrackingNumber,
} = require('../utils/statusTransitions');
const {
  getDbCapabilities,
  computeShippingQuote,
  applyStatusUpdate,
} = require('../utils/dbOperations');

function isValidPin(pin) {
  return /^[1-9][0-9]{5}$/.test(String(pin || '').trim());
}

function isValidPhone(phone) {
  return /^[6-9][0-9]{9}$/.test(String(phone || '').trim());
}

const createBooking = async (req, res) => {
  const {
    origin_branch_id,
    destination_branch_id,
    delivery_type,
    parcel_type,
    description,
    weight_kg,
    declared_value,
    sender_name,
    sender_phone,
    sender_address,
    sender_city,
    sender_state,
    sender_pincode,
    receiver_name,
    receiver_phone,
    receiver_address,
    receiver_city,
    receiver_state,
    receiver_pincode,
    payment_method,
    estimated_delivery_date,
    customer_id: bodyCustomerId,
  } = req.body;

  const weight = Number(weight_kg);
  if (
    !origin_branch_id ||
    !destination_branch_id ||
    !['Standard', 'Express'].includes(delivery_type) ||
    !parcel_type ||
    !description ||
    !weight ||
    weight <= 0 ||
    weight > 500 ||
    !sender_name ||
    !sender_phone ||
    !sender_address ||
    !sender_city ||
    !sender_state ||
    !sender_pincode ||
    !receiver_name ||
    !receiver_phone ||
    !receiver_address ||
    !receiver_city ||
    !receiver_state ||
    !receiver_pincode ||
    !['Cash', 'UPI', 'COD'].includes(payment_method)
  ) {
    return res.status(400).json({ message: 'Please complete all required courier booking fields.' });
  }

  if (!isValidPhone(sender_phone) || !isValidPhone(receiver_phone)) {
    return res.status(400).json({ message: 'Sender and receiver phones must be valid 10-digit Indian mobile numbers.' });
  }
  if (!isValidPin(sender_pincode) || !isValidPin(receiver_pincode)) {
    return res.status(400).json({ message: 'Sender and receiver PIN codes must be valid 6-digit Indian PIN codes.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    let customerId = bodyCustomerId;
    if (req.user.role === 'customer') {
      const [custRows] = await connection.query(
        'SELECT customer_id FROM customers WHERE user_id = ? LIMIT 1',
        [req.user.user_id]
      );
      if (custRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ message: 'Customer profile not found.' });
      }
      customerId = custRows[0].customer_id;
    } else if (!customerId) {
      await connection.rollback();
      return res.status(400).json({ message: 'Customer selection is required for admin booking.' });
    }

    const [branches] = await connection.query(
      'SELECT branch_id, city FROM branches WHERE branch_id IN (?, ?) AND is_active = TRUE',
      [origin_branch_id, destination_branch_id]
    );
    const originBranch = branches.find((b) => Number(b.branch_id) === Number(origin_branch_id));
    const destBranch = branches.find((b) => Number(b.branch_id) === Number(destination_branch_id));
    if (!originBranch || !destBranch) {
      await connection.rollback();
      return res.status(400).json({ message: 'Invalid or inactive origin/destination branch selected.' });
    }

    const quote = await computeShippingQuote(
      connection,
      origin_branch_id,
      destination_branch_id,
      delivery_type,
      weight
    );
    if (!quote) {
      await connection.rollback();
      return res.status(400).json({ message: 'No active shipping rate configured for this route.' });
    }

    const shipping_charge = quote.total_charge;
    let finalEstDate = estimated_delivery_date;
    if (!finalEstDate) {
      const d = new Date();
      d.setDate(d.getDate() + Number(quote.estimated_days));
      finalEstDate = d.toISOString().split('T')[0];
    }

    let trackingNumber = generateTrackingNumber();
    for (let i = 0; i < 5; i += 1) {
      const [dup] = await connection.query(
        'SELECT shipment_id FROM shipments WHERE tracking_number = ? LIMIT 1',
        [trackingNumber]
      );
      if (dup.length === 0) break;
      trackingNumber = generateTrackingNumber();
    }

    // On MySQL 8, trg_shipments_after_insert automatically records the initial 'Booked' row.
    // On TiDB Cloud (no triggers), we insert it explicitly below so there are zero duplicates either way.
    const [shipRes] = await connection.query(
      `INSERT INTO shipments (
         tracking_number, customer_id, origin_branch_id, destination_branch_id,
         rate_id, delivery_type, current_status, status_location, status_remarks,
         status_updated_by, shipping_charge, estimated_delivery_date
       ) VALUES (?, ?, ?, ?, ?, ?, 'Booked', ?, ?, ?, ?, ?)`,
      [
        trackingNumber,
        customerId,
        origin_branch_id,
        destination_branch_id,
        quote.rate_id,
        delivery_type,
        `${originBranch.city} Hub`,
        `Courier booking confirmed at ${originBranch.city} Hub`,
        req.user.user_id,
        shipping_charge,
        finalEstDate,
      ]
    );

    const shipmentId = shipRes.insertId;
    const caps = await getDbCapabilities();
    if (!caps.hasTrackingTriggers) {
      await connection.query(
        `INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
         VALUES (?, 'Booked', ?, ?, ?, NOW())`,
        [
          shipmentId,
          `${originBranch.city} Hub`,
          `Courier booking confirmed at ${originBranch.city} Hub`,
          req.user.user_id,
        ]
      );
    }

    await connection.query(
      `INSERT INTO parcels (shipment_id, parcel_type, description, weight_kg, declared_value)
       VALUES (?, ?, ?, ?, ?)`,
      [shipmentId, parcel_type, description.trim(), weight, Number(declared_value || 0)]
    );

    await connection.query(
      `INSERT INTO shipment_addresses (
         shipment_id, address_type, contact_name, contact_phone,
         street_address, city, state, pincode
       ) VALUES
       (?, 'Sender', ?, ?, ?, ?, ?, ?),
       (?, 'Receiver', ?, ?, ?, ?, ?, ?)`,
      [
        shipmentId,
        sender_name.trim(),
        sender_phone.trim(),
        sender_address.trim(),
        sender_city.trim(),
        sender_state.trim(),
        sender_pincode.trim(),
        shipmentId,
        receiver_name.trim(),
        receiver_phone.trim(),
        receiver_address.trim(),
        receiver_city.trim(),
        receiver_state.trim(),
        receiver_pincode.trim(),
      ]
    );

    const isImmediatePay = payment_method === 'Cash' || payment_method === 'UPI';
    const paymentStatus = isImmediatePay ? 'Paid' : 'Pending';
    const paidAt = isImmediatePay ? new Date() : null;
    const txRef = `TXN${Date.now()}${shipmentId}`;

    await connection.query(
      `INSERT INTO payments (shipment_id, payment_method, payment_status, amount, transaction_ref, paid_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [shipmentId, payment_method, paymentStatus, shipping_charge, txRef, paidAt]
    );

    await connection.commit();

    const [created] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );

    return res.status(201).json({
      message: 'Courier booked successfully!',
      shipment: created[0],
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create booking error:', error);
    return res.status(500).json({ message: error.sqlMessage || 'Failed to book courier.' });
  } finally {
    connection.release();
  }
};

const getCustomerDashboard = async (req, res) => {
  try {
    const [custRows] = await pool.query(
      'SELECT customer_id FROM customers WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );
    if (custRows.length === 0) {
      return res.status(404).json({ message: 'Customer record not found.' });
    }
    const customerId = custRows[0].customer_id;

    const [statsRows] = await pool.query(
      `SELECT
         COUNT(*) AS total_bookings,
         SUM(CASE WHEN current_status IN ('Booked', 'Picked Up', 'In Transit', 'Arrived at Destination', 'Out for Delivery') THEN 1 ELSE 0 END) AS active_shipments,
         SUM(CASE WHEN current_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_count,
         SUM(CASE WHEN current_status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
         COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN shipping_charge ELSE 0 END), 0) AS total_paid,
         COALESCE(SUM(CASE WHEN payment_status = 'Pending' AND current_status <> 'Cancelled' THEN shipping_charge ELSE 0 END), 0) AS pending_cod
       FROM vw_shipment_details
       WHERE customer_id = ?`,
      [customerId]
    );

    const [recent] = await pool.query(
      `SELECT *
       FROM vw_shipment_details
       WHERE customer_id = ?
       ORDER BY booking_date DESC
       LIMIT 5`,
      [customerId]
    );

    return res.json({
      stats: statsRows[0],
      recent_bookings: recent,
    });
  } catch (error) {
    console.error('Customer dashboard error:', error);
    return res.status(500).json({ message: 'Failed to load customer dashboard.' });
  }
};

const getMyShipments = async (req, res) => {
  try {
    const [custRows] = await pool.query(
      'SELECT customer_id FROM customers WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );
    if (custRows.length === 0) {
      return res.status(404).json({ message: 'Customer record not found.' });
    }
    const customerId = custRows[0].customer_id;

    const { q = '', status = '', delivery_type = '' } = req.query;
    const conditions = ['customer_id = ?'];
    const params = [customerId];

    if (q.trim()) {
      conditions.push('(tracking_number LIKE ? OR receiver_name LIKE ? OR receiver_city LIKE ? OR parcel_description LIKE ?)');
      const term = `%${q.trim()}%`;
      params.push(term, term, term, term);
    }
    if (status) {
      conditions.push('current_status = ?');
      params.push(status);
    }
    if (delivery_type) {
      conditions.push('delivery_type = ?');
      params.push(delivery_type);
    }

    const [rows] = await pool.query(
      `SELECT * FROM vw_shipment_details
       WHERE ${conditions.join(' AND ')}
       ORDER BY booking_date DESC`,
      params
    );

    return res.json({ shipments: rows });
  } catch (error) {
    console.error('Get my shipments error:', error);
    return res.status(500).json({ message: 'Failed to load your bookings.' });
  }
};

const getShipmentById = async (req, res) => {
  const shipmentId = Number(req.params.id);
  if (!shipmentId) {
    return res.status(400).json({ message: 'Invalid shipment ID.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Shipment not found.' });
    }

    const shipment = rows[0];

    if (req.user.role === 'customer') {
      const [cust] = await pool.query(
        'SELECT customer_id FROM customers WHERE user_id = ? LIMIT 1',
        [req.user.user_id]
      );
      if (cust.length === 0 || Number(cust[0].customer_id) !== Number(shipment.customer_id)) {
        return res.status(403).json({ message: 'You are not authorized to view this shipment.' });
      }
    } else if (req.user.role === 'agent') {
      const [ag] = await pool.query(
        'SELECT agent_id FROM delivery_agents WHERE user_id = ? LIMIT 1',
        [req.user.user_id]
      );
      const agentId = ag[0]?.agent_id;
      const [assigned] = await pool.query(
        'SELECT assignment_id FROM delivery_assignments WHERE shipment_id = ? AND agent_id = ? LIMIT 1',
        [shipmentId, agentId || 0]
      );
      if (assigned.length === 0) {
        return res.status(403).json({ message: 'This shipment is not assigned to you.' });
      }
    }

    const [history] = await pool.query(
      `SELECT th.tracking_id, th.status, th.location, th.remarks, th.event_time,
              COALESCE(u.full_name, 'System') AS updated_by_name
       FROM tracking_history th
       LEFT JOIN users u ON th.updated_by = u.user_id
       WHERE th.shipment_id = ?
       ORDER BY th.event_time ASC, th.tracking_id ASC`,
      [shipmentId]
    );

    return res.json({ shipment, tracking_history: history });
  } catch (error) {
    console.error('Get shipment detail error:', error);
    return res.status(500).json({ message: 'Failed to load shipment details.' });
  }
};

const cancelBooking = async (req, res) => {
  const shipmentId = Number(req.params.id);
  const { remarks } = req.body || {};

  try {
    const [rows] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Shipment not found.' });
    }
    const shipment = rows[0];

    if (req.user.role === 'customer') {
      const [cust] = await pool.query(
        'SELECT customer_id FROM customers WHERE user_id = ? LIMIT 1',
        [req.user.user_id]
      );
      if (cust.length === 0 || Number(cust[0].customer_id) !== Number(shipment.customer_id)) {
        return res.status(403).json({ message: 'You can only cancel your own bookings.' });
      }
      if (!['Booked', 'Picked Up'].includes(shipment.current_status)) {
        return res.status(400).json({
          message: `Cannot cancel shipment once it is '${shipment.current_status}'. Only 'Booked' or 'Picked Up' shipments are eligible for cancellation.`,
        });
      }
    } else if (!isValidTransition(shipment.current_status, 'Cancelled')) {
      return res.status(400).json({
        message: `Shipment in '${shipment.current_status}' status cannot be cancelled.`,
      });
    }

    await applyStatusUpdate(
      shipmentId,
      'Cancelled',
      shipment.origin_branch_name,
      remarks || `Cancelled by ${req.user.role === 'customer' ? 'customer' : 'administrator'}`,
      req.user.user_id
    );

    const [updated] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );

    return res.json({
      message: 'Booking cancelled successfully.',
      shipment: updated[0],
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    return res.status(500).json({ message: error.sqlMessage || 'Failed to cancel booking.' });
  }
};

const updateShipmentStatus = async (req, res) => {
  const shipmentId = Number(req.params.id);
  const { status: newStatus, location, remarks } = req.body;

  if (!newStatus || !location) {
    return res.status(400).json({ message: 'New status and current location are required.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT shipment_id, current_status FROM shipments WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Shipment not found.' });
    }

    const currentStatus = rows[0].current_status;
    if (!isValidTransition(currentStatus, newStatus)) {
      return res.status(400).json({
        message: `Invalid status transition from '${currentStatus}' to '${newStatus}'.`,
      });
    }

    if (req.user.role === 'agent') {
      const [ag] = await pool.query(
        'SELECT agent_id FROM delivery_agents WHERE user_id = ? LIMIT 1',
        [req.user.user_id]
      );
      if (ag.length === 0) {
        return res.status(403).json({ message: 'Agent profile not found.' });
      }
      const [assign] = await pool.query(
        `SELECT assignment_id FROM delivery_assignments
         WHERE shipment_id = ? AND agent_id = ? AND assignment_status IN ('Active', 'Failed')
         LIMIT 1`,
        [shipmentId, ag[0].agent_id]
      );
      if (assign.length === 0) {
        return res.status(403).json({ message: 'You are not currently assigned to this shipment.' });
      }
      const allowedForAgent = AGENT_ALLOWED_NEXT[currentStatus] || [];
      if (!allowedForAgent.includes(newStatus)) {
        return res.status(403).json({
          message: `Delivery agents cannot transition status from '${currentStatus}' to '${newStatus}'.`,
        });
      }
    }

    await applyStatusUpdate(
      shipmentId,
      newStatus,
      location.trim(),
      (remarks || `Status updated to ${newStatus}`).trim(),
      req.user.user_id
    );

    const [updated] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );

    return res.json({
      message: `Shipment status updated to '${newStatus}'.`,
      shipment: updated[0],
    });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ message: error.sqlMessage || 'Failed to update shipment status.' });
  }
};

module.exports = {
  createBooking,
  getCustomerDashboard,
  getMyShipments,
  getShipmentById,
  cancelBooking,
  updateShipmentStatus,
};
