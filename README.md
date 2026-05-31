# 🛡️ Jan Consent

> **Understand your loan. Protect your rights.**  
> AI-powered loan document analyzer for Indian borrowers — in their language.

---

## What It Does

Jan Consent helps ordinary people — especially first-time borrowers in rural and semi-urban India — understand complex loan agreements before signing them.

- 📄 **Upload** a loan document (PDF, photo, scanned image)
- 🔍 **Auto-detect** predatory clauses, hidden charges, and unfair terms
- 🤖 **AI explains** every clause in plain language (English, Hindi, Marathi, Tamil)
- 🏦 **Lender reputation** — is your lender RBI-registered? Any complaints?
- 💬 **Ask questions** in your language — get answers instantly
- 📋 **Download report** to keep or share with a lawyer
- 📵 **Works offline** (PWA) — perfect for low-connectivity areas

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, react-router-dom, framer-motion |
| Backend | Node.js, Express |
| AI | OpenRouter API (Claude 3.5 Sonnet by default) |
| OCR | Tesseract.js (English, Hindi, Marathi, Tamil) |
| Database | PostgreSQL |
| Cache | Redis |
| i18n | i18next (en, hi, mr, ta) |
| DevOps | Docker, Docker Compose, GitHub Actions |

---

## Quick Start

```bash
git clone https://github.com/your-org/jan-consent
cd jan-consent
cp .env.example .env
# Add your OPENROUTER_API_KEY to .env

# Start everything with Docker
docker compose -f docker/docker-compose.yml up -d
```

See [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for full setup instructions.

---

## Red Flags Detected

Jan Consent automatically scans for:

| Flag | Severity |
|------|----------|
| Hidden processing/documentation fees | 🟠 High |
| Interest rates above 24% p.a. | 🟠 High |
| Blank spaces left in contract | 🔴 Critical |
| One-sided termination clauses | 🟠 High |
| Aggressive property seizure clauses | 🔴 Critical |
| Waiver of borrower legal rights | 🟠 High |
| Auto-renewal without notice | 🟡 Medium |
| Compound interest on default | 🟠 High |
| Restrictive jurisdiction clauses | 🟡 Medium |
| Unlimited guarantor liability | 🟡 Medium |

---

## API

See [API_REFERENCE.md](docs/API_REFERENCE.md).

---

## License

MIT — built for the public good.
Butilt By - Team LazyCoder's 
Kartik Gurve(Lead)
Atharva Deotare
Akshay Kamble
Darshan Bijewar
Prajwal Fupare


> ⚠️ Jan Consent is an informational tool. Always consult a qualified legal professional before signing any loan agreement.
