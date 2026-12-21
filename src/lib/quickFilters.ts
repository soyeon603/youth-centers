import type { Filters } from './filterCenters';
import type { Feature } from '../types';

export type QuickFilter = {
  id: string;
  label: string;
  /** 적용할 조건 (나이는 유지하고 나머지는 이 값으로 바꿈) */
  set: Pick<Filters, 'features' | 'nearKm'>;
  needsLocation: boolean;
};

export const QUICK_FILTERS: QuickFilter[] = [
  { id: 'near_free', label: '🛋 내 주변 무료공간', set: { features: ['free_space'], nearKm: 5 }, needsLocation: true },
  { id: 'near_cafe', label: '☕ 내 주변 카페', set: { features: ['cafe'], nearKm: 5 }, needsLocation: true },
  { id: 'near', label: '📍 내 주변 5km', set: { features: [], nearKm: 5 }, needsLocation: true },
  { id: 'study', label: '📚 공부할 곳', set: { features: ['study'], nearKm: null }, needsLocation: false },
  { id: 'talk', label: '💬 상담 받을 곳', set: { features: ['counseling'], nearKm: null }, needsLocation: false },
];

export const NEAR_OPTIONS = [3, 5, 10, 20];

const sameSet = (a: Feature[], b: Feature[]) => a.length === b.length && a.every((x) => b.includes(x));

/** 현재 필터가 이 빠른 찾기와 같은 상태인지 (반경은 달라도 '내 주변' 계열이면 같은 것으로 봄) */
export function isQuickActive(q: QuickFilter, f: Filters): boolean {
  const nearMatch = q.set.nearKm === null ? f.nearKm === null : f.nearKm !== null;
  return nearMatch && sameSet(q.set.features, f.features) && f.types.length === 0 && !f.sido;
}
