import { Router } from 'express';
import { supabase } from '../config/database';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Get admin profile
router.get('/profile', async (req, res, next) => {
  try {
    // Get admin profile using the database function
    const { data: profile, error } = await supabase
      .rpc('get_admin_profile', { admin_username: 'admin' });

    if (error) throw error;

    if (!profile || profile.length === 0) {
      return next(createError('Admin profile not found', 404));
    }

    res.json({
      success: true,
      data: profile[0]
    });
  } catch (error) {
    next(error);
  }
});

// Update admin profile
router.put('/profile', async (req, res, next) => {
  try {
    const { email, full_name, phone, address } = req.body;

    // Validate required fields
    if (!email || !full_name) {
      return next(createError('Email and full name are required', 400));
    }

    // Update admin profile
    const { data: profile, error } = await supabase
      .from('admins')
      .update({
        email,
        full_name,
        phone,
        address,
        updated_at: new Date().toISOString()
      })
      .eq('username', 'admin')
      .select('id, username, email, full_name, phone, address, created_at, updated_at')
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: profile,
      message: 'Admin profile updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get admin statistics
router.get('/stats', async (req, res, next) => {
  try {
    // Get various admin statistics
    const [
      { count: totalUsers, error: usersError },
      { count: totalProducts, error: productsError },
      { count: totalOrders, error: ordersError }
    ] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true })
    ]);

    if (usersError || productsError || ordersError) {
      throw usersError || productsError || ordersError;
    }

    res.json({
      success: true,
      data: {
        totalUsers: totalUsers || 0,
        totalProducts: totalProducts || 0,
        totalOrders: totalOrders || 0
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;