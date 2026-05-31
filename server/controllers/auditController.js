const { pool } = require('../config/database');

async function getAuditLog(req, res) {
  const { documentId, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const query = documentId
      ? 'SELECT * FROM audit_trails WHERE document_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3'
      : 'SELECT * FROM audit_trails ORDER BY created_at DESC LIMIT $1 OFFSET $2';
    const params = documentId ? [documentId, limit, offset] : [limit, offset];
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getAuditLog };
