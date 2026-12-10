-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/dbms_queries.sql
-- Purpose: 25 meaningful DBMS demonstration queries covering DDL, DML, DQL,
--          DCL, TCL, Joins, Subqueries, Aggregates, Views, Functions, Triggers,
--          Procedures, and Indexes.
-- Note: Safe to run on courier_management_db. Destructive SQL demonstrations
--       are intentionally kept in a separate, commented section at the bottom.
-- ============================================================================

USE courier_management_db;

-- ============================================================================
-- SECTION A: DQL (Data Query Language) & Filtering / Sorting / Indexing
-- ============================================================================

-- Query 1: Track a specific courier by its indexed unique tracking number
SELECT
    s.tracking_number,
    s.current_status,
    s.status_location,
    s.delivery_type,
    s.estimated_delivery_date,
    ob.city AS origin_city,
    db.city AS destination_city
FROM shipments s
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
INNER JOIN branches db ON s.destination_branch_id = db.branch_id
WHERE s.tracking_number = 'CF260710100001';

-- Query 2: Retrieve complete chronological tracking history for a shipment
SELECT
    th.tracking_id,
    s.tracking_number,
    th.status,
    th.location,
    th.remarks,
    th.event_time,
    COALESCE(u.full_name, 'System Trigger') AS updated_by_user
FROM tracking_history th
INNER JOIN shipments s ON th.shipment_id = s.shipment_id
LEFT JOIN users u ON th.updated_by = u.user_id
WHERE s.tracking_number = 'CF261101100001'
ORDER BY th.event_time ASC, th.tracking_id ASC;

-- Query 3: Verify index usage with EXPLAIN on tracking_number lookup
EXPLAIN SELECT shipment_id, tracking_number, current_status
FROM shipments
WHERE tracking_number = 'CF260710100001';

-- ============================================================================
-- SECTION B: JOINS (INNER JOIN, LEFT JOIN, RIGHT JOIN)
-- ============================================================================

-- Query 4 (INNER JOIN): List all shipments with customer, parcel, and payment details
SELECT
    s.tracking_number,
    u.full_name AS customer_name,
    p.parcel_type,
    p.weight_kg,
    s.current_status,
    pay.payment_method,
    pay.payment_status,
    pay.amount
FROM shipments s
INNER JOIN customers c ON s.customer_id = c.customer_id
INNER JOIN users u ON c.user_id = u.user_id
INNER JOIN parcels p ON s.shipment_id = p.shipment_id
INNER JOIN payments pay ON s.shipment_id = pay.shipment_id
ORDER BY s.booking_date DESC;

-- Query 5 (LEFT JOIN): List all customers and their total shipment count (including 0 bookings)
SELECT
    c.customer_id,
    u.full_name,
    c.city,
    COUNT(s.shipment_id) AS total_bookings,
    COALESCE(SUM(s.shipping_charge), 0.00) AS total_spent
FROM customers c
INNER JOIN users u ON c.user_id = u.user_id
LEFT JOIN shipments s ON c.customer_id = s.customer_id
GROUP BY c.customer_id, u.full_name, c.city
ORDER BY total_bookings DESC, u.full_name ASC;

-- Query 6 (LEFT JOIN): Identify shipments that do not yet have an active delivery agent
SELECT
    s.shipment_id,
    s.tracking_number,
    s.current_status,
    ob.city AS origin_city,
    db.city AS destination_city
FROM shipments s
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
INNER JOIN branches db ON s.destination_branch_id = db.branch_id
LEFT JOIN delivery_assignments da
    ON s.shipment_id = da.shipment_id AND da.assignment_status = 'Active'
WHERE da.assignment_id IS NULL
  AND s.current_status NOT IN ('Delivered', 'Cancelled');

-- Query 7 (RIGHT JOIN): List all branches and any delivery agents stationed at them
SELECT
    b.branch_code,
    b.branch_name,
    b.city,
    ag.employee_code,
    u.full_name AS agent_name,
    ag.availability_status
FROM delivery_agents ag
INNER JOIN users u ON ag.user_id = u.user_id
RIGHT JOIN branches b ON ag.branch_id = b.branch_id
ORDER BY b.city ASC, ag.employee_code ASC;

-- ============================================================================
-- SECTION C: AGGREGATE FUNCTIONS, GROUP BY, HAVING & ORDER BY
-- ============================================================================

-- Query 8 (COUNT, SUM, AVG, MIN, MAX): Overall courier & revenue statistics
SELECT
    COUNT(*) AS total_shipments,
    SUM(shipping_charge) AS total_billed_amount,
    ROUND(AVG(shipping_charge), 2) AS avg_shipping_charge,
    MIN(shipping_charge) AS min_shipping_charge,
    MAX(shipping_charge) AS max_shipping_charge
FROM shipments
WHERE current_status <> 'Cancelled';

-- Query 9 (GROUP BY + ORDER BY): Shipment distribution across lifecycle statuses
SELECT
    current_status,
    COUNT(*) AS shipment_count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM shipments), 2) AS percentage_share
FROM shipments
GROUP BY current_status
ORDER BY shipment_count DESC;

-- Query 10 (GROUP BY + HAVING): Find high-value customers with total spend >= INR 500
SELECT
    c.customer_id,
    u.full_name,
    u.email,
    COUNT(s.shipment_id) AS bookings_count,
    SUM(s.shipping_charge) AS total_spend_inr
FROM customers c
INNER JOIN users u ON c.user_id = u.user_id
INNER JOIN shipments s ON c.customer_id = s.customer_id
WHERE s.current_status <> 'Cancelled'
GROUP BY c.customer_id, u.full_name, u.email
HAVING SUM(s.shipping_charge) >= 500
ORDER BY total_spend_inr DESC;

-- Query 11 (GROUP BY + HAVING): Branches handling more than 4 outgoing shipments
SELECT
    b.branch_code,
    b.city,
    COUNT(s.shipment_id) AS outgoing_count,
    SUM(s.shipping_charge) AS total_outgoing_value
FROM branches b
INNER JOIN shipments s ON b.branch_id = s.origin_branch_id
GROUP BY b.branch_id, b.branch_code, b.city
HAVING COUNT(s.shipment_id) > 4
ORDER BY outgoing_count DESC;

-- Query 12 (GROUP BY): Payment method breakdown and collection rate
SELECT
    payment_method,
    payment_status,
    COUNT(*) AS transaction_count,
    SUM(amount) AS total_amount_inr
FROM payments
GROUP BY payment_method, payment_status
ORDER BY payment_method ASC, payment_status ASC;

-- ============================================================================
-- SECTION D: SUBQUERIES & NESTED QUERIES
-- ============================================================================

-- Query 13 (Scalar Subquery): Find parcels heavier than the average parcel weight
SELECT
    s.tracking_number,
    p.parcel_type,
    p.weight_kg,
    s.shipping_charge
FROM parcels p
INNER JOIN shipments s ON p.shipment_id = s.shipment_id
WHERE p.weight_kg > (SELECT AVG(weight_kg) FROM parcels)
ORDER BY p.weight_kg DESC;

-- Query 14 (IN Subquery): Customers who have used Express delivery at least once
SELECT
    u.user_id,
    u.full_name,
    u.email,
    c.city
FROM customers c
INNER JOIN users u ON c.user_id = u.user_id
WHERE c.customer_id IN (
    SELECT DISTINCT customer_id
    FROM shipments
    WHERE delivery_type = 'Express'
);

-- Query 15 (Correlated Subquery): Latest tracking event for every active shipment
SELECT
    s.tracking_number,
    s.current_status,
    (
        SELECT th.remarks
        FROM tracking_history th
        WHERE th.shipment_id = s.shipment_id
        ORDER BY th.event_time DESC, th.tracking_id DESC
        LIMIT 1
    ) AS latest_remark
FROM shipments s
WHERE s.current_status NOT IN ('Delivered', 'Cancelled')
ORDER BY s.booking_date DESC;

-- Query 16 (EXISTS Subquery): Delivery agents who currently have at least one active task
SELECT
    ag.employee_code,
    u.full_name AS agent_name,
    b.city AS branch_city
FROM delivery_agents ag
INNER JOIN users u ON ag.user_id = u.user_id
INNER JOIN branches b ON ag.branch_id = b.branch_id
WHERE EXISTS (
    SELECT 1
    FROM delivery_assignments da
    WHERE da.agent_id = ag.agent_id
      AND da.assignment_status = 'Active'
);

-- ============================================================================
-- SECTION E: VIEWS, FUNCTIONS & STORED PROCEDURES
-- ============================================================================

-- Query 17 (View): Query pre-joined shipment details view for Express deliveries
SELECT
    tracking_number,
    sender_city,
    receiver_city,
    weight_kg,
    shipping_charge,
    current_status,
    payment_status
FROM vw_shipment_details
WHERE delivery_type = 'Express'
ORDER BY booking_date DESC;

-- Query 18 (View): Monthly revenue summary report
SELECT * FROM vw_monthly_revenue_report;

-- Query 19 (View): Branch-wise outgoing/incoming load and revenue
SELECT * FROM vw_branch_performance ORDER BY outgoing_shipments DESC;

-- Query 20 (SQL Function): Calculate shipping charges dynamically for a 3.5 kg Express parcel
-- from Indore (branch_id = 1) to Mumbai (branch_id = 4)
SELECT
    fn_determine_zone(1, 4) AS detected_zone,
    fn_calculate_shipping_charge(1, 4, 'Express', 3.50) AS calculated_charge_inr;

-- ============================================================================
-- SECTION F: DML & TCL (Transactions with COMMIT and ROLLBACK)
-- ============================================================================

-- Query 21 (TCL - ROLLBACK demonstration): Safely test a rate update and roll back
START TRANSACTION;
UPDATE shipping_rates
SET base_charge = base_charge + 25.00
WHERE delivery_type = 'Express';
SELECT rate_id, delivery_type, zone_type, base_charge FROM shipping_rates;
ROLLBACK;
-- Verify original rates remain unchanged after ROLLBACK:
SELECT rate_id, delivery_type, zone_type, base_charge FROM shipping_rates;

-- Query 22 (TCL - COMMIT demonstration using Stored Procedure / DML):
-- Demonstrates atomic booking rollback if an invalid weight constraint fails.
-- (Uncomment inside a test session if you wish to observe constraint rollback)
/*
START TRANSACTION;
INSERT INTO parcels (shipment_id, parcel_type, description, weight_kg)
VALUES (1, 'Document', 'Invalid negative weight test', -2.00);
-- Fails CHECK constraint chk_parcels_weight!
ROLLBACK;
*/

-- ============================================================================
-- SECTION G: DDL & DCL (Data Definition & Data Control Language Examples)
-- ============================================================================

-- Query 23 (DDL - Inspect schema & constraints metadata via INFORMATION_SCHEMA)
SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    CONSTRAINT_TYPE
FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
WHERE TABLE_SCHEMA = 'courier_management_db'
ORDER BY TABLE_NAME, CONSTRAINT_TYPE;

-- Query 24 (DDL - Inspect indexes created across CourierFlow tables)
SELECT
    TABLE_NAME,
    INDEX_NAME,
    COLUMN_NAME,
    NON_UNIQUE
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = 'courier_management_db'
ORDER BY TABLE_NAME, INDEX_NAME;

-- Query 25 (DCL - Principle of Least Privilege role/user grant statements)
-- Note: Shown as reference statements requiring DBA/root privileges; commented so
-- non-root student accounts can run dbms_queries.sql without privilege errors.
/*
CREATE USER IF NOT EXISTS 'courierflow_app'@'localhost' IDENTIFIED BY 'StrongAppPass#2026';
GRANT SELECT, INSERT, UPDATE, EXECUTE ON courier_management_db.* TO 'courierflow_app'@'localhost';
CREATE USER IF NOT EXISTS 'courierflow_readonly'@'localhost' IDENTIFIED BY 'ReadOnlyPass#2026';
GRANT SELECT ON courier_management_db.vw_shipment_details TO 'courierflow_readonly'@'localhost';
GRANT SELECT ON courier_management_db.vw_monthly_revenue_report TO 'courierflow_readonly'@'localhost';
FLUSH PRIVILEGES;
REVOKE INSERT, UPDATE ON courier_management_db.* FROM 'courierflow_readonly'@'localhost';
*/

-- ============================================================================
-- SECTION H: DESTRUCTIVE SQL DEMONSTRATIONS (KEPT SEPARATE & COMMENTED)
-- Warning: Never execute these on the live project database unless resetting.
-- ============================================================================
/*
-- 1. DELETE specific test record (DML):
DELETE FROM tracking_history WHERE tracking_id = 999999;

-- 2. ALTER TABLE to drop an optional column (DDL):
ALTER TABLE parcels DROP COLUMN declared_value;

-- 3. TRUNCATE TABLE to wipe all rows and reset AUTO_INCREMENT (DDL):
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE tracking_history;
SET FOREIGN_KEY_CHECKS = 1;

-- 4. DROP VIEW / DROP TABLE / DROP DATABASE (DDL):
DROP VIEW IF EXISTS vw_agent_workload;
DROP TABLE IF EXISTS payments;
DROP DATABASE IF EXISTS courier_management_db;
*/
