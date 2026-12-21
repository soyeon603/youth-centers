import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** 저장(♥)한 센터 id 목록. 기기에만 저장됩니다(로그인 없음). */
type State = {
  ids: string[];
  toggle: (id: string) => void;
};

export const useFavorites = create<State>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] })),
    }),
    { name: 'favorites-v1', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
