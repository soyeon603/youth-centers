import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { EMPTY_FILTERS, type Filters } from '../lib/filterCenters';
import type { QuickFilter } from '../lib/quickFilters';
import type { CenterType, Feature } from '../types';

type State = Filters & {
  setAge: (age: number | null) => void;
  toggleFeature: (f: Feature) => void;
  toggleType: (t: CenterType) => void;
  clearTypes: () => void;
  setRegion: (sido: string | null, sigungu?: string | null) => void;
  setNear: (km: number | null) => void;
  applyQuick: (q: QuickFilter) => void;
  reset: () => void;
};

export const useFilters = create<State>()(
  persist(
    (set) => ({
      ...EMPTY_FILTERS,
      setAge: (age) => set({ age }),
      toggleFeature: (f) =>
        set((s) => ({
          features: s.features.includes(f) ? s.features.filter((x) => x !== f) : [...s.features, f],
        })),
      toggleType: (t) =>
        set((s) => ({ types: s.types.includes(t) ? s.types.filter((x) => x !== t) : [...s.types, t] })),
      clearTypes: () => set({ types: [] }),
      // 지역을 고르면 '내 주변'은 해제 (둘은 함께 쓰면 헷갈림)
      setRegion: (sido, sigungu = null) => set(sido ? { sido, sigungu, nearKm: null } : { sido, sigungu }),
      setNear: (nearKm) => set(nearKm === null ? { nearKm } : { nearKm, sido: null, sigungu: null }),
      // 빠른 찾기: 나이는 유지, 나머지 조건은 프리셋으로 교체
      applyQuick: (q) => set({ ...q.set, types: [], sido: null, sigungu: null }),
      reset: () => set({ ...EMPTY_FILTERS }),
    }),
    {
      name: 'filters-v1',
      version: 3,
      // 이전 저장값에 없는 항목(types, nearKm)은 기본값으로 채움
      migrate: (persisted) => ({ ...EMPTY_FILTERS, ...(persisted as object) }) as State,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ age: s.age, features: s.features, types: s.types, sido: s.sido, sigungu: s.sigungu, nearKm: s.nearKm }),
    },
  ),
);
