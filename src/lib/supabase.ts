import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://yuuozrvkrnldwlszrxdn.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_b_k8O0lXHTWcV4C06EwUKw_hfgWNOwV';

// Чете се преди клиентът да изчисти адреса: отворена ли е връзка за нова парола или изтекла връзка
export const recoveryLink = window.location.hash.includes('type=recovery');
export const linkError = window.location.hash.includes('error_code=');

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
