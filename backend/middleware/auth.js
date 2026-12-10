const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const JWT_SECRET = process.env.JWT_SECRET || (isProd ? null : 'courierflow_dev_secret_change_in_prod');

function getJwtSecret() {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable must be configured in production.');
  }
  return JWT_SECRET;
}

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    const [rows] = await pool.query(
      'SELECT user_id, full_name, email, phone, role, is_active FROM users WHERE user_id = ? LIMIT 1',
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    if (!rows[0].is_active) {
      return res.status(403).json({ message: 'Account is deactivated. Contact administrator.' });
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize, getJwtSecret };
