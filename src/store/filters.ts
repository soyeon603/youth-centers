import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { EMPTY_FILTERS, type Filters } from '../lib/filterCenters';
import type { Feature } from '../types';

type State = Filters & {
  setAge: (age: number | null) => void;
  toggleFeature: (f: Feature) => void;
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
      setRegion: (sido, sigungu = null) => set({ sido, sigungu }),
      reset: () => set({ ...EMPTY_FILTERS }),
    }),
    {
      name: 'filters-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ age: s.age, features: s.features, sido: s.sido, sigungu: s.sigungu }),
    },
  ),
);
