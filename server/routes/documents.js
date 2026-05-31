const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');
const { defaultLimiter } = require('../middleware/rateLimiter');
const { uploadDocument, getDocument, listDocuments, deleteDocument } = require('../controllers/documentController');

router.use(auth);
router.use(defaultLimiter);

router.post('/upload', upload.single('document'), uploadDocument);
router.get('/', listDocuments);
router.get('/:id', getDocument);
router.delete('/:id', deleteDocument);

module.exports = router;
