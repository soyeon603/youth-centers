import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { listSido, listSigungu, listTypes } from '../lib/filterCenters';
import { useFilters } from '../store/filters';
import { AGE_PRESETS, FEATURE_LABELS, TYPE_COLORS, TYPE_LABELS, type Center, type Feature } from '../types';

const FEATURES = Object.keys(FEATURE_LABELS) as Feature[];

function Chip({ label, active, onPress, dot }: { label: string; active: boolean; onPress: () => void; dot?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[s.chip, active && s.chipOn, dot ? s.chipWithDot : null]}
    >
      {dot && <View style={[s.dot, { backgroundColor: dot }, active && s.dotOn]} />}
      <Text style={[s.chipText, active && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function FilterBar({ centers, count }: { centers: Center[]; count: number }) {
  const { age, features, types, sido, sigungu, setAge, toggleFeature, toggleType, clearTypes, setRegion, reset } = useFilters();
  const typeOptions = listTypes(centers);
  const [regionOpen, setRegionOpen] = useState(false);
  const regionLabel = sido ? (sigungu ? `${sido} ${sigungu}` : sido) : '전체 지역';
  const hasFilter = age !== null || features.length > 0 || types.length > 0 || !!sido;

  return (
    <View style={s.wrap}>
      <View style={s.row}>
        <Text style={s.label}>만 나이</Text>
        <Pressable accessibilityLabel="나이 줄이기" style={s.step} onPress={() => setAge(Math.max(5, (age ?? 18) - 1))}>
          <Text style={s.stepText}>−</Text>
        </Pressable>
        <Text style={s.age}>{age === null ? '전체' : `${age}세`}</Text>
        <Pressable accessibilityLabel="나이 늘리기" style={s.step} onPress={() => setAge(Math.min(39, (age ?? 18) + 1))}>
          <Text style={s.stepText}>＋</Text>
        </Pressable>
        <Pressable style={s.region} onPress={() => setRegionOpen(true)}>
          <Text style={s.regionText} numberOfLines={1}>📍 {regionLabel}</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        <Chip label="전체 나이" active={age === null} onPress={() => setAge(null)} />
        {AGE_PRESETS.map((p) => (
          <Chip key={p.label} label={p.label} active={age === p.age} onPress={() => setAge(p.age)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        <Chip label="전체 분류" active={types.length === 0} onPress={clearTypes} />
        {typeOptions.map(({ type, count: n }) => (
          <Chip
            key={type}
            label={`${TYPE_LABELS[type]} ${n}`}
            dot={TYPE_COLORS[type]}
            active={types.includes(type)}
            onPress={() => toggleType(type)}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {FEATURES.map((f) => (
          <Chip key={f} label={FEATURE_LABELS[f]} active={features.includes(f)} onPress={() => toggleFeature(f)} />
        ))}
      </ScrollView>

      <View style={s.footer}>
        <Text style={s.count}>{count}곳</Text>
        {hasFilter && (
          <Pressable onPress={reset}>
            <Text style={s.reset}>필터 초기화</Text>
          </Pressable>
        )}
      </View>

      <Modal visible={regionOpen} animationType="slide" transparent onRequestClose={() => setRegionOpen(false)}>
        <View style={s.modalBg}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>지역 선택</Text>
            <ScrollView>
              <Pressable style={s.opt} onPress={() => { setRegion(null); setRegionOpen(false); }}>
                <Text style={s.optText}>전체 지역</Text>
              </Pressable>
              {listSido(centers).map((d) => (
                <View key={d}>
                  <Pressable style={s.opt} onPress={() => { setRegion(d); if (listSigungu(centers, d).length === 0) setRegionOpen(false); }}>
                    <Text style={[s.optText, sido === d && s.optOn]}>{d}</Text>
                  </Pressable>
                  {sido === d &&
                    listSigungu(centers, d).map((g) => (
                      <Pressable key={g} style={[s.opt, s.sub]} onPress={() => { setRegion(d, g); setRegionOpen(false); }}>
                        <Text style={[s.optText, sigungu === g && s.optOn]}>{g}</Text>
                      </Pressable>
                    ))}
                </View>
              ))}
            </ScrollView>
            <Pressable style={s.close} onPress={() => setRegionOpen(false)}>
              <Text style={s.closeText}>닫기</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: '#fff', paddingTop: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#eee' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  label: { fontSize: 13, color: '#666' },
  step: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f1f3f5', alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18, fontWeight: '600' },
  age: { minWidth: 44, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  region: { flex: 1, alignItems: 'flex-end' },
  regionText: { fontSize: 13, color: '#2f80ed', fontWeight: '600' },
  chips: { paddingHorizontal: 12, paddingVertical: 4, gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#f1f3f5' },
  chipOn: { backgroundColor: '#2f80ed' },
  chipText: { fontSize: 13, color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  chipWithDot: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { borderWidth: 1, borderColor: '#fff' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 2 },
  count: { fontSize: 12, color: '#666' },
  reset: { fontSize: 12, color: '#eb5757' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', maxHeight: '75%', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16 },
  modalTitle: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  opt: { paddingVertical: 12 },
  sub: { paddingLeft: 20 },
  optText: { fontSize: 15 },
  optOn: { color: '#2f80ed', fontWeight: '700' },
  close: { marginTop: 8, padding: 12, alignItems: 'center', backgroundColor: '#f1f3f5', borderRadius: 10 },
  closeText: { fontWeight: '600' },
});
