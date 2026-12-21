import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { listSido, listSigungu, listTypes } from '../lib/filterCenters';
import { isQuickActive, NEAR_OPTIONS, QUICK_FILTERS, type QuickFilter } from '../lib/quickFilters';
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

/** 좁은 화면은 가로 스크롤, 넓은 화면(왼쪽 패널)은 줄바꿈해서 모두 보이게 */
function ChipRow({ wrap, children }: { wrap?: boolean; children: React.ReactNode }) {
  if (wrap) return <View style={[s.chips, s.chipsWrap]}>{children}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {children}
    </ScrollView>
  );
}

type LocState = 'idle' | 'locating' | 'denied' | 'ok';

export function FilterBar({
  centers, count, locState, onLocate, openOnly, onToggleOpen, wrap, open: openProp, onOpenChange,
}: { wrap?: boolean; open?: boolean; onOpenChange?: (v: boolean) => void; centers: Center[]; count: number; locState: LocState; onLocate: () => void; openOnly: boolean; onToggleOpen: () => void }) {
  const filters = useFilters();
  const { age, features, types, sido, sigungu, nearKm, setAge, toggleFeature, toggleType, clearTypes, setRegion, setNear, applyQuick, reset } = filters;
  const pickQuick = (q: QuickFilter) => {
    if (isQuickActive(q, filters)) return reset(); // 같은 칩을 다시 누르면 해제
    applyQuick(q);
    if (q.needsLocation && locState !== 'ok') onLocate();
  };
  const typeOptions = listTypes(centers);
  const [regionOpen, setRegionOpen] = useState(false);
  // 상세 필터는 기본으로 접어 두고, 요약 줄을 눌러 펼침
  // 바깥(사용 안내 투어)에서 열고 닫을 수 있게, open/onOpenChange를 주면 그쪽 상태를 따라요
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (u: boolean | ((v: boolean) => boolean)) => {
    const next = typeof u === 'function' ? u(open) : u;
    if (onOpenChange) onOpenChange(next);
    else setOpenState(next);
  };
  const regionLabel = sido ? (sigungu ? `${sido} ${sigungu}` : sido) : '전체 지역';
  const hasFilter = age !== null || features.length > 0 || types.length > 0 || !!sido || nearKm !== null;
  const summary = [
    age !== null ? `만 ${age}세` : null,
    sido ? regionLabel : null,
    nearKm !== null ? `내 주변 ${nearKm}km` : null,
    ...types.map((t) => TYPE_LABELS[t]),
    ...features.map((f) => FEATURE_LABELS[f]),
  ].filter(Boolean) as string[];

  return (
    <View style={s.wrap}>
      <ChipRow wrap={wrap}>
        <Pressable
          onPress={onToggleOpen}
          accessibilityRole="button"
          accessibilityState={{ selected: openOnly }}
          style={[s.quick, openOnly && s.quickOn]}
        >
          <Text style={[s.quickText, openOnly && s.quickTextOn]}>🟢 지금 열려 있음</Text>
        </Pressable>
        {QUICK_FILTERS.map((q) => {
          const on = isQuickActive(q, filters);
          return (
            <Pressable
              key={q.id}
              onPress={() => pickQuick(q)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[s.quick, on && s.quickOn]}
            >
              <Text style={[s.quickText, on && s.quickTextOn]}>{q.label}</Text>
            </Pressable>
          );
        })}
      </ChipRow>

      <View style={s.bar}>
        <Pressable
          id="guide-filter-toggle"
          style={s.toggle}
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={open ? '상세 필터 접기' : '상세 필터 펼치기'}
        >
          <Text style={s.toggleText}>{open ? '필터 접기 ▴' : '필터 ▾'}</Text>
          {!open && (
            <Text style={s.summary} numberOfLines={1}>
              {summary.length ? summary.join(' · ') : '나이 · 지역 · 분류 · 기능'}
            </Text>
          )}
        </Pressable>
        <Text style={s.count}>{count}곳</Text>
        {hasFilter && (
          <Pressable onPress={reset} hitSlop={8}>
            <Text style={s.reset}>초기화</Text>
          </Pressable>
        )}
      </View>
      {nearKm !== null && locState === 'ok' && count === 0 && nearKm < 20 && (
        <Text style={s.hint}>반경을 {NEAR_OPTIONS.find((k) => k > nearKm)}km로 넓혀 보세요</Text>
      )}

      {open && (
      <View id="guide-filter-body">
      {nearKm !== null && (
        <View style={s.nearRow}>
          <Text style={s.nearLabel}>
            {locState === 'ok' ? '내 위치에서' : locState === 'locating' ? '위치 확인 중…' : '위치 권한이 필요해요'}
          </Text>
          {locState === 'ok' ? (
            NEAR_OPTIONS.map((km) => (
              <Pressable key={km} onPress={() => setNear(km)} style={[s.km, nearKm === km && s.kmOn]}>
                <Text style={[s.kmText, nearKm === km && s.kmTextOn]}>{km}km</Text>
              </Pressable>
            ))
          ) : locState !== 'locating' ? (
            <Pressable onPress={onLocate} style={s.km}>
              <Text style={s.kmText}>위치 허용하기</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setNear(null)} style={s.nearOff}>
            <Text style={s.nearOffText}>거리 해제</Text>
          </Pressable>
        </View>
      )}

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

      <ChipRow wrap={wrap}>
        <Chip label="전체 나이" active={age === null} onPress={() => setAge(null)} />
        {AGE_PRESETS.map((p) => (
          <Chip key={p.label} label={p.label} active={age === p.age} onPress={() => setAge(p.age)} />
        ))}
      </ChipRow>
      <ChipRow wrap={wrap}>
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
      </ChipRow>
      <ChipRow wrap={wrap}>
        {FEATURES.map((f) => (
          <Chip key={f} label={FEATURE_LABELS[f]} active={features.includes(f)} onPress={() => toggleFeature(f)} />
        ))}
      </ChipRow>
      </View>
      )}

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
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#f1f3f5' },
  chipOn: { backgroundColor: '#2f80ed' },
  chipText: { fontSize: 13, color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 6 },
  toggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#333' },
  summary: { flex: 1, fontSize: 12, color: '#777' },
  hint: { fontSize: 12, color: '#eb5757', paddingHorizontal: 12, paddingBottom: 4 },
  quick: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#cfe0ff' },
  quickOn: { backgroundColor: '#2f80ed', borderColor: '#2f80ed' },
  quickText: { fontSize: 13, color: '#1f5fbf', fontWeight: '600' },
  quickTextOn: { color: '#fff' },
  nearRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 4, flexWrap: 'wrap' },
  nearLabel: { fontSize: 12, color: '#555' },
  km: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: '#f1f3f5' },
  kmOn: { backgroundColor: '#1f5fbf' },
  kmText: { fontSize: 12, color: '#333' },
  kmTextOn: { color: '#fff', fontWeight: '700' },
  nearOff: { marginLeft: 'auto' },
  nearOffText: { fontSize: 12, color: '#eb5757' },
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
