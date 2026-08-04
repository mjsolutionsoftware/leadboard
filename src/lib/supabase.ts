import { createClient } from '@supabase/supabase-js';

const masterUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_MASTER || '';
const masterAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY_MASTER || '';

export const supabaseMaster = createClient(masterUrl, masterAnonKey);
