# Jan Consent — API Reference

Base URL: `http://localhost:5000/api`

---

## Documents

### Upload Document
`POST /documents/upload`

Multipart form-data.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `document` | File | ✓ | PDF or image (JPG/PNG/WEBP, max 10MB) |

**Response**
```json
{
  "documentId": "uuid",
  "originalName": "loan_agreement.pdf",
  "mimeType": "application/pdf",
  "size": 204800
}
```

### List Documents
`GET /documents?page=1&limit=10`

### Get Document
`GET /documents/:id`

### Delete Document
`DELETE /documents/:id`

---

## Analysis

### Analyze Document
`POST /analysis/analyze`

**Body**
```json
{
  "documentId": "uuid",
  "language": "en"   // en | hi | mr | ta
}
```

**Response**
```json
{
  "analysisId": "uuid",
  "documentId": "uuid",
  "language": "en",
  "redFlags": [
    {
      "id": "hidden_charges",
      "severity": "high",
      "label": "Hidden Charges",
      "matchedText": "processing fee of 2%",
      "context": "...surrounding text..."
    }
  ],
  "riskScore": 45,
  "riskLabel": "Medium Risk",
  "aiAnalysis": "...",
  "lenderInfo": { ... }
}
```

### Ask Question
`POST /analysis/ask`

**Body**
```json
{
  "documentId": "uuid",
  "question": "What is my EMI?",
  "language": "hi",
  "history": []
}
```

**Response**
```json
{ "answer": "आपकी EMI ₹5,000 प्रति माह है..." }
```

### Get Analysis
`GET /analysis/:id`

---

## Lenders

### List Lenders
`GET /lenders?search=hdfc&page=1&limit=20`

### Get Lender by Name
`GET /lenders/:name`

---

## Audit

### Get Audit Log
`GET /audit?documentId=uuid&page=1&limit=20`

---

## Error Format

All errors return:
```json
{ "error": "Human-readable error message" }
```

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| `/analysis/analyze` | 20 requests / hour |
| `/analysis/ask` | 20 requests / hour |
| All others | 100 requests / 15 minutes |
