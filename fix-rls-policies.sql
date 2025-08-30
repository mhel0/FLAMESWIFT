-- Fix RLS Policies for User Registration
-- Run this in your Supabase SQL Editor

-- Add INSERT policy for users table to allow new user registration
CREATE POLICY "Users can register" ON users
  FOR INSERT WITH CHECK (true);

-- Alternative: If you want to be more restrictive, you can allow INSERT only for unauthenticated users
-- DROP POLICY "Users can register" ON users;
-- CREATE POLICY "Users can register" ON users
--   FOR INSERT WITH CHECK (auth.uid() IS NULL);

-- Verify the policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'users'
ORDER BY policyname;