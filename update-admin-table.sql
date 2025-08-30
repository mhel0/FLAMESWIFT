-- Update Admin Table to Add Profile Fields
-- Run this in your Supabase SQL Editor

-- Add new columns to admins table
ALTER TABLE admins
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update the default admin with profile data
UPDATE admins
SET
  email = 'admin@culinglpg.com',
  full_name = 'Administrator',
  phone = '+63 912 345 6789',
  address = 'Culing LPG Outlet, Main Street, City',
  updated_at = NOW()
WHERE username = 'admin';

-- Create or replace function to get admin profile
CREATE OR REPLACE FUNCTION get_admin_profile(admin_username TEXT)
RETURNS TABLE (
  id UUID,
  username TEXT,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.username,
    a.email,
    a.full_name,
    a.phone,
    a.address,
    a.created_at,
    a.updated_at
  FROM admins a
  WHERE a.username = admin_username;
END;
$$;