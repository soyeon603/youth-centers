import { Platform } from 'react-native';
import { supabase } from './supabase';

export type FeedbackResult = 'ok' | 'too_soon' | 'unavailable' | 'error';

const COOLDOWN_MS = 30_000; // 연속 전송 방지
let lastSentAt = 0;

/** 문의·수정 요청을 Supabase `feedback` 테이블에 저장합니다. (쓰기 전용, 읽기는 막혀 있음) */
export async function sendFeedback(input: { message: string; contact?: string; centerId?: string }): Promise<FeedbackResult> {
  const message = input.message.trim();
  if (!message || message.length > 1000) return 'error';
  if (!supabase) return 'unavailable';
  if (Date.now() - lastSentAt < COOLDOWN_MS) return 'too_soon';
  const { error } = await supabase.from('feedback').insert({
    message,
    contact: input.contact?.trim() ? input.contact.trim().slice(0, 200) : null,
    center_id: input.centerId ?? null,
    platform: Platform.OS,
  });
  if (error) return 'error';
  lastSentAt = Date.now();
  return 'ok';
}
