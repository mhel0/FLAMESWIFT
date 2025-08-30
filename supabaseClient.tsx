// supabaseClient.tsx
import { createClient } from '@supabase/supabase-js';
import { API_ENDPOINTS } from './shared/constants';

// Use the actual Supabase credentials from constants
const SUPABASE_URL = API_ENDPOINTS.SUPABASE_URL;
const SUPABASE_ANON_KEY = API_ENDPOINTS.SUPABASE_ANON_KEY;

console.log('🔧 Supabase Client Configuration:');
console.log('   URL:', SUPABASE_URL);
console.log('   Key exists:', !!SUPABASE_ANON_KEY);
console.log('   Using actual credentials from constants');

// Regular client for most operations
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Admin client for bypassing RLS (optional)
export const supabaseAdmin = supabase; // Use same client for now