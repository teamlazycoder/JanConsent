const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getAuditLog } = require('../controllers/auditController');

router.use(auth);
router.get('/', getAuditLog);

module.exports = router;
