const { pool } = require('../config/database');
const logger = require('../utils/logger');

async function getLenderReputation(lenderName) {
  try {
    const result = await pool.query(
      `SELECT * FROM lenders WHERE LOWER(name) ILIKE LOWER($1) LIMIT 1`,
      [`%${lenderName}%`]
    );
    return result.rows[0] || null;
  } catch (err) {
    logger.error('Lender lookup failed:', err.message);
    return null;
  }
}

async function getAllLenders({ page = 1, limit = 20, search = '' } = {}) {
  const offset = (page - 1) * limit;
  const query = search
    ? `SELECT * FROM lenders WHERE name ILIKE $1 ORDER BY reputation_score DESC LIMIT $2 OFFSET $3`
    : `SELECT * FROM lenders ORDER BY reputation_score DESC LIMIT $1 OFFSET $2`;
  const params = search ? [`%${search}%`, limit, offset] : [limit, offset];
  const result = await pool.query(query, params);
  return result.rows;
}

module.exports = { getLenderReputation, getAllLenders };
