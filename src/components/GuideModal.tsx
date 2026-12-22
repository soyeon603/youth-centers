import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Step = { title: string; body: string; demo: React.ReactNode };

/** 단계별 사용 안내. 실제 화면과 같은 모양의 작은 그림으로 보여줘요. */
const makeSteps = (): Step[] => [
  {
    title: '필터는 접고 펼 수 있어요',
    body: '"필터 ▾" 줄을 누르면 나이·지역·분류·기능 필터가 펼쳐지고, 다시 누르면 접혀요. 접어 둬도 고른 조건은 한 줄로 보여요. 위쪽 빠른 찾기 칩(내 주변 무료공간 등)은 한 번 누르면 조건이 한꺼번에 걸려요.',
    demo: (
      <View style={d.box}>
        <View style={d.chipRow}>
          <Chip label="🟢 지금 열려 있음" blue />
          <Chip label="🛋 내 주변 무료공간" blue />
        </View>
        <View style={[d.bar, d.hl]}>
          <Text style={d.barStrong}>필터 ▾</Text>
          <Text style={d.barMuted}>나이 · 지역 · 분류 · 기능</Text>
          <Text style={d.barCount}>453곳</Text>
        </View>
        <Text style={d.tip}>👆 이 줄을 눌러 보세요</Text>
      </View>
    ),
  },
  {
    title: '나이와 지역을 정해요',
    body: '필터를 펼치면 만 나이(−/＋ 또는 프리셋)와 "📍 전체 지역"이 보여요. 지역을 누르면 시/도 → 시/군/구 순서로 고를 수 있고, 고르면 지도가 그 지역으로 이동해요. 위 검색창에 센터 이름이나 주소를 써도 돼요.',
    demo: (
      <View style={d.box}>
        <View style={d.rowBetween}>
          <Text style={d.label}>만 나이</Text>
          <View style={d.stepper}><Text style={d.stepBtn}>−</Text><Text style={d.age}>17세</Text><Text style={d.stepBtn}>＋</Text></View>
          <View style={[d.region, d.hl]}><Text style={d.regionText}>📍 충청남도 천안시</Text></View>
        </View>
        <View style={d.chipRow}>
          <Chip label="고등학생" on /><Chip label="대학생" /><Chip label="전체 나이" />
        </View>
        <Text style={d.tip}>👆 지역 버튼 → 시/도 → 시/군/구</Text>
      </View>
    ),
  },
  {
    title: '센터를 눌러 자세히 봐요',
    body: '지도의 점이나 왼쪽 목록의 센터를 누르면 요약 카드가 뜨고, 한 번 더 누르면 상세 화면이 열려요. 거리뷰(건물 모습), 공간별 이용 안내, 길찾기, 전화, 공유가 한곳에 있어요.',
    demo: (
      <View style={d.box}>
        <View style={[d.card, d.hl]}>
          <View style={d.rowBetween}>
            <Text style={d.cardType}>● 청소년수련관</Text>
            <Text style={d.badge}>예약 가능</Text>
          </View>
          <Text style={d.cardName}>천안시청소년수련관</Text>
          <Text style={d.cardAddr}>충청남도 천안시 동남구 중앙로 111</Text>
          <Text style={d.cardMeta}>와이파이, 충전, 카페, 무료공간</Text>
        </View>
        <Text style={d.tip}>👆 카드를 누르면 상세 화면으로 가요</Text>
      </View>
    ),
  },
  {
    title: '"예약 가능" 센터는 바로 예약해요',
    body: '카드에 파란 "예약 가능" 표시가 있는 센터는 상세 화면 아래쪽에 "예약하기" 버튼이 있어요. 누르면 그 센터의 대관·예약 안내 페이지가 열려요. 지금은 천안·아산·대전 유성·인천 서해구·영천의 센터 8곳이 연결돼 있고, 다른 지역은 확인되는 대로 늘려 갈게요.',
    demo: (
      <View style={d.box}>
        <View style={d.reserve}>
          <Text style={d.reserveText}>예약하기</Text>
          <Text style={d.reserveSub}>천안시청소년재단에서 대관·예약 방법 확인</Text>
        </View>
        <Text style={d.tip}>예약 가능 표시가 없는 센터는 전화나 홈페이지로 문의해 주세요</Text>
      </View>
    ),
  },
];

function Chip({ label, blue, on }: { label: string; blue?: boolean; on?: boolean }) {
  return (
    <View style={[d.chip, blue && d.chipBlue, on && d.chipOn]}>
      <Text style={[d.chipText, blue && d.chipTextBlue, on && d.chipTextOn]}>{label}</Text>
    </View>
  );
}

export function GuideModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const STEPS = makeSteps(); // 스타일(d)이 아래에 선언돼 있어 렌더 때 만들어요
  const last = i === STEPS.length - 1;
  const step = STEPS[i];

  const finish = () => {
    setI(0);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={finish}>
      <View style={s.backdrop}>
        <View style={s.card} accessibilityViewIsModal>
          <View style={s.head}>
            <Text style={s.kicker}>사용 방법 {i + 1} / {STEPS.length}</Text>
            <Pressable onPress={finish} hitSlop={10} accessibilityRole="button" accessibilityLabel="안내 닫기">
              <Text style={s.skip}>건너뛰기 ✕</Text>
            </Pressable>
          </View>
          <Text style={s.title}>{step.title}</Text>
          {step.demo}
          <Text style={s.body}>{step.body}</Text>
          <View style={s.dots}>
            {STEPS.map((_, k) => <View key={k} style={[s.dot, k === i && s.dotOn]} />)}
          </View>
          <View style={s.row}>
            {i > 0 ? (
              <Pressable style={s.prev} onPress={() => setI(i - 1)} accessibilityRole="button">
                <Text style={s.prevText}>이전</Text>
              </Pressable>
            ) : <View style={{ flex: 1 }} />}
            <Pressable style={s.next} onPress={() => (last ? finish() : setI(i + 1))} accessibilityRole="button">
              <Text style={s.nextText}>{last ? '시작하기' : '다음'}</Text>
            </Pressable>
          </View>
          <Text style={s.foot}>이 안내는 위쪽 "사용법" 버튼으로 다시 볼 수 있어요.</Text>
        </View>
      </View>
    </Modal>
  );
}

const BLUE = '#2f80ed';
const s = StyleSheet.create({
  // 반투명 어두운 배경: 뒤의 지도·목록이 은은하게 비쳐 보여요
  backdrop: { flex: 1, backgroundColor: 'rgba(15,20,28,0.62)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 460, backgroundColor: '#fff', borderRadius: 18, padding: 18, gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '700', color: BLUE },
  skip: { fontSize: 12, color: '#8a9099' },
  title: { fontSize: 18, fontWeight: '800', color: '#1b1f24' },
  body: { fontSize: 13.5, lineHeight: 21, color: '#444' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#d5d9df' },
  dotOn: { backgroundColor: BLUE, width: 18 },
  row: { flexDirection: 'row', gap: 8 },
  prev: { flex: 1, borderWidth: 1, borderColor: '#d5d9df', borderRadius: 11, paddingVertical: 12, alignItems: 'center' },
  prevText: { fontSize: 14, fontWeight: '600', color: '#333' },
  next: { flex: 2, backgroundColor: BLUE, borderRadius: 11, paddingVertical: 12, alignItems: 'center' },
  nextText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  foot: { fontSize: 11, color: '#9aa1a9', textAlign: 'center' },
});

// 안내용 작은 그림(실제 화면을 흉내 낸 것, 누를 수 없음)
const d = StyleSheet.create({
  box: { backgroundColor: '#f5f6f8', borderRadius: 12, padding: 12, gap: 10 },
  hl: { borderWidth: 2, borderColor: BLUE, borderRadius: 10 },
  chipRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#e9ecef' },
  chipBlue: { backgroundColor: '#eef4ff', borderWidth: 1, borderColor: '#cfe0ff' },
  chipOn: { backgroundColor: BLUE },
  chipText: { fontSize: 12, color: '#333' },
  chipTextBlue: { color: '#1f5fbf', fontWeight: '600' },
  chipTextOn: { color: '#fff', fontWeight: '600' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 9 },
  barStrong: { fontSize: 12.5, fontWeight: '700', color: '#333' },
  barMuted: { flex: 1, fontSize: 11.5, color: '#777' },
  barCount: { fontSize: 11.5, color: '#666' },
  tip: { fontSize: 12, color: BLUE, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 12, color: '#666' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#e9ecef', textAlign: 'center', lineHeight: 26, fontSize: 15, overflow: 'hidden' },
  age: { fontSize: 14, fontWeight: '700' },
  region: { paddingHorizontal: 9, paddingVertical: 6, backgroundColor: '#fff' },
  regionText: { fontSize: 12, color: BLUE, fontWeight: '600' },
  card: { backgroundColor: '#fff', padding: 11, gap: 3 },
  cardType: { fontSize: 11, color: '#666' },
  badge: { fontSize: 11, color: BLUE, fontWeight: '700' },
  cardName: { fontSize: 15, fontWeight: '800' },
  cardAddr: { fontSize: 12, color: '#555' },
  cardMeta: { fontSize: 11, color: '#777' },
  reserve: { backgroundColor: BLUE, borderRadius: 11, paddingVertical: 12, alignItems: 'center', gap: 3 },
  reserveText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  reserveSub: { color: '#dbe8ff', fontSize: 11 },
});
