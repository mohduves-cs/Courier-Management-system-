-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/triggers.sql
-- Purpose: Database triggers to enforce valid status transitions and
--          automatically maintain tracking_history without duplicates.
-- ============================================================================

USE courier_management_db;

DROP TRIGGER IF EXISTS trg_shipments_before_update;
DROP TRIGGER IF EXISTS trg_shipments_after_insert;
DROP TRIGGER IF EXISTS trg_shipments_after_update;

DELIMITER //

-- ----------------------------------------------------------------------------
-- Trigger 1: trg_shipments_before_update
-- Enforces the shipment lifecycle state machine at the database level
-- and automatically sets actual_delivery_date when marked Delivered.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_shipments_before_update
BEFORE UPDATE ON shipments
FOR EACH ROW
BEGIN
    DECLARE v_valid BOOLEAN DEFAULT FALSE;

    IF OLD.current_status <> NEW.current_status THEN
        IF OLD.current_status = 'Booked' AND NEW.current_status IN ('Picked Up', 'Cancelled') THEN
            SET v_valid = TRUE;
        ELSEIF OLD.current_status = 'Picked Up' AND NEW.current_status IN ('In Transit', 'Cancelled') THEN
            SET v_valid = TRUE;
        ELSEIF OLD.current_status = 'In Transit' AND NEW.current_status IN ('Arrived at Destination', 'Cancelled') THEN
            SET v_valid = TRUE;
        ELSEIF OLD.current_status = 'Arrived at Destination' AND NEW.current_status IN ('Out for Delivery', 'Delivery Failed') THEN
            SET v_valid = TRUE;
        ELSEIF OLD.current_status = 'Out for Delivery' AND NEW.current_status IN ('Delivered', 'Delivery Failed') THEN
            SET v_valid = TRUE;
        ELSEIF OLD.current_status = 'Delivery Failed' AND NEW.current_status IN ('Out for Delivery', 'Cancelled') THEN
            SET v_valid = TRUE;
        END IF;

        IF v_valid = FALSE THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Invalid shipment status transition according to CourierFlow lifecycle rules.';
        END IF;

        IF NEW.current_status = 'Delivered' AND NEW.actual_delivery_date IS NULL THEN
            SET NEW.actual_delivery_date = NOW();
        END IF;
    END IF;
END //

-- ----------------------------------------------------------------------------
-- Trigger 2: trg_shipments_after_insert
-- Automatically records the initial 'Booked' tracking_history entry whenever
-- a new shipment row is inserted. Backend code must NOT insert duplicate rows.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_shipments_after_insert
AFTER INSERT ON shipments
FOR EACH ROW
BEGIN
    INSERT INTO tracking_history (
        shipment_id,
        status,
        location,
        remarks,
        updated_by,
        event_time
    ) VALUES (
        NEW.shipment_id,
        NEW.current_status,
        NEW.status_location,
        COALESCE(NEW.status_remarks, 'Courier booking confirmed and registered at origin branch.'),
        NEW.status_updated_by,
        NEW.booking_date
    );
END //

-- ----------------------------------------------------------------------------
-- Trigger 3: trg_shipments_after_update
-- Automatically appends a tracking_history entry only when current_status
-- changes. Ensures complete audit trail without backend duplication.
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_shipments_after_update
AFTER UPDATE ON shipments
FOR EACH ROW
BEGIN
    IF OLD.current_status <> NEW.current_status THEN
        INSERT INTO tracking_history (
            shipment_id,
            status,
            location,
            remarks,
            updated_by,
            event_time
        ) VALUES (
            NEW.shipment_id,
            NEW.current_status,
            NEW.status_location,
            COALESCE(NEW.status_remarks, CONCAT('Shipment status updated to ', NEW.current_status)),
            NEW.status_updated_by,
            NOW()
        );
    END IF;
END //

DELIMITER ;
