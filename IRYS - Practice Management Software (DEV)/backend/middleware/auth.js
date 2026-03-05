const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'irys-dev-secret';

// Normal user auth: JWT contains { userId, calendarId }
async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type === 'superadmin') {
      return res.status(403).json({ error: 'Use super admin portal for this account' });
    }
    const { userId, calendarId } = decoded;
    if (!userId || !calendarId) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.telephone, u.active, cu.role, cu.calendar_id
       FROM users u
       JOIN calendar_users cu ON cu.user_id = u.id AND cu.calendar_id = $2
       WHERE u.id = $1 AND u.active = TRUE`,
      [userId, calendarId]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'User not found or access denied' });
    }
    req.user = rows[0];
    req.user.admin = req.user.role === 'admin';
    req.user.canEdit = ['editor', 'admin'].includes(req.user.role);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Super admin auth
async function superAdminAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'superadmin' || !decoded.superAdminId) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    const { rows } = await pool.query(
      'SELECT id, username FROM super_admins WHERE id = $1',
      [decoded.superAdminId]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    req.superAdmin = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function adminMiddleware(req, res, next) {
  if (!req.user?.admin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

function canEditMiddleware(req, res, next) {
  if (!req.user?.canEdit) {
    return res.status(403).json({ error: 'Edit access required' });
  }
  next();
}

module.exports = { authMiddleware, adminMiddleware, canEditMiddleware, superAdminAuthMiddleware };
