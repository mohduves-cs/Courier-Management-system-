const pool = require('../config/db');
const { AGENT_ALLOWED_NEXT } = require('../utils/statusTransitions');

const getAgentDashboard = async (req, res) => {
  try {
    const [agentRows] = await pool.query(
      `SELECT ag.*, b.branch_name, b.city AS branch_city, b.branch_code
       FROM delivery_agents ag
       INNER JOIN branches b ON ag.branch_id = b.branch_id
       WHERE ag.user_id = ? LIMIT 1`,
      [req.user.user_id]
    );
    if (agentRows.length === 0) {
      return res.status(404).json({ message: 'Delivery agent profile not found.' });
    }
    const agent = agentRows[0];

    const [statsRows] = await pool.query(
      `SELECT
         COUNT(*) AS total_assigned,
         SUM(CASE WHEN da.assignment_status = 'Active' THEN 1 ELSE 0 END) AS active_deliveries,
         SUM(CASE WHEN da.assignment_status = 'Completed' THEN 1 ELSE 0 END) AS completed_deliveries,
         SUM(CASE WHEN da.assignment_status = 'Failed' THEN 1 ELSE 0 END) AS failed_deliveries
       FROM delivery_assignments da
       WHERE da.agent_id = ?`,
      [agent.agent_id]
    );

    const [activeShipments] = await pool.query(
      `SELECT v.*, da.assignment_id, da.assignment_role, da.assignment_status, da.assigned_at, da.notes
       FROM delivery_assignments da
       INNER JOIN vw_shipment_details v ON da.shipment_id = v.shipment_id
       WHERE da.agent_id = ? AND da.assignment_status IN ('Active', 'Failed')
         AND v.current_status NOT IN ('Delivered', 'Cancelled')
       ORDER BY da.assigned_at DESC`,
      [agent.agent_id]
    );

    return res.json({
      agent,
      stats: statsRows[0],
      active_deliveries: activeShipments,
    });
  } catch (error) {
    console.error('Agent dashboard error:', error);
    return res.status(500).json({ message: 'Failed to load agent dashboard.' });
  }
};

const getAssignedDeliveries = async (req, res) => {
  try {
    const [agentRows] = await pool.query(
      'SELECT agent_id FROM delivery_agents WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );
    if (agentRows.length === 0) {
      return res.status(404).json({ message: 'Delivery agent profile not found.' });
    }
    const agentId = agentRows[0].agent_id;

    const { q = '', status = '' } = req.query;
    const conditions = [
      'da.agent_id = ?',
      "da.assignment_status IN ('Active', 'Failed')",
      "v.current_status NOT IN ('Delivered', 'Cancelled')",
    ];
    const params = [agentId];

    if (q.trim()) {
      conditions.push('(v.tracking_number LIKE ? OR v.receiver_name LIKE ? OR v.receiver_city LIKE ?)');
      const term = `%${q.trim()}%`;
      params.push(term, term, term);
    }
    if (status) {
      conditions.push('v.current_status = ?');
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT v.*, da.assignment_id, da.assignment_role, da.assignment_status, da.assigned_at, da.notes
       FROM delivery_assignments da
       INNER JOIN vw_shipment_details v ON da.shipment_id = v.shipment_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY da.assigned_at DESC`,
      params
    );

    const enriched = rows.map((row) => ({
      ...row,
      allowed_next_statuses: AGENT_ALLOWED_NEXT[row.current_status] || [],
    }));

    return res.json({ deliveries: enriched });
  } catch (error) {
    console.error('Get assigned deliveries error:', error);
    return res.status(500).json({ message: 'Failed to load assigned deliveries.' });
  }
};

const getDeliveryHistory = async (req, res) => {
  try {
    const [agentRows] = await pool.query(
      'SELECT agent_id FROM delivery_agents WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );
    if (agentRows.length === 0) {
      return res.status(404).json({ message: 'Delivery agent profile not found.' });
    }

    const [rows] = await pool.query(
      `SELECT v.*, da.assignment_id, da.assignment_role, da.assignment_status, da.assigned_at, da.completed_at, da.notes
       FROM delivery_assignments da
       INNER JOIN vw_shipment_details v ON da.shipment_id = v.shipment_id
       WHERE da.agent_id = ? AND da.assignment_status IN ('Completed', 'Failed', 'Reassigned')
       ORDER BY COALESCE(da.completed_at, da.assigned_at) DESC`,
      [agentRows[0].agent_id]
    );

    return res.json({ history: rows });
  } catch (error) {
    console.error('Get delivery history error:', error);
    return res.status(500).json({ message: 'Failed to load delivery history.' });
  }
};

const updateAvailability = async (req, res) => {
  const { availability_status } = req.body;
  if (!['Available', 'On Delivery', 'Off Duty'].includes(availability_status)) {
    return res.status(400).json({ message: 'Invalid availability status.' });
  }
  try {
    await pool.query(
      'UPDATE delivery_agents SET availability_status = ? WHERE user_id = ?',
      [availability_status, req.user.user_id]
    );
    return res.json({ message: `Status set to ${availability_status}.` });
  } catch (error) {
    console.error('Update availability error:', error);
    return res.status(500).json({ message: 'Failed to update availability.' });
  }
};

module.exports = {
  getAgentDashboard,
  getAssignedDeliveries,
  getDeliveryHistory,
  updateAvailability,
};
