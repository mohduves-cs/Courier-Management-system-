-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/views.sql
-- Purpose: Database views for comprehensive shipment details, revenue reports,
--          branch performance, and agent delivery workload.
-- ============================================================================

USE courier_management_db;

-- ----------------------------------------------------------------------------
-- View 1: vw_shipment_details
-- Joins shipments with customer, sender/receiver addresses, parcel, branches,
-- payment, and currently active delivery agent.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_shipment_details AS
SELECT
    s.shipment_id,
    s.tracking_number,
    s.customer_id,
    cu.full_name AS customer_name,
    cu.email AS customer_email,
    cu.phone AS customer_phone,
    ob.branch_id AS origin_branch_id,
    ob.branch_code AS origin_branch_code,
    ob.branch_name AS origin_branch_name,
    ob.city AS origin_city,
    db.branch_id AS destination_branch_id,
    db.branch_code AS destination_branch_code,
    db.branch_name AS destination_branch_name,
    db.city AS destination_city,
    sa.contact_name AS sender_name,
    sa.contact_phone AS sender_phone,
    sa.street_address AS sender_address,
    sa.city AS sender_city,
    sa.state AS sender_state,
    sa.pincode AS sender_pincode,
    ra.contact_name AS receiver_name,
    ra.contact_phone AS receiver_phone,
    ra.street_address AS receiver_address,
    ra.city AS receiver_city,
    ra.state AS receiver_state,
    ra.pincode AS receiver_pincode,
    p.parcel_type,
    p.description AS parcel_description,
    p.weight_kg,
    p.declared_value,
    s.delivery_type,
    sr.zone_type,
    s.current_status,
    s.status_location,
    s.status_remarks,
    s.shipping_charge,
    s.estimated_delivery_date,
    s.actual_delivery_date,
    s.booking_date,
    pay.payment_id,
    pay.payment_method,
    pay.payment_status,
    pay.amount AS payment_amount,
    pay.transaction_ref,
    pay.paid_at,
    da.assignment_id,
    da.agent_id,
    au.full_name AS assigned_agent_name,
    au.phone AS assigned_agent_phone,
    ag.employee_code AS assigned_agent_code
FROM shipments s
INNER JOIN customers c ON s.customer_id = c.customer_id
INNER JOIN users cu ON c.user_id = cu.user_id
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
INNER JOIN branches db ON s.destination_branch_id = db.branch_id
INNER JOIN shipping_rates sr ON s.rate_id = sr.rate_id
INNER JOIN parcels p ON s.shipment_id = p.shipment_id
INNER JOIN shipment_addresses sa ON s.shipment_id = sa.shipment_id AND sa.address_type = 'Sender'
INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
INNER JOIN payments pay ON s.shipment_id = pay.shipment_id
LEFT JOIN delivery_assignments da ON s.shipment_id = da.shipment_id AND da.assignment_status = 'Active'
LEFT JOIN delivery_agents ag ON da.agent_id = ag.agent_id
LEFT JOIN users au ON ag.user_id = au.user_id;

-- ----------------------------------------------------------------------------
-- View 2: vw_monthly_revenue_report
-- Aggregates monthly bookings, paid revenue, pending COD, and refunded totals.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_monthly_revenue_report AS
SELECT
    DATE_FORMAT(s.booking_date, '%Y-%m') AS billing_month,
    DATE_FORMAT(s.booking_date, '%b %Y') AS month_label,
    COUNT(s.shipment_id) AS total_shipments,
    SUM(CASE WHEN s.current_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_count,
    SUM(CASE WHEN s.current_status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
    COALESCE(SUM(CASE WHEN p.payment_status = 'Paid' THEN p.amount ELSE 0 END), 0) AS collected_revenue,
    COALESCE(SUM(CASE WHEN p.payment_status = 'Pending' THEN p.amount ELSE 0 END), 0) AS pending_revenue,
    COALESCE(SUM(CASE WHEN p.payment_status = 'Refunded' THEN p.amount ELSE 0 END), 0) AS refunded_amount,
    COALESCE(ROUND(AVG(s.shipping_charge), 2), 0) AS avg_shipping_charge
FROM shipments s
INNER JOIN payments p ON s.shipment_id = p.shipment_id
GROUP BY DATE_FORMAT(s.booking_date, '%Y-%m'), DATE_FORMAT(s.booking_date, '%b %Y')
ORDER BY billing_month ASC;

-- ----------------------------------------------------------------------------
-- View 3: vw_branch_performance
-- Summarizes outgoing/incoming courier load and revenue per branch.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_branch_performance AS
SELECT
    b.branch_id,
    b.branch_code,
    b.branch_name,
    b.city,
    b.state,
    COALESCE(out_stats.outgoing_shipments, 0) AS outgoing_shipments,
    COALESCE(in_stats.incoming_shipments, 0) AS incoming_shipments,
    COALESCE(out_stats.outgoing_paid_revenue, 0.00) AS outgoing_paid_revenue
FROM branches b
LEFT JOIN (
    SELECT
        s.origin_branch_id,
        COUNT(s.shipment_id) AS outgoing_shipments,
        SUM(CASE WHEN pay.payment_status = 'Paid' THEN pay.amount ELSE 0 END) AS outgoing_paid_revenue
    FROM shipments s
    INNER JOIN payments pay ON s.shipment_id = pay.shipment_id
    GROUP BY s.origin_branch_id
) out_stats ON b.branch_id = out_stats.origin_branch_id
LEFT JOIN (
    SELECT
        destination_branch_id,
        COUNT(shipment_id) AS incoming_shipments
    FROM shipments
    GROUP BY destination_branch_id
) in_stats ON b.branch_id = in_stats.destination_branch_id;

-- ----------------------------------------------------------------------------
-- View 4: vw_agent_workload
-- Shows each delivery agent's assigned, completed, and failed counts.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_agent_workload AS
SELECT
    ag.agent_id,
    ag.employee_code,
    u.full_name AS agent_name,
    u.phone AS agent_phone,
    b.branch_name,
    b.city AS branch_city,
    ag.vehicle_type,
    ag.vehicle_number,
    ag.availability_status,
    COUNT(da.assignment_id) AS total_assignments,
    SUM(CASE WHEN da.assignment_status = 'Active' THEN 1 ELSE 0 END) AS active_assignments,
    SUM(CASE WHEN da.assignment_status = 'Completed' THEN 1 ELSE 0 END) AS completed_assignments,
    SUM(CASE WHEN da.assignment_status = 'Failed' THEN 1 ELSE 0 END) AS failed_assignments
FROM delivery_agents ag
INNER JOIN users u ON ag.user_id = u.user_id
INNER JOIN branches b ON ag.branch_id = b.branch_id
LEFT JOIN delivery_assignments da ON ag.agent_id = da.agent_id
GROUP BY
    ag.agent_id, ag.employee_code, u.full_name, u.phone,
    b.branch_name, b.city, ag.vehicle_type, ag.vehicle_number, ag.availability_status;
