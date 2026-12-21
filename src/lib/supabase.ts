import { createClient } from '@supabase/supabase-js';

// publishable 키는 앱/웹에 노출돼도 되는 공개 키입니다. centers 테이블은 RLS로 읽기만 허용돼 있어요.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
