const express = require('express');
const router = express.Router();
const { listLenders, getLender } = require('../controllers/lenderController');

router.get('/', listLenders);
router.get('/:name', getLender);

module.exports = router;
