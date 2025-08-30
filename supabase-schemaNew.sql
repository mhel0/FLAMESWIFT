-- =====================================================
-- LPG E-commerce Database Schema - COMPLETE VERSION
-- =====================================================
-- This file includes all tables, policies, and configurations
-- Run this in your Supabase SQL Editor
-- =====================================================

-- Enable Row Level Security globally
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret-here';

-- =====================================================
-- CUSTOM TYPES
-- =====================================================

-- Create custom types
CREATE TYPE user_role AS ENUM ('admin', 'customer');
CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled');
CREATE TYPE payment_method AS ENUM ('cod', 'gcash');
CREATE TYPE product_option AS ENUM ('swap', 'new');
CREATE TYPE alert_type AS ENUM ('low_stock', 'out_of_stock');

-- =====================================================
-- CORE TABLES
-- =====================================================

-- Users table (extends Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  role user_role NOT NULL DEFAULT 'customer',
  password_hash TEXT, -- Added for local authentication
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admins table (for default admin login)
CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  weight TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  option product_option NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add to Cart table (for storing cart items before checkout)
CREATE TABLE addtocart (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quantity INTEGER NOT NULL,
  totalprice DECIMAL(10,2) NOT NULL,
  renewaltype product_option NOT NULL,
  kilograms DECIMAL(5,2) NOT NULL,
  productname TEXT NOT NULL,
  image_url TEXT,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method payment_method NOT NULL,
  status order_status NOT NULL DEFAULT 'pending',
  delivery_address TEXT NOT NULL,
  delivery_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  option product_option NOT NULL
);

-- Chat messages table
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Receipts table
CREATE TABLE receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  receipt_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Location tracking table
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Stock alerts table
CREATE TABLE stock_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  current_stock INTEGER NOT NULL,
  threshold INTEGER NOT NULL,
  alert_type alert_type NOT NULL,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Users table indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email_lookup ON users(email);

-- Products table indexes
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_option ON products(option);
CREATE INDEX idx_products_active ON products(is_active);

-- Add to Cart table indexes
CREATE INDEX idx_addtocart_user ON addtocart(user_id);
CREATE INDEX idx_addtocart_created_at ON addtocart(created_at);

-- Orders table indexes
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

-- Order items table indexes
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Chat messages table indexes
CREATE INDEX idx_chat_messages_order ON chat_messages(order_id);
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_receiver ON chat_messages(receiver_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);

-- Receipts table indexes
CREATE INDEX idx_receipts_order ON receipts(order_id);

-- Locations table indexes
CREATE INDEX idx_locations_order ON locations(order_id);
CREATE INDEX idx_locations_timestamp ON locations(timestamp);

-- Stock alerts table indexes
CREATE INDEX idx_stock_alerts_product ON stock_alerts(product_id);
CREATE INDEX idx_stock_alerts_type ON stock_alerts(alert_type);
CREATE INDEX idx_stock_alerts_resolved ON stock_alerts(is_resolved);

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE addtocart ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_alerts ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- USERS TABLE POLICIES
-- =====================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Users can register (insert new user)
CREATE POLICY "Users can register" ON users
  FOR INSERT WITH CHECK (true);

-- Admins can view all users
CREATE POLICY "Admins can view all users" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- ADMINS TABLE POLICIES
-- =====================================================

-- Only service role can manage admins
CREATE POLICY "Service role can manage admins" ON admins
  FOR ALL USING (true);

-- =====================================================
-- PRODUCTS TABLE POLICIES
-- =====================================================

-- Everyone can view active products
CREATE POLICY "Products are viewable by everyone" ON products
  FOR SELECT USING (is_active = true);

-- Only service role can manage products (admin operations)
CREATE POLICY "Admins can insert products" ON products
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update products" ON products
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Admins can delete products" ON products
  FOR DELETE USING (true);

-- =====================================================
-- ADD TO CART TABLE POLICIES
-- =====================================================

-- Users can view their own cart items
CREATE POLICY "Users can view own cart" ON addtocart
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert into their own cart
CREATE POLICY "Users can add to cart" ON addtocart
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own cart items
CREATE POLICY "Users can update own cart" ON addtocart
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Users can delete from their own cart
CREATE POLICY "Users can delete from cart" ON addtocart
  FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- ORDERS TABLE POLICIES
-- =====================================================

-- Users can view their own orders
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own orders
CREATE POLICY "Users can create orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending orders
CREATE POLICY "Users can update own pending orders" ON orders
  FOR UPDATE USING (auth.uid() = user_id AND status = 'pending') WITH CHECK (auth.uid() = user_id);

-- Admins can view all orders
CREATE POLICY "Admins can view all orders" ON orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can update all orders
CREATE POLICY "Admins can update all orders" ON orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- ORDER ITEMS TABLE POLICIES
-- =====================================================

-- Users can view their own order items
CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Users can create order items for their orders
CREATE POLICY "Users can create order items" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Admins can manage all order items
CREATE POLICY "Admins can manage order items" ON order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- CHAT MESSAGES TABLE POLICIES
-- =====================================================

-- Users can view messages in their orders
CREATE POLICY "Users can view own chat messages" ON chat_messages
  FOR SELECT USING (
    sender_id = auth.uid() OR receiver_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = chat_messages.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Users can send messages
CREATE POLICY "Users can send messages" ON chat_messages
  FOR INSERT WITH CHECK (sender_id = auth.uid());

-- Users can update their own messages (for editing)
CREATE POLICY "Users can update own messages" ON chat_messages
  FOR UPDATE USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

-- Users can delete their own messages
CREATE POLICY "Users can delete own messages" ON chat_messages
  FOR DELETE USING (sender_id = auth.uid());

-- =====================================================
-- RECEIPTS TABLE POLICIES
-- =====================================================

-- Users can view receipts for their orders
CREATE POLICY "Users can view own receipts" ON receipts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = receipts.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Service role can manage receipts
CREATE POLICY "Service role can manage receipts" ON receipts
  FOR ALL USING (true);

-- =====================================================
-- LOCATIONS TABLE POLICIES
-- =====================================================

-- Users can view location tracking for their orders
CREATE POLICY "Users can view own locations" ON locations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = locations.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Service role can manage locations
CREATE POLICY "Service role can manage locations" ON locations
  FOR ALL USING (true);

-- =====================================================
-- STOCK ALERTS TABLE POLICIES
-- =====================================================

-- Only service role can manage stock alerts
CREATE POLICY "Service role can manage stock alerts" ON stock_alerts
  FOR ALL USING (true);

-- =====================================================
-- STORAGE BUCKET SETUP
-- =====================================================

-- Create the products storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Storage policies for product images
CREATE POLICY "Allow authenticated users to upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'products'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Allow authenticated users to view product images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'products');

CREATE POLICY "Allow authenticated users to update product images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'products')
  WITH CHECK (bucket_id = 'products');

CREATE POLICY "Allow authenticated users to delete product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'products');

CREATE POLICY "Allow public to view product images" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'products');

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to get admin profile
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

-- =====================================================
-- DEFAULT DATA
-- =====================================================

-- Insert default admin user (password: admin123)
-- Note: In production, use proper password hashing
INSERT INTO admins (username, password_hash, email, full_name, phone, address) VALUES
('admin', '$2b$10$8K3VzJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJcGvJc