const db = require('../config/database');

const auditLog = async (userId, action, objectType, objectId, oldValues = null, newValues = null, req = null) => {
  try {
    const ipAddress = req?.ip || req?.connection?.remoteAddress || 'unknown';
    const userAgent = req?.headers['user-agent'] || 'unknown';

    await db.query(
      `INSERT INTO audit_logs (user_id, action, object_type, object_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [userId, action, objectType, objectId, JSON.stringify(oldValues), JSON.stringify(newValues), ipAddress, userAgent]
    );
  } catch (error) {
    console.error('Error writing audit log:', error);
  }
};

module.exports = { auditLog };
