-- ============================================================================
-- CourierFlow - Courier Management System
-- File: database/seed.sql
-- Purpose: Realistic Indian sample data (5 branches, 10 customers, 5 agents,
--          1 admin, 6 shipping rates, 32 shipments across 6 months, parcels,
--          addresses, assignments, payments, and trigger-generated tracking)
-- ============================================================================

USE courier_management_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE payments;
TRUNCATE TABLE delivery_assignments;
TRUNCATE TABLE tracking_history;
TRUNCATE TABLE shipment_addresses;
TRUNCATE TABLE parcels;
TRUNCATE TABLE shipments;
TRUNCATE TABLE shipping_rates;
TRUNCATE TABLE delivery_agents;
TRUNCATE TABLE customers;
TRUNCATE TABLE branches;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. USERS (1 Admin + 10 Customers + 5 Delivery Agents = 16 users)
-- Demo Passwords:
--   Admin:    Admin@123
--   Customer: Customer@123
--   Agent:    Agent@123
-- ----------------------------------------------------------------------------
INSERT INTO users (user_id, full_name, email, phone, password_hash, role, is_active) VALUES
(1,  'Rajesh Malhotra',  'admin@courierflow.in',     '9826000001', '$2a$10$wQ4evYJ5bUlKCGSpDsbwVONzre6dtOui42Wt/Nsn3ptGwybvLEK9q', 'admin',    TRUE),
(2,  'Aarav Sharma',     'aarav.sharma@gmail.com',   '9826011001', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(3,  'Priya Verma',      'priya.verma@gmail.com',    '9826011002', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(4,  'Rohan Patel',      'rohan.patel@gmail.com',    '9826011003', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(5,  'Ananya Joshi',     'ananya.joshi@gmail.com',   '9826011004', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(6,  'Vikram Singh',     'vikram.singh@gmail.com',   '9826011005', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(7,  'Sneha Gupta',      'sneha.gupta@gmail.com',    '9826011006', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(8,  'Kabir Mehta',      'kabir.mehta@gmail.com',    '9826011007', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(9,  'Divya Nair',       'divya.nair@gmail.com',     '9826011008', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(10, 'Arjun Kulkarni',   'arjun.kulkarni@gmail.com', '9826011009', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(11, 'Meera Tiwari',     'meera.tiwari@gmail.com',   '9826011010', '$2a$10$4d0y9fLUW2amsZ0VA39YU.3m7nQbDTL5HzjpCUyEwOcQT4gpzBEZu', 'customer', TRUE),
(12, 'Suresh Yadav',     'agent.indore@courierflow.in', '9826022001', '$2a$10$rmx06p1LeFlwS0CjT5wqD.UGCD2LAUS7UlpPQl0uH3gja76QPegGK', 'agent', TRUE),
(13, 'Manoj Rathore',    'agent.ujjain@courierflow.in', '9826022002', '$2a$10$rmx06p1LeFlwS0CjT5wqD.UGCD2LAUS7UlpPQl0uH3gja76QPegGK', 'agent', TRUE),
(14, 'Deepak Dubey',     'agent.bhopal@courierflow.in', '9826022003', '$2a$10$rmx06p1LeFlwS0CjT5wqD.UGCD2LAUS7UlpPQl0uH3gja76QPegGK', 'agent', TRUE),
(15, 'Nitin Sawant',     'agent.mumbai@courierflow.in', '9826022004', '$2a$10$rmx06p1LeFlwS0CjT5wqD.UGCD2LAUS7UlpPQl0uH3gja76QPegGK', 'agent', TRUE),
(16, 'Karan Chauhan',    'agent.delhi@courierflow.in',  '9826022005', '$2a$10$rmx06p1LeFlwS0CjT5wqD.UGCD2LAUS7UlpPQl0uH3gja76QPegGK', 'agent', TRUE);

-- ----------------------------------------------------------------------------
-- 2. BRANCHES (5 Indian Hub Cities)
-- ----------------------------------------------------------------------------
INSERT INTO branches (branch_id, branch_code, branch_name, city, state, pincode, address, contact_phone, is_active) VALUES
(1, 'IND-01', 'Indore Central Hub',   'Indore', 'Madhya Pradesh', '452001', 'Plot 14, Vijay Nagar Square, AB Road', '07312456001', TRUE),
(2, 'UJJ-01', 'Ujjain City Hub',      'Ujjain', 'Madhya Pradesh', '456001', '22 Freeganj Commercial Complex',       '07342512002', TRUE),
(3, 'BHO-01', 'Bhopal Regional Hub',  'Bhopal', 'Madhya Pradesh', '462001', 'Zone-II, MP Nagar Main Road',          '07552678003', TRUE),
(4, 'MUM-01', 'Mumbai Metro Hub',     'Mumbai', 'Maharashtra',    '400001', 'Unit 8, Fort Logistics Park, Ballard', '02222614004', TRUE),
(5, 'DEL-01', 'Delhi NCR Hub',        'Delhi',  'Delhi',          '110001', 'Block C, Connaught Place Cargo Wing',  '01123415005', TRUE);

-- ----------------------------------------------------------------------------
-- 3. CUSTOMERS (10 Indian Customers)
-- ----------------------------------------------------------------------------
INSERT INTO customers (customer_id, user_id, address, city, state, pincode) VALUES
(1,  2,  '104 Silver Arc, New Palasia',        'Indore', 'Madhya Pradesh', '452001'),
(2,  3,  '18 Madhav Nagar Main Road',          'Ujjain', 'Madhya Pradesh', '456010'),
(3,  4,  'B-42 Arera Colony, E-4',             'Bhopal', 'Madhya Pradesh', '462016'),
(4,  5,  '702 Sea View Towers, Dadar West',    'Mumbai', 'Maharashtra',    '400028'),
(5,  6,  'A-19 Lajpat Nagar Part 2',           'Delhi',  'Delhi',          '110024'),
(6,  7,  '56 Scheme No. 54, Vijay Nagar',      'Indore', 'Madhya Pradesh', '452010'),
(7,  8,  '301 Link Road, Andheri West',        'Mumbai', 'Maharashtra',    '400053'),
(8,  9,  'C-88 Rohini Sector 7',               'Delhi',  'Delhi',          '110085'),
(9,  10, '12 Shastri Nagar, Near Tower Chowk', 'Ujjain', 'Madhya Pradesh', '456001'),
(10, 11, '44 Kolar Road, Chunabhatti',         'Bhopal', 'Madhya Pradesh', '462042');

-- ----------------------------------------------------------------------------
-- 4. DELIVERY AGENTS (5 Agents across 5 Branches)
-- ----------------------------------------------------------------------------
INSERT INTO delivery_agents (agent_id, user_id, branch_id, employee_code, vehicle_number, vehicle_type, availability_status, joined_date) VALUES
(1, 12, 1, 'EMP-IND-101', 'MP09CQ4512', 'Bike',       'On Delivery', '2024-03-15'),
(2, 13, 2, 'EMP-UJJ-102', 'MP13AB7821', 'Scooter',    'Available',   '2024-06-01'),
(3, 14, 3, 'EMP-BHO-103', 'MP04ZT3390', 'Van',        'On Delivery', '2024-01-20'),
(4, 15, 4, 'EMP-MUM-104', 'MH01DR9014', 'Mini Truck', 'On Delivery', '2023-11-10'),
(5, 16, 5, 'EMP-DEL-105', 'DL01CA6625', 'Van',        'Available',   '2024-08-05');

-- ----------------------------------------------------------------------------
-- 5. SHIPPING RATES (Standard & Express x Local, Regional, National)
-- ----------------------------------------------------------------------------
INSERT INTO shipping_rates (rate_id, delivery_type, zone_type, base_charge, per_kg_rate, estimated_days, is_active) VALUES
(1, 'Standard', 'Local',    40.00,  20.00, 1, TRUE),
(2, 'Standard', 'Regional', 70.00,  30.00, 3, TRUE),
(3, 'Standard', 'National', 110.00, 45.00, 5, TRUE),
(4, 'Express',  'Local',    80.00,  35.00, 1, TRUE),
(5, 'Express',  'Regional', 130.00, 55.00, 2, TRUE),
(6, 'Express',  'National', 190.00, 80.00, 3, TRUE);

-- ----------------------------------------------------------------------------
-- 6. SHIPMENTS (32 Realistic Bookings spanning Jul 2026 - Dec 2026)
-- All inserted initially as 'Booked' so trg_shipments_after_insert creates the
-- initial 'Booked' tracking_history row automatically with zero duplicates.
-- ----------------------------------------------------------------------------
INSERT INTO shipments (
    shipment_id, tracking_number, customer_id, origin_branch_id, destination_branch_id,
    rate_id, delivery_type, current_status, status_location, status_remarks,
    status_updated_by, shipping_charge, estimated_delivery_date, booking_date
) VALUES
(1,  'CF260710100001', 1,  1, 4, 6, 'Express',  'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 2,  fn_calculate_shipping_charge(1, 4, 'Express', 2.50),  '2026-07-13', '2026-07-10 09:30:00'),
(2,  'CF260718100002', 2,  2, 3, 2, 'Standard', 'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    3,  fn_calculate_shipping_charge(2, 3, 'Standard', 1.50), '2026-07-21', '2026-07-18 11:15:00'),
(3,  'CF260805100003', 3,  3, 5, 3, 'Standard', 'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',4,  fn_calculate_shipping_charge(3, 5, 'Standard', 4.00), '2026-08-10', '2026-08-05 14:20:00'),
(4,  'CF260814100004', 4,  4, 1, 6, 'Express',  'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   5,  fn_calculate_shipping_charge(4, 1, 'Express', 1.20),  '2026-08-17', '2026-08-14 10:05:00'),
(5,  'CF260822100005', 5,  5, 4, 3, 'Standard', 'Booked', 'Delhi Hub',  'Courier booked at Delhi NCR Hub',      6,  fn_calculate_shipping_charge(5, 4, 'Standard', 6.50), '2026-08-27', '2026-08-22 16:40:00'),
(6,  'CF260903100006', 6,  1, 1, 4, 'Express',  'Booked', 'Indore Hub', 'Courier booked for local delivery',    7,  fn_calculate_shipping_charge(1, 1, 'Express', 0.80),  '2026-09-04', '2026-09-03 12:10:00'),
(7,  'CF260912100007', 7,  4, 5, 6, 'Express',  'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   8,  fn_calculate_shipping_charge(4, 5, 'Express', 3.20),  '2026-09-15', '2026-09-12 09:45:00'),
(8,  'CF260921100008', 8,  5, 3, 3, 'Standard', 'Booked', 'Delhi Hub',  'Courier booked at Delhi NCR Hub',      9,  fn_calculate_shipping_charge(5, 3, 'Standard', 2.00), '2026-09-26', '2026-09-21 15:00:00'),
(9,  'CF261004100009', 9,  2, 1, 5, 'Express',  'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    10, fn_calculate_shipping_charge(2, 1, 'Express', 5.00),  '2026-10-06', '2026-10-04 10:30:00'),
(10, 'CF261011100010', 10, 3, 4, 3, 'Standard', 'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',11, fn_calculate_shipping_charge(3, 4, 'Standard', 2.80), '2026-10-16', '2026-10-11 13:50:00'),
(11, 'CF261019100011', 1,  1, 5, 6, 'Express',  'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 2,  fn_calculate_shipping_charge(1, 5, 'Express', 1.80),  '2026-10-22', '2026-10-19 11:25:00'),
(12, 'CF261028100012', 4,  4, 2, 3, 'Standard', 'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   5,  fn_calculate_shipping_charge(4, 2, 'Standard', 4.50), '2026-11-02', '2026-10-28 17:15:00'),
(13, 'CF261102100013', 2,  2, 4, 6, 'Express',  'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    3,  fn_calculate_shipping_charge(2, 4, 'Express', 2.20),  '2026-11-05', '2026-11-02 09:00:00'),
(14, 'CF261108100014', 3,  3, 1, 2, 'Standard', 'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',4,  fn_calculate_shipping_charge(3, 1, 'Standard', 3.50), '2026-11-11', '2026-11-08 14:40:00'),
(15, 'CF261114100015', 5,  5, 1, 6, 'Express',  'Booked', 'Delhi Hub',  'Courier booked at Delhi NCR Hub',      6,  fn_calculate_shipping_charge(5, 1, 'Express', 0.50),  '2026-11-17', '2026-11-14 10:20:00'),
(16, 'CF261119100016', 6,  1, 3, 5, 'Express',  'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 7,  fn_calculate_shipping_charge(1, 3, 'Express', 7.00),  '2026-11-21', '2026-11-19 16:05:00'),
(17, 'CF261124100017', 7,  4, 4, 1, 'Standard', 'Booked', 'Mumbai Hub', 'Courier booked for local Mumbai route',8,  fn_calculate_shipping_charge(4, 4, 'Standard', 1.60), '2026-11-25', '2026-11-24 11:50:00'),
(18, 'CF261127100018', 8,  5, 2, 3, 'Standard', 'Booked', 'Delhi Hub',  'Courier booked at Delhi NCR Hub',      9,  fn_calculate_shipping_charge(5, 2, 'Standard', 3.10), '2026-12-02', '2026-11-27 15:30:00'),
(19, 'CF261201100019', 9,  2, 5, 6, 'Express',  'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    10, fn_calculate_shipping_charge(2, 5, 'Express', 2.40),  '2026-12-04', '2026-12-01 09:40:00'),
(20, 'CF261202100020', 10, 3, 2, 2, 'Standard', 'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',11, fn_calculate_shipping_charge(3, 2, 'Standard', 1.90), '2026-12-05', '2026-12-02 12:15:00'),
(21, 'CF261203100021', 1,  1, 4, 3, 'Standard', 'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 2,  fn_calculate_shipping_charge(1, 4, 'Standard', 8.00), '2026-12-08', '2026-12-03 10:10:00'),
(22, 'CF261204100022', 4,  4, 3, 6, 'Express',  'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   5,  fn_calculate_shipping_charge(4, 3, 'Express', 1.40),  '2026-12-07', '2026-12-04 13:20:00'),
(23, 'CF261205100023', 6,  1, 2, 2, 'Standard', 'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 7,  fn_calculate_shipping_charge(1, 2, 'Standard', 2.60), '2026-12-08', '2026-12-05 15:45:00'),
(24, 'CF261206100024', 5,  5, 5, 4, 'Express',  'Booked', 'Delhi Hub',  'Courier booked for local Delhi route', 6,  fn_calculate_shipping_charge(5, 5, 'Express', 1.10),  '2026-12-07', '2026-12-06 09:55:00'),
(25, 'CF261206100025', 2,  2, 1, 2, 'Standard', 'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    3,  fn_calculate_shipping_charge(2, 1, 'Standard', 4.20), '2026-12-09', '2026-12-06 16:10:00'),
(26, 'CF261207100026', 3,  3, 4, 6, 'Express',  'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',4,  fn_calculate_shipping_charge(3, 4, 'Express', 3.00),  '2026-12-10', '2026-12-07 10:00:00'),
(27, 'CF261207100027', 7,  4, 1, 3, 'Standard', 'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   8,  fn_calculate_shipping_charge(4, 1, 'Standard', 5.50), '2026-12-12', '2026-12-07 14:35:00'),
(28, 'CF261208100028', 8,  5, 4, 6, 'Express',  'Booked', 'Delhi Hub',  'Courier booked at Delhi NCR Hub',      9,  fn_calculate_shipping_charge(5, 4, 'Express', 2.10),  '2026-12-11', '2026-12-08 11:20:00'),
(29, 'CF261208100029', 9,  2, 3, 5, 'Express',  'Booked', 'Ujjain Hub', 'Courier booked at Ujjain City Hub',    10, fn_calculate_shipping_charge(2, 3, 'Express', 1.75),  '2026-12-10', '2026-12-08 17:00:00'),
(30, 'CF261209100030', 10, 3, 5, 3, 'Standard', 'Booked', 'Bhopal Hub', 'Courier booked at Bhopal Regional Hub',11, fn_calculate_shipping_charge(3, 5, 'Standard', 2.90), '2026-12-14', '2026-12-09 09:15:00'),
(31, 'CF261209100031', 1,  1, 3, 5, 'Express',  'Booked', 'Indore Hub', 'Courier booked at Indore Central Hub', 2,  fn_calculate_shipping_charge(1, 3, 'Express', 0.90),  '2026-12-11', '2026-12-09 11:40:00'),
(32, 'CF261209100032', 4,  4, 5, 3, 'Standard', 'Booked', 'Mumbai Hub', 'Courier booked at Mumbai Metro Hub',   5,  fn_calculate_shipping_charge(4, 5, 'Standard', 3.40), '2026-12-14', '2026-12-09 14:10:00');

-- ----------------------------------------------------------------------------
-- 7. PARCELS (32 Parcel Metadata Rows)
-- ----------------------------------------------------------------------------
INSERT INTO parcels (shipment_id, parcel_type, description, weight_kg, declared_value) VALUES
(1,  'Electronics',        'Laptop charger and SSD drive',       2.50, 12500.00),
(2,  'Document',           'University degree certificates',     1.50,  1000.00),
(3,  'Clothing',           'Winter jackets and ethnic wear',     4.00,  8500.00),
(4,  'Fragile',            'Glass laboratory glassware kit',     1.20,  6200.00),
(5,  'General Merchandise','Office stationery bulk pack',        6.50,  4200.00),
(6,  'Document',           'Signed property agreement',          0.80,   500.00),
(7,  'Electronics',        'Wireless router and tablet',         3.20, 24000.00),
(8,  'Clothing',           'Cotton saree gift box',              2.00,  5400.00),
(9,  'General Merchandise','Ayurvedic wellness kit',             5.00,  3800.00),
(10, 'Electronics',        'Mechanical keyboard & mouse',        2.80,  7500.00),
(11, 'Fragile',            'Ceramic handicraft vase',            1.80,  4900.00),
(12, 'General Merchandise','Engineering reference textbooks',    4.50,  3600.00),
(13, 'Electronics',        'Bluetooth studio headphones',        2.20,  9800.00),
(14, 'Clothing',           'Handloom kurtas pack of 5',          3.50,  6100.00),
(15, 'Document',           'Bank KYC and passport documents',    0.50,   500.00),
(16, 'General Merchandise','Solar inverter spare parts',         7.00, 15000.00),
(17, 'Food/Perishable',    'Dry fruits festive hamper',          1.60,  3200.00),
(18, 'Clothing',           'Denim jackets and sneakers',         3.10,  7200.00),
(19, 'Electronics',        'Smartwatch and accessories',         2.40, 16500.00),
(20, 'Document',           'Legal affidavit and tender papers',  1.90,   800.00),
(21, 'General Merchandise','Industrial sensor modules',          8.00, 22000.00),
(22, 'Fragile',            'Framed artwork canvas',              1.40,  5500.00),
(23, 'Food/Perishable',    'Indori namkeen gift box',            2.60,  1800.00),
(24, 'Document',           'Corporate audit binder',             1.10,  1200.00),
(25, 'Clothing',           'Wedding sherwani box',               4.20, 18000.00),
(26, 'Electronics',        'DSLR camera lens 50mm',              3.00, 32000.00),
(27, 'General Merchandise','Stainless steel kitchenware',        5.50,  4700.00),
(28, 'Electronics',        'Portable projector mini',            2.10, 19500.00),
(29, 'Fragile',            'Acoustic guitar hard case',          1.75, 11000.00),
(30, 'Clothing',           'Sports jerseys batch',               2.90,  4500.00),
(31, 'Document',           'Medical lab diagnostic reports',     0.90,   500.00),
(32, 'General Merchandise','Hardware toolset box',               3.40,  5900.00);

-- ----------------------------------------------------------------------------
-- 8. SHIPMENT ADDRESSES (Sender & Receiver for all 32 shipments = 64 rows)
-- ----------------------------------------------------------------------------
INSERT INTO shipment_addresses (shipment_id, address_type, contact_name, contact_phone, street_address, city, state, pincode) VALUES
(1,  'Sender',   'Aarav Sharma',    '9826011001', '104 Silver Arc, New Palasia',        'Indore', 'Madhya Pradesh', '452001'),
(1,  'Receiver', 'Siddharth Rao',   '9820112233', '45 Nariman Point, Marine Drive',     'Mumbai', 'Maharashtra',    '400021'),
(2,  'Sender',   'Priya Verma',     '9826011002', '18 Madhav Nagar Main Road',          'Ujjain', 'Madhya Pradesh', '456010'),
(2,  'Receiver', 'Neha Saxena',     '9826223344', '210 DB City Enclave, Arera Hills',   'Bhopal', 'Madhya Pradesh', '462011'),
(3,  'Sender',   'Rohan Patel',     '9826011003', 'B-42 Arera Colony, E-4',             'Bhopal', 'Madhya Pradesh', '462016'),
(3,  'Receiver', 'Aman Malhotra',   '9811334455', 'D-12 Saket District Centre',         'Delhi',  'Delhi',          '110017'),
(4,  'Sender',   'Ananya Joshi',    '9826011004', '702 Sea View Towers, Dadar West',    'Mumbai', 'Maharashtra',    '400028'),
(4,  'Receiver', 'Dr. Ritu Jain',   '9826445566', '88 Bhawarkua Main Road',             'Indore', 'Madhya Pradesh', '452001'),
(5,  'Sender',   'Vikram Singh',    '9826011005', 'A-19 Lajpat Nagar Part 2',           'Delhi',  'Delhi',          '110024'),
(5,  'Receiver', 'Farhan Merchant', '9820556677', '19 Bandra Kurla Complex',            'Mumbai', 'Maharashtra',    '400051'),
(6,  'Sender',   'Sneha Gupta',     '9826011006', '56 Scheme No. 54, Vijay Nagar',      'Indore', 'Madhya Pradesh', '452010'),
(6,  'Receiver', 'Kunal Agrawal',   '9826667788', '12 Rajwada Heritage Chowk',          'Indore', 'Madhya Pradesh', '452002'),
(7,  'Sender',   'Kabir Mehta',     '9826011007', '301 Link Road, Andheri West',        'Mumbai', 'Maharashtra',    '400053'),
(7,  'Receiver', 'Shruti Kapoor',   '9811778899', 'F-9 Karol Bagh Market',              'Delhi',  'Delhi',          '110005'),
(8,  'Sender',   'Divya Nair',      '9826011008', 'C-88 Rohini Sector 7',               'Delhi',  'Delhi',          '110085'),
(8,  'Receiver', 'Prashant Dubey',  '9826889900', '77 TT Nagar New Market',             'Bhopal', 'Madhya Pradesh', '462003'),
(9,  'Sender',   'Arjun Kulkarni',  '9826011009', '12 Shastri Nagar, Near Tower Chowk', 'Ujjain', 'Madhya Pradesh', '456001'),
(9,  'Receiver', 'Tarun Bansal',    '9826990011', '34 MG Road, Treasure Island',        'Indore', 'Madhya Pradesh', '452001'),
(10, 'Sender',   'Meera Tiwari',    '9826011010', '44 Kolar Road, Chunabhatti',         'Bhopal', 'Madhya Pradesh', '462042'),
(10, 'Receiver', 'Pooja Deshmukh',  '9820001122', '501 Powai Hiranandani Gardens',      'Mumbai', 'Maharashtra',    '400076'),
(11, 'Sender',   'Aarav Sharma',    '9826011001', '104 Silver Arc, New Palasia',        'Indore', 'Madhya Pradesh', '452001'),
(11, 'Receiver', 'Gaurav Khanna',   '9811112244', 'B-5 Vasant Kunj Enclave',            'Delhi',  'Delhi',          '110070'),
(12, 'Sender',   'Ananya Joshi',    '9826011004', '702 Sea View Towers, Dadar West',    'Mumbai', 'Maharashtra',    '400028'),
(12, 'Receiver', 'Rameshwar Joshi', '9826223355', '9 Mahakal Marg, Old City',           'Ujjain', 'Madhya Pradesh', '456006'),
(13, 'Sender',   'Priya Verma',     '9826011002', '18 Madhav Nagar Main Road',          'Ujjain', 'Madhya Pradesh', '456010'),
(13, 'Receiver', 'Nikhil Parekh',   '9820334466', '14 Lower Parel Mill Compound',       'Mumbai', 'Maharashtra',    '400013'),
(14, 'Sender',   'Rohan Patel',     '9826011003', 'B-42 Arera Colony, E-4',             'Bhopal', 'Madhya Pradesh', '462016'),
(14, 'Receiver', 'Sonia Chouhan',   '9826445577', '205 Sapna Sangeeta Road',            'Indore', 'Madhya Pradesh', '452001'),
(15, 'Sender',   'Vikram Singh',    '9826011005', 'A-19 Lajpat Nagar Part 2',           'Delhi',  'Delhi',          '110024'),
(15, 'Receiver', 'Harshvardhan Roy','9826556688', '90 Annapurna Road, Sudama Nagar',    'Indore', 'Madhya Pradesh', '452009'),
(16, 'Sender',   'Sneha Gupta',     '9826011006', '56 Scheme No. 54, Vijay Nagar',      'Indore', 'Madhya Pradesh', '452010'),
(16, 'Receiver', 'Alok Shrivastava','9826667799', '15 Habibganj Railway Colony',        'Bhopal', 'Madhya Pradesh', '462024'),
(17, 'Sender',   'Kabir Mehta',     '9826011007', '301 Link Road, Andheri West',        'Mumbai', 'Maharashtra',    '400053'),
(17, 'Receiver', 'Riya Fernandes',  '9820778800', '22 Hill Road, Bandra West',          'Mumbai', 'Maharashtra',    '400050'),
(18, 'Sender',   'Divya Nair',      '9826011008', 'C-88 Rohini Sector 7',               'Delhi',  'Delhi',          '110085'),
(18, 'Receiver', 'Devendra Solanki','9826889911', '64 Rishi Nagar Extension',           'Ujjain', 'Madhya Pradesh', '456010'),
(19, 'Sender',   'Arjun Kulkarni',  '9826011009', '12 Shastri Nagar, Near Tower Chowk', 'Ujjain', 'Madhya Pradesh', '456001'),
(19, 'Receiver', 'Isha Bhatia',     '9811990022', 'E-14 Rajouri Garden',                'Delhi',  'Delhi',          '110027'),
(20, 'Sender',   'Meera Tiwari',    '9826011010', '44 Kolar Road, Chunabhatti',         'Bhopal', 'Madhya Pradesh', '462042'),
(20, 'Receiver', 'Sandeep Vyas',    '9826001133', '33 Nanakheda Bus Stand Road',        'Ujjain', 'Madhya Pradesh', '456010'),
(21, 'Sender',   'Aarav Sharma',    '9826011001', '104 Silver Arc, New Palasia',        'Indore', 'Madhya Pradesh', '452001'),
(21, 'Receiver', 'Omkar Industries','9820112255', 'Plot 9, MIDC Marol, Andheri East',   'Mumbai', 'Maharashtra',    '400093'),
(22, 'Sender',   'Ananya Joshi',    '9826011004', '702 Sea View Towers, Dadar West',    'Mumbai', 'Maharashtra',    '400028'),
(22, 'Receiver', 'Kritika Mishra',  '9826223366', '78 Shahpura Sector B',               'Bhopal', 'Madhya Pradesh', '462039'),
(23, 'Sender',   'Sneha Gupta',     '9826011006', '56 Scheme No. 54, Vijay Nagar',      'Indore', 'Madhya Pradesh', '452010'),
(23, 'Receiver', 'Vaibhav Trivedi', '9826334477', '41 Gopal Mandir Square',             'Ujjain', 'Madhya Pradesh', '456001'),
(24, 'Sender',   'Vikram Singh',    '9826011005', 'A-19 Lajpat Nagar Part 2',           'Delhi',  'Delhi',          '110024'),
(24, 'Receiver', 'CA Mohit Garg',   '9811445588', '309 Nehru Place Tower',              'Delhi',  'Delhi',          '110019'),
(25, 'Sender',   'Priya Verma',     '9826011002', '18 Madhav Nagar Main Road',          'Ujjain', 'Madhya Pradesh', '456010'),
(25, 'Receiver', 'Aditya Soni',     '9826556699', '112 Tilak Nagar Main Street',        'Indore', 'Madhya Pradesh', '452018'),
(26, 'Sender',   'Rohan Patel',     '9826011003', 'B-42 Arera Colony, E-4',             'Bhopal', 'Madhya Pradesh', '462016'),
(26, 'Receiver', 'Zoya Khan',       '9820667700', '604 Carter Road, Khar West',         'Mumbai', 'Maharashtra',    '400052'),
(27, 'Sender',   'Kabir Mehta',     '9826011007', '301 Link Road, Andheri West',        'Mumbai', 'Maharashtra',    '400053'),
(27, 'Receiver', 'Nandini Bhargav', '9826778811', '19 Geeta Bhawan Square',             'Indore', 'Madhya Pradesh', '452001'),
(28, 'Sender',   'Divya Nair',      '9826011008', 'C-88 Rohini Sector 7',               'Delhi',  'Delhi',          '110085'),
(28, 'Receiver', 'Sameer Kulkarni', '9820889922', '118 Shivaji Park, Dadar',            'Mumbai', 'Maharashtra',    '400028'),
(29, 'Sender',   'Arjun Kulkarni',  '9826011009', '12 Shastri Nagar, Near Tower Chowk', 'Ujjain', 'Madhya Pradesh', '456001'),
(29, 'Receiver', 'Ritika Sharma',   '9826990033', '25 BHEL Township, Piplani',          'Bhopal', 'Madhya Pradesh', '462022'),
(30, 'Sender',   'Meera Tiwari',    '9826011010', '44 Kolar Road, Chunabhatti',         'Bhopal', 'Madhya Pradesh', '462042'),
(30, 'Receiver', 'Coach Ravi Yadav','9811001144', '74 Dwarka Sector 12',                'Delhi',  'Delhi',          '110078'),
(31, 'Sender',   'Aarav Sharma',    '9826011001', '104 Silver Arc, New Palasia',        'Indore', 'Madhya Pradesh', '452001'),
(31, 'Receiver', 'Dr. Ashwin Seth', '9826112266', '802 Lake View Enclave',              'Bhopal', 'Madhya Pradesh', '462002'),
(32, 'Sender',   'Ananya Joshi',    '9826011004', '702 Sea View Towers, Dadar West',    'Mumbai', 'Maharashtra',    '400028'),
(32, 'Receiver', 'Prateek Arora',   '9811223377', '55 Pitampura Metro Enclave',         'Delhi',  'Delhi',          '110034');

-- ----------------------------------------------------------------------------
-- 9. PAYMENTS (32 Payment Records)
-- ----------------------------------------------------------------------------
INSERT INTO payments (shipment_id, payment_method, payment_status, amount, transaction_ref, paid_at, created_at)
SELECT
    s.shipment_id,
    CASE
        WHEN s.shipment_id % 3 = 1 THEN 'UPI'
        WHEN s.shipment_id % 3 = 2 THEN 'Cash'
        ELSE 'COD'
    END AS payment_method,
    CASE
        WHEN s.shipment_id IN (20, 25) THEN 'Refunded'
        WHEN (s.shipment_id % 3) IN (1, 2) THEN 'Paid'
        WHEN s.shipment_id IN (3, 6, 9) THEN 'Paid'
        ELSE 'Pending'
    END AS payment_status,
    s.shipping_charge,
    CONCAT('TXN2026', LPAD(s.shipment_id, 6, '0')),
    CASE
        WHEN s.shipment_id IN (20, 25) THEN s.booking_date
        WHEN (s.shipment_id % 3) IN (1, 2) THEN s.booking_date
        WHEN s.shipment_id IN (3, 6, 9) THEN DATE_ADD(s.booking_date, INTERVAL 49 HOUR)
        ELSE NULL
    END AS paid_at,
    s.booking_date
FROM shipments s;

-- ----------------------------------------------------------------------------
-- 10. PROGRESSION UPDATES (Drives trg_shipments_before_update & after_update)
-- Shipments 1-9 -> Delivered (9)
-- Shipments 10-13 -> Out for Delivery (4)
-- Shipments 14-16 -> Arrived at Destination (3)
-- Shipments 17-21 (excl 20) -> Wait: let's distribute cleanly!
--   1-9:   Delivered (9)
--   10-13: Out for Delivery (4)
--   14-16: Arrived at Destination (3)
--   17-19, 21, 22: In Transit (5)
--   20, 25: Cancelled (2)
--   23, 24: Delivery Failed (2)
--   26-28: Picked Up (3)
--   29-32: Booked (4)
-- Total = 9 + 4 + 3 + 5 + 2 + 2 + 3 + 4 = 32 shipments!
-- ----------------------------------------------------------------------------

-- Step 1: Picked Up (Shipments 1..19, 20, 21..28 -> all except 29..32)
UPDATE shipments s
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
SET s.current_status = 'Picked Up',
    s.status_location = CONCAT(ob.city, ' Pickup Point'),
    s.status_remarks = 'Parcel collected from sender and scanned at origin hub',
    s.status_updated_by = 1
WHERE s.shipment_id BETWEEN 1 AND 28;

-- Step 2: Cancelled from Picked Up (Shipments 20, 25)
UPDATE shipments s
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
SET s.current_status = 'Cancelled',
    s.status_location = ob.branch_name,
    s.status_remarks = 'Booking cancelled per customer request before linehaul dispatch',
    s.status_updated_by = 1
WHERE s.shipment_id IN (20, 25);

-- Step 3: In Transit (Shipments 1..19, 21..24)
UPDATE shipments s
INNER JOIN branches ob ON s.origin_branch_id = ob.branch_id
SET s.current_status = 'In Transit',
    s.status_location = CONCAT(ob.city, ' - Transit Linehaul Corridor'),
    s.status_remarks = 'Dispatched on inter-city linehaul carrier',
    s.status_updated_by = 1
WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24);

-- Step 4: Arrived at Destination (Shipments 1..16, 23, 24)
UPDATE shipments s
INNER JOIN branches db ON s.destination_branch_id = db.branch_id
SET s.current_status = 'Arrived at Destination',
    s.status_location = db.branch_name,
    s.status_remarks = CONCAT('Arrived at destination sorting hub in ', db.city),
    s.status_updated_by = 1
WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,23,24);

-- Step 5: Out for Delivery (Shipments 1..13, 23, 24)
UPDATE shipments s
INNER JOIN branches db ON s.destination_branch_id = db.branch_id
SET s.current_status = 'Out for Delivery',
    s.status_location = CONCAT(db.city, ' Local Delivery Route'),
    s.status_remarks = 'Assigned to destination delivery agent and out for delivery',
    s.status_updated_by = 12
WHERE s.shipment_id IN (1,2,3,4,5,6,7,8,9,10,11,12,13,23,24);

-- Step 6: Delivered (Shipments 1..9)
UPDATE shipments s
INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
SET s.current_status = 'Delivered',
    s.status_location = CONCAT(ra.city, ' - ', ra.pincode),
    s.status_remarks = CONCAT('Delivered safely to ', ra.contact_name),
    s.actual_delivery_date = DATE_ADD(s.booking_date, INTERVAL 49 HOUR),
    s.status_updated_by = 15
WHERE s.shipment_id BETWEEN 1 AND 9;

-- Step 7: Delivery Failed (Shipments 23, 24)
UPDATE shipments s
INNER JOIN shipment_addresses ra ON s.shipment_id = ra.shipment_id AND ra.address_type = 'Receiver'
SET s.current_status = 'Delivery Failed',
    s.status_location = CONCAT(ra.city, ' - ', ra.pincode),
    s.status_remarks = 'Recipient unavailable at premises; re-attempt scheduled',
    s.status_updated_by = 13
WHERE s.shipment_id IN (23, 24);

-- Normalize tracking_history timestamps relative to each shipment's booking_date
-- so timelines show realistic multi-day progression.
UPDATE tracking_history th
INNER JOIN shipments s ON th.shipment_id = s.shipment_id
SET th.event_time = CASE th.status
    WHEN 'Booked'                 THEN s.booking_date
    WHEN 'Picked Up'              THEN DATE_ADD(s.booking_date, INTERVAL 4 HOUR)
    WHEN 'Cancelled'              THEN DATE_ADD(s.booking_date, INTERVAL 6 HOUR)
    WHEN 'In Transit'             THEN DATE_ADD(s.booking_date, INTERVAL 18 HOUR)
    WHEN 'Arrived at Destination' THEN DATE_ADD(s.booking_date, INTERVAL 36 HOUR)
    WHEN 'Out for Delivery'       THEN DATE_ADD(s.booking_date, INTERVAL 44 HOUR)
    WHEN 'Delivered'              THEN DATE_ADD(s.booking_date, INTERVAL 49 HOUR)
    WHEN 'Delivery Failed'        THEN DATE_ADD(s.booking_date, INTERVAL 48 HOUR)
    ELSE th.event_time
END;

-- ----------------------------------------------------------------------------
-- 11. DELIVERY ASSIGNMENTS (Completed, Active, Failed assignments)
-- Agent IDs mapped by destination branch (1=Indore, 2=Ujjain, 3=Bhopal, 4=Mumbai, 5=Delhi)
-- ----------------------------------------------------------------------------
INSERT INTO delivery_assignments (
    shipment_id, agent_id, assigned_by, assignment_role, assignment_status,
    assigned_at, completed_at, notes
)
SELECT
    s.shipment_id,
    s.destination_branch_id AS agent_id,
    1 AS assigned_by,
    'Final Delivery' AS assignment_role,
    CASE
        WHEN s.current_status = 'Delivered'       THEN 'Completed'
        WHEN s.current_status = 'Delivery Failed' THEN 'Failed'
        ELSE 'Active'
    END AS assignment_status,
    DATE_ADD(s.booking_date, INTERVAL 38 HOUR) AS assigned_at,
    CASE
        WHEN s.current_status IN ('Delivered', 'Delivery Failed')
            THEN DATE_ADD(s.booking_date, INTERVAL 49 HOUR)
        ELSE NULL
    END AS completed_at,
    CASE
        WHEN s.current_status = 'Delivered'       THEN 'POD verified with recipient signature'
        WHEN s.current_status = 'Delivery Failed' THEN 'Door locked on first visit'
        ELSE 'Priority doorstep delivery assigned'
    END AS notes
FROM shipments s
WHERE s.current_status IN ('Delivered', 'Out for Delivery', 'Arrived at Destination', 'Delivery Failed');
