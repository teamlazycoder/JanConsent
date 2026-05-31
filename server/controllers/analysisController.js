const { pool } = require('../config/database');
const { analyzeDocument, askQuestion } = require('../services/aiService');
const { extractText } = require('../services/ocrService');
const { detectRedFlags, calculateRiskScore } = require('../utils/redFlagDetector');
const { getLenderReputation } = require('../services/reputationService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// Smart truncation for analysis
function smartTruncate(text, maxLength = 3000) {
  if (!text || typeof text !== 'string') return '';
  if (text.length <= maxLength) return text;
  
  // Take first 2000 chars (contains key terms)
  const firstPart = text.slice(0, 2000);
  
  // Take last 800 chars (contains important clauses)
  const lastPart = text.slice(-800);
  
  let result = firstPart + '\n\n[DOCUMENT END]\n' + lastPart;
  
  if (result.length > maxLength) {
    result = result.slice(0, maxLength);
  }
  
  logger.info(`Truncated: ${text.length} → ${result.length} chars (${Math.round((result.length/text.length)*100)}%)`);
  return result;
}

// Validate if document is a loan document
function isValidLoanDocument(text) {
  if (!text || typeof text !== 'string') {
    return { isValid: false, reason: 'No text content found' };
  }
  
  if (text.trim().length < 100) {
    return { 
      isValid: false, 
      reason: 'Document text is too short. Please upload a clear loan document.' 
    };
  }
  
  const loanKeywords = [
    'loan', 'lender', 'borrower', 'interest', 'emi', 'repayment', 'principal',
    'agreement', 'sanction', 'credit', 'finance', 'bank', 'nbfc', 'mortgage',
    'guarantor', 'collateral', 'tenure', 'disbursement', 'overdue', 'default',
    'processing fee', 'prepayment', 'foreclosure',
    'ऋण', 'कर्ज', 'ब्याज', 'किश्त', 'भुगतान', 'बैंक', 'समझौता', 'मूलधन',
    'कर्ज', 'व्याज', 'हप्ता', 'परतफेड', 'बँक', 'करार', 'मुद्दल'
  ];
  
  const lowerText = text.toLowerCase();
  let foundKeywords = 0;
  
  for (const keyword of loanKeywords) {
    if (lowerText.includes(keyword.toLowerCase())) {
      foundKeywords++;
    }
  }
  
  if (foundKeywords < 2) {
    return {
      isValid: false,
      reason: 'This does not appear to be a loan document. Please upload a valid Loan Agreement, Sanction Letter, or Bank Statement.'
    };
  }
  
  return { isValid: true, keywordCount: foundKeywords };
}

// Main analysis handler
async function analyzeDocumentHandler(req, res) {
  const { documentId, language = 'en' } = req.body;

  if (!documentId) {
    return res.status(400).json({ 
      success: false,
      error: 'documentId is required' 
    });
  }

  const startTime = Date.now();
  logger.info(`Starting analysis for document: ${documentId}`);

  try {
    // Fetch document
    const docResult = await pool.query('SELECT * FROM documents WHERE id = $1', [documentId]);
    const doc = docResult.rows[0];
    
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    // Extract text if needed
    let extractedText = doc.extracted_text;
    if (!extractedText || extractedText.trim().length < 50) {
      logger.info(`Extracting text from document ${documentId}`);
      
      const extracted = await extractText(doc.file_path, doc.mime_type, language);
      extractedText = extracted.text;

      if (!extractedText || extractedText.trim().length === 0) {
        return res.status(422).json({
          success: false,
          error: 'Could not extract text from document. Please upload a clearer image or PDF.'
        });
      }

      await pool.query(
        'UPDATE documents SET extracted_text = $1, updated_at = NOW() WHERE id = $2',
        [extractedText, documentId]
      );
    }

    logger.info(`Document text length: ${extractedText.length} chars`);

    // Validate document
    const validation = isValidLoanDocument(extractedText);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Document',
        message: validation.reason
      });
    }

    logger.info(`Valid loan document: ${validation.keywordCount} loan keywords found`);

    // Detect red flags
    const redFlags = detectRedFlags(extractedText);
    const { score: riskScore, label: riskLabel } = calculateRiskScore(redFlags);
    logger.info(`Red flags detected: ${redFlags.length}, Risk score: ${riskScore}`);

    // Identify lender
    let lenderInfo = null;
    const lenderPatterns = [
      /(?:lender|bank|nbfc|finance company)[:\s]+([A-Z][a-zA-Z\s&.]{2,50})/i,
      /([A-Z][a-zA-Z\s&.]{2,50})\s+(?:bank|finance|nbfc)/i,
    ];
    
    for (const pattern of lenderPatterns) {
      const match = extractedText.match(pattern);
      if (match) {
        const candidate = match[1].trim();
        if (candidate.length > 3 && candidate.length < 50) {
          try {
            lenderInfo = await getLenderReputation(candidate);
            if (lenderInfo) break;
          } catch (err) {
            logger.warn(`Lender reputation check failed: ${err.message}`);
          }
        }
      }
    }

    // Prepare text for AI (truncate if too large)
    let textForAI = extractedText;
    let wasTruncated = false;
    
    if (extractedText.length > 4000) {
      textForAI = smartTruncate(extractedText, 3000);
      wasTruncated = true;
    }

    // Run AI analysis with timeout protection
    logger.info(`Running AI analysis (${textForAI.length} chars)`);
    const aiStartTime = Date.now();
    
    // Create a timeout promise for the entire analysis
    const analysisTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Analysis timeout after 30 seconds')), 30000);
    });
    
    let aiResult;
    try {
      aiResult = await Promise.race([
        analyzeDocument({
          text: textForAI,
          language,
          redFlags: redFlags.slice(0, 5)
        }),
        analysisTimeout
      ]);
    } catch (timeoutError) {
      logger.error('Analysis timeout:', timeoutError.message);
      return res.status(504).json({
        success: false,
        error: 'Analysis timeout',
        message: 'The analysis is taking longer than expected. Please try again.'
      });
    }
    
    logger.info(`AI analysis completed in ${Date.now() - aiStartTime}ms`);

    // Save to database
    const analysisId = uuidv4();
    await pool.query(
      `INSERT INTO analyses 
        (id, document_id, language, red_flags, risk_score, risk_label, ai_analysis, lender_info, created_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8::jsonb, NOW())`,
      [
        analysisId,
        documentId,
        language,
        JSON.stringify(redFlags.slice(0, 10)),
        riskScore,
        riskLabel,
        aiResult.analysis,
        JSON.stringify(lenderInfo),
      ]
    );

    // Audit trail
    await pool.query(
      `INSERT INTO audit_trails (id, action, document_id, user_id, metadata, created_at)
       VALUES ($1, 'document_analyzed', $2, $3, $4::jsonb, NOW())`,
      [
        uuidv4(), 
        documentId, 
        req.user?.id || 'guest', 
        JSON.stringify({
          language,
          riskScore,
          riskLabel,
          flagCount: redFlags.length,
          processingTime: Date.now() - startTime,
          wasTruncated
        })
      ]
    );

    const totalTime = Date.now() - startTime;
    logger.info(`✅ Analysis completed in ${totalTime}ms`);

    res.json({
      success: true,
      analysisId,
      documentId,
      language,
      redFlags: redFlags.slice(0, 10),
      riskScore,
      riskLabel,
      aiAnalysis: aiResult.analysis,
      lenderInfo,
      processingTimeMs: totalTime
    });

  } catch (err) {
    logger.error('Analysis failed:', err);
    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      message: err.message || 'An unexpected error occurred'
    });
  }
}

// Q&A handler
async function askDocumentQuestion(req, res) {
  const { documentId, question, language = 'en', history = [] } = req.body;

  if (!documentId) {
    return res.status(400).json({ success: false, error: 'documentId is required' });
  }
  
  if (!question || question.trim().length < 2) {
    return res.status(400).json({ 
      success: false, 
      error: 'Question is too short. Please ask a meaningful question.' 
    });
  }

  const startTime = Date.now();

  try {
    const docResult = await pool.query('SELECT extracted_text FROM documents WHERE id = $1', [documentId]);
    const doc = docResult.rows[0];
    
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }
    
    if (!doc.extracted_text) {
      return res.status(422).json({
        success: false,
        error: 'Document not processed',
        message: 'Please upload and analyze the document first.'
      });
    }

    // Extract relevant text for the question
    let relevantText = doc.extracted_text;
    const questionLower = question.toLowerCase();
    
    // Simple keyword matching for relevance
    const keywords = ['amount', 'interest', 'emi', 'tenure', 'fee', 'charge', 'default', 'penalty', 'rights'];
    let hasKeyword = false;
    for (const kw of keywords) {
      if (questionLower.includes(kw)) {
        hasKeyword = true;
        break;
      }
    }
    
    if (hasKeyword && doc.extracted_text.length > 2000) {
      // Take first 2000 chars for relevant questions
      relevantText = doc.extracted_text.slice(0, 2000);
    } else if (doc.extracted_text.length > 1500) {
      // Take first 1500 chars for general questions
      relevantText = doc.extracted_text.slice(0, 1500);
    }
    
    logger.info(`Q&A using ${relevantText.length} chars (original: ${doc.extracted_text.length})`);

    // Get answer with timeout
    const answerTimeout = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Q&A timeout after 15 seconds')), 15000);
    });
    
    let result;
    try {
      result = await Promise.race([
        askQuestion({
          question: question.trim(),
          documentText: relevantText,
          language,
          history: history ? history.slice(-5) : []
        }),
        answerTimeout
      ]);
    } catch (timeoutError) {
      return res.status(504).json({
        success: false,
        error: 'Q&A timeout',
        message: 'The question is taking too long. Please try asking something more specific.'
      });
    }

    // Audit trail
    await pool.query(
      `INSERT INTO audit_trails (id, action, document_id, user_id, metadata, created_at)
       VALUES ($1, 'question_asked', $2, $3, $4::jsonb, NOW())`,
      [
        uuidv4(),
        documentId,
        req.user?.id || 'guest',
        JSON.stringify({
          language,
          questionLength: question.length,
          processingTime: Date.now() - startTime
        })
      ]
    );

    res.json({
      success: true,
      answer: result.answer,
      processingTimeMs: Date.now() - startTime
    });

  } catch (err) {
    logger.error('Q&A failed:', err);
    res.status(500).json({
      success: false,
      error: 'Q&A failed',
      message: err.message || 'Could not get answer. Please try again.'
    });
  }
}

// Get analysis by ID
async function getAnalysis(req, res) {
  try {
    const result = await pool.query('SELECT * FROM analyses WHERE id = $1', [req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, error: 'Analysis not found' });
    }

    const row = result.rows[0];
    
    const parseJSON = (val) => {
      if (!val) return null;
      if (typeof val === 'object') return val;
      try { return JSON.parse(val); } catch { return val; }
    };

    res.json({
      success: true,
      analysisId: row.id,
      documentId: row.document_id,
      language: row.language,
      redFlags: parseJSON(row.red_flags) || [],
      riskScore: row.risk_score || 0,
      riskLabel: row.risk_label || 'Unknown',
      aiAnalysis: row.ai_analysis || '',
      lenderInfo: parseJSON(row.lender_info),
      createdAt: row.created_at
    });
  } catch (err) {
    logger.error('getAnalysis failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
}

// Get analysis by document ID
async function getAnalysisByDocument(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM analyses 
       WHERE document_id = $1 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [req.params.documentId]
    );
    
    if (!result.rows[0]) {
      return res.status(404).json({ success: false, error: 'No analysis found for this document' });
    }

    const row = result.rows[0];
    
    const parseJSON = (val) => {
      if (!val) return null;
      if (typeof val === 'object') return val;
      try { return JSON.parse(val); } catch { return val; }
    };

    res.json({
      success: true,
      analysisId: row.id,
      documentId: row.document_id,
      language: row.language,
      redFlags: parseJSON(row.red_flags) || [],
      riskScore: row.risk_score || 0,
      riskLabel: row.risk_label || 'Unknown',
      aiAnalysis: row.ai_analysis || '',
      lenderInfo: parseJSON(row.lender_info),
      createdAt: row.created_at
    });
  } catch (err) {
    logger.error('getAnalysisByDocument failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  analyzeDocumentHandler,
  askDocumentQuestion,
  getAnalysis,
  getAnalysisByDocument
};