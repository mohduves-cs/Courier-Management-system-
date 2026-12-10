const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const getDashboardStats = async (_req, res) => {
  try {
    const [kpiRows] = await pool.query(`
      SELECT
        COUNT(*) AS total_couriers,
        SUM(CASE WHEN current_status IN ('Booked', 'Picked Up', 'Arrived at Destination', 'Out for Delivery', 'Delivery Failed') THEN 1 ELSE 0 END) AS pending_deliveries,
        SUM(CASE WHEN current_status = 'In Transit' THEN 1 ELSE 0 END) AS in_transit_couriers,
        SUM(CASE WHEN current_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_couriers,
        SUM(CASE WHEN current_status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_couriers
      FROM shipments
    `);

    const [custRows] = await pool.query('SELECT COUNT(*) AS total_customers FROM customers');

    const [revRows] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN amount ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN payment_status = 'Pending' THEN amount ELSE 0 END), 0) AS pending_revenue
      FROM payments
    `);

    const [statusChart] = await pool.query(`
      SELECT current_status AS status, COUNT(*) AS count
      FROM shipments
      GROUP BY current_status
      ORDER BY count DESC
    `);

    const [monthlyRevenue] = await pool.query('SELECT * FROM vw_monthly_revenue_report');

    const [recentShipments] = await pool.query(
      'SELECT * FROM vw_shipment_details ORDER BY booking_date DESC LIMIT 6'
    );

    return res.json({
      kpis: {
        ...kpiRows[0],
        total_customers: custRows[0].total_customers,
        total_revenue: Number(revRows[0].total_revenue),
        pending_revenue: Number(revRows[0].pending_revenue),
      },
      status_chart: statusChart,
      monthly_revenue: monthlyRevenue,
      recent_shipments: recentShipments,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    return res.status(500).json({ message: 'Failed to load dashboard statistics.' });
  }
};

const listAllCouriers = async (req, res) => {
  try {
    const { q = '', status = '', delivery_type = '', branch_id = '' } = req.query;
    const conditions = ['1 = 1'];
    const params = [];

    if (q.trim()) {
      conditions.push(
        '(tracking_number LIKE ? OR customer_name LIKE ? OR sender_name LIKE ? OR receiver_name LIKE ? OR receiver_city LIKE ?)'
      );
      const term = `%${q.trim()}%`;
      params.push(term, term, term, term, term);
    }
    if (status) {
      conditions.push('current_status = ?');
      params.push(status);
    }
    if (delivery_type) {
      conditions.push('delivery_type = ?');
      params.push(delivery_type);
    }
    if (branch_id) {
      conditions.push('(origin_branch_id = ? OR destination_branch_id = ?)');
      params.push(branch_id, branch_id);
    }

    const [rows] = await pool.query(
      `SELECT * FROM vw_shipment_details
       WHERE ${conditions.join(' AND ')}
       ORDER BY booking_date DESC`,
      params
    );

    return res.json({ shipments: rows });
  } catch (error) {
    console.error('List all couriers error:', error);
    return res.status(500).json({ message: 'Failed to load couriers.' });
  }
};

const assignAgent = async (req, res) => {
  const shipmentId = Number(req.params.id);
  const { agent_id, assignment_role = 'Final Delivery', notes = '' } = req.body;

  if (!shipmentId || !agent_id) {
    return res.status(400).json({ message: 'Shipment ID and delivery agent ID are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [shipRows] = await connection.query(
      'SELECT shipment_id, current_status FROM shipments WHERE shipment_id = ? FOR UPDATE',
      [shipmentId]
    );
    if (shipRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Shipment not found.' });
    }
    if (['Delivered', 'Cancelled'].includes(shipRows[0].current_status)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Cannot assign an agent to a Delivered or Cancelled shipment.' });
    }

    const [agentRows] = await connection.query(
      `SELECT ag.agent_id, u.full_name
       FROM delivery_agents ag
       INNER JOIN users u ON ag.user_id = u.user_id
       WHERE ag.agent_id = ? AND u.is_active = TRUE
       LIMIT 1`,
      [agent_id]
    );
    if (agentRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Active delivery agent not found.' });
    }

    await connection.query(
      `UPDATE delivery_assignments
       SET assignment_status = 'Reassigned', completed_at = NOW()
       WHERE shipment_id = ? AND assignment_status = 'Active'`,
      [shipmentId]
    );

    await connection.query(
      `INSERT INTO delivery_assignments (shipment_id, agent_id, assigned_by, assignment_role, assignment_status, notes)
       VALUES (?, ?, ?, ?, 'Active', ?)`,
      [shipmentId, agent_id, req.user.user_id, assignment_role, notes || 'Assigned by Admin']
    );

    await connection.query(
      `UPDATE delivery_agents
       SET availability_status = 'On Delivery'
       WHERE agent_id = ? AND availability_status = 'Available'`,
      [agent_id]
    );

    await connection.commit();

    const [updated] = await pool.query(
      'SELECT * FROM vw_shipment_details WHERE shipment_id = ? LIMIT 1',
      [shipmentId]
    );

    return res.json({
      message: `Courier assigned to ${agentRows[0].full_name}.`,
      shipment: updated[0],
    });
  } catch (error) {
    await connection.rollback();
    console.error('Assign agent error:', error);
    return res.status(500).json({ message: 'Failed to assign delivery agent.' });
  } finally {
    connection.release();
  }
};

// ---------------- CUSTOMERS ----------------
const listCustomers = async (req, res) => {
  try {
    const { q = '' } = req.query;
    const term = `%${q.trim()}%`;
    const [rows] = await pool.query(
      `SELECT
         c.customer_id, c.user_id, u.full_name, u.email, u.phone, u.is_active,
         c.address, c.city, c.state, c.pincode, c.created_at,
         COUNT(s.shipment_id) AS total_shipments,
         COALESCE(SUM(CASE WHEN s.current_status <> 'Cancelled' THEN s.shipping_charge ELSE 0 END), 0) AS total_spent
       FROM customers c
       INNER JOIN users u ON c.user_id = u.user_id
       LEFT JOIN shipments s ON c.customer_id = s.customer_id
       WHERE u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR c.city LIKE ?
       GROUP BY c.customer_id, c.user_id, u.full_name, u.email, u.phone, u.is_active,
                c.address, c.city, c.state, c.pincode, c.created_at
       ORDER BY c.customer_id DESC`,
      [term, term, term, term]
    );
    return res.json({ customers: rows });
  } catch (error) {
    console.error('List customers error:', error);
    return res.status(500).json({ message: 'Failed to load customers.' });
  }
};

const toggleUserActive = async (req, res) => {
  const userId = Number(req.params.userId);
  if (userId === req.user.user_id) {
    return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
  }
  try {
    const [rows] = await pool.query('SELECT is_active FROM users WHERE user_id = ? LIMIT 1', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const nextState = !rows[0].is_active;
    await pool.query('UPDATE users SET is_active = ? WHERE user_id = ?', [nextState, userId]);
    return res.json({
      message: `Account ${nextState ? 'activated' : 'deactivated'} successfully.`,
      is_active: nextState,
    });
  } catch (error) {
    console.error('Toggle user active error:', error);
    return res.status(500).json({ message: 'Failed to update account status.' });
  }
};

// ---------------- BRANCHES ----------------
const listBranchesAdmin = async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        b.*,
        COALESCE(out_s.cnt, 0) AS outgoing_count,
        COALESCE(in_s.cnt, 0) AS incoming_count,
        COALESCE(ag_s.cnt, 0) AS agent_count
      FROM branches b
      LEFT JOIN (SELECT origin_branch_id, COUNT(*) AS cnt FROM shipments GROUP BY origin_branch_id) out_s
        ON b.branch_id = out_s.origin_branch_id
      LEFT JOIN (SELECT destination_branch_id, COUNT(*) AS cnt FROM shipments GROUP BY destination_branch_id) in_s
        ON b.branch_id = in_s.destination_branch_id
      LEFT JOIN (SELECT branch_id, COUNT(*) AS cnt FROM delivery_agents GROUP BY branch_id) ag_s
        ON b.branch_id = ag_s.branch_id
      ORDER BY b.branch_id ASC
    `);
    return res.json({ branches: rows });
  } catch (error) {
    console.error('List branches admin error:', error);
    return res.status(500).json({ message: 'Failed to load branches.' });
  }
};

const createBranch = async (req, res) => {
  const { branch_code, branch_name, city, state, pincode, address, contact_phone } = req.body;
  if (!branch_code || !branch_name || !city || !state || !pincode || !address || !contact_phone) {
    return res.status(400).json({ message: 'All branch fields are required.' });
  }
  if (!/^[1-9][0-9]{5}$/.test(pincode)) {
    return res.status(400).json({ message: 'PIN code must be a valid 6-digit Indian PIN.' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO branches (branch_code, branch_name, city, state, pincode, address, contact_phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [branch_code.trim().toUpperCase(), branch_name.trim(), city.trim(), state.trim(), pincode.trim(), address.trim(), contact_phone.trim()]
    );
    const [rows] = await pool.query('SELECT * FROM branches WHERE branch_id = ?', [result.insertId]);
    return res.status(201).json({ message: 'Branch created successfully.', branch: rows[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Branch code already exists.' });
    }
    console.error('Create branch error:', error);
    return res.status(500).json({ message: 'Failed to create branch.' });
  }
};

const updateBranch = async (req, res) => {
  const branchId = Number(req.params.id);
  const { branch_name, city, state, pincode, address, contact_phone, is_active } = req.body;

  if (!branch_name || !city || !state || !pincode || !address || !contact_phone) {
    return res.status(400).json({ message: 'All branch fields are required.' });
  }
  try {
    await pool.query(
      `UPDATE branches
       SET branch_name = ?, city = ?, state = ?, pincode = ?, address = ?, contact_phone = ?, is_active = ?
       WHERE branch_id = ?`,
      [branch_name.trim(), city.trim(), state.trim(), pincode.trim(), address.trim(), contact_phone.trim(), Boolean(is_active), branchId]
    );
    const [rows] = await pool.query('SELECT * FROM branches WHERE branch_id = ?', [branchId]);
    return res.json({ message: 'Branch updated successfully.', branch: rows[0] });
  } catch (error) {
    console.error('Update branch error:', error);
    return res.status(500).json({ message: 'Failed to update branch.' });
  }
};

// ---------------- DELIVERY AGENTS ----------------
const listAgents = async (req, res) => {
  try {
    const { branch_id = '', status = '' } = req.query;
    const conditions = ['1 = 1'];
    const params = [];

    if (branch_id) {
      conditions.push('ag.branch_id = ?');
      params.push(branch_id);
    }
    if (status) {
      conditions.push('ag.availability_status = ?');
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT
         ag.agent_id, ag.user_id, ag.branch_id, ag.employee_code,
         ag.vehicle_number, ag.vehicle_type, ag.availability_status, ag.joined_date,
         u.full_name, u.email, u.phone, u.is_active,
         b.branch_name, b.city AS branch_city, b.branch_code,
         COALESCE(w.active_assignments, 0) AS active_assignments,
         COALESCE(w.completed_assignments, 0) AS completed_assignments
       FROM delivery_agents ag
       INNER JOIN users u ON ag.user_id = u.user_id
       INNER JOIN branches b ON ag.branch_id = b.branch_id
       LEFT JOIN vw_agent_workload w ON ag.agent_id = w.agent_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ag.agent_id ASC`,
      params
    );
    return res.json({ agents: rows });
  } catch (error) {
    console.error('List agents error:', error);
    return res.status(500).json({ message: 'Failed to load delivery agents.' });
  }
};

const createAgent = async (req, res) => {
  const {
    full_name,
    email,
    phone,
    password,
    branch_id,
    employee_code,
    vehicle_number,
    vehicle_type = 'Bike',
  } = req.body;

  if (!full_name || !email || !phone || !password || !branch_id || !employee_code || !vehicle_number) {
    return res.status(400).json({ message: 'All delivery agent fields are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const passwordHash = await bcrypt.hash(password, 10);
    const [userRes] = await connection.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'agent', TRUE)`,
      [full_name.trim(), email.trim().toLowerCase(), phone.trim(), passwordHash]
    );

    const [agentRes] = await connection.query(
      `INSERT INTO delivery_agents (
         user_id, branch_id, employee_code, vehicle_number, vehicle_type, availability_status, joined_date
       ) VALUES (?, ?, ?, ?, ?, 'Available', CURDATE())`,
      [userRes.insertId, branch_id, employee_code.trim().toUpperCase(), vehicle_number.trim().toUpperCase(), vehicle_type]
    );

    await connection.commit();
    return res.status(201).json({
      message: 'Delivery agent added successfully.',
      agent_id: agentRes.insertId,
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email, phone, or employee code already exists.' });
    }
    console.error('Create agent error:', error);
    return res.status(500).json({ message: 'Failed to create delivery agent.' });
  } finally {
    connection.release();
  }
};

const updateAgent = async (req, res) => {
  const agentId = Number(req.params.id);
  const { branch_id, vehicle_number, vehicle_type, availability_status } = req.body;
  try {
    await pool.query(
      `UPDATE delivery_agents
       SET branch_id = ?, vehicle_number = ?, vehicle_type = ?, availability_status = ?
       WHERE agent_id = ?`,
      [branch_id, vehicle_number.trim().toUpperCase(), vehicle_type, availability_status, agentId]
    );
    return res.json({ message: 'Delivery agent updated successfully.' });
  } catch (error) {
    console.error('Update agent error:', error);
    return res.status(500).json({ message: 'Failed to update delivery agent.' });
  }
};

// ---------------- PAYMENTS & SHIPPING RATES ----------------
const listPaymentsAndRates = async (req, res) => {
  try {
    const { status = '', method = '', q = '' } = req.query;
    const conditions = ['1 = 1'];
    const params = [];

    if (status) {
      conditions.push('p.payment_status = ?');
      params.push(status);
    }
    if (method) {
      conditions.push('p.payment_method = ?');
      params.push(method);
    }
    if (q.trim()) {
      conditions.push('(s.tracking_number LIKE ? OR p.transaction_ref LIKE ? OR u.full_name LIKE ?)');
      const term = `%${q.trim()}%`;
      params.push(term, term, term);
    }

    const [payments] = await pool.query(
      `SELECT
         p.payment_id, p.shipment_id, p.payment_method, p.payment_status,
         p.amount, p.transaction_ref, p.paid_at, p.created_at,
         s.tracking_number, s.current_status, s.delivery_type,
         u.full_name AS customer_name
       FROM payments p
       INNER JOIN shipments s ON p.shipment_id = s.shipment_id
       INNER JOIN customers c ON s.customer_id = c.customer_id
       INNER JOIN users u ON c.user_id = u.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.created_at DESC`,
      params
    );

    const [rates] = await pool.query(
      "SELECT * FROM shipping_rates ORDER BY delivery_type ASC, FIELD(zone_type, 'Local', 'Regional', 'National')"
    );

    const [summary] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN amount ELSE 0 END), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN payment_status = 'Pending' THEN amount ELSE 0 END), 0) AS total_pending,
        COALESCE(SUM(CASE WHEN payment_status = 'Refunded' THEN amount ELSE 0 END), 0) AS total_refunded
      FROM payments
    `);

    return res.json({ payments, rates, summary: summary[0] });
  } catch (error) {
    console.error('List payments error:', error);
    return res.status(500).json({ message: 'Failed to load payments and shipping rates.' });
  }
};

const updatePaymentStatus = async (req, res) => {
  const paymentId = Number(req.params.id);
  const { payment_status } = req.body;
  if (!['Pending', 'Paid', 'Refunded'].includes(payment_status)) {
    return res.status(400).json({ message: 'Invalid payment status.' });
  }
  try {
    await pool.query(
      `UPDATE payments
       SET payment_status = ?,
           paid_at = CASE WHEN ? = 'Paid' THEN COALESCE(paid_at, NOW()) ELSE paid_at END
       WHERE payment_id = ?`,
      [payment_status, payment_status, paymentId]
    );
    return res.json({ message: `Payment marked as ${payment_status}.` });
  } catch (error) {
    console.error('Update payment status error:', error);
    return res.status(500).json({ message: 'Failed to update payment status.' });
  }
};

const updateShippingRate = async (req, res) => {
  const rateId = Number(req.params.id);
  const { base_charge, per_kg_rate, estimated_days, is_active = true } = req.body;
  if (Number(base_charge) < 0 || Number(per_kg_rate) < 0 || Number(estimated_days) < 1) {
    return res.status(400).json({ message: 'Rates must be non-negative and estimated days at least 1.' });
  }
  try {
    await pool.query(
      `UPDATE shipping_rates
       SET base_charge = ?, per_kg_rate = ?, estimated_days = ?, is_active = ?
       WHERE rate_id = ?`,
      [Number(base_charge), Number(per_kg_rate), Number(estimated_days), Boolean(is_active), rateId]
    );
    return res.json({ message: 'Shipping rate updated successfully.' });
  } catch (error) {
    console.error('Update shipping rate error:', error);
    return res.status(500).json({ message: 'Failed to update shipping rate.' });
  }
};

// ---------------- REPORTS ----------------
const getReports = async (_req, res) => {
  try {
    const [monthlyRevenue] = await pool.query('SELECT * FROM vw_monthly_revenue_report');
    const [branchPerformance] = await pool.query('SELECT * FROM vw_branch_performance ORDER BY outgoing_shipments DESC');
    const [agentWorkload] = await pool.query('SELECT * FROM vw_agent_workload ORDER BY completed_assignments DESC');
    const [paymentBreakdown] = await pool.query(`
      SELECT payment_method, payment_status, COUNT(*) AS tx_count, SUM(amount) AS total_amount
      FROM payments
      GROUP BY payment_method, payment_status
      ORDER BY payment_method, payment_status
    `);
    const [serviceBreakdown] = await pool.query(`
      SELECT
        s.delivery_type,
        sr.zone_type,
        COUNT(*) AS shipment_count,
        ROUND(AVG(p.weight_kg), 2) AS avg_weight_kg,
        SUM(s.shipping_charge) AS total_charge
      FROM shipments s
      INNER JOIN shipping_rates sr ON s.rate_id = sr.rate_id
      INNER JOIN parcels p ON s.shipment_id = p.shipment_id
      WHERE s.current_status <> 'Cancelled'
      GROUP BY s.delivery_type, sr.zone_type
      ORDER BY s.delivery_type, sr.zone_type
    `);

    return res.json({
      monthly_revenue: monthlyRevenue,
      branch_performance: branchPerformance,
      agent_workload: agentWorkload,
      payment_breakdown: paymentBreakdown,
      service_breakdown: serviceBreakdown,
    });
  } catch (error) {
    console.error('Reports error:', error);
    return res.status(500).json({ message: 'Failed to generate reports.' });
  }
};

module.exports = {
  getDashboardStats,
  listAllCouriers,
  assignAgent,
  listCustomers,
  toggleUserActive,
  listBranchesAdmin,
  createBranch,
  updateBranch,
  listAgents,
  createAgent,
  updateAgent,
  listPaymentsAndRates,
  updatePaymentStatus,
  updateShippingRate,
  getReports,
};
