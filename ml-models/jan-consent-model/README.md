# jan-consent-model

This directory is reserved for a fine-tuned LLM specialised in Indian loan documents.

## Current State
The app currently uses **OpenRouter** (Claude 3.5 Sonnet by default) via `server/services/aiService.js`.

## Future: Fine-tuning

To build a local model:
1. Collect anonymised Indian loan agreements (home loans, personal loans, NBFC agreements, MFI contracts)
2. Label clauses with red-flag categories
3. Fine-tune a base model (e.g., Llama 3.1 8B or Mistral 7B) using QLoRA
4. Expose via `inference.py` as a FastAPI service
5. Update `aiService.js` to route to local model when available

## Dataset Sources
- RBI public disclosures
- Consumer court judgement texts (NCDRC)
- Anonymised crowdsourced loan documents
