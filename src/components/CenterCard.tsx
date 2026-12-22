import { CenterImage } from './CenterImage';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { openStatus } from '../lib/openNow';
import { useFavorites } from '../store/favorites';
import { FEATURE_LABELS, TYPE_COLORS, TYPE_LABELS, type Center } from '../types';

export function CenterCard({ center, distance, onPress, withImage }: { center: Center; distance?: number; onPress: () => void; withImage?: boolean }) {
  const saved = useFavorites((st) => st.ids.includes(center.id));
  const toggle = useFavorites((st) => st.toggle);
  const open = openStatus(center.hours) === 'open';
  return (
    <Pressable onPress={onPress} style={s.card}>
      {withImage && <View style={{ marginBottom: 10 }}><CenterImage center={center} height={130} interactive={false} /></View>}
      <View style={s.top}>
        <View style={[s.dot, { backgroundColor: TYPE_COLORS[center.type] }]} />
        <Text style={s.type}>{TYPE_LABELS[center.type]}</Text>
        <Pressable
          onPress={() => toggle(center.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={saved ? '저장 해제' : '저장'}
        >
          <Text style={[s.heart, saved && s.heartOn]}>{saved ? '♥' : '♡'}</Text>
        </Pressable>
        {distance !== undefined && <Text style={s.dist}>{distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}</Text>}
      </View>
      <Text style={s.name}>
        {center.name}
        {open ? <Text style={s.openBadge}>  운영 중</Text> : null}
        {center.reservationUrl ? <Text style={s.badge}>  예약 가능</Text> : null}
      </Text>
      <Text style={s.addr} numberOfLines={1}>{center.address}</Text>
      <Text style={s.meta}>
        {/* 유형별 기본 연령은 모두 같은 값이라 카드에는 빼고 상세 화면에서만 보여줘요 */}
        {center.ageIsDefault ? '' : `만 ${center.ageMin}~${center.ageMax}세 · `}
        {center.features.length ? center.features.map((f) => FEATURE_LABELS[f]).join(', ') : '기능 정보 없음'}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', padding: 14, borderRadius: 12, gap: 3 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  type: { fontSize: 12, color: '#666', flex: 1 },
  heart: { fontSize: 20, color: '#999', marginRight: 6 },
  heartOn: { color: '#e5484d' },
  dist: { fontSize: 12, color: '#2f80ed', fontWeight: '600' },
  name: { fontSize: 16, fontWeight: '700' },
  openBadge: { fontSize: 12, fontWeight: '700', color: '#1f9d55' },
  badge: { fontSize: 12, fontWeight: '700', color: '#2f80ed' },
  addr: { fontSize: 13, color: '#555' },
  meta: { fontSize: 12, color: '#777', marginTop: 2 },
});
