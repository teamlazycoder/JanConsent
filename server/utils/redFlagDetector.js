/**
 * Red Flag Detector — identifies predatory/unfair clauses in Indian loan documents
 */

const RED_FLAG_PATTERNS = [
  {
    id: 'hidden_charges',
    severity: 'high',
    label: 'Hidden Charges',
    patterns: [
      /processing\s+fee\s*(?:of|:)?\s*[\d.]+\s*%/i,
      /prepayment\s+penalty/i,
      /foreclosure\s+charges/i,
      /documentation\s+fee/i,
      /stamp\s+duty\s+(?:to\s+be\s+)?borne\s+by\s+borrower/i,
    ],
  },
  {
    id: 'excessive_interest',
    severity: 'high',
    label: 'Excessive Interest Rate',
    patterns: [
      /(?:interest\s+rate|rate\s+of\s+interest)\s*(?:of|:)?\s*(\d+(?:\.\d+)?)\s*%/i,
      /monthly\s+interest\s*(?:of|:)?\s*(\d+(?:\.\d+)?)\s*%/i,
    ],
    validate: (match) => {
      const rate = parseFloat(match[1]);
      return rate > 24; // Over 24% p.a. is a red flag in India
    },
  },
  {
    id: 'blank_spaces',
    severity: 'critical',
    label: 'Blank Spaces in Document',
    patterns: [
      /_{3,}/,
      /\[\s{3,}\]/,
      /\(\s{3,}\)/,
    ],
  },
  {
    id: 'one_sided_termination',
    severity: 'high',
    label: 'One-Sided Termination Clause',
    patterns: [
      /lender\s+(?:may|can|shall|reserves\s+the\s+right\s+to)\s+(?:terminate|recall|cancel)/i,
      /demand\s+immediate\s+repayment/i,
      /on\s+demand\s+loan/i,
    ],
  },
  {
    id: 'property_seizure',
    severity: 'critical',
    label: 'Aggressive Property Seizure',
    patterns: [
      /sarfaesi/i,
      /seize\s+(?:the\s+)?(?:property|collateral|asset)\s+without\s+notice/i,
      /physical\s+possession\s+of\s+(?:the\s+)?property/i,
    ],
  },
  {
    id: 'waiver_of_rights',
    severity: 'high',
    label: 'Waiver of Borrower Rights',
    patterns: [
      /waive[sd]?\s+(?:all\s+)?(?:your\s+)?(?:legal\s+)?rights/i,
      /no\s+right\s+to\s+(?:dispute|contest|challenge)/i,
      /borrower\s+(?:shall\s+)?not\s+(?:approach|file)\s+(?:any\s+)?(?:court|tribunal)/i,
    ],
  },
  {
    id: 'auto_renewal',
    severity: 'medium',
    label: 'Auto-Renewal Clause',
    patterns: [
      /auto(?:matically)?\s+renew/i,
      /deemed\s+to\s+be\s+renewed/i,
      /unless\s+(?:cancelled|terminated)\s+in\s+writing/i,
    ],
  },
  {
    id: 'compound_interest',
    severity: 'high',
    label: 'Compound Interest on Default',
    patterns: [
      /compound(?:ed|ing)?\s+interest\s+on\s+(?:default|overdue|delayed)/i,
      /penal\s+interest\s*(?:of|:)?\s*(\d+(?:\.\d+)?)\s*%/i,
      /default\s+interest\s*(?:at|of|:)?\s*(\d+(?:\.\d+)?)\s*%/i,
    ],
  },
  {
    id: 'jurisdiction_clause',
    severity: 'medium',
    label: 'Restrictive Jurisdiction',
    patterns: [
      /courts\s+of\s+(?!your\s+city|borrower)/i,
      /exclusive\s+jurisdiction\s+of/i,
    ],
  },
  {
    id: 'guarantor_liability',
    severity: 'medium',
    label: 'Unlimited Guarantor Liability',
    patterns: [
      /guarantor\s+shall\s+be\s+(?:jointly\s+and\s+)?severally\s+liable/i,
      /unlimited\s+liability\s+of\s+guarantor/i,
    ],
  },
];

/**
 * Detect red flags in document text
 * @param {string} text - Extracted document text
 * @returns {Array} Array of detected red flags with positions
 */
function detectRedFlags(text) {
  const flags = [];

  for (const flagDef of RED_FLAG_PATTERNS) {
    for (const pattern of flagDef.patterns) {
      const regex = new RegExp(pattern.source, pattern.flags || 'gi');
      let match;

      while ((match = regex.exec(text)) !== null) {
        // Run custom validator if present
        if (flagDef.validate && !flagDef.validate(match)) continue;

        const start = Math.max(0, match.index - 100);
        const end = Math.min(text.length, match.index + match[0].length + 100);

        flags.push({
          id: flagDef.id,
          severity: flagDef.severity,
          label: flagDef.label,
          matchedText: match[0],
          context: text.slice(start, end),
          position: { start: match.index, end: match.index + match[0].length },
        });

        break; // One flag per pattern per category
      }
    }
  }

  // Deduplicate by id (keep highest severity)
  const seen = new Map();
  for (const flag of flags) {
    if (!seen.has(flag.id)) seen.set(flag.id, flag);
  }

  return Array.from(seen.values()).sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return order[a.severity] - order[b.severity];
  });
}

/**
 * Calculate risk score from red flags
 * @param {Array} flags
 * @returns {{ score: number, label: string }}
 */
function calculateRiskScore(flags) {
  const weights = { critical: 30, high: 20, medium: 10, low: 5 };
  const total = flags.reduce((sum, f) => sum + (weights[f.severity] || 0), 0);
  const score = Math.min(100, total);

  let label;
  if (score >= 60) label = 'High Risk';
  else if (score >= 30) label = 'Medium Risk';
  else label = 'Low Risk';

  return { score, label };
}

module.exports = { detectRedFlags, calculateRiskScore, RED_FLAG_PATTERNS };
