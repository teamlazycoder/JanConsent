const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { analysisLimiter } = require('../middleware/rateLimiter');
const {
  analyzeDocumentHandler,
  askDocumentQuestion,
  getAnalysis,
  getAnalysisByDocument,
} = require('../controllers/analysisController');

router.use(auth);

// NOTE: specific routes before param routes
router.post('/analyze', analysisLimiter, analyzeDocumentHandler);
router.post('/ask', analysisLimiter, askDocumentQuestion);
router.get('/by-document/:documentId', getAnalysisByDocument); // must be before /:id
router.get('/:id', getAnalysis);

module.exports = router;
