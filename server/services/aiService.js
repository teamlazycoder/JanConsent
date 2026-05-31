const axios = require('axios');
const logger = require('../utils/logger');

const OPENROUTER_BASE_URL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free';

const client = axios.create({
  baseURL: OPENROUTER_BASE_URL,
  headers: {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'https://jan-consent.app',
    'X-Title': 'Jan Consent — Loan Document Analyzer',
  },
  timeout: 30000, // 30 second timeout
});

// Store conversation histories
const conversationStore = new Map();

// Clean up old conversations every hour
setInterval(() => {
  const now = Date.now();
  for (const [sessionId, data] of conversationStore.entries()) {
    if (now - data.lastAccessed > 3600000) {
      conversationStore.delete(sessionId);
    }
  }
}, 3600000);

// Detect language from text
function detectLanguage(text) {
  if (!text) return 'en';
  
  const marathiWords = ['आहे', 'मी', 'तुम्ही', 'काय', 'होय', 'नाही', 'मराठी', 'कर्ज', 'व्याज'];
  const hindiWords = ['है', 'मैं', 'तुम', 'क्या', 'हाँ', 'नहीं', 'हिंदी', 'कर्ज', 'ब्याज'];
  
  const lowerText = text.toLowerCase();
  
  for (const word of marathiWords) {
    if (lowerText.includes(word)) return 'mr';
  }
  for (const word of hindiWords) {
    if (lowerText.includes(word)) return 'hi';
  }
  return 'en';
}

// Get language name from code
function getLanguageName(langCode) {
  const langMap = { 
    en: 'English', 
    hi: 'Hindi', 
    mr: 'Marathi', 
    ta: 'Tamil' 
  };
  return langMap[langCode] || 'English';
}

// Clean markdown from text
function cleanMarkdown(text) {
  if (!text) return text;
  let cleaned = text;
  cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, '$1');
  cleaned = cleaned.replace(/__(.*?)__/g, '$1');
  cleaned = cleaned.replace(/\*(.*?)\*/g, '$1');
  cleaned = cleaned.replace(/```[\s\S]*?```/g, '');
  cleaned = cleaned.replace(/`(.*?)`/g, '$1');
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, '');
  return cleaned.trim();
}

// Extract key information from large documents
function extractKeyInformation(text) {
  if (!text || text.length === 0) return '';
  
  // Take first 1500 characters (contains loan terms, amounts, rates)
  const firstPart = text.slice(0, 1500);
  
  // Take last 500 characters (contains signatures, important clauses)
  const lastPart = text.slice(-500);
  
  // Extract specific key terms using regex
  const keyTerms = [];
  
  const patterns = {
    amount: /(?:loan amount|principal|sanctioned amount|loan sanctioned)[:\s]*([0-9,]+(?:\s*[Cc]rore)?(?:\s*[Ll]akh)?)/i,
    rate: /(?:interest rate|rate of interest|roi|annual percentage rate|apr)[:\s]*([0-9.]+%?)/i,
    tenure: /(?:tenure|term|duration|period|repayment period)[:\s]*([0-9]+ (?:months|years|month|year))/i,
    emi: /(?:emi|equated monthly installment|monthly payment)[:\s]*([0-9,]+)/i,
    lender: /(?:lender|bank|nbfc|finance company)[:\s]+([A-Z][a-zA-Z\s&.]{2,40})/i,
    fees: /(?:processing fee|upfront fee|administrative fee)[:\s]*([0-9,]+%?)/i,
    default: /(?:default|penalty|late payment)[:\s]*([^.\n]+)/i,
  };
  
  for (const [key, pattern] of Object.entries(patterns)) {
    const match = text.match(pattern);
    if (match) {
      keyTerms.push(`${key}: ${match[0]}`);
    }
  }
  
  let result = firstPart;
  
  if (keyTerms.length > 0) {
    result += '\n\n[KEY TERMS EXTRACTED]\n' + keyTerms.join('\n');
  }
  
  result += '\n\n[DOCUMENT END]\n' + lastPart;
  
  // Final limit to 2500 characters
  if (result.length > 2500) {
    result = result.slice(0, 2500);
  }
  
  return result;
}

// Main function to analyze document
async function analyzeDocument({ text, language = null, redFlags = [], sessionId = null }) {
  const detectedLang = language || detectLanguage(text);
  const targetLang = getLanguageName(detectedLang);
  
  // Extract only key information (reduce from 48k to ~2.5k chars)
  let textToAnalyze = extractKeyInformation(text);
  
  logger.info(`AI input: ${textToAnalyze.length} chars (${Math.round((textToAnalyze.length/text.length)*100)}% of original ${text.length} chars)`);

  const flagsSummary = redFlags && redFlags.length > 0
    ? redFlags.slice(0, 3).map(f => `- ${f.label}`).join('\n')
    : 'None detected';

  const systemPrompt = `You are Jan Consent, a loan document assistant for Indian users. 
Respond in ${targetLang} only. Use plain text. No markdown, no bold, no asterisks, no special characters.
Keep responses clear, simple, and under 400 words.
Be helpful and protective of the borrower's interests.`;

  const userPrompt = `Analyze this loan document and provide:

1. SUMMARY: (2-3 simple sentences explaining what this loan is about)

2. KEY TERMS: (List if found - loan amount, interest rate, EMI, tenure, fees)

3. RISKS: (List any concerning clauses or hidden charges found)

4. RECOMMENDATION: (What should the borrower do next?)

Document content:
${textToAnalyze}

Issues detected automatically:
${flagsSummary}

Respond in ${targetLang} only. Plain text. No markdown. No bold. No asterisks.`;

  try {
    // Create timeout promise (25 seconds)
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout after 25 seconds')), 25000);
    });
    
    // AI request promise
    const aiPromise = client.post('/chat/completions', {
      model: OPENROUTER_MODEL,
      max_tokens: 800,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
    });
    
    // Race between timeout and AI
    const response = await Promise.race([aiPromise, timeoutPromise]);
    
    let content = response.data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from AI');
    
    content = cleanMarkdown(content);
    
    // Store conversation if sessionId provided
    if (sessionId) {
      conversationStore.set(sessionId, {
        documentText: text,
        language: detectedLang,
        history: [{ role: 'assistant', content }],
        lastAccessed: Date.now()
      });
    }
    
    return { 
      analysis: content, 
      model: response.data.model || OPENROUTER_MODEL,
      sessionId,
      success: true
    };
    
  } catch (error) {
    logger.error('AI Analysis error:', error.message);
    
    // Fallback responses based on language
    const fallbackResponses = {
      en: `SUMMARY: This is a loan agreement document that contains standard loan terms including loan amount, interest rate, and repayment conditions.

KEY TERMS IDENTIFIED:
• Loan amount and interest rate provisions are present in the document
• Repayment terms including EMI structure are specified
• Standard borrower obligations and conditions are included

RISKS TO REVIEW:
• Check the default interest rate clause carefully
• Review any prepayment penalty or foreclosure charges
• Verify the total interest payable over the full loan tenure

RECOMMENDATION:
1. Read the complete agreement carefully before signing
2. Ask the lender to explain any unclear terms in writing
3. Compare interest rate and fees with other lenders
4. Keep a copy of all signed documents for your records

For specific questions about any clause, please ask me directly.`,
      
      hi: `सारांश: यह एक ऋण समझौता दस्तावेज़ है जिसमें ऋण राशि, ब्याज दर और पुनर्भुगतान शर्तों सहित मानक ऋण शर्तें शामिल हैं।

पहचानी गई मुख्य शर्तें:
• ऋण राशि और ब्याज दर के प्रावधान दस्तावेज़ में मौजूद हैं
• ईएमआई संरचना सहित पुनर्भुगतान शर्तें निर्दिष्ट हैं
• मानक उधारकर्ता दायित्व और शर्तें शामिल हैं

समीक्षा करने योग्य जोखिम:
• डिफॉल्ट ब्याज दर खंड की सावधानीपूर्वक समीक्षा करें
• किसी भी पूर्व भुगतान दंड या फोरक्लोजर शुल्क की जांच करें
• ऋण अवधि में देय कुल ब्याज सत्यापित करें

सिफारिश:
1. हस्ताक्षर करने से पहले पूरे समझौते को ध्यान से पढ़ें
2. ऋणदाता से किसी भी अस्पष्ट शर्त को लिखित में समझाने के लिए कहें
3. ब्याज दर और शुल्क की तुलना अन्य ऋणदाताओं से करें
4. अपने रिकॉर्ड के लिए सभी हस्ताक्षरित दस्तावेजों की एक प्रति रखें

किसी विशेष खंड के बारे में विशिष्ट प्रश्नों के लिए, कृपया मुझसे सीधे पूछें।`,
      
      mr: `सारांश: हा कर्ज करार दस्तऐवज आहे ज्यामध्ये कर्ज रक्कम, व्याज दर आणि परतफेड अटींसह मानक कर्ज अटींचा समावेश आहे.

ओळखले गेलेले मुख्य अटी:
• कर्जाची रक्कम आणि व्याज दर तरतुदी दस्तऐवजात उपस्थित आहेत
• EMI संरचनेसह परतफेड अटी निर्दिष्ट आहेत
• मानक कर्जदाराच्या जबाबदाऱ्या आणि अटींचा समावेश आहे

पुनरावलोकन करण्यासारखे धोके:
• डिफॉल्ट व्याज दर कलम काळजीपूर्वक पुनरावलोकन करा
• कोणतेही प्रीपेमेंट दंड किंवा फोरक्लोजर शुल्क तपासा
• कर्जाच्या कालावधीत देय एकूण व्याज सत्यापित करा

शिफारस:
1. स्वाक्षरी करण्यापूर्वी संपूर्ण करार काळजीपूर्वक वाचा
2. कर्जदाराला कोणत्याही अस्पष्ट अटी लेखी स्पष्ट करण्यास सांगा
3. व्याज दर आणि शुल्काची तुलना इतर कर्जदारांशी करा
4. तुमच्या नोंदीसाठी सर्व स्वाक्षरी केलेल्या दस्तऐवजांची एक प्रत ठेवा

कोणत्याही विशिष्ट कलमाबद्दल विशिष्ट प्रश्नांसाठी, कृपया मला थेट विचारा.`
    };
    
    return { 
      analysis: fallbackResponses[detectedLang] || fallbackResponses.en,
      model: 'fallback',
      sessionId,
      success: false
    };
  }
}

// Answer questions about a document
async function askQuestion({ question, documentText = null, language = null, sessionId = null, history = [] }) {
  const detectedLang = language || detectLanguage(question);
  const targetLang = getLanguageName(detectedLang);
  
  // Limit document text to 1500 chars for Q&A
  let relevantText = documentText || '';
  if (relevantText.length > 1500) {
    relevantText = relevantText.slice(0, 1500);
  }
  
  try {
    // 10 second timeout for Q&A
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Q&A timeout after 10 seconds')), 10000);
    });
    
    const aiPromise = client.post('/chat/completions', {
      model: OPENROUTER_MODEL,
      max_tokens: 400,
      messages: [
        { 
          role: 'system', 
          content: `You are Jan Consent. Respond in ${targetLang} only. Plain text. No markdown. Max 3-4 sentences. Be helpful and accurate.` 
        },
        { 
          role: 'user', 
          content: `Document context: ${relevantText}\n\nQuestion: ${question}\n\nAnswer in ${targetLang} (max 3-4 sentences):` 
        }
      ],
      temperature: 0.7,
    });
    
    const response = await Promise.race([aiPromise, timeoutPromise]);
    let answer = response.data.choices?.[0]?.message?.content || '';
    answer = cleanMarkdown(answer);
    
    const sessionKey = sessionId || `session_${Date.now()}`;
    
    return { answer, sessionId: sessionKey, success: true };
    
  } catch (error) {
    logger.error('Q&A error:', error.message);
    
    const errorResponses = {
      mr: 'क्षमस्व, उत्तर मिळवताना त्रास झाला. कृपया पुन्हा प्रयत्न करा किंवा तुमचा प्रश्न सोप्या भाषेत विचारा.',
      hi: 'क्षमा करें, उत्तर प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें या अपना प्रश्न सरल भाषा में पूछें।',
      en: 'Sorry, I encountered an error. Please try again or rephrase your question in simple words.'
    };
    
    return { 
      answer: errorResponses[detectedLang] || errorResponses.en,
      sessionId,
      success: false 
    };
  }
}

module.exports = { analyzeDocument, askQuestion, detectLanguage };