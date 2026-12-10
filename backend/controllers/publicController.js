const pool = require('../config/db');
const { computeShippingQuote } = require('../utils/dbOperations');

const getBranches = async (_req, res) => {
  try {
    const [branches] = await pool.query(
      `SELECT branch_id, branch_code, branch_name, city, state, pincode, address, contact_phone
       FROM branches
       WHERE is_active = TRUE
       ORDER BY city ASC`
    );
    return res.json({ branches });
  } catch (error) {
    console.error('Get branches error:', error);
    return res.status(500).json({ message: 'Failed to load branches.' });
  }
};

const calculateRate = async (req, res) => {
  const { origin_branch_id, destination_branch_id, delivery_type, weight_kg } = req.body;

  const weight = Number(weight_kg);
  if (!origin_branch_id || !destination_branch_id || !delivery_type || !weight || weight <= 0 || weight > 500) {
    return res.status(400).json({
      message: 'Valid origin branch, destination branch, delivery type, and weight (0.1 - 500 kg) are required.',
    });
  }

  try {
    const quote = await computeShippingQuote(
      pool,
      origin_branch_id,
      destination_branch_id,
      delivery_type,
      weight
    );

    if (!quote) {
      return res.status(404).json({ message: 'Active shipping rate not found for selected options.' });
    }

    const estDate = new Date();
    estDate.setDate(estDate.getDate() + Number(quote.estimated_days));
    const estimated_delivery_date = estDate.toISOString().split('T')[0];

    return res.json({
      ...quote,
      weight_kg: weight,
      estimated_delivery_date,
    });
  } catch (error) {
    console.error('Calculate rate error:', error);
    return res.status(500).json({ message: 'Failed to calculate shipping charges.' });
  }
};

// Public courier tracking endpoint — intentionally excludes private customer names,
// street addresses, email addresses, and phone numbers.
const trackCourier = async (req, res) => {
  const trackingNumber = String(req.params.trackingNumber || '').trim().toUpperCase();
  if (!trackingNumber) {
    return res.status(400).json({ message: 'Tracking number is required.' });
  }

  try {
    const [shipments] = await pool.query(
      `SELECT
         s.shipment_id,
         s.tracking_number,
         s.delivery_type,
         s.current_status,
         s.status_location,
         s.status_remarks,
         s.estimated_delivery_date,
         s.actual_delivery_date,
         s.booking_date,
         ob.branch_name AS origin_branch_name,
         ob.city AS origin_city,
         ob.state AS origin_state,
         db.branch_name AS destination_branch_name,
         db.city AS destination_city,
         db.state AS destination_state,
         p.parcel_type,
         p.weight_kg,
         sa.city AS sender_city,
         sa.pincode AS sender_pincode,
         ra.city AS receiver_city,
         ra.pincode AS receiver_pincode
       FROM shipments s
       INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
       INNER JOIN branches db ON s.destination_branch_id = db.branch_id
       INNER JOIN parcels p ON s.shipment_id = p.shipment_id
       INNER JOIN shipment_addresses sa ON s.shipment_id = sa.shipment_id AND sa.address_type = 'Sender'
       INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
       WHERE s.tracking_number = ?
       LIMIT 1`,
      [trackingNumber]
    );

    if (shipments.length === 0) {
      return res.status(404).json({ message: `No courier found with tracking number ${trackingNumber}.` });
    }

    const shipment = shipments[0];

    const [history] = await pool.query(
      `SELECT tracking_id, status, location, remarks, event_time
       FROM tracking_history
       WHERE shipment_id = ?
       ORDER BY event_time ASC, tracking_id ASC`,
      [shipment.shipment_id]
    );

    return res.json({
      shipment: {
        tracking_number: shipment.tracking_number,
        delivery_type: shipment.delivery_type,
        current_status: shipment.current_status,
        status_location: shipment.status_location,
        status_remarks: shipment.status_remarks,
        estimated_delivery_date: shipment.estimated_delivery_date,
        actual_delivery_date: shipment.actual_delivery_date,
        booking_date: shipment.booking_date,
        origin_branch_name: shipment.origin_branch_name,
        origin_city: shipment.origin_city,
        origin_state: shipment.origin_state,
        destination_branch_name: shipment.destination_branch_name,
        destination_city: shipment.destination_city,
        destination_state: shipment.destination_state,
        parcel_type: shipment.parcel_type,
        weight_kg: shipment.weight_kg,
        sender_city: shipment.sender_city,
        sender_pincode: shipment.sender_pincode,
        receiver_city: shipment.receiver_city,
        receiver_pincode: shipment.receiver_pincode,
      },
      tracking_history: history,
    });
  } catch (error) {
    console.error('Track courier error:', error);
    return res.status(500).json({ message: 'Failed to track courier.' });
  }
};

module.exports = { getBranches, calculateRate, trackCourier };
