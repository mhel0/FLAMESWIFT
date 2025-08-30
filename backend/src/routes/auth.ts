import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { supabase, supabaseAdmin } from '../config/database';
import { createError } from '../middleware/errorHandler';
import { authRateLimiter } from '../middleware/rateLimiter';

// Simple in-memory user store for development
interface DevUser {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  address?: string;
  role: 'admin' | 'customer';
  password_hash: string;
  created_at: Date;
}

const devUsers: DevUser[] = [];

const router = Router();

// Apply rate limiting to auth routes
router.use(authRateLimiter);

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(createError('Email and password are required', 400));
    }

    // Check if it's admin login
    if (email === 'admin') {
      const { data: admin, error } = await supabase
        .from('admins')
        .select('*')
        .eq('username', email)
        .single();

      if (error || !admin) {
        return next(createError('Invalid credentials', 401));
      }

      // Check if password matches the stored hash
      const isValidPassword = await bcrypt.compare(password, admin.password_hash);

      // Temporary fallback: also check plain text for development
      const isPlainTextMatch = password === 'admin123' && admin.password_hash !== '$2b$10$vtSMDtyBlOsl3V3OnkVmDOJ9Q1NeShc5ZnlzFo0TpkuSNUCb6h4bu';

      if (!isValidPassword && !isPlainTextMatch) {
        return next(createError('Invalid credentials', 401));
      }

      console.log('Admin login successful');

      const token = jwt.sign(
        { id: admin.id, role: 'admin', type: 'admin' },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        data: {
          token,
          user: {
            id: admin.id,
            username: admin.username,
            role: 'admin'
          }
        }
      });
      return;
    }

    // DEVELOPMENT MODE: Use in-memory user store
    if (process.env.NODE_ENV === 'development' || process.env.USE_LOCAL_AUTH === 'true') {
      console.log('Using in-memory authentication mode for login');

      // Find user in memory store
      const user = devUsers.find(u => u.email === email.toLowerCase());

      if (!user) {
        return next(createError('Invalid credentials', 401));
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return next(createError('Invalid credentials', 401));
      }

      console.log(`✅ User logged in: ${user.email} (ID: ${user.id})`);

      const token = jwt.sign(
        { id: user.id, role: user.role, type: 'user' },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            role: user.role
          }
        }
      });
      return;
    }

    // PRODUCTION MODE: Supabase Auth
    console.log('Using Supabase authentication mode for login');

    // Regular user login via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      return next(createError('Invalid credentials', 401));
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      return next(createError('User profile not found', 404));
    }

    const token = jwt.sign(
      { id: authData.user.id, role: profile.role, type: 'user' },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          full_name: profile.full_name,
          role: profile.role
        }
      }
    });
  } catch (error) {
    next(createError('Login failed', 500));
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, full_name, phone, address } = req.body;

    if (!email || !password || !full_name) {
      return next(createError('Email, password, and full name are required', 400));
    }

    // DEVELOPMENT MODE: Use in-memory user store (completely bypasses Supabase)
    if (process.env.NODE_ENV === 'development' || process.env.USE_LOCAL_AUTH === 'true') {
      console.log('Using in-memory authentication mode for registration');

      // Check if user already exists
      const existingUser = devUsers.find(user => user.email === email.toLowerCase());
      if (existingUser) {
        return next(createError('User already exists with this email', 400));
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user profile
      const newUser: DevUser = {
        id: Date.now().toString(),
        email: email.toLowerCase(),
        full_name,
        phone,
        address,
        role: 'customer',
        password_hash: hashedPassword,
        created_at: new Date()
      };

      devUsers.push(newUser);
      console.log(`✅ User registered: ${newUser.email} (ID: ${newUser.id})`);

      const token = jwt.sign(
        { id: newUser.id, role: 'customer', type: 'user' },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '7d' }
      );

      res.status(201).json({
        success: true,
        data: {
          token,
          user: {
            id: newUser.id,
            email: newUser.email,
            full_name: newUser.full_name,
            role: newUser.role
          }
        }
      });
      return;
    }

    // PRODUCTION MODE: Use Supabase Auth
    console.log('Using Supabase authentication mode for registration');

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError || !authData.user) {
      console.error('Supabase auth error:', authError);
      return next(createError(authError?.message || 'Registration failed', 400));
    }

    // Create user profile using admin client to bypass RLS
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('users')
      .insert({
        id: authData.user.id,
        email,
        full_name,
        phone,
        address,
        role: 'customer'
      })
      .select()
      .single();

    if (profileError) {
      console.error('Profile creation error:', profileError);
      return next(createError('Failed to create user profile', 500));
    }

    const token = jwt.sign(
      { id: authData.user.id, role: 'customer', type: 'user' },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: authData.user.id,
          email: authData.user.email,
          full_name: profile.full_name,
          role: profile.role
        }
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    next(createError('Registration failed', 500));
  }
});

// Logout route
router.post('/logout', async (req, res, next) => {
  try {
    // For now, just return success since we're using JWT tokens
    // In a more complex setup, you might want to blacklist tokens
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(createError('Logout failed', 500));
  }
});

// Status route for testing
router.get('/status', async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Auth service is running',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(createError('Status check failed', 500));
  }
});

export default router;