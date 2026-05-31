const { pool } = require('../config/database');
const { v4: uuidv4 } = require('uuid'); // require at module level, not inside function

const AuditTrail = {
  async log({ action, documentId = null, userId = 'guest', metadata = {}, ipAddress = null } = {}) {
    try {
      await pool.query(
        `INSERT INTO audit_trails (id, action, document_id, user_id, metadata, ip_address, created_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, NOW())`,
        [uuidv4(), action, documentId, userId, JSON.stringify(metadata), ipAddress]
      );
    } catch (err) {
      // Audit failures should never crash the main request
      const logger = require('../utils/logger');
      logger.error('AuditTrail.log failed:', err.message);
    }
  },

  async findByDocumentId(documentId, { limit = 20, offset = 0 } = {}) {
    const { rows } = await pool.query(
      'SELECT * FROM audit_trails WHERE document_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
      [documentId, limit, offset]
    );
    return rows;
  },

  async findAll({ limit = 20, offset = 0 } = {}) {
    const { rows } = await pool.query(
      'SELECT * FROM audit_trails ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    return rows;
  },
};

module.exports = AuditTrail;
