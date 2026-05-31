const Tesseract = require('tesseract.js');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const logger = require('../utils/logger');

/**
 * Extract text from a PDF file
 */
async function extractFromPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return {
    text: data.text,
    pages: data.numpages,
    method: 'pdf-parse',
  };
}

/**
 * Extract text from an image using Tesseract OCR
 * Supports English, Hindi, Marathi (Devanagari), Tamil
 */
async function extractFromImage(filePath, language = 'eng') {
  const langMap = {
    en: 'eng',
    hi: 'hin',
    mr: 'mar',
    ta: 'tam',
  };
  const tessLang = langMap[language] || 'eng';

  logger.info(`Running OCR on ${filePath} with language: ${tessLang}`);

  const result = await Tesseract.recognize(filePath, tessLang, {
    logger: m => {
      if (m.status === 'recognizing text') {
        logger.debug(`OCR progress: ${Math.round(m.progress * 100)}%`);
      }
    },
  });

  return {
    text: result.data.text,
    confidence: result.data.confidence,
    method: 'tesseract-ocr',
  };
}

/**
 * Smart extract — auto-detects file type
 */
async function extractText(filePath, mimeType, language = 'en') {
  try {
    if (mimeType === 'application/pdf') {
      const result = await extractFromPDF(filePath);
      // If PDF has very little text (scanned), try OCR
      if (result.text.trim().length < 100) {
        logger.info('PDF appears scanned, falling back to OCR');
        return await extractFromImage(filePath, language);
      }
      return result;
    }

    if (mimeType.startsWith('image/')) {
      return await extractFromImage(filePath, language);
    }

    throw new Error(`Unsupported file type: ${mimeType}`);
  } catch (err) {
    logger.error('Text extraction failed:', err.message);
    throw err;
  }
}

module.exports = { extractText, extractFromPDF, extractFromImage };
