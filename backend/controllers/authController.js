const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');

function isValidIndianPincode(pin) {
  return /^[1-9][0-9]{5}$/.test(String(pin || '').trim());
}

function isValidPhone(phone) {
  return /^[6-9][0-9]{9}$/.test(String(phone || '').trim());
}

async function fetchFullUserProfile(userId) {
  const [users] = await pool.query(
    'SELECT user_id, full_name, email, phone, role, is_active, created_at FROM users WHERE user_id = ? LIMIT 1',
    [userId]
  );
  if (users.length === 0) return null;
  const user = users[0];

  if (user.role === 'customer') {
    const [custs] = await pool.query(
      'SELECT customer_id, address, city, state, pincode FROM customers WHERE user_id = ? LIMIT 1',
      [userId]
    );
    if (custs.length > 0) {
      user.customer = custs[0];
    }
  } else if (user.role === 'agent') {
    const [agents] = await pool.query(
      `SELECT ag.agent_id, ag.branch_id, ag.employee_code, ag.vehicle_number,
              ag.vehicle_type, ag.availability_status, ag.joined_date,
              b.branch_name, b.city AS branch_city, b.branch_code
       FROM delivery_agents ag
       INNER JOIN branches b ON ag.branch_id = b.branch_id
       WHERE ag.user_id = ? LIMIT 1`,
      [userId]
    );
    if (agents.length > 0) {
      user.agent = agents[0];
    }
  }

  return user;
}

const register = async (req, res) => {
  const { full_name, email, phone, password, address, city, state, pincode } = req.body;

  if (!full_name || !email || !phone || !password || !address || !city || !state || !pincode) {
    return res.status(400).json({ message: 'All registration fields are required.' });
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  if (!isValidIndianPincode(pincode)) {
    return res.status(400).json({ message: 'Please enter a valid 6-digit Indian PIN code.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT user_id FROM users WHERE email = ? OR phone = ? LIMIT 1',
      [email.trim().toLowerCase(), phone.trim()]
    );
    if (existing.length > 0) {
      await connection.rollback();
      return res.status(409).json({ message: 'An account with this email or phone number already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [userResult] = await connection.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'customer', TRUE)`,
      [full_name.trim(), email.trim().toLowerCase(), phone.trim(), passwordHash]
    );

    const userId = userResult.insertId;

    await connection.query(
      `INSERT INTO customers (user_id, address, city, state, pincode)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, address.trim(), city.trim(), state.trim(), pincode.trim()]
    );

    await connection.commit();

    const profile = await fetchFullUserProfile(userId);
    const token = jwt.sign({ userId: profile.user_id, role: profile.role }, getJwtSecret(), {
      expiresIn: '7d',
    });

    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: profile,
    });
  } catch (error) {
    await connection.rollback();
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Failed to register customer account.' });
  } finally {
    connection.release();
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT user_id, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const userRow = rows[0];
    if (!userRow.is_active) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const profile = await fetchFullUserProfile(userRow.user_id);
    const token = jwt.sign({ userId: profile.user_id, role: profile.role }, getJwtSecret(), {
      expiresIn: '7d',
    });

    return res.json({
      message: 'Login successful.',
      token,
      user: profile,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Login failed due to server error.' });
  }
};

const getMe = async (req, res) => {
  try {
    const profile = await fetchFullUserProfile(req.user.user_id);
    if (!profile) {
      return res.status(404).json({ message: 'User profile not found.' });
    }
    return res.json({ user: profile });
  } catch (error) {
    console.error('GetMe error:', error);
    return res.status(500).json({ message: 'Failed to fetch user profile.' });
  }
};

const updateProfile = async (req, res) => {
  const { full_name, phone, address, city, state, pincode } = req.body;

  if (!full_name || !phone) {
    return res.status(400).json({ message: 'Full name and phone number are required.' });
  }
  if (!isValidPhone(phone)) {
    return res.status(400).json({ message: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  if (req.user.role === 'customer' && (!address || !city || !state || !isValidIndianPincode(pincode))) {
    return res.status(400).json({ message: 'Valid address, city, state, and 6-digit PIN code are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [dupPhone] = await connection.query(
      'SELECT user_id FROM users WHERE phone = ? AND user_id <> ? LIMIT 1',
      [phone.trim(), req.user.user_id]
    );
    if (dupPhone.length > 0) {
      await connection.rollback();
      return res.status(409).json({ message: 'Phone number is already registered to another user.' });
    }

    await connection.query(
      'UPDATE users SET full_name = ?, phone = ? WHERE user_id = ?',
      [full_name.trim(), phone.trim(), req.user.user_id]
    );

    if (req.user.role === 'customer') {
      await connection.query(
        'UPDATE customers SET address = ?, city = ?, state = ?, pincode = ? WHERE user_id = ?',
        [address.trim(), city.trim(), state.trim(), pincode.trim(), req.user.user_id]
      );
    }

    await connection.commit();
    const profile = await fetchFullUserProfile(req.user.user_id);
    return res.json({ message: 'Profile updated successfully.', user: profile });
  } catch (error) {
    await connection.rollback();
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Failed to update profile.' });
  } finally {
    connection.release();
  }
};

const changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password || String(new_password).length < 6) {
    return res.status(400).json({ message: 'Current password and a new password (min 6 chars) are required.' });
  }
  try {
    const [rows] = await pool.query(
      'SELECT password_hash FROM users WHERE user_id = ? LIMIT 1',
      [req.user.user_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    const isMatch = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }
    const nextHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [nextHash, req.user.user_id]);
    return res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ message: 'Failed to update password.' });
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
