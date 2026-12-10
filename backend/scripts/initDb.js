const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { buildDbConfig } = require('../config/db');

function splitSqlStatements(sqlText) {
  const lines = sqlText.split(/\r?\n/);
  let delimiter = ';';
  let buffer = '';
  const statements = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('--')) continue;

    if (trimmed.toUpperCase().startsWith('DELIMITER ')) {
      delimiter = trimmed.slice(10).trim();
      continue;
    }

    buffer += rawLine + '\n';
    const checkTrimmed = buffer.trimEnd();
    if (checkTrimmed.endsWith(delimiter)) {
      const stmt = checkTrimmed.slice(0, -delimiter.length).trim();
      if (stmt) statements.push(stmt);
      buffer = '';
    }
  }

  if (buffer.trim()) {
    statements.push(buffer.trim());
  }
  return statements;
}

function rewriteForCloudDb(content, targetDbName) {
  let out = content;
  if (targetDbName && targetDbName !== 'courier_management_db') {
    out = out.replace(/CREATE DATABASE IF NOT EXISTS courier_management_db[\s\S]*?;/i, '');
    out = out.replace(/USE courier_management_db;/gi, `USE \`${targetDbName}\`;`);
  }
  return out;
}

function rewriteSeedForTiDB(content) {
  // Replace fn_calculate_shipping_charge(orig, dest, 'Type', weight) with inline scalar subquery
  return content.replace(
    /fn_calculate_shipping_charge\(\s*(\d+)\s*,\s*(\d+)\s*,\s*'([^']+)'\s*,\s*([\d.]+)\s*\)/g,
    (_m, orig, dest, dtype, wt) =>
      `(SELECT ROUND(base_charge + (${wt} * per_kg_rate), 2) FROM shipping_rates WHERE delivery_type = '${dtype}' AND zone_type = CASE WHEN ${orig} = ${dest} THEN 'Local' WHEN (SELECT state FROM branches WHERE branch_id = ${orig}) = (SELECT state FROM branches WHERE branch_id = ${dest}) THEN 'Regional' ELSE 'National' END LIMIT 1)`
  );
}

async function seedTiDBTrackingHistory(connection) {
  console.log('Populating tracking_history for TiDB mode...');
  // 1. Booked (all 32)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Booked', CONCAT(ob.city, ' Hub'),
           CONCAT('Courier booked at ', ob.branch_name), s.status_updated_by, s.booking_date
    FROM shipments s
    INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
  `);
  // 2. Picked Up (1..28)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Picked Up', CONCAT(ob.city, ' Pickup Point'),
           'Parcel collected from sender and scanned at origin hub', 1, DATE_ADD(s.booking_date, INTERVAL 4 HOUR)
    FROM shipments s
    INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
    WHERE s.shipment_id BETWEEN 1 AND 28
  `);
  // 3. Cancelled (20, 25)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Cancelled', ob.branch_name,
           'Booking cancelled per customer request before linehaul dispatch', 1, DATE_ADD(s.booking_date, INTERVAL 6 HOUR)
    FROM shipments s
    INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
    WHERE s.shipment_id IN (20, 25)
  `);
  // 4. In Transit (1..19, 21..24)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'In Transit', CONCAT(ob.city, ' - Transit Linehaul Corridor'),
           'Dispatched on inter-city linehaul carrier', 1, DATE_ADD(s.booking_date, INTERVAL 18 HOUR)
    FROM shipments s
    INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
    WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24)
  `);
  // 5. Arrived at Destination (1..16, 23, 24)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Arrived at Destination', db.branch_name,
           CONCAT('Arrived at destination sorting hub in ', db.city), 1, DATE_ADD(s.booking_date, INTERVAL 36 HOUR)
    FROM shipments s
    INNER JOIN branches db ON s.destination_branch_id = db.branch_id
    WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,23,24)
  `);
  // 6. Out for Delivery (1..13, 23, 24)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Out for Delivery', CONCAT(db.city, ' Local Delivery Route'),
           'Assigned to destination delivery agent and out for delivery', 12, DATE_ADD(s.booking_date, INTERVAL 44 HOUR)
    FROM shipments s
    INNER JOIN branches db ON s.destination_branch_id = db.branch_id
    WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,23,24)
  `);
  // 7. Delivered (1..9)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Delivered', CONCAT(ra.city, ' - ', ra.pincode),
           CONCAT('Delivered safely to ', ra.contact_name), 15, DATE_ADD(s.booking_date, INTERVAL 49 HOUR)
    FROM shipments s
    INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
    WHERE s.shipment_id BETWEEN 1 AND 9
  `);
  // 8. Delivery Failed (23, 24)
  await connection.query(`
    INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
    SELECT s.shipment_id, 'Delivery Failed', CONCAT(ra.city, ' - ', ra.pincode),
           'Recipient unavailable at premises; re-attempt scheduled', 13, DATE_ADD(s.booking_date, INTERVAL 48 HOUR)
    FROM shipments s
    INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
    WHERE s.shipment_id IN (23, 24)
  `);
}

async function runSqlFile(connection, filePath, targetDbName, isTiDB) {
  const name = path.basename(filePath);
  if (isTiDB && ['functions.sql', 'triggers.sql', 'procedures.sql'].includes(name)) {
    console.log(`Skipping ${name} (TiDB Cloud executes this logic transactionally in Express).`);
    return;
  }

  console.log(`Executing ${name}...`);
  let content = fs.readFileSync(filePath, 'utf8');
  content = rewriteForCloudDb(content, targetDbName);
  if (isTiDB && name === 'seed.sql') {
    content = rewriteSeedForTiDB(content);
  }

  const statements = splitSqlStatements(content);
  for (const stmt of statements) {
    await connection.query(stmt);
  }
  console.log(`Completed ${name} (${statements.length} statements).`);
}

async function main() {
  const dbDir = path.join(__dirname, '..', '..', 'database');
  const files = ['schema.sql', 'functions.sql', 'triggers.sql', 'procedures.sql', 'views.sql', 'seed.sql'];

  const cfgWithDb = buildDbConfig(true);
  const targetDbName = cfgWithDb.database || 'courier_management_db';
  const useExisting = process.env.DB_USE_EXISTING === 'true' || targetDbName !== 'courier_management_db';

  const connConfig = buildDbConfig(useExisting);
  delete connConfig.waitForConnections;
  delete connConfig.connectionLimit;
  delete connConfig.queueLimit;

  const connection = await mysql.createConnection(connConfig);

  try {
    const [verRows] = await connection.query('SELECT VERSION() AS ver');
    const versionStr = String(verRows[0]?.ver || '');
    const isTiDB = versionStr.toLowerCase().includes('tidb');
    console.log(`Connected to database server: ${versionStr} (TiDB mode: ${isTiDB})`);

    if (isTiDB) {
      await connection.query('SET SESSION tidb_enable_check_constraint = ON').catch(() => {});
    }

    for (const file of files) {
      await runSqlFile(connection, path.join(dbDir, file), useExisting ? targetDbName : null, isTiDB);
    }

    if (isTiDB) {
      await seedTiDBTrackingHistory(connection);
    }

    console.log('\nCourierFlow database initialized successfully!');
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
