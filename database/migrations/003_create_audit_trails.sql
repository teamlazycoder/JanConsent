CREATE TABLE IF NOT EXISTS audit_trails (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action VARCHAR(100) NOT NULL,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  user_id VARCHAR(100),
  metadata JSONB DEFAULT '{}',
  ip_address INET,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_document_id ON audit_trails(document_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_trails(created_at DESC);
