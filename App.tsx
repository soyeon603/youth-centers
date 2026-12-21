import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CenterDetail } from './src/components/CenterDetail';
import { FeedbackModal } from './src/components/FeedbackModal';
import { FilterBar } from './src/components/FilterBar';
import { ListScreen } from './src/components/ListScreen';
import { MapScreen } from './src/components/MapScreen';
import { useCenters } from './src/data/useCenters';
import { distanceKm, filterCenters } from './src/lib/filterCenters';
import { openStatus } from './src/lib/openNow';
import { sharedCenterIdFromUrl } from './src/lib/shareCenter';
import { useFavorites } from './src/store/favorites';
import { useFilters } from './src/store/filters';
import type { Center } from './src/types';

export default function App() {
  const { age, features, types, sido, sigungu, nearKm } = useFilters();
  const { centers: allCenters, isSample: usingSampleData } = useCenters();
  const [tab, setTab] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<Center | null>(null);
  const [detail, setDetail] = useState<Center | null>(null);
  const [favOnly, setFavOnly] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  // '지금 열려 있음'은 1분마다 다시 계산
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const favIds = useFavorites((st) => st.ids);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);

  const [locState, setLocState] = useState<'idle' | 'locating' | 'denied' | 'ok'>('idle');

  // 내 위치 요청 (앱 시작 시 1회, '내 주변' 빠른 찾기를 누를 때 다시)
  const locate = useCallback(async () => {
    try {
      setLocState('locating');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setLocState('denied');
      const p = await Location.getCurrentPositionAsync({});
      setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
      setLocState('ok');
    } catch {
      setLocState('denied');
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  const matched = useMemo(
    () => filterCenters(allCenters, { age, features, types, sido, sigungu, nearKm }, me),
    [allCenters, age, features, types, sido, sigungu, nearKm, me],
  );
  // '♥ 저장한 곳'만 보기 (다른 필터와 함께 적용)
  const filtered = useMemo(() => {
    let list = favOnly ? matched.filter((c) => favIds.includes(c.id)) : matched;
    // 운영시간을 해석할 수 있고 지금 운영 중인 센터만 (알 수 없는 곳은 제외)
    if (openOnly) list = list.filter((c) => openStatus(c.hours, new Date(nowMs)) === 'open');
    return list;
  }, [matched, favOnly, favIds, openOnly, nowMs]);

  // 공유 링크(?c=센터id)로 들어오면 그 센터 상세를 바로 열기
  const sharedId = useMemo(sharedCenterIdFromUrl, []);
  useEffect(() => {
    if (!sharedId) return;
    const c = allCenters.find((x) => x.id === sharedId);
    if (c) setDetail(c);
  }, [sharedId, allCenters]);

  // 데이터에 있는 가장 높은 이용 연령 (이보다 높은 나이를 고르면 안내)
  const maxAgeInData = useMemo(() => allCenters.reduce((m, c) => Math.max(m, c.ageMax), 0), [allCenters]);

  const distances = useMemo(() => {
    const d: Record<string, number> = {};
    if (me) filtered.forEach((c) => (d[c.id] = distanceKm(me.lat, me.lng, c.lat, c.lng)));
    return d;
  }, [filtered, me]);

  const sorted = useMemo(
    () => (me ? [...filtered].sort((a, b) => distances[a.id] - distances[b.id]) : filtered),
    [filtered, distances, me],
  );

  useEffect(() => {
    if (selected && !filtered.some((c) => c.id === selected.id)) setSelected(null);
  }, [filtered, selected]);

  if (detail) return <CenterDetail center={detail} onBack={() => setDetail(null)} />;

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <FeedbackModal visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <View style={s.header}>
        <Text style={s.title} numberOfLines={1}>청소년·청년 센터</Text>
        <View style={s.headerRight}>
          <Pressable onPress={() => setFeedbackOpen(true)} style={s.mailBtn} accessibilityRole="button" accessibilityLabel="문의·수정 요청">
            <Text style={s.mailText}>✉</Text>
          </Pressable>
          <Pressable onPress={() => setFavOnly((v) => !v)} style={[s.favBtn, favOnly && s.favBtnOn]} accessibilityRole="button">
            <Text style={[s.favText, favOnly && s.favTextOn]}>{favOnly ? '♥' : '♡'} {favIds.length}</Text>
          </Pressable>
        <View style={s.tabs}>
          {(['map', 'list'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]}>
              <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t === 'map' ? '지도' : '목록'}</Text>
            </Pressable>
          ))}
        </View>
        </View>
      </View>
      {usingSampleData && <Text style={s.banner}>샘플 데이터입니다 (실데이터는 data:build 후 표시)</Text>}
      <FilterBar centers={allCenters} count={filtered.length} locState={locState} onLocate={locate} openOnly={openOnly} onToggleOpen={() => setOpenOnly((v) => !v)} />
      {age !== null && maxAgeInData > 0 && age > maxAgeInData && matched.length === 0 && (
        <Text style={s.hint}>
          만 {age}세가 이용할 수 있는 센터가 없어요. 이 앱의 센터는 청소년시설·꿈드림센터 중심이라 이용 연령이 만 {maxAgeInData}세까지예요.
        </Text>
      )}
      {openOnly && (
        <Text style={s.hint}>
          운영시간이 확인된 센터 중 지금 운영 중인 곳만 보여요. 운영시간을 모르는 센터는 빠져 있고, 공휴일·임시휴관은 반영되지 않아요.
        </Text>
      )}
      {favOnly && filtered.length === 0 && (
        <Text style={s.hint}>저장한 센터가 없어요. 센터 카드의 ♡를 눌러 저장해 보세요.</Text>
      )}
      <View style={{ flex: 1 }}>
        {tab === 'map' ? (
          <MapScreen centers={filtered} selected={selected} onSelect={setSelected} onOpen={setDetail} me={me} />
        ) : (
          <ListScreen centers={sorted} distances={distances} onOpen={setDetail} />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  header: { paddingTop: 54, paddingHorizontal: 14, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 19, fontWeight: '800', flexShrink: 1 },
  mailBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#f1f3f5', alignItems: 'center', justifyContent: 'center' },
  mailText: { fontSize: 14, color: '#555' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  favBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: '#f1f3f5' },
  favBtnOn: { backgroundColor: '#fff1f1' },
  favText: { fontSize: 13, color: '#555', fontWeight: '600' },
  favTextOn: { color: '#e5484d' },
  hint: { backgroundColor: '#eef5ff', color: '#2a5db0', fontSize: 12, paddingHorizontal: 14, paddingVertical: 8, lineHeight: 17 },
  tabs: { flexDirection: 'row', backgroundColor: '#f1f3f5', borderRadius: 16 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  tabOn: { backgroundColor: '#2f80ed' },
  tabText: { fontSize: 13, color: '#333' },
  tabTextOn: { color: '#fff', fontWeight: '700' },
  banner: { backgroundColor: '#fff8e1', color: '#8a6d00', fontSize: 11, textAlign: 'center', paddingVertical: 3 },
});
