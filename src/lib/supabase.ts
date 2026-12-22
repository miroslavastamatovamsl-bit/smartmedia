import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://yuuozrvkrnldwlszrxdn.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_b_k8O0lXHTWcV4C06EwUKw_hfgWNOwV';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
