const path = require('path');
const pool = require('../config/db');
const { computeShippingQuote } = require('../utils/dbOperations');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function verify() {
  try {
    const [verRows] = await pool.query('SELECT VERSION() AS ver');
    console.log('Server Version:', verRows[0]?.ver);

    const [tables] = await pool.query(
      "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME"
    );
    console.log('Tables:', tables.map((t) => t.TABLE_NAME).join(', '));

    const [views] = await pool.query(
      "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'VIEW' ORDER BY TABLE_NAME"
    );
    console.log('Views:', views.map((v) => v.TABLE_NAME).join(', '));

    const [counts] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM branches) AS branches,
        (SELECT COUNT(*) FROM customers) AS customers,
        (SELECT COUNT(*) FROM delivery_agents) AS delivery_agents,
        (SELECT COUNT(*) FROM shipping_rates) AS shipping_rates,
        (SELECT COUNT(*) FROM shipments) AS shipments,
        (SELECT COUNT(*) FROM parcels) AS parcels,
        (SELECT COUNT(*) FROM shipment_addresses) AS shipment_addresses,
        (SELECT COUNT(*) FROM tracking_history) AS tracking_history,
        (SELECT COUNT(*) FROM delivery_assignments) AS delivery_assignments,
        (SELECT COUNT(*) FROM payments) AS payments
    `);
    console.log('Row Counts:', counts[0]);

    const [dups] = await pool.query(`
      SELECT shipment_id, status, COUNT(*) AS cnt
      FROM tracking_history
      GROUP BY shipment_id, status
      HAVING cnt > 1
    `);
    console.log('Duplicate status tracking entries:', dups.length);

    const rateCheck = await computeShippingQuote(pool, 1, 4, 'Express', 2.5);
    console.log('Rate check (Indore -> Mumbai, Express, 2.5kg):', rateCheck);
  } finally {
    await pool.end();
  }
}

verify().catch((err) => {
  console.error('Database verification failed:', err.message);
  process.exit(1);
});
