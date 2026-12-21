import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { EMPTY_FILTERS, type Filters } from '../lib/filterCenters';
import type { CenterType, Feature } from '../types';

type State = Filters & {
  setAge: (age: number | null) => void;
  toggleFeature: (f: Feature) => void;
  toggleType: (t: CenterType) => void;
  clearTypes: () => void;
  setRegion: (sido: string | null, sigungu?: string | null) => void;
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
      setRegion: (sido, sigungu = null) => set({ sido, sigungu }),
      reset: () => set({ ...EMPTY_FILTERS }),
    }),
    {
      name: 'filters-v1',
      version: 2,
      // v1 저장값에는 types 가 없음 → 빈 배열로 채움
      migrate: (persisted) => ({ ...EMPTY_FILTERS, ...(persisted as object) }) as State,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ age: s.age, features: s.features, types: s.types, sido: s.sido, sigungu: s.sigungu }),
    },
  ),
);
