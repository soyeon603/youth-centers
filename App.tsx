import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { CenterDetail } from './src/components/CenterDetail';
import { FeedbackModal } from './src/components/FeedbackModal';
import { FilterBar } from './src/components/FilterBar';
import { GuideModal } from './src/components/GuideModal';
import { GuideTour } from './src/components/GuideTour';
import { ListScreen } from './src/components/ListScreen';
import { MapScreen } from './src/components/MapScreen';
import { useCenters } from './src/data/useCenters';
import { distanceKm, filterCenters } from './src/lib/filterCenters';
import { openStatus } from './src/lib/openNow';
import { sharedCenterIdFromUrl } from './src/lib/shareCenter';
import type { QuickFilter } from './src/lib/quickFilters';
import { searchRank, sortCenters } from './src/lib/searchCenters';
import { useFavorites } from './src/store/favorites';
import { useFilters } from './src/store/filters';
import { useGuide } from './src/store/guide';
import type { Center } from './src/types';

export default function App() {
  const { age, features, types, sido, sigungu, nearKm, setNear, applyQuick } = useFilters();
  const { centers: allCenters, isSample: usingSampleData } = useCenters();
  const [tab, setTab] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<Center | null>(null);
  const [detail, setDetail] = useState<Center | null>(null);
  const [favOnly, setFavOnly] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [query, setQuery] = useState('');
  // 처음 접속하면 사용 안내 팝업을 띄우고, 닫으면 기억해서 다시 띄우지 않음 ('사용법' 버튼으로 다시 볼 수 있음)
  const guideSeen = useGuide((st) => st.seen);
  const guideReady = useGuide((st) => st.hydrated);
  const markGuideSeen = useGuide((st) => st.markSeen);
  const [guideOpen, setGuideOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const openGuide = useCallback(() => {
    setTourStep(0);
    setFilterOpen(false);
    setGuideOpen(true);
  }, []);
  const [filterOpen, setFilterOpen] = useState(false); // 필터 접기/펼치기(사용 안내 투어에서도 열고 닫음)
  useEffect(() => {
    // 처음 접속한 사람에게는 공유 링크로 들어왔더라도 안내를 먼저 띄움 (끝나면 그 센터 상세가 열려요)
    if (guideReady && !guideSeen) openGuide();
  }, [guideReady, guideSeen, openGuide]);
  const closeGuide = () => {
    setGuideOpen(false);
    markGuideSeen();
  };
  // 넓은 화면(PC)은 지도 사이트처럼: 상단 바 + 왼쪽 패널(필터·목록) + 오른쪽 지도
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 900;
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

  // 내 위치 요청 (앱 시작 시 1회, '내 주변' 빠른 찾기를 누를 때 다시). 위치를 받으면 true
  const locate = useCallback(async (): Promise<boolean> => {
    try {
      setLocState('locating');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocState('denied');
        return false;
      }
      // 허용했는데도 기기가 위치를 못 주면 계속 기다리지 않음
      const p = await Promise.race([
        Location.getCurrentPositionAsync({}),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 15_000)),
      ]);
      setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
      setLocState('ok');
      return true;
    } catch {
      setLocState('denied');
      return false;
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  // '내 주변'을 눌렀는데 위치를 못 받으면 필터를 걸지 않고 안내만 보여줌
  const [nearNotice, setNearNotice] = useState<'none' | 'waiting' | 'blocked'>('none');
  const [regionOpen, setRegionOpen] = useState(false);
  const pickReq = useRef(0); // 위치를 기다리는 동안 다른 칩을 누르면 이전 요청은 무시
  const pickQuick = async (q: QuickFilter) => {
    const req = ++pickReq.current;
    if (q.needsLocation && !me) {
      setNearNotice('waiting');
      const ok = await locate();
      if (req !== pickReq.current) return;
      if (!ok) return setNearNotice('blocked');
    }
    setNearNotice('none');
    applyQuick(q);
  };
  // 지난번에 저장된 '내 주변' 조건이 있는데 이번엔 위치를 못 받은 경우도 같은 안내
  useEffect(() => {
    if (locState === 'denied' && nearKm !== null) {
      setNear(null);
      setNearNotice('blocked');
    }
  }, [locState, nearKm, setNear]);
  // 지역을 고르면 안내를 닫음
  useEffect(() => {
    if (!sido) return;
    pickReq.current++;
    setNearNotice('none');
  }, [sido, sigungu]);

  const matched = useMemo(
    () => filterCenters(allCenters, { age, features, types, sido, sigungu, nearKm }, me),
    [allCenters, age, features, types, sido, sigungu, nearKm, me],
  );
  // '♥ 저장한 곳'만 보기 (다른 필터와 함께 적용)
  const filtered = useMemo(() => {
    let list = favOnly ? matched.filter((c) => favIds.includes(c.id)) : matched;
    // 운영시간을 해석할 수 있고 지금 운영 중인 센터만 (알 수 없는 곳은 제외)
    if (openOnly) list = list.filter((c) => openStatus(c.hours, new Date(nowMs)) === 'open');
    // 지역·이름·주소 검색 (공백 무시)
    if (query.trim()) list = list.filter((c) => searchRank(c, query) !== null);
    return list;
  }, [matched, favOnly, favIds, openOnly, nowMs, query]);

  // 공유 링크(?c=센터id)로 들어오면 그 센터 상세를 바로 열기
  const sharedId = useMemo(sharedCenterIdFromUrl, []);
  // 첫 방문이면 안내(투어)를 먼저 보여주고, 끝난 뒤(guideSeen)에 그 센터 상세를 엽니다. 한 번만 열어요.
  const sharedOpened = useRef(false);
  useEffect(() => {
    if (!sharedId || sharedOpened.current || !guideReady || !guideSeen) return;
    const c = allCenters.find((x) => x.id === sharedId);
    if (c) {
      sharedOpened.current = true;
      setDetail(c);
    }
  }, [sharedId, allCenters, guideReady, guideSeen]);

  // 데이터에 있는 가장 높은 이용 연령 (이보다 높은 나이를 고르면 안내)
  const maxAgeInData = useMemo(() => allCenters.reduce((m, c) => Math.max(m, c.ageMax), 0), [allCenters]);

  const distances = useMemo(() => {
    const d: Record<string, number> = {};
    if (me) filtered.forEach((c) => (d[c.id] = distanceKm(me.lat, me.lng, c.lat, c.lng)));
    return d;
  }, [filtered, me]);

  // 검색어와 지역 이름이 맞는 곳 먼저, 같은 순위에서는 가까운 순
  const sorted = useMemo(() => sortCenters(filtered, query, distances), [filtered, query, distances]);

  useEffect(() => {
    if (selected && !filtered.some((c) => c.id === selected.id)) setSelected(null);
  }, [filtered, selected]);

  // 사용 안내: 웹은 실제 화면을 가리키는 투어, 앱은 기존 팝업
  const demoCenter = allCenters.find((c) => c.reservationUrl) ?? null;
  const guideNode =
    Platform.OS === 'web' ? (
      <GuideTour
        visible={guideOpen}
        onClose={closeGuide}
        step={tourStep}
        setStep={setTourStep}
        filterOpen={filterOpen}
        setFilterOpen={setFilterOpen}
        hasDemo={!!demoCenter}
        showDemo={() => demoCenter && setDetail(demoCenter)}
        hideDemo={() => setDetail(null)}
      />
    ) : (
      <GuideModal visible={guideOpen} onClose={closeGuide} />
    );

  if (detail) {
    return (
      <View style={{ flex: 1 }}>
        <CenterDetail center={detail} onBack={() => setDetail(null)} />
        {guideNode}
      </View>
    );
  }

  const brand = (
    <View style={s.brand}>
      <View style={s.logo}><Text style={s.logoText}>센</Text></View>
      <Text style={s.title} numberOfLines={1}>청소년·청년 센터</Text>
    </View>
  );
  const search = (
    <View style={[s.searchBox, wide && s.searchBoxWide]}>
      <Text style={s.searchIcon}>🔍</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="센터 이름이나 주소로 검색"
        placeholderTextColor="#9aa1a9"
        style={s.searchInput}
        returnKeyType="search"
        accessibilityLabel="센터 검색"
      />
      {query ? (
        <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="검색어 지우기">
          <Text style={s.clear}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
  const actions = (
    <View style={s.actions}>
      <Pressable onPress={openGuide} style={s.navBtn} accessibilityRole="button" accessibilityLabel="사용법 보기">
        <Text style={s.navText}>사용법</Text>
      </Pressable>
      <Pressable onPress={() => setFeedbackOpen(true)} style={s.navBtn} accessibilityRole="button" accessibilityLabel="문의·수정 요청">
        <Text style={s.navText}>문의사항</Text>
      </Pressable>
      <Pressable onPress={() => setFavOnly((v) => !v)} style={[s.navBtn, favOnly && s.navBtnOn]} accessibilityRole="button" accessibilityLabel="저장한 센터만 보기">
        <Text style={[s.navText, favOnly && s.navTextOn]}>{favOnly ? '♥' : '♡'} {wide ? '저장 ' : ''}{favIds.length}</Text>
      </Pressable>
    </View>
  );
  const tabs = (
    <View style={s.tabs}>
      {(['map', 'list'] as const).map((t) => (
        <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, tab === t && s.tabOn]} accessibilityRole="button">
          <Text style={[s.tabText, tab === t && s.tabTextOn]}>{t === 'map' ? '지도' : '목록'}</Text>
        </Pressable>
      ))}
    </View>
  );
  const hints = (
    <>
      {nearNotice === 'waiting' && <Text style={s.hint}>내 위치를 확인하는 중이에요. 브라우저가 물어보면 위치를 허용해 주세요.</Text>}
      {nearNotice === 'blocked' && (
        <View style={s.locNotice} accessibilityRole="alert">
          <Text style={s.locText}>위치 권한이 필요해요.{'\n'}브라우저 설정에서 허용하거나 지역으로 골라 주세요</Text>
          <View style={s.locRow}>
            <Pressable
              onPress={() => {
                setFilterOpen(true);
                setRegionOpen(true);
              }}
              style={s.locBtn}
              accessibilityRole="button"
            >
              <Text style={s.locBtnText}>지역으로 고르기</Text>
            </Pressable>
            <Pressable onPress={() => setNearNotice('none')} hitSlop={8} accessibilityRole="button">
              <Text style={s.locClose}>닫기</Text>
            </Pressable>
          </View>
        </View>
      )}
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
    </>
  );
  const filterBar = (
    <FilterBar
      wrap={wide}
      open={filterOpen}
      onOpenChange={setFilterOpen}
      centers={allCenters}
      count={filtered.length}
      locState={locState}
      onPickQuick={pickQuick}
      regionOpen={regionOpen}
      setRegionOpen={setRegionOpen}
      openOnly={openOnly}
      onToggleOpen={() => setOpenOnly((v) => !v)}
    />
  );

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <FeedbackModal visible={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      {guideNode}
      {wide ? (
        <View style={[s.topBar, s.topBarWide]}>
          {brand}
          {search}
          {actions}
        </View>
      ) : (
        <View style={s.topBar}>
          <View style={s.row}>{brand}{actions}</View>
          <View style={[s.row, { marginTop: 8 }]}>{search}{tabs}</View>
        </View>
      )}
      {usingSampleData && <Text style={s.banner}>샘플 데이터입니다 (실데이터는 data:build 후 표시)</Text>}
      {wide ? (
        <View style={s.body}>
          <View style={s.panel}>
            {filterBar}
            {hints}
            <ListScreen centers={sorted} distances={distances} onOpen={setDetail} />
          </View>
          <View style={{ flex: 1 }}>
            <MapScreen centers={filtered} selected={selected} onSelect={setSelected} onOpen={setDetail} me={me} />
          </View>
        </View>
      ) : (
        <>
          {filterBar}
          {hints}
          <View style={{ flex: 1 }}>
            {tab === 'map' ? (
              <MapScreen centers={filtered} selected={selected} onSelect={setSelected} onOpen={setDetail} me={me} />
            ) : (
              <ListScreen centers={sorted} distances={distances} onOpen={setDetail} />
            )}
          </View>
        </>
      )}
    </View>
  );
}

const BLUE = '#2f80ed';
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  topBar: {
    paddingTop: Platform.OS === 'web' ? 10 : 54,
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e6e9ed',
    zIndex: 5,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 1px 6px rgba(0,0,0,0.06)' } as object) : null),
  },
  topBarWide: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  logo: { width: 28, height: 28, borderRadius: 8, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  title: { fontSize: 17, fontWeight: '800', color: '#1b1f24', flexShrink: 1 },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 38,
    backgroundColor: '#f1f3f5', borderRadius: 19, paddingHorizontal: 14,
  },
  searchBoxWide: { maxWidth: 560, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d5d9df', height: 40 },
  searchIcon: { fontSize: 13 },
  searchInput: { flex: 1, fontSize: 14, color: '#1b1f24', paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  clear: { fontSize: 13, color: '#8a9099' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  navBtn: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16, backgroundColor: '#f1f3f5' },
  navBtnOn: { backgroundColor: '#fff1f1' },
  navText: { fontSize: 12.5, color: '#444', fontWeight: '600' },
  navTextOn: { color: '#e5484d' },
  tabs: { flexDirection: 'row', backgroundColor: '#f1f3f5', borderRadius: 19, padding: 3 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tabOn: { backgroundColor: BLUE },
  tabText: { fontSize: 13, color: '#333' },
  tabTextOn: { color: '#fff', fontWeight: '700' },
  body: { flex: 1, flexDirection: 'row' },
  panel: {
    width: 400, backgroundColor: '#fff', borderRightWidth: 1, borderRightColor: '#e6e9ed', zIndex: 4,
    ...(Platform.OS === 'web' ? ({ boxShadow: '2px 0 8px rgba(0,0,0,0.05)' } as object) : null),
  },
  locNotice: { backgroundColor: '#fff8e6', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#f3e2b3', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  locText: { fontSize: 13, lineHeight: 19, color: '#6b5200' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  locBtn: { backgroundColor: BLUE, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  locBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  locClose: { fontSize: 13, color: '#6b5200' },
  hint: { backgroundColor: '#eef5ff', color: '#2a5db0', fontSize: 12, paddingHorizontal: 14, paddingVertical: 8, lineHeight: 17 },
  banner: { backgroundColor: '#fff8e1', color: '#8a6d00', fontSize: 11, textAlign: 'center', paddingVertical: 3 },
});
