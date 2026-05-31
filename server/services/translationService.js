const { translateText } = require('./aiService');

const SUPPORTED_LANGUAGES = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  ta: 'Tamil',
};

async function translate(text, targetLang) {
  if (!SUPPORTED_LANGUAGES[targetLang]) {
    throw new Error(`Unsupported language: ${targetLang}`);
  }
  if (targetLang === 'en') return text;
  return translateText({ text, targetLanguage: SUPPORTED_LANGUAGES[targetLang] });
}

module.exports = { translate, SUPPORTED_LANGUAGES };
