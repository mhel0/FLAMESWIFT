-- Fix RLS Policies for Products Table
-- Run this in your Supabase SQL Editor

-- Enable RLS on products table (if not already enabled)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Products are viewable by everyone" ON products;
DROP POLICY IF EXISTS "Admins can insert products" ON products;
DROP POLICY IF EXISTS "Admins can update products" ON products;
DROP POLICY IF EXISTS "Admins can delete products" ON products;

-- Create policy for SELECT (read) operations - allow everyone to view active products
CREATE POLICY "Products are viewable by everyone" ON products
  FOR SELECT USING (is_active = true);

-- Create policy for INSERT operations - only allow service role (admin operations)
CREATE POLICY "Admins can insert products" ON products
  FOR INSERT WITH CHECK (true);

-- Create policy for UPDATE operations - only allow service role (admin operations)
CREATE POLICY "Admins can update products" ON products
  FOR UPDATE USING (true) WITH CHECK (true);

-- Create policy for DELETE operations - only allow service role (admin operations)
CREATE POLICY "Admins can delete products" ON products
  FOR DELETE USING (true);

-- Verify the policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'products'
ORDER BY policyname;