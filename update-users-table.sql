-- Add password_hash column to users table for local authentication
-- Run this in your Supabase SQL Editor

-- Add password_hash column to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Create index for faster email lookups
CREATE INDEX IF NOT EXISTS idx_users_email_lookup ON users(email);

-- Optional: Add some test users for development
-- Uncomment these lines if you want to add test users
