const { getAllLenders, getLenderReputation } = require('../services/reputationService');

async function listLenders(req, res) {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const lenders = await getAllLenders({ page: parseInt(page), limit: parseInt(limit), search });
    res.json(lenders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getLender(req, res) {
  try {
    const lender = await getLenderReputation(req.params.name);
    if (!lender) return res.status(404).json({ error: 'Lender not found' });
    res.json(lender);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listLenders, getLender };
