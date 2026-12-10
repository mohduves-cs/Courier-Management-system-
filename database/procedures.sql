-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/procedures.sql
-- Purpose: Stored procedures using ACID transactions (COMMIT / ROLLBACK)
-- ============================================================================

USE courier_management_db;

DROP PROCEDURE IF EXISTS sp_create_shipment;
DROP PROCEDURE IF EXISTS sp_update_shipment_status;

DELIMITER //

-- ----------------------------------------------------------------------------
-- Procedure: sp_create_shipment
-- Atomically books a courier: computes zone/rate/charge, inserts shipment,
-- parcel, sender/receiver addresses, and payment inside an ACID transaction.
-- Initial tracking_history record is inserted automatically by trigger.
-- ----------------------------------------------------------------------------
CREATE PROCEDURE sp_create_shipment(
    IN p_customer_id INT,
    IN p_origin_branch_id INT,
    IN p_dest_branch_id INT,
    IN p_delivery_type VARCHAR(20),
    IN p_parcel_type VARCHAR(40),
    IN p_description VARCHAR(255),
    IN p_weight_kg DECIMAL(6, 2),
    IN p_declared_value DECIMAL(10, 2),
    IN p_sender_name VARCHAR(100),
    IN p_sender_phone VARCHAR(15),
    IN p_sender_address VARCHAR(255),
    IN p_sender_city VARCHAR(80),
    IN p_sender_state VARCHAR(80),
    IN p_sender_pincode CHAR(6),
    IN p_receiver_name VARCHAR(100),
    IN p_receiver_phone VARCHAR(15),
    IN p_receiver_address VARCHAR(255),
    IN p_receiver_city VARCHAR(80),
    IN p_receiver_state VARCHAR(80),
    IN p_receiver_pincode CHAR(6),
    IN p_payment_method VARCHAR(10),
    IN p_created_by INT,
    OUT p_out_shipment_id INT,
    OUT p_out_tracking_number VARCHAR(24),
    OUT p_out_shipping_charge DECIMAL(10, 2)
)
BEGIN
    DECLARE v_zone VARCHAR(20);
    DECLARE v_rate_id INT;
    DECLARE v_est_days INT DEFAULT 3;
    DECLARE v_origin_city VARCHAR(80);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_paid_at DATETIME DEFAULT NULL;
    DECLARE v_tx_ref VARCHAR(64);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SET v_zone = fn_determine_zone(p_origin_branch_id, p_dest_branch_id);

    SELECT rate_id, estimated_days
    INTO v_rate_id, v_est_days
    FROM shipping_rates
    WHERE delivery_type = p_delivery_type
      AND zone_type = v_zone
      AND is_active = TRUE
    LIMIT 1;

    IF v_rate_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Active shipping rate not found for selected delivery type and zone.';
    END IF;

    SELECT city INTO v_origin_city
    FROM branches
    WHERE branch_id = p_origin_branch_id
    LIMIT 1;

    SET p_out_shipping_charge = fn_calculate_shipping_charge(
        p_origin_branch_id,
        p_dest_branch_id,
        p_delivery_type,
        p_weight_kg
    );

    SET p_out_tracking_number = CONCAT(
        'CF',
        DATE_FORMAT(NOW(), '%y%m%d'),
        LPAD(FLOOR(100000 + (RAND() * 899999)), 6, '0')
    );

    INSERT INTO shipments (
        tracking_number,
        customer_id,
        origin_branch_id,
        destination_branch_id,
        rate_id,
        delivery_type,
        current_status,
        status_location,
        status_remarks,
        status_updated_by,
        shipping_charge,
        estimated_delivery_date
    ) VALUES (
        p_out_tracking_number,
        p_customer_id,
        p_origin_branch_id,
        p_dest_branch_id,
        v_rate_id,
        p_delivery_type,
        'Booked',
        CONCAT(COALESCE(v_origin_city, p_sender_city), ' Hub'),
        'Courier booking confirmed and registered at origin branch.',
        p_created_by,
        p_out_shipping_charge,
        DATE_ADD(CURDATE(), INTERVAL v_est_days DAY)
    );

    SET p_out_shipment_id = LAST_INSERT_ID();

    INSERT INTO parcels (
        shipment_id,
        parcel_type,
        description,
        weight_kg,
        declared_value
    ) VALUES (
        p_out_shipment_id,
        p_parcel_type,
        p_description,
        p_weight_kg,
        COALESCE(p_declared_value, 0.00)
    );

    INSERT INTO shipment_addresses (
        shipment_id, address_type, contact_name, contact_phone,
        street_address, city, state, pincode
    ) VALUES
    (
        p_out_shipment_id, 'Sender', p_sender_name, p_sender_phone,
        p_sender_address, p_sender_city, p_sender_state, p_sender_pincode
    ),
    (
        p_out_shipment_id, 'Receiver', p_receiver_name, p_receiver_phone,
        p_receiver_address, p_receiver_city, p_receiver_state, p_receiver_pincode
    );

    IF p_payment_method IN ('Cash', 'UPI') THEN
        SET v_payment_status = 'Paid';
        SET v_paid_at = NOW();
    ELSE
        SET v_payment_status = 'Pending';
        SET v_paid_at = NULL;
    END IF;

    SET v_tx_ref = CONCAT('TXN', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), LPAD(p_out_shipment_id, 5, '0'));

    INSERT INTO payments (
        shipment_id,
        payment_method,
        payment_status,
        amount,
        transaction_ref,
        paid_at
    ) VALUES (
        p_out_shipment_id,
        p_payment_method,
        v_payment_status,
        p_out_shipping_charge,
        v_tx_ref,
        v_paid_at
    );

    COMMIT;
END //

-- ----------------------------------------------------------------------------
-- Procedure: sp_update_shipment_status
-- Updates shipment status inside an ACID transaction, completes delivery
-- assignments on Delivered/Failed, and settles COD / refunds on Cancelled.
-- ----------------------------------------------------------------------------
CREATE PROCEDURE sp_update_shipment_status(
    IN p_shipment_id INT,
    IN p_new_status VARCHAR(30),
    IN p_location VARCHAR(120),
    IN p_remarks VARCHAR(255),
    IN p_updated_by INT
)
BEGIN
    DECLARE v_existing_status VARCHAR(30);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT current_status
    INTO v_existing_status
    FROM shipments
    WHERE shipment_id = p_shipment_id
    FOR UPDATE;

    IF v_existing_status IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Shipment not found.';
    END IF;

    UPDATE shipments
    SET current_status = p_new_status,
        status_location = p_location,
        status_remarks = p_remarks,
        status_updated_by = p_updated_by
    WHERE shipment_id = p_shipment_id;

    IF p_new_status = 'Delivered' THEN
        UPDATE delivery_assignments
        SET assignment_status = 'Completed',
            completed_at = NOW()
        WHERE shipment_id = p_shipment_id
          AND assignment_status = 'Active';

        UPDATE payments
        SET payment_status = 'Paid',
            paid_at = COALESCE(paid_at, NOW())
        WHERE shipment_id = p_shipment_id
          AND payment_method = 'COD'
          AND payment_status = 'Pending';
    ELSEIF p_new_status = 'Delivery Failed' THEN
        UPDATE delivery_assignments
        SET assignment_status = 'Failed',
            completed_at = NOW()
        WHERE shipment_id = p_shipment_id
          AND assignment_status = 'Active';
    ELSEIF p_new_status = 'Cancelled' THEN
        UPDATE delivery_assignments
        SET assignment_status = 'Reassigned',
            completed_at = NOW(),
            notes = CONCAT(COALESCE(notes, ''), ' [Cancelled]')
        WHERE shipment_id = p_shipment_id
          AND assignment_status = 'Active';

        UPDATE payments
        SET payment_status = CASE
            WHEN payment_status = 'Paid' THEN 'Refunded'
            ELSE payment_status
        END
        WHERE shipment_id = p_shipment_id;
    END IF;

    COMMIT;
END //

DELIMITER ;
