-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/functions.sql
-- Purpose: Stored SQL functions for zone detection & shipping charge calculation
-- ============================================================================

USE courier_management_db;

DROP FUNCTION IF EXISTS fn_determine_zone;
DROP FUNCTION IF EXISTS fn_calculate_shipping_charge;

DELIMITER //

-- ----------------------------------------------------------------------------
-- Function: fn_determine_zone
-- Determines shipping zone ('Local', 'Regional', 'National') from origin and
-- destination branch IDs.
-- ----------------------------------------------------------------------------
CREATE FUNCTION fn_determine_zone(
    p_origin_branch_id INT,
    p_dest_branch_id INT
)
RETURNS VARCHAR(20)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_origin_state VARCHAR(80);
    DECLARE v_dest_state VARCHAR(80);

    IF p_origin_branch_id = p_dest_branch_id THEN
        RETURN 'Local';
    END IF;

    SELECT state INTO v_origin_state
    FROM branches
    WHERE branch_id = p_origin_branch_id
    LIMIT 1;

    SELECT state INTO v_dest_state
    FROM branches
    WHERE branch_id = p_dest_branch_id
    LIMIT 1;

    IF v_origin_state IS NOT NULL AND v_origin_state = v_dest_state THEN
        RETURN 'Regional';
    END IF;

    RETURN 'National';
END //

-- ----------------------------------------------------------------------------
-- Function: fn_calculate_shipping_charge
-- Calculates total shipping cost in INR based on weight, delivery type, and zone.
-- Formula: base_charge + (weight_kg * per_kg_rate)
-- ----------------------------------------------------------------------------
CREATE FUNCTION fn_calculate_shipping_charge(
    p_origin_branch_id INT,
    p_dest_branch_id INT,
    p_delivery_type VARCHAR(20),
    p_weight_kg DECIMAL(6, 2)
)
RETURNS DECIMAL(10, 2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_zone VARCHAR(20);
    DECLARE v_base_charge DECIMAL(10, 2) DEFAULT 50.00;
    DECLARE v_per_kg_rate DECIMAL(10, 2) DEFAULT 30.00;
    DECLARE v_total DECIMAL(10, 2);

    SET v_zone = fn_determine_zone(p_origin_branch_id, p_dest_branch_id);

    SELECT base_charge, per_kg_rate
    INTO v_base_charge, v_per_kg_rate
    FROM shipping_rates
    WHERE delivery_type = p_delivery_type
      AND zone_type = v_zone
      AND is_active = TRUE
    LIMIT 1;

    SET v_total = ROUND(v_base_charge + (p_weight_kg * v_per_kg_rate), 2);
    RETURN v_total;
END //

DELIMITER ;
