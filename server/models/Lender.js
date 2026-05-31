const { pool } = require('../config/database');

const Lender = {
  async findByName(name) {
    const { rows } = await pool.query(
      `SELECT * FROM lenders WHERE name ILIKE $1 LIMIT 1`,
      [`%${name}%`]
    );
    return rows[0] || null;
  },

  async findAll({ limit = 20, offset = 0, search = '' } = {}) {
    const query = search
      ? `SELECT * FROM lenders WHERE name ILIKE $1 ORDER BY reputation_score DESC LIMIT $2 OFFSET $3`
      : `SELECT * FROM lenders ORDER BY reputation_score DESC LIMIT $1 OFFSET $2`;
    const params = search ? [`%${search}%`, limit, offset] : [limit, offset];
    const { rows } = await pool.query(query, params);
    return rows;
  },
};

module.exports = Lender;
