import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { listSido, listSigungu } from '../lib/filterCenters';
import type { Center } from '../types';

/** 지역 선택 창: 왼쪽에서 시/도, 오른쪽에서 시/군/구를 골라요. 오른쪽을 눌러야 적용됩니다. */
export function RegionPicker({
  visible, onClose, centers, sido, sigungu, onPick,
}: {
  visible: boolean;
  onClose: () => void;
  centers: Center[];
  sido: string | null;
  sigungu: string | null;
  onPick: (sido: string | null, sigungu?: string | null) => void;
}) {
  const [view, setView] = useState<string | null>(sido);
  useEffect(() => {
    if (visible) setView(sido);
  }, [visible, sido]);

  const pick = (d: string | null, g: string | null = null) => {
    onPick(d, g);
    onClose();
  };
  const inView = centers.filter((c) => c.sido === view);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="바깥을 눌러 닫기" />
        <View style={s.card} accessibilityViewIsModal>
          <View style={s.head}>
            <Text style={s.title}>지역 선택</Text>
            <Pressable onPress={() => pick(null)} style={s.all} accessibilityRole="button">
              <Text style={s.allText}>전체 지역 보기</Text>
            </Pressable>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="지역 선택 닫기">
              <Text style={s.x}>✕</Text>
            </Pressable>
          </View>
          <View style={s.cols}>
            <ScrollView style={s.left}>
              {listSido(centers).map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setView(d)}
                  style={[s.sido, view === d && s.sidoOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: view === d }}
                >
                  <Text style={[s.sidoText, view === d && s.sidoTextOn]}>{d}</Text>
                  <Text style={s.num}>{centers.filter((c) => c.sido === d).length}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <ScrollView style={s.right} contentContainerStyle={s.grid}>
              {view ? (
                <>
                  <Opt label={`${view} 전체`} n={inView.length} on={sido === view && !sigungu} onPress={() => pick(view)} />
                  {listSigungu(centers, view).filter(Boolean).map((g) => (
                    <Opt
                      key={g}
                      label={g}
                      n={inView.filter((c) => c.sigungu === g).length}
                      on={sido === view && sigungu === g}
                      onPress={() => pick(view, g)}
                    />
                  ))}
                </>
              ) : (
                <Text style={s.empty}>← 왼쪽에서 시/도를 먼저 골라 주세요</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Opt({ label, n, on, onPress }: { label: string; n: number; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.opt, on && s.optOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[s.optText, on && s.optTextOn]}>{label}</Text>
      <Text style={[s.num, on && s.optTextOn]}>{n}</Text>
    </Pressable>
  );
}

const BLUE = '#2f80ed';
const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: 'rgba(15,20,28,0.5)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 620, height: 520, maxHeight: '90%', backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#e6e9ed' },
  title: { flex: 1, fontSize: 17, fontWeight: '800', color: '#1b1f24' },
  all: { borderWidth: 1, borderColor: '#d5d9df', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  allText: { fontSize: 13, fontWeight: '600', color: '#333' },
  x: { fontSize: 17, color: '#6b727b' },
  cols: { flex: 1, flexDirection: 'row' },
  left: { flexGrow: 0, flexShrink: 0, flexBasis: '38%', backgroundColor: '#f5f6f8' },
  sido: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: 16, paddingVertical: 12 },
  sidoOn: { backgroundColor: '#fff' },
  sidoText: { flexShrink: 1, fontSize: 14, color: '#444' },
  sidoTextOn: { color: BLUE, fontWeight: '700' },
  num: { fontSize: 12, color: '#6b727b' },
  right: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#d5d9df', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10 },
  optOn: { backgroundColor: BLUE, borderColor: BLUE },
  optText: { fontSize: 14, color: '#1b1f24' },
  optTextOn: { color: '#fff', fontWeight: '700' },
  empty: { fontSize: 14, color: '#6b727b', paddingVertical: 12 },
});
