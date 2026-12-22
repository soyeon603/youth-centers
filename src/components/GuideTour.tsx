import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

type Rect = { left: number; top: number; width: number; height: number };
type Step = { ids: string[]; title: string; body: string; hint?: string };

const STEPS: Step[] = [
  { ids: ['guide-filter-toggle'], title: '1. 필터 열기', body: '여기를 눌러 보세요. 나이·지역·분류·기능 필터가 펼쳐져요.', hint: '👆 눌러서 직접 열어 보세요' },
  { ids: ['guide-filter-toggle', 'guide-filter-body'], title: '2. 조건 고르기', body: '맨 위 📍 지역 버튼으로 시/도 → 시/군/구를 고르고, 만 나이를 조절해요. 분류·기능 칩도 눌러 보세요. 위 줄을 다시 누르면 접혀요.', hint: '직접 눌러 봐도 돼요' },
  { ids: ['guide-first-card'], title: '3. 센터 선택', body: '센터를 누르면 상세 화면이 열려요. 거리뷰, 공간별 이용 안내, 길찾기, 전화가 모여 있어요.' },
  { ids: ['guide-reserve'], title: '4. 예약하기', body: '"예약 가능" 센터에는 이 파란 버튼이 있어요. 누르면 그 센터의 대관·예약 안내 페이지가 열려요.', hint: '(예시로 예약 가능한 센터를 열어 둔 거예요)' },
];

const TIP_W = 340;
const PAD = 6;

/** 요소 여러 개를 감싸는 사각형 */
function union(rs: Rect[]): Rect {
  const l = Math.min(...rs.map((r) => r.left));
  const t = Math.min(...rs.map((r) => r.top));
  const r = Math.max(...rs.map((x) => x.left + x.width));
  const b = Math.max(...rs.map((x) => x.top + x.height));
  return { left: l, top: t, width: r - l, height: b - t };
}

/**
 * 실제 화면을 가리키는 단계별 안내(웹 전용).
 * 가리킨 부분은 구멍을 뚫어서 진짜로 눌러 볼 수 있고, 나머지는 어둡게 가려요.
 */
export function GuideTour({
  visible, onClose, step: i, setStep: setI, filterOpen, setFilterOpen, hasDemo, showDemo, hideDemo,
}: {
  step: number; // 현재 단계는 App이 들고 있어요(상세 화면으로 바뀌어도 투어가 이어지게)
  setStep: (n: number) => void;
  visible: boolean;
  onClose: () => void;
  filterOpen: boolean;
  setFilterOpen: (v: boolean) => void;
  hasDemo: boolean;
  showDemo: () => void;
  hideDemo: () => void;
}) {
  const { width: vw, height: vh } = useWindowDimensions();
  const [rect, setRect] = useState<Rect | null>(null);
  const steps = hasDemo ? STEPS : STEPS.slice(0, 3);
  const cur = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;

  // 사용자가 직접 필터를 열면 다음 단계로, 다시 접으면 1단계로
  useEffect(() => {
    if (!visible) return;
    if (i === 0 && filterOpen) setI(1);
    if (i === 1 && !filterOpen) setI(0);
  }, [visible, i, filterOpen]);

  // 가리킬 요소의 화면 위치 측정 (아직 안 그려졌으면 잠깐 재시도)
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    const measure = (again: boolean) => {
      const els = cur.ids.map((id) => document.getElementById(id));
      if (els.every(Boolean)) {
        (els[els.length - 1] as HTMLElement).scrollIntoView?.({ block: 'nearest' });
        const rs = els.map((e) => (e as HTMLElement).getBoundingClientRect()).map((r) => ({ left: r.left, top: r.top, width: r.width, height: r.height }));
        if (!cancelled) setRect(union(rs));
        if (again && !cancelled) timer = setTimeout(() => measure(false), 350); // 스크롤·애니메이션이 끝난 뒤 한 번 더
      } else if (tries++ < 25) {
        timer = setTimeout(() => measure(again), 100);
      } else if (!cancelled) {
        setRect(null);
      }
    };
    setRect(null);
    measure(true);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [visible, i, filterOpen, vw, vh, cur]);

  if (!visible) return null;

  const finish = () => {
    if (i >= 3) hideDemo();
    setFilterOpen(false);
    setI(0);
    onClose();
  };
  const next = () => {
    if (last) return finish();
    if (i === 0) setFilterOpen(true);
    if (i === 1) setFilterOpen(false);
    if (i === 2) showDemo();
    setI(i + 1);
  };
  const prev = () => {
    if (i === 1) setFilterOpen(false);
    if (i === 2) setFilterOpen(true);
    if (i === 3) hideDemo();
    setI(Math.max(0, i - 1));
  };

  const hole = rect && {
    left: Math.max(0, rect.left - PAD),
    top: Math.max(0, rect.top - PAD),
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };

  // 말풍선 위치: 오른쪽 → 아래 → 위 순서로 자리가 있는 곳, 없으면 화면 가운데
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const TIP_H = 190;
  let tip: { left: number; top: number } = { left: clamp((vw - TIP_W) / 2, 12, vw), top: clamp((vh - TIP_H) / 2, 12, vh) };
  if (hole) {
    if (hole.left + hole.width + 16 + TIP_W <= vw) {
      tip = { left: hole.left + hole.width + 16, top: clamp(hole.top, 12, vh - TIP_H - 12) };
    } else if (hole.top + hole.height + 16 + TIP_H <= vh) {
      tip = { left: clamp(hole.left, 12, vw - TIP_W - 12), top: hole.top + hole.height + 16 };
    } else {
      tip = { left: clamp(hole.left, 12, vw - TIP_W - 12), top: Math.max(12, hole.top - 16 - TIP_H) };
    }
  }

  return (
    <View style={s.overlay} pointerEvents="box-none">
      {hole ? (
        <>
          <View style={[s.dim, { left: 0, top: 0, right: 0, height: hole.top }]} />
          <View style={[s.dim, { left: 0, top: hole.top + hole.height, right: 0, bottom: 0 }]} />
          <View style={[s.dim, { left: 0, top: hole.top, width: hole.left, height: hole.height }]} />
          <View style={[s.dim, { left: hole.left + hole.width, top: hole.top, right: 0, height: hole.height }]} />
          <View pointerEvents="none" style={[s.ring, hole]} />
        </>
      ) : (
        <View style={[s.dim, StyleSheet.absoluteFill]} />
      )}
      <View style={[s.tip, tip]} accessibilityRole="alert">
        <View style={s.head}>
          <Text style={s.kicker}>사용 방법 {i + 1} / {steps.length}</Text>
          <Pressable onPress={finish} hitSlop={10} accessibilityRole="button" accessibilityLabel="안내 건너뛰기">
            <Text style={s.skip}>건너뛰기 ✕</Text>
          </Pressable>
        </View>
        <Text style={s.title}>{cur.title}</Text>
        <Text style={s.body}>{cur.body}</Text>
        {cur.hint ? <Text style={s.hint}>{cur.hint}</Text> : null}
        <View style={s.row}>
          {i > 0 ? (
            <Pressable style={s.prev} onPress={prev} accessibilityRole="button"><Text style={s.prevText}>이전</Text></Pressable>
          ) : null}
          <Pressable style={s.next} onPress={next} accessibilityRole="button">
            <Text style={s.nextText}>{last ? '마치기' : '다음'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const BLUE = '#2f80ed';
const s = StyleSheet.create({
  overlay: {
    position: Platform.OS === 'web' ? ('fixed' as 'absolute') : 'absolute',
    left: 0, top: 0, right: 0, bottom: 0, zIndex: 1000,
  },
  dim: { position: 'absolute', backgroundColor: 'rgba(15,20,28,0.62)' },
  ring: { position: 'absolute', borderWidth: 2, borderColor: BLUE, borderRadius: 10, backgroundColor: 'transparent' },
  tip: {
    position: 'absolute', width: TIP_W, backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 8,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 8px 28px rgba(0,0,0,0.28)' } as object) : null),
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '700', color: BLUE },
  skip: { fontSize: 12, color: '#8a9099' },
  title: { fontSize: 17, fontWeight: '800', color: '#1b1f24' },
  body: { fontSize: 13.5, lineHeight: 20, color: '#444' },
  hint: { fontSize: 12.5, color: BLUE, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  prev: { flex: 1, borderWidth: 1, borderColor: '#d5d9df', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  prevText: { fontSize: 14, fontWeight: '600', color: '#333' },
  next: { flex: 2, backgroundColor: BLUE, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  nextText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
