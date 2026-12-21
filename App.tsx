import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CenterDetail } from './src/components/CenterDetail';
import { FilterBar } from './src/components/FilterBar';
import { ListScreen } from './src/components/ListScreen';
import { MapScreen } from './src/components/MapScreen';
import { useCenters } from './src/data/useCenters';
import { distanceKm, filterCenters } from './src/lib/filterCenters';
import { useFilters } from './src/store/filters';
import type { Center } from './src/types';

export default function App() {
  const { age, features, types, sido, sigungu, nearKm } = useFilters();
  const { centers: allCenters, isSample: usingSampleData } = useCenters();
  const [tab, setTab] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<Center | null>(null);
  const [detail, setDetail] = useState<Center | null>(null);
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

  const filtered = useMemo(
    () => filterCenters(allCenters, { age, features, types, sido, sigungu, nearKm }, me),
    [allCenters, age, features, types, sido, sigungu, nearKm, me],
  );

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
      <View style={s.header}>
        <Text style={s.title}>청소년·청년 센터</Text>
        <View style={s.tabs}>
          {(['map', 'list'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]}>
              <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t === 'map' ? '지도' : '목록'}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {usingSampleData && <Text style={s.banner}>샘플 데이터입니다 (실데이터는 data:build 후 표시)</Text>}
      <FilterBar centers={allCenters} count={filtered.length} locState={locState} onLocate={locate} />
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
  title: { fontSize: 19, fontWeight: '800' },
  tabs: { flexDirection: 'row', backgroundColor: '#f1f3f5', borderRadius: 16 },
  tab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  tabOn: { backgroundColor: '#2f80ed' },
  tabText: { fontSize: 13, color: '#333' },
  tabTextOn: { color: '#fff', fontWeight: '700' },
  banner: { backgroundColor: '#fff8e1', color: '#8a6d00', fontSize: 11, textAlign: 'center', paddingVertical: 3 },
});
