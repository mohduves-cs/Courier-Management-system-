-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/schema.sql
-- Purpose: DDL script creating normalized 3NF relational database & tables
-- Target RDBMS: MySQL 8.0+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS courier_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE courier_management_db;

-- Drop existing tables in reverse foreign-key dependency order for clean rebuild
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS delivery_assignments;
DROP TABLE IF EXISTS tracking_history;
DROP TABLE IF EXISTS shipment_addresses;
DROP TABLE IF EXISTS parcels;
DROP TABLE IF EXISTS shipments;
DROP TABLE IF EXISTS shipping_rates;
DROP TABLE IF EXISTS delivery_agents;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. USERS (Authentication & Role-Based Access Control)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer', 'agent') NOT NULL DEFAULT 'customer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_phone UNIQUE (phone),
    CONSTRAINT chk_users_phone CHECK (CHAR_LENGTH(phone) >= 10)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. BRANCHES (Operational Hubs across Indian Cities)
-- ----------------------------------------------------------------------------
CREATE TABLE branches (
    branch_id INT AUTO_INCREMENT PRIMARY KEY,
    branch_code VARCHAR(15) NOT NULL,
    branch_name VARCHAR(100) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pincode CHAR(6) NOT NULL,
    address VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(15) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_branches_code UNIQUE (branch_code),
    CONSTRAINT chk_branches_pincode CHECK (pincode REGEXP '^[1-9][0-9]{5}$')
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. CUSTOMERS (1:1 specialization of users for customer profile details)
-- ----------------------------------------------------------------------------
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pincode CHAR(6) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_customers_user UNIQUE (user_id),
    CONSTRAINT fk_customers_user FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_customers_pincode CHECK (pincode REGEXP '^[1-9][0-9]{5}$')
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. DELIVERY_AGENTS (1:1 with users, N:1 with branches)
-- ----------------------------------------------------------------------------
CREATE TABLE delivery_agents (
    agent_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    branch_id INT NOT NULL,
    employee_code VARCHAR(20) NOT NULL,
    vehicle_number VARCHAR(20) NOT NULL,
    vehicle_type ENUM('Bike', 'Scooter', 'Van', 'Mini Truck') NOT NULL DEFAULT 'Bike',
    availability_status ENUM('Available', 'On Delivery', 'Off Duty') NOT NULL DEFAULT 'Available',
    joined_date DATE NOT NULL,
    CONSTRAINT uq_agents_user UNIQUE (user_id),
    CONSTRAINT uq_agents_emp_code UNIQUE (employee_code),
    CONSTRAINT fk_agents_user FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_agents_branch FOREIGN KEY (branch_id)
        REFERENCES branches(branch_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. SHIPPING_RATES (Pricing matrix by delivery type and distance zone)
-- ----------------------------------------------------------------------------
CREATE TABLE shipping_rates (
    rate_id INT AUTO_INCREMENT PRIMARY KEY,
    delivery_type ENUM('Standard', 'Express') NOT NULL,
    zone_type ENUM('Local', 'Regional', 'National') NOT NULL,
    base_charge DECIMAL(10, 2) NOT NULL,
    per_kg_rate DECIMAL(10, 2) NOT NULL,
    estimated_days INT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_rate_type_zone UNIQUE (delivery_type, zone_type),
    CONSTRAINT chk_rate_positive CHECK (base_charge >= 0 AND per_kg_rate >= 0 AND estimated_days >= 1)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. SHIPMENTS (Core courier booking entity)
-- ----------------------------------------------------------------------------
CREATE TABLE shipments (
    shipment_id INT AUTO_INCREMENT PRIMARY KEY,
    tracking_number VARCHAR(24) NOT NULL,
    customer_id INT NOT NULL,
    origin_branch_id INT NOT NULL,
    destination_branch_id INT NOT NULL,
    rate_id INT NOT NULL,
    delivery_type ENUM('Standard', 'Express') NOT NULL DEFAULT 'Standard',
    current_status ENUM(
        'Booked',
        'Picked Up',
        'In Transit',
        'Arrived at Destination',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
        'Delivery Failed'
    ) NOT NULL DEFAULT 'Booked',
    status_location VARCHAR(120) NOT NULL DEFAULT 'Origin Hub',
    status_remarks VARCHAR(255) NULL,
    status_updated_by INT NULL,
    shipping_charge DECIMAL(10, 2) NOT NULL,
    estimated_delivery_date DATE NOT NULL,
    actual_delivery_date DATETIME NULL,
    booking_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_shipments_tracking UNIQUE (tracking_number),
    CONSTRAINT fk_shipments_customer FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_shipments_origin_branch FOREIGN KEY (origin_branch_id)
        REFERENCES branches(branch_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_shipments_dest_branch FOREIGN KEY (destination_branch_id)
        REFERENCES branches(branch_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_shipments_rate FOREIGN KEY (rate_id)
        REFERENCES shipping_rates(rate_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_shipments_updated_by FOREIGN KEY (status_updated_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,
    CONSTRAINT chk_shipments_charge CHECK (shipping_charge > 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. PARCELS (1:1 physical parcel metadata for each shipment)
-- ----------------------------------------------------------------------------
CREATE TABLE parcels (
    parcel_id INT AUTO_INCREMENT PRIMARY KEY,
    shipment_id INT NOT NULL,
    parcel_type ENUM(
        'Document',
        'Electronics',
        'Fragile',
        'Clothing',
        'Food/Perishable',
        'General Merchandise'
    ) NOT NULL DEFAULT 'General Merchandise',
    description VARCHAR(255) NOT NULL,
    weight_kg DECIMAL(6, 2) NOT NULL,
    declared_value DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT uq_parcels_shipment UNIQUE (shipment_id),
    CONSTRAINT fk_parcels_shipment FOREIGN KEY (shipment_id)
        REFERENCES shipments(shipment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_parcels_weight CHECK (weight_kg > 0 AND weight_kg <= 500),
    CONSTRAINT chk_parcels_declared CHECK (declared_value >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 8. SHIPMENT_ADDRESSES (Normalized Sender & Receiver address records)
-- ----------------------------------------------------------------------------
CREATE TABLE shipment_addresses (
    address_id INT AUTO_INCREMENT PRIMARY KEY,
    shipment_id INT NOT NULL,
    address_type ENUM('Sender', 'Receiver') NOT NULL,
    contact_name VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(15) NOT NULL,
    street_address VARCHAR(255) NOT NULL,
    city VARCHAR(80) NOT NULL,
    state VARCHAR(80) NOT NULL,
    pincode CHAR(6) NOT NULL,
    CONSTRAINT uq_shipment_addr_type UNIQUE (shipment_id, address_type),
    CONSTRAINT fk_addresses_shipment FOREIGN KEY (shipment_id)
        REFERENCES shipments(shipment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_shipaddr_pincode CHECK (pincode REGEXP '^[1-9][0-9]{5}$')
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 9. TRACKING_HISTORY (Audit log populated automatically by triggers)
-- ----------------------------------------------------------------------------
CREATE TABLE tracking_history (
    tracking_id INT AUTO_INCREMENT PRIMARY KEY,
    shipment_id INT NOT NULL,
    status ENUM(
        'Booked',
        'Picked Up',
        'In Transit',
        'Arrived at Destination',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
        'Delivery Failed'
    ) NOT NULL,
    location VARCHAR(120) NOT NULL,
    remarks VARCHAR(255) NULL,
    updated_by INT NULL,
    event_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tracking_shipment FOREIGN KEY (shipment_id)
        REFERENCES shipments(shipment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_tracking_user FOREIGN KEY (updated_by)
        REFERENCES users(user_id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 10. DELIVERY_ASSIGNMENTS (M:N junction between shipments & delivery_agents)
-- ----------------------------------------------------------------------------
CREATE TABLE delivery_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    shipment_id INT NOT NULL,
    agent_id INT NOT NULL,
    assigned_by INT NOT NULL,
    assignment_role ENUM('Pickup', 'Linehaul', 'Final Delivery') NOT NULL DEFAULT 'Final Delivery',
    assignment_status ENUM('Active', 'Completed', 'Reassigned', 'Failed') NOT NULL DEFAULT 'Active',
    assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME NULL,
    notes VARCHAR(255) NULL,
    CONSTRAINT fk_assign_shipment FOREIGN KEY (shipment_id)
        REFERENCES shipments(shipment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_assign_agent FOREIGN KEY (agent_id)
        REFERENCES delivery_agents(agent_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_assign_user FOREIGN KEY (assigned_by)
        REFERENCES users(user_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 11. PAYMENTS (1:1 financial transaction record per shipment)
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    shipment_id INT NOT NULL,
    payment_method ENUM('Cash', 'UPI', 'COD') NOT NULL,
    payment_status ENUM('Pending', 'Paid', 'Refunded') NOT NULL DEFAULT 'Pending',
    amount DECIMAL(10, 2) NOT NULL,
    transaction_ref VARCHAR(64) NOT NULL,
    paid_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_payments_shipment UNIQUE (shipment_id),
    CONSTRAINT uq_payments_txref UNIQUE (transaction_ref),
    CONSTRAINT fk_payments_shipment FOREIGN KEY (shipment_id)
        REFERENCES shipments(shipment_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_payments_amount CHECK (amount >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- INDEXES FOR QUERY PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX idx_shipments_tracking ON shipments(tracking_number);
CREATE INDEX idx_shipments_status_date ON shipments(current_status, booking_date);
CREATE INDEX idx_shipments_customer ON shipments(customer_id);
CREATE INDEX idx_shipments_branches ON shipments(origin_branch_id, destination_branch_id);
CREATE INDEX idx_tracking_shipment_time ON tracking_history(shipment_id, event_time);
CREATE INDEX idx_assignments_agent_status ON delivery_assignments(agent_id, assignment_status);
CREATE INDEX idx_assignments_shipment ON delivery_assignments(shipment_id);
CREATE INDEX idx_payments_status_date ON payments(payment_status, paid_at);
CREATE INDEX idx_branches_city ON branches(city);
CREATE INDEX idx_addresses_city_pin ON shipment_addresses(city, pincode);
