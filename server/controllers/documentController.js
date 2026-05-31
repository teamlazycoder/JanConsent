const { pool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const logger = require('../utils/logger');
const { extractText } = require('../services/ocrService');

// Validation function for loan documents
async function isValidLoanDocument(filePath, mimeType) {
  try {
    // Extract text from the uploaded file
    const extracted = await extractText(filePath, mimeType, 'en');
    const text = extracted.text;
    
    if (!text || text.trim().length < 100) {
      return { 
        isValid: false, 
        reason: 'Document text is too short or unreadable. Please upload a clear loan document.',
        confidence: 'low'
      };
    }
    
    // Check for random/gibberish content
    const randomPatterns = [
      /<[^>]*>/, // HTML tags
      /function\s*\(/, // JavaScript
      /def\s+\w+\s*\(/, // Python
      /#include\s*</, // C/C++
      /```[\s\S]*```/, // Code blocks
      /console\.log/, // Console statements
      /System\.out\.println/, // Java
      /^test$/i, // Just "test"
    ];
    
    for (const pattern of randomPatterns) {
      if (pattern.test(text)) {
        return {
          isValid: false,
          reason: 'This appears to be code or random content, not a loan document.',
          confidence: 'low'
        };
      }
    }
    
    // Loan-related keywords in multiple languages
    const loanKeywords = [
      // English
      'loan', 'lender', 'borrower', 'interest', 'emi', 'repayment', 'principal', 
      'agreement', 'sanction', 'credit', 'finance', 'bank', 'nbfc', 'mortgage',
      'guarantor', 'collateral', 'tenure', 'disbursement', 'overdue', 'default',
      'monthly installment', 'annual percentage rate', 'apr', 'processing fee',
      'late payment', 'prepayment', 'foreclosure', 'statement of account',
      
      // Hindi
      'ऋण', 'कर्ज', 'ब्याज', 'किश्त', 'भुगतान', 'बैंक', 'समझौता', 'मूलधन',
      'गारंटर', 'गिरवी', 'अवधि', 'डिफॉल्ट', 'बकाया', 'स्वीकृति', 'पुनर्भुगतान',
      
      // Marathi
      'कर्ज', 'व्याज', 'हप्ता', 'परतफेड', 'बँक', 'करार', 'मुद्दल',
      'हमीदार', 'तारण', 'मुदत', 'बकाया', 'चुकता', 'मान्यता',
      
      // Common financial terms
      'emi', 'npa', 'roi', 'apr', 'kfs', 'key fact statement',
      'sanction letter', 'loan agreement', 'term sheet', 'disbursement'
    ];
    
    const lowerText = text.toLowerCase();
    let foundKeywords = [];
    
    for (const keyword of loanKeywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        foundKeywords.push(keyword);
      }
    }
    
    // Require at least 3 loan-related keywords
    if (foundKeywords.length < 3) {
      return {
        isValid: false,
        reason: 'This does not appear to be a loan document. Please upload a valid loan agreement, sanction letter, bank statement, or EMI schedule.',
        confidence: 'low',
        foundKeywords: foundKeywords.length
      };
    }
    
    // Check if there's meaningful content (at least 50 words)
    const wordCount = text.split(/\s+/).length;
    if (wordCount < 50) {
      return {
        isValid: false,
        reason: 'Document has very little text content. Please upload a clear, readable loan document.',
        confidence: 'low',
        wordCount: wordCount
      };
    }
    
    return {
      isValid: true,
      confidence: 'high',
      keywordCount: foundKeywords.length,
      wordCount: wordCount,
      textLength: text.length,
      foundKeywords: foundKeywords.slice(0, 5)
    };
    
  } catch (error) {
    logger.error('Document validation error:', error);
    return {
      isValid: false,
      reason: 'Could not read document content. Please upload a clear image or PDF.',
      confidence: 'low'
    };
  }
}

/**
 * POST /api/documents/upload
 * Upload document with validation
 */
async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ 
      error: 'No file uploaded',
      message: 'Please select a file to upload.'
    });
  }

  const documentId = uuidv4();
  const { originalname, mimetype, path: filePath, size } = req.file;

  // Allowed file types
  const allowedMimeTypes = [
    'application/pdf',
    'image/jpeg', 'image/jpg', 'image/png', 'image/heic',
    'text/plain'
  ];
  
  if (!allowedMimeTypes.includes(mimetype)) {
    // Delete the uploaded file
    fs.unlink(filePath, () => {});
    return res.status(400).json({
      error: 'Invalid file type',
      message: 'Please upload PDF, image (JPG, PNG), or text file only.',
      allowedTypes: allowedMimeTypes
    });
  }

  // Validate file size (max 20MB)
  const maxSize = 20 * 1024 * 1024; // 20MB
  if (size > maxSize) {
    fs.unlink(filePath, () => {});
    return res.status(400).json({
      error: 'File too large',
      message: 'Maximum file size is 20MB. Please upload a smaller file.'
    });
  }

  try {
    // Validate document content before saving to database
    logger.info(`Validating document: ${originalname}`);
    const validation = await isValidLoanDocument(filePath, mimetype);
    
    if (!validation.isValid) {
      // Delete the uploaded file
      fs.unlink(filePath, () => {});
      
      logger.warn(`Invalid document rejected: ${originalname} - ${validation.reason}`);
      
      return res.status(400).json({
        success: false,
        error: 'Invalid Document',
        message: validation.reason,
        suggestion: 'Please upload a valid loan document such as:\n• Loan Agreement\n• Sanction Letter\n• Bank Statement\n• EMI Schedule\n• Loan Confirmation Letter\n• Key Fact Statement (KFS)',
        documentType: 'invalid'
      });
    }
    
    logger.info(`Document validation passed: ${validation.keywordCount} loan keywords found`);

    // Extract text immediately for validation (store for later use)
    let extractedText = null;
    try {
      const extracted = await extractText(filePath, mimetype, 'en');
      extractedText = extracted.text;
    } catch (err) {
      logger.warn(`Could not extract text during upload: ${err.message}`);
      // Continue even if extraction fails - will retry during analysis
    }

    // Save to database with validation results
    await pool.query(
      `INSERT INTO documents 
        (id, original_name, file_path, mime_type, file_size, user_id, extracted_text, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [documentId, originalname, filePath, mimetype, size, req.user?.id || 'guest', extractedText]
    );

    // Audit log with validation info
    await pool.query(
      `INSERT INTO audit_trails (id, action, document_id, user_id, metadata, created_at)
       VALUES ($1, 'document_uploaded', $2, $3, $4, NOW())`,
      [uuidv4(), documentId, req.user?.id || 'guest', JSON.stringify({ 
        originalname, 
        size,
        validated: true,
        keywordCount: validation.keywordCount,
        wordCount: validation.wordCount
      })]
    );

    res.status(201).json({
      success: true,
      documentId,
      originalName: originalname,
      mimeType: mimetype,
      size,
      validation: {
        isValid: true,
        keywordCount: validation.keywordCount,
        wordCount: validation.wordCount
      },
      message: 'Document uploaded and validated successfully. Call /api/analysis/analyze to process it.',
    });
    
  } catch (err) {
    // Clean up file on DB error
    fs.unlink(filePath, () => {});
    logger.error('Document upload DB error:', err.message);
    res.status(500).json({ 
      error: 'Upload failed', 
      message: err.message 
    });
  }
}

/**
 * GET /api/documents/:id
 * Get document details
 */
async function getDocument(req, res) {
  try {
    const result = await pool.query('SELECT * FROM documents WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Document not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * GET /api/documents
 * List all documents
 */
async function listDocuments(req, res) {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  try {
    const result = await pool.query(
      'SELECT id, original_name, mime_type, file_size, created_at FROM documents ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    res.json({
      success: true,
      documents: result.rows,
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.rowCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * DELETE /api/documents/:id
 * Delete document
 */
async function deleteDocument(req, res) {
  try {
    const result = await pool.query('DELETE FROM documents WHERE id = $1 RETURNING file_path', [req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Document not found' });
    }
    // Delete physical file
    fs.unlink(result.rows[0].file_path, (err) => {
      if (err) logger.warn(`Could not delete file: ${err.message}`);
    });
    res.json({ 
      success: true,
      message: 'Document deleted successfully' 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * POST /api/documents/validate
 * Validate document without saving (optional endpoint)
 */
async function validateDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const { mimetype, path: filePath } = req.file;
  
  try {
    const validation = await isValidLoanDocument(filePath, mimetype);
    
    // Clean up the temporary file
    fs.unlink(filePath, () => {});
    
    res.json({
      success: true,
      isValid: validation.isValid,
      message: validation.isValid ? 'Document appears to be a valid loan document.' : validation.reason,
      details: validation.isValid ? {
        keywordCount: validation.keywordCount,
        wordCount: validation.wordCount,
        textLength: validation.textLength
      } : {
        reason: validation.reason,
        suggestion: 'Please upload a valid loan agreement or bank statement.'
      }
    });
  } catch (err) {
    fs.unlink(filePath, () => {});
    res.status(500).json({ error: err.message });
  }
}

module.exports = { 
  uploadDocument, 
  getDocument, 
  listDocuments, 
  deleteDocument,
  validateDocument
};