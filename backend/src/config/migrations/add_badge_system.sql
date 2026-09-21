-- Migration: Add Badge System to Brainet
-- Date: 2026-02-08
-- Description: Add badge_type field to students and organizations tables

-- Add badge_type to students table
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS badge_type VARCHAR(20) DEFAULT NULL;

-- Add badge_type to organizations table  
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS badge_type VARCHAR(20) DEFAULT NULL;

-- Add payment/license tracking for badges
CREATE TABLE IF NOT EXISTS badge_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('student', 'organization')),
    badge_type VARCHAR(20) NOT NULL CHECK (badge_type IN ('verified', 'enterprise', 'government')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    payment_method VARCHAR(50),
    contract_reference VARCHAR(100), -- For government licenses
    start_date TIMESTAMP DEFAULT NOW(),
    expiry_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_students_badge ON students(badge_type);
CREATE INDEX IF NOT EXISTS idx_organizations_badge ON organizations(badge_type);
CREATE INDEX IF NOT EXISTS idx_badge_subscriptions_user ON badge_subscriptions(user_id, user_type);

-- Add comments
COMMENT ON COLUMN students.badge_type IS 'Badge type: verified (blue), enterprise (gold), government (gray)';
COMMENT ON COLUMN organizations.badge_type IS 'Badge type: verified (blue), enterprise (gold), government (gray)';
COMMENT ON TABLE badge_subscriptions IS 'Tracks badge subscriptions and payments';
