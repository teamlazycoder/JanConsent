/**
 * Document model — schema reference and query helpers.
 * Actual table is created by migration 001_create_documents.sql
 */

const { pool } = require('../config/database');

const Document = {
  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM documents WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async findAll({ limit = 10, offset = 0, userId } = {}) {
    const query = userId
      ? 'SELECT * FROM documents WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3'
      : 'SELECT * FROM documents ORDER BY created_at DESC LIMIT $1 OFFSET $2';
    const params = userId ? [userId, limit, offset] : [limit, offset];
    const { rows } = await pool.query(query, params);
    return rows;
  },

  async updateExtractedText(id, text) {
    await pool.query(
      'UPDATE documents SET extracted_text = $1, updated_at = NOW() WHERE id = $2',
      [text, id]
    );
  },

  async delete(id) {
    const { rows } = await pool.query('DELETE FROM documents WHERE id = $1 RETURNING *', [id]);
    return rows[0] || null;
  },
};

module.exports = Document;
