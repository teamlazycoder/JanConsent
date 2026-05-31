/**
 * voiceService.js
 * Server-side voice helpers.
 *
 * The client uses the Web Speech API (browser-native) for microphone input.
 * This module provides a server-side spoken summary builder for low-literacy users.
 */

const axios = require('axios');
const logger = require('../utils/logger');

const OPENROUTER_BASE_URL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet';

/**
 * Build a short spoken summary of an analysis result.
 * Uses the AI directly (not translateText which is for pure translation).
 *
 * @param {string} analysisText - Full AI analysis text
 * @param {string} language     - Language code: en | hi | mr | ta
 * @returns {Promise<string>}   - Short spoken summary (3 sentences)
 */
async function buildSpokenSummary(analysisText, language = 'en') {
  const langMap = { en: 'English', hi: 'Hindi', mr: 'Marathi', ta: 'Tamil' };
  const targetLang = langMap[language] || 'English';

  const response = await axios.post(
    `${OPENROUTER_BASE_URL}/chat/completions`,
    {
      model: OPENROUTER_MODEL,
      max_tokens: 300,
      messages: [
        {
          role: 'system',
          content: `You create short audio summaries in ${targetLang} for people who may have low literacy. 
Use simple, spoken language. Exactly 3 sentences. No markdown, no bullet points, no symbols.`,
        },
        {
          role: 'user',
          content: `Summarize this loan document analysis in 3 simple spoken sentences in ${targetLang}:

${analysisText.slice(0, 2000)}`,
        },
      ],
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://jan-consent.app',
        'X-Title': 'Jan Consent',
      },
      timeout: 30000,
    }
  );

  const summary = response.data?.choices?.[0]?.message?.content;
  if (!summary) throw new Error('Empty spoken summary response from AI');
  return summary;
}

module.exports = { buildSpokenSummary };
