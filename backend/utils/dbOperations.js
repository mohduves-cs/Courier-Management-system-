const pool = require('../config/db');
const { isValidTransition } = require('./statusTransitions');

let cachedCapabilities = null;

async function getDbCapabilities() {
  if (cachedCapabilities) return cachedCapabilities;
  try {
    const [fnRows] = await pool.query(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.ROUTINES
       WHERE ROUTINE_SCHEMA = DATABASE()
         AND ROUTINE_NAME IN ('fn_calculate_shipping_charge', 'sp_update_shipment_status')`
    );
    const [trgRows] = await pool.query(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.TRIGGERS
       WHERE TRIGGER_SCHEMA = DATABASE()
         AND TRIGGER_NAME IN ('trg_shipments_after_insert', 'trg_shipments_after_update')`
    );
    cachedCapabilities = {
      hasStoredRoutines: Number(fnRows[0]?.cnt || 0) >= 2,
      hasTrackingTriggers: Number(trgRows[0]?.cnt || 0) >= 2,
    };
  } catch {
    cachedCapabilities = { hasStoredRoutines: false, hasTrackingTriggers: false };
  }
  return cachedCapabilities;
}

async function computeShippingQuote(connOrPool, originBranchId, destBranchId, deliveryType, weightKg) {
  const caps = await getDbCapabilities();
  const weight = Number(weightKg);

  if (caps.hasStoredRoutines) {
    const [calcRows] = await connOrPool.query(
      `SELECT
         fn_determine_zone(?, ?) AS zone_type,
         fn_calculate_shipping_charge(?, ?, ?, ?) AS total_charge`,
      [originBranchId, destBranchId, originBranchId, destBranchId, deliveryType, weight]
    );
    const { zone_type, total_charge } = calcRows[0];
    const [rateRows] = await connOrPool.query(
      `SELECT rate_id, delivery_type, zone_type, base_charge, per_kg_rate, estimated_days
       FROM shipping_rates
       WHERE delivery_type = ? AND zone_type = ? AND is_active = TRUE
       LIMIT 1`,
      [deliveryType, zone_type]
    );
    if (rateRows.length === 0) return null;
    const rate = rateRows[0];
    return {
      zone_type,
      rate_id: rate.rate_id,
      delivery_type: rate.delivery_type,
      base_charge: Number(rate.base_charge),
      per_kg_rate: Number(rate.per_kg_rate),
      estimated_days: Number(rate.estimated_days),
      total_charge: Number(total_charge),
    };
  }

  let zoneType = 'National';
  if (Number(originBranchId) === Number(destBranchId)) {
    zoneType = 'Local';
  } else {
    const [branchRows] = await connOrPool.query(
      'SELECT branch_id, state FROM branches WHERE branch_id IN (?, ?)',
      [originBranchId, destBranchId]
    );
    const ob = branchRows.find((b) => Number(b.branch_id) === Number(originBranchId));
    const db = branchRows.find((b) => Number(b.branch_id) === Number(destBranchId));
    if (ob && db && ob.state === db.state) {
      zoneType = 'Regional';
    }
  }

  const [rateRows] = await connOrPool.query(
    `SELECT rate_id, delivery_type, zone_type, base_charge, per_kg_rate, estimated_days
     FROM shipping_rates
     WHERE delivery_type = ? AND zone_type = ? AND is_active = TRUE
     LIMIT 1`,
    [deliveryType, zoneType]
  );
  if (rateRows.length === 0) return null;
  const rate = rateRows[0];
  const total = Math.round((Number(rate.base_charge) + weight * Number(rate.per_kg_rate)) * 100) / 100;
  return {
    zone_type: zoneType,
    rate_id: rate.rate_id,
    delivery_type: rate.delivery_type,
    base_charge: Number(rate.base_charge),
    per_kg_rate: Number(rate.per_kg_rate),
    estimated_days: Number(rate.estimated_days),
    total_charge: total,
  };
}

async function applyStatusUpdate(shipmentId, newStatus, location, remarks, updatedByUserId) {
  const caps = await getDbCapabilities();
  if (caps.hasStoredRoutines) {
    await pool.query('CALL sp_update_shipment_status(?, ?, ?, ?, ?)', [
      shipmentId,
      newStatus,
      location,
      remarks,
      updatedByUserId,
    ]);
    return;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT current_status, actual_delivery_date FROM shipments WHERE shipment_id = ? FOR UPDATE',
      [shipmentId]
    );
    if (rows.length === 0) {
      const err = new Error('Shipment not found.');
      err.statusCode = 404;
      throw err;
    }

    const currentStatus = rows[0].current_status;
    if (!isValidTransition(currentStatus, newStatus)) {
      const err = new Error(`Invalid shipment status transition from '${currentStatus}' to '${newStatus}'.`);
      err.statusCode = 400;
      throw err;
    }

    const actualDeliveryUpdate = newStatus === 'Delivered' && !rows[0].actual_delivery_date ? ', actual_delivery_date = NOW()' : '';

    await connection.query(
      `UPDATE shipments
       SET current_status = ?, status_location = ?, status_remarks = ?, status_updated_by = ?${actualDeliveryUpdate}
       WHERE shipment_id = ?`,
      [newStatus, location, remarks, updatedByUserId, shipmentId]
    );

    if (!caps.hasTrackingTriggers) {
      await connection.query(
        `INSERT INTO tracking_history (shipment_id, status, location, remarks, updated_by, event_time)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [shipmentId, newStatus, location, remarks, updatedByUserId]
      );
    }

    if (newStatus === 'Delivered') {
      await connection.query(
        `UPDATE delivery_assignments
         SET assignment_status = 'Completed', completed_at = NOW()
         WHERE shipment_id = ? AND assignment_status = 'Active'`,
        [shipmentId]
      );
      await connection.query(
        `UPDATE payments
         SET payment_status = 'Paid', paid_at = COALESCE(paid_at, NOW())
         WHERE shipment_id = ? AND payment_method = 'COD' AND payment_status = 'Pending'`,
        [shipmentId]
      );
    } else if (newStatus === 'Delivery Failed') {
      await connection.query(
        `UPDATE delivery_assignments
         SET assignment_status = 'Failed', completed_at = NOW()
         WHERE shipment_id = ? AND assignment_status = 'Active'`,
        [shipmentId]
      );
    } else if (newStatus === 'Cancelled') {
      await connection.query(
        `UPDATE delivery_assignments
         SET assignment_status = 'Reassigned', completed_at = NOW(), notes = CONCAT(COALESCE(notes, ''), ' [Cancelled]')
         WHERE shipment_id = ? AND assignment_status = 'Active'`,
        [shipmentId]
      );
      await connection.query(
        `UPDATE payments
         SET payment_status = CASE WHEN payment_status = 'Paid' THEN 'Refunded' ELSE payment_status END
         WHERE shipment_id = ?`,
        [shipmentId]
      );
    }

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  getDbCapabilities,
  computeShippingQuote,
  applyStatusUpdate,
};
