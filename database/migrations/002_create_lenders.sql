CREATE TABLE IF NOT EXISTS lenders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL UNIQUE,
  type VARCHAR(50),
  rbi_registered BOOLEAN DEFAULT false,
  rbi_registration_number VARCHAR(100),
  reputation_score INTEGER DEFAULT 50 CHECK (reputation_score BETWEEN 0 AND 100),
  complaint_count INTEGER DEFAULT 0,
  avg_interest_rate DECIMAL(5,2),
  known_red_flags TEXT[] DEFAULT '{}',
  rbi_action_history TEXT,
  website VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lenders_name_trgm ON lenders USING btree(lower(name));
CREATE INDEX IF NOT EXISTS idx_lenders_reputation ON lenders(reputation_score DESC);

CREATE TABLE IF NOT EXISTS analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  language VARCHAR(5) DEFAULT 'en',
  red_flags JSONB DEFAULT '[]',
  risk_score INTEGER DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  risk_label VARCHAR(50),
  ai_analysis TEXT,
  lender_info JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyses_document_id ON analyses(document_id);
CREATE INDEX IF NOT EXISTS idx_analyses_created_at ON analyses(created_at DESC);
