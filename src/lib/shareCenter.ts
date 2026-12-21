import { Platform, Share } from 'react-native';
import type { Center } from '../types';

const SITE = 'https://youth-centers.vercel.app';

/** 센터 공유 링크. 열면 해당 센터 상세가 바로 뜹니다. */
export function centerShareUrl(c: Center): string {
  const base = Platform.OS === 'web' && typeof location !== 'undefined' ? location.origin : SITE;
  return `${base}/?c=${encodeURIComponent(c.id)}`;
}

/** 공유 시트(지원 시) → 없으면 링크 복사. 결과 문구를 돌려줍니다. */
export async function shareCenter(c: Center): Promise<string> {
  const url = centerShareUrl(c);
  const text = `${c.name} · 만 ${c.ageMin}~${c.ageMax}세`;
  try {
    if (Platform.OS === 'web') {
      const nav = navigator as Navigator & { share?: (d: object) => Promise<void> };
      if (nav.share) {
        await nav.share({ title: c.name, text, url });
        return '공유했어요';
      }
      await navigator.clipboard.writeText(url);
      return '링크를 복사했어요';
    }
    await Share.share({ message: `${text}\n${url}` });
    return '공유했어요';
  } catch {
    return ''; // 사용자가 공유 창을 닫은 경우 등
  }
}

/** 웹에서 ?c=센터id 로 들어온 경우 그 id */
export function sharedCenterIdFromUrl(): string | null {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return null;
  return new URLSearchParams(location.search).get('c');
}
