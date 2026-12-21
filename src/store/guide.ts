import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** 처음 접속 안내(사용법 팝업)를 봤는지. 기기에만 저장됩니다. */
type State = {
  seen: boolean;
  hydrated: boolean; // 저장값을 다 읽은 뒤에만 팝업 여부를 판단(깜빡임 방지)
  markSeen: () => void;
};

export const useGuide = create<State>()(
  persist(
    (set) => ({
      seen: false,
      hydrated: false,
      markSeen: () => set({ seen: true }),
    }),
    {
      name: 'guide-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ seen: s.seen }),
      onRehydrateStorage: () => () => useGuide.setState({ hydrated: true }),
    },
  ),
);
