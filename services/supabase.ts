
import { createClient } from '@supabase/supabase-js';

// @ts-ignore
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://apbodqdpgvfgmbgoorxn.supabase.co';
// @ts-ignore
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_LJvqVgdP0UfMh9UMF4TeRg_IGu8-SMV';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
