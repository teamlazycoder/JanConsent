#!/usr/bin/env node
/**
 * Lender seed script
 * Run: npm run seed  (from project root, which does: cd server && node ../database/seeders/seed_lenders.js)
 */

const path = require('path');
const projectRoot = path.resolve(__dirname, '..', '..');
require('dotenv').config({ path: path.join(projectRoot, 'server', '.env') });

// Reuse server's DB pool (node_modules live in /server)
const { pool } = require(path.join(projectRoot, 'server', 'config', 'database'));

const lenders = [
  {
    name: 'State Bank of India',
    type: 'bank',
    rbi_registered: true,
    rbi_registration_number: 'RBI/2006/1',
    reputation_score: 85,
    complaint_count: 1200,
    avg_interest_rate: 10.5,
    known_red_flags: [],
    rbi_action_history: null,
    website: 'https://sbi.co.in',
  },
  {
    name: 'HDFC Bank',
    type: 'bank',
    rbi_registered: true,
    rbi_registration_number: 'RBI/2000/14',
    reputation_score: 82,
    complaint_count: 890,
    avg_interest_rate: 11.0,
    known_red_flags: ['high processing fees'],
    rbi_action_history: null,
    website: 'https://hdfcbank.com',
  },
  {
    name: 'ICICI Bank',
    type: 'bank',
    rbi_registered: true,
    rbi_registration_number: 'RBI/1994/09',
    reputation_score: 80,
    complaint_count: 1050,
    avg_interest_rate: 11.5,
    known_red_flags: ['insurance bundling', 'high foreclosure charges'],
    rbi_action_history: null,
    website: 'https://icicibank.com',
  },
  {
    name: 'Bajaj Finance',
    type: 'nbfc',
    rbi_registered: true,
    rbi_registration_number: 'N-13.01877',
    reputation_score: 75,
    complaint_count: 2100,
    avg_interest_rate: 17.5,
    known_red_flags: ['high penal interest', 'aggressive recovery calls'],
    rbi_action_history: null,
    website: 'https://bajajfinserv.in',
  },
  {
    name: 'Muthoot Finance',
    type: 'nbfc',
    rbi_registered: true,
    rbi_registration_number: 'N-16.00167',
    reputation_score: 70,
    complaint_count: 780,
    avg_interest_rate: 22.0,
    known_red_flags: ['high interest on gold loans', 'auction without adequate notice'],
    rbi_action_history: null,
    website: 'https://muthootfinance.com',
  },
  {
    name: 'KreditBee',
    type: 'app-loan',
    rbi_registered: false,
    rbi_registration_number: null,
    reputation_score: 35,
    complaint_count: 8900,
    avg_interest_rate: 36.0,
    known_red_flags: [
      'extremely high interest rates',
      'harassment on default',
      'data privacy violations',
      'contact list access',
    ],
    rbi_action_history: 'Multiple RBI show-cause notices; listed in RBI caution list 2023',
    website: 'https://kreditbee.in',
  },
  {
    name: 'CASHe',
    type: 'app-loan',
    rbi_registered: false,
    rbi_registration_number: null,
    reputation_score: 40,
    complaint_count: 4200,
    avg_interest_rate: 33.0,
    known_red_flags: ['high APR not disclosed upfront', 'aggressive collection'],
    rbi_action_history: null,
    website: 'https://cashe.co.in',
  },
  {
    name: 'Bandhan Bank',
    type: 'bank',
    rbi_registered: true,
    rbi_registration_number: 'RBI/2015/01',
    reputation_score: 72,
    complaint_count: 450,
    avg_interest_rate: 13.5,
    known_red_flags: ['microfinance customers report group pressure'],
    rbi_action_history: null,
    website: 'https://bandhanbank.com',
  },
  {
    name: 'Mahindra Finance',
    type: 'nbfc',
    rbi_registered: true,
    rbi_registration_number: 'N-13.01624',
    reputation_score: 68,
    complaint_count: 1600,
    avg_interest_rate: 19.0,
    known_red_flags: ['vehicle repossession without notice', 'high foreclosure penalty'],
    rbi_action_history: null,
    website: 'https://mahindrafinance.com',
  },
  {
    name: 'MoneyTap',
    type: 'app-loan',
    rbi_registered: false,
    rbi_registration_number: null,
    reputation_score: 45,
    complaint_count: 3100,
    avg_interest_rate: 30.0,
    known_red_flags: ['misleading APR advertising', 'hidden processing fees'],
    rbi_action_history: null,
    website: 'https://moneytap.com',
  },
];

async function seed() {
  console.log('Seeding lenders...\n');
  let inserted = 0;
  let skipped = 0;

  for (const lender of lenders) {
    try {
      const { rowCount } = await pool.query(
        `INSERT INTO lenders
           (name, type, rbi_registered, rbi_registration_number, reputation_score,
            complaint_count, avg_interest_rate, known_red_flags, rbi_action_history, website)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (name) DO NOTHING`,
        [
          lender.name,
          lender.type,
          lender.rbi_registered,
          lender.rbi_registration_number,
          lender.reputation_score,
          lender.complaint_count,
          lender.avg_interest_rate,
          lender.known_red_flags,
          lender.rbi_action_history,
          lender.website,
        ]
      );
      if (rowCount > 0) { console.log(`  ✓ Inserted: ${lender.name}`); inserted++; }
      else { console.log(`  - Skipped (exists): ${lender.name}`); skipped++; }
    } catch (err) {
      console.error(`  ✗ Error inserting ${lender.name}:`, err.message);
    }
  }

  console.log(`\nDone. Inserted: ${inserted}, Skipped: ${skipped}`);
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
