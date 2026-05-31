const { pool } = require('../config/database');

const Analysis = {
  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM analyses WHERE id = $1', [id]);
    if (!rows[0]) return null;
    const row = rows[0];
    if (typeof row.red_flags === 'string') row.red_flags = JSON.parse(row.red_flags);
    if (typeof row.lender_info === 'string') row.lender_info = JSON.parse(row.lender_info);
    return row;
  },

  async findByDocumentId(documentId) {
    const { rows } = await pool.query(
      'SELECT * FROM analyses WHERE document_id = $1 ORDER BY created_at DESC LIMIT 1',
      [documentId]
    );
    return rows[0] || null;
  },
};

module.exports = Analysis;
