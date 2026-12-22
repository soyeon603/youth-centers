/**
 * 공공데이터 → src/data/centers.json 생성 스크립트
 *
 *   npm run data:build
 *
 * 환경변수(.env):
 *   DATA_GO_KR_KEY            공공데이터포털 일반 인증키(Decoding)
 *   NAVER_GEOCODE_ID/SECRET   (선택) 좌표 없는 시설의 주소→좌표 변환
 *   SOURCES_JSON              (선택) data/sources.json 경로 (기본값 사용)
 *
 * 데이터셋 엔드포인트와 필드명은 data/sources.json 에서 설정합니다.
 * data.go.kr에서 활용신청한 API의 "요청 URL"과 응답 필드명을 확인해 채우세요.
 */
import { cleanAddress } from '../src/lib/cleanAddress';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { parseHours } from '../src/lib/openNow';
import { DEFAULT_AGE, type Center, type CenterType, type Feature, type Space } from '../src/types';

type Source = {
  name: string;
  url: string; // 인증키 제외 URL (serviceKey는 자동 추가)
  type: CenterType;
  params?: Record<string, string>;
  /** 응답 JSON에서 항목 배열까지의 경로, 예: "response.body.items" */
  itemsPath: string;
  /** 표준 필드 → 응답 필드 후보 */
  fields: Partial<Record<'name' | 'address' | 'sido' | 'sigungu' | 'facilities' | 'lat' | 'lng' | 'phone' | 'homepage' | 'hours' | 'ageMin' | 'ageMax', string[]>>;
  pageSize?: number;
  /** 'odcloud' = api.odcloud.kr (page/perPage, data[]) */
  format?: 'standard' | 'odcloud';
  /** 이 정규식에 이름이 맞는 시설은 제외 (예: 숙박·캠핑 시설) */
  excludeNamePattern?: string;
  /** true면 address 후보 필드를 모두 이어 붙임(주소1+주소2) */
  joinAddress?: boolean;
};

/** data/reservations.json: { "센터 이름": { "url": "...", "source": "공유누리" } } — 확인된 예약 페이지만 */
type Reservations = Record<string, { url: string; source?: string; image?: string }>;
type Enrich = Record<string, Partial<Pick<Center, 'features' | 'ageMin' | 'ageMax' | 'hours' | 'phone' | 'homepage'>>>;

const KEY = process.env.DATA_GO_KR_KEY;
const sourcesPath = process.env.SOURCES_JSON ?? 'data/sources.json';
/** 예: REGION_KEYWORD=천안 → 시도·시군구에 '천안'이 들어간 시설만 수집 (시도·시군구 필드 기준, 비우면 전국) */
const REGION = (process.env.REGION_KEYWORD ?? '').trim();
const CACHE_PATH = 'data/geocode-cache.json';
const cache: Record<string, { lat: number; lng: number } | null> = existsSync(CACHE_PATH)
  ? JSON.parse(readFileSync(CACHE_PATH, 'utf8'))
  : {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SIDO_ALIAS: Record<string, string> = {
  서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시',
  대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도',
  충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도',
  경남: '경상남도', 제주: '제주특별자치도',
};

function get(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj);
}
function pick(row: Record<string, unknown>, cands?: string[]): string | undefined {
  for (const c of cands ?? []) {
    const v = row[c];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
}

/**
 * 모든 센터에 일괄 적용하는 기능 (운영 방침: 와이파이·충전은 전 센터 제공으로 표시, 개별 확인값 아님)
 */
const ASSUMED_FEATURES: Feature[] = ['wifi', 'charging'];

/**
 * 시설 설명(주요시설)과 이름에서 근거가 있는 기능만 추정. 근거가 없으면 넣지 않음.
 */
function inferFeatures(facilities: string | undefined, name: string, type: CenterType): Feature[] {
  const text = `${facilities ?? ''} ${name}`;
  const rules: [RegExp, Feature][] = [
    [/카페|까페|cafe/i, 'cafe'],
    [
      /휴게|쉼공간|쉼터|라운지|자유공간|자율이용|전용공간|공유공간|아지트|플레이존|게임존|북카페|도서관|열람실|열린자료실|인터넷부스|입장지대|놀터/,
      'free_space',
    ],
    [/스터디|독서실|학습|도서관|열람실|북카페/, 'study'],
    [/상담/, 'counseling'],
    [/회의실|세미나실|강의실|분임토의실|스터디룸/, 'meeting_room'],
  ];
  const found = rules.filter(([re]) => re.test(text)).map(([, f]) => f);
  // 꿈드림센터·상담복지센터는 상담이 기본 업무
  if (type === 'dream_center' || type === 'counseling') found.push('counseling');
  return [...new Set<Feature>([...ASSUMED_FEATURES, ...found])];
}

function inferType(name: string, fallback: CenterType): CenterType {
  if (fallback === 'dream_center') return fallback;
  if (/문화의집/.test(name)) return 'culture_house';
  if (/상담/.test(name)) return 'counseling';
  return fallback;
}

function splitAddress(addr: string): { sido: string; sigungu: string } {
  const [first = '', ...rest] = addr.replace(/\s+/g, ' ').trim().split(' ');
  const sido = SIDO_ALIAS[first] ?? first;
  // "수원시 팔달구"처럼 시 + 구 형태는 두 토큰을 합침
  const [a = '', b = ''] = rest;
  const sigungu = a.endsWith('시') && b.endsWith('구') ? `${a} ${b}` : a;
  return { sido, sigungu };
}

async function geocodeNaver(address: string): Promise<{ lat: number; lng: number } | null> {
  const id = process.env.NAVER_GEOCODE_ID, secret = process.env.NAVER_GEOCODE_SECRET;
  if (!id || !secret) return null;
  const r = await fetch(`https://maps.apigw.ntruss.com/map-geocode/v2/geocode?query=${encodeURIComponent(address)}`, {
    headers: { 'x-ncp-apigw-api-key-id': id, 'x-ncp-apigw-api-key': secret },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { addresses?: { y: string; x: string }[] };
  const a = j.addresses?.[0];
  return a ? { lat: Number(a.y), lng: Number(a.x) } : null;
}

/** 무료 대체: OpenStreetMap Nominatim (도로 단위 정확도, 초당 1회 제한). 건물 위치와 수십~수백 m 차이 가능 */
async function geocodeOsm(address: string): Promise<{ lat: number; lng: number } | null> {
  // 정확한 것부터 넓혀 가며 시도: 건물번호까지 → 전체 → 도로(번호 제외) → 괄호 속 동 이름
  // (도로/동 단위로 찾은 위치는 건물과 오차가 더 클 수 있음)
  const clean = address.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const withNo = clean.match(/^(.*?\S+(?:로|길)\s?\d+(?:-\d+)?)/)?.[1];
  const roadOnly = clean.match(/^(.*?\S+(?:로|길))(?=\s?\d)/)?.[1];
  const dong = address.match(/\(([^,)]*?(?:동|읍|면|리))[,)]/)?.[1];
  const head = clean.split(' ').slice(0, 2).join(' ');
  const OLD: Record<string, string> = { 강원특별자치도: '강원도', 전북특별자치도: '전라북도', 제주특별자치도: '제주도' };
  const legacy = (q?: string) => q && Object.entries(OLD).reduce((acc, [a, b]) => acc.replace(a, b), q);
  const candidates = [withNo, clean, roadOnly, legacy(withNo), legacy(roadOnly), dong ? `${head} ${dong}` : undefined];
  for (const q of [...new Set(candidates.filter(Boolean) as string[])]) {
    await sleep(1100);
    let r: Response;
    try {
      r = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&q=${encodeURIComponent(q)}`,
      { headers: { 'User-Agent': 'youth-centers-dev/0.1' }, signal: AbortSignal.timeout(15000) },
    );
    } catch {
      continue; // 시간 초과 등 → 다음 후보
    }
    if (!r.ok) continue;
    const j = (await r.json()) as { lat: string; lon: string }[];
    if (j[0]) return { lat: Number(j[0].lat), lng: Number(j[0].lon) };
  }
  return null;
}

/**
 * 네이버 지도 JS API 주소 검색(브라우저에서 실행)으로 구한 건물 단위 좌표.
 * scripts/naver-geocode-browser.js 로 만들며, 있으면 OSM 결과보다 우선합니다.
 */
const NAVER_GEO_PATH = 'data/naver-geocode.json';
const naverGeo: Record<string, { lat: number; lng: number } | null> = existsSync(NAVER_GEO_PATH)
  ? JSON.parse(readFileSync(NAVER_GEO_PATH, 'utf8'))
  : {};
/** 이번 실행에서 좌표가 필요했던 주소 목록 (네이버 일괄 변환 입력용) */
const requested: { name: string; address: string }[] = [];
const geoStats = { naver: 0, other: 0 };

async function geocode(address: string, name = ''): Promise<{ lat: number; lng: number } | null> {
  requested.push({ name, address });
  const n = naverGeo[address];
  if (n) {
    geoStats.naver++;
    return n;
  }
  geoStats.other++;
  if (address in cache) return cache[address];
  try {
    const g = (await geocodeNaver(address)) ?? (await geocodeOsm(address));
    cache[address] = g;
    return g;
  } catch (e) {
    // 시간 초과·네트워크 오류: 이번엔 건너뛰고 캐시에 남기지 않아 다음 실행 때 다시 시도
    console.warn(`  지오코딩 실패(다음에 재시도): ${address} — ${(e as Error).name}`);
    return null;
  }
}

async function fetchOdcloud(src: Source): Promise<Record<string, unknown>[]> {
  const size = src.pageSize ?? 500;
  const out: Record<string, unknown>[] = [];
  for (let page = 1; page < 200; page++) {
    const u = new URL(src.url);
    u.searchParams.set('serviceKey', KEY!);
    u.searchParams.set('page', String(page));
    u.searchParams.set('perPage', String(size));
    const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`${src.name}: HTTP ${res.status}`);
    const json = (await res.json()) as { data?: Record<string, unknown>[] };
    const items = json.data ?? [];
    out.push(...items);
    if (items.length < size) break;
  }
  return out;
}

async function fetchAll(src: Source): Promise<Record<string, unknown>[]> {
  if (src.format === 'odcloud') return fetchOdcloud(src);
  const size = src.pageSize ?? 100;
  const out: Record<string, unknown>[] = [];
  for (let page = 1; page < 200; page++) {
    const u = new URL(src.url);
    u.searchParams.set('serviceKey', KEY!);
    u.searchParams.set('pageNo', String(page));
    u.searchParams.set('numOfRows', String(size));
    u.searchParams.set('type', 'json');
    for (const [k, v] of Object.entries(src.params ?? {})) u.searchParams.set(k, v);
    const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`${src.name}: HTTP ${res.status}`);
    const json = await res.json();
    const raw = get(json, src.itemsPath);
    const items = (Array.isArray(raw) ? raw : raw ? [raw] : []) as Record<string, unknown>[];
    out.push(...items);
    if (items.length < size) break;
  }
  return out;
}

async function main() {
  if (!KEY) {
    console.error('DATA_GO_KR_KEY 가 없습니다. .env 를 만들고 data.go.kr 인증키를 넣어주세요.');
    process.exit(1);
  }
  if (!existsSync(sourcesPath)) {
    console.error(`${sourcesPath} 가 없습니다. data/sources.example.json 을 복사해 채워주세요.`);
    process.exit(1);
  }
  const sources = JSON.parse(readFileSync(sourcesPath, 'utf8')) as Source[];
  const enrich: Enrich = existsSync('data/enrich.json') ? JSON.parse(readFileSync('data/enrich.json', 'utf8')) : {};

  const seen = new Map<string, Center>();
  const centers: Center[] = [];
  const stats = { raw: 0, noCoord: 0, dup: 0, geocoded: 0, excluded: 0 };

  for (const src of sources) {
    const rows = await fetchAll(src);
    console.log(`${src.name}: ${rows.length}건`);
    for (const row of rows) {
      stats.raw++;
      const name = pick(row, src.fields.name);
      const addrParts = (src.fields.address ?? []).map((k) => (row[k] ? String(row[k]).trim() : '')).filter(Boolean);
      // 주소1/주소2 처럼 나뉜 경우 합치되, 앞 주소가 이미 뒤를 포함하면 중복 방지
      const address = src.joinAddress
        ? addrParts.reduce((acc, part) => (acc.includes(part) ? acc : `${acc} ${part}`.trim()), '')
        : pick(row, src.fields.address);
      if (!name || !address) continue;
      if (src.excludeNamePattern && new RegExp(src.excludeNamePattern).test(name)) { stats.excluded++; continue; }
      const split0 = splitAddress(address);
      const sido0 = pick(row, src.fields.sido) ?? split0.sido;
      const sigungu0 = pick(row, src.fields.sigungu) ?? split0.sigungu;
      if (REGION && !`${sido0} ${sigungu0}`.includes(REGION)) continue;
      // 같은 이름 + 같은 시(도) 는 한 곳으로 취급 (데이터셋 간 중복)
      const dupKey = `${name}|${sido0}|${sigungu0.split(' ')[0]}`.replace(/\s/g, '');
      const prev = seen.get(dupKey);
      if (prev) {
        stats.dup++;
        if (src.type === 'dream_center') {
          prev.type = 'dream_center'; // 꿈드림센터로도 등록된 시설
          if (!prev.features.includes('counseling')) prev.features.push('counseling');
        }
        prev.homepage ??= pick(row, src.fields.homepage);
        continue;
      }

      let lat = Number(pick(row, src.fields.lat));
      let lng = Number(pick(row, src.fields.lng));
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) {
        const g = await geocode(address, name);
        if (!g) { stats.noCoord++; continue; }
        ({ lat, lng } = g);
        stats.geocoded++;
        if (stats.geocoded % 10 === 0) {
          console.log(`  지오코딩 ${stats.geocoded}건 진행…`);
          writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 1));
        }
      }

      // 다시 수집해도 같은 센터는 같은 ID (이름·시도·시군구 기반)
      const id = `c-${createHash('sha1').update(`${name}|${sido0}|${sigungu0.split(' ')[0]}`).digest('hex').slice(0, 12)}`;
      const [dMin, dMax] = DEFAULT_AGE[inferType(name, src.type)];
      const pMin = Number(pick(row, src.fields.ageMin)), pMax = Number(pick(row, src.fields.ageMax));
      const hasAge = Number.isFinite(pMin) && Number.isFinite(pMax) && pMax > 0;
      const split = splitAddress(address);
      const sido = pick(row, src.fields.sido) ?? split.sido;
      // 데이터셋마다 '천안시' / '천안시 서북구' 처럼 다르게 적으므로 시·군·구 첫 단위로 통일
      const sigungu = (pick(row, src.fields.sigungu) ?? split.sigungu).split(' ')[0];
      const type = inferType(name, src.type);
      const base: Center = {
        id, name, type, address: cleanAddress(address), sido, sigungu, lat, lng,
        phone: pick(row, src.fields.phone), homepage: pick(row, src.fields.homepage), hours: pick(row, src.fields.hours),
        ageMin: hasAge ? pMin : dMin, ageMax: hasAge ? pMax : dMax, ageIsDefault: !hasAge,
        features: inferFeatures(pick(row, src.fields.facilities), name, type), source: 'public',
      };
      // 보강 파일은 센터 이름(공백 제거)을 키로 사용
      const e = enrich[name.replace(/\s/g, '')];
      if (e) {
        Object.assign(base, e, { source: 'manual' });
        if (e.ageMin !== undefined || e.ageMax !== undefined) base.ageIsDefault = false;
      }
      seen.set(dupKey, base);
      centers.push(base);
    }
  }

  // 확인된 예약 페이지만 연결 (공유누리 매칭 결과 + 수동 확인분)
  const reservations: Reservations = existsSync('data/reservations.json')
    ? JSON.parse(readFileSync('data/reservations.json', 'utf8'))
    : {};
  let reservable = 0;
  for (const c of centers) {
    const r = reservations[c.name.replace(/\s/g, '')] ?? reservations[c.name];
    if (r?.url && /^https?:\/\//.test(r.url)) {
      c.reservationUrl = r.url;
      c.reservationSource = r.source;
      // 공유누리 자원 사진이 있으면 시설 이미지로 사용 (출처 표시)
      if (r.image) { c.imageUrl = r.image; c.imageSource = r.source; }
      reservable++;
    }
  }
  console.log(`예약 링크 연결: ${reservable}곳`);

  // 공간별 이용 안내 (청소년활동공간 데이터, scripts/build-spaces.ts 로 만든 data/spaces.json)
  if (existsSync('data/spaces.json')) {
    type Fac = { name: string; address: string; phone?: string; spaces: Space[] };
    const { facilities } = JSON.parse(readFileSync('data/spaces.json', 'utf8')) as { facilities: Fac[] };
    const norm = (t: string) => t.replace(/\s/g, '');
    const byName = new Map<string, Fac[]>();
    for (const f of facilities) byName.set(norm(f.name), [...(byName.get(norm(f.name)) ?? []), f]);
    const HANGOUT = ['자유공간·놀이공간', '청소년카페·휴게라운지', '스터디·독서실·북카페'];
    let matched = 0, ambiguous = 0, withHours = 0, openable = 0;
    for (const c of centers) {
      const cands = byName.get(norm(c.name)) ?? [];
      // 같은 이름이 여러 곳이면 시군구(또는 전화번호)가 맞는 시설만 사용
      const fac = cands.length === 1 ? cands[0] : cands.find((f) => f.address.includes(c.sigungu) || (c.phone && f.phone === c.phone));
      if (cands.length > 1 && !fac) ambiguous++;
      if (!fac || !fac.spaces.length) continue;
      matched++;
      c.spaces = [...fac.spaces].sort((a, b) => Number(HANGOUT.includes(b.kind)) - Number(HANGOUT.includes(a.kind)));
      // 센터 운영시간: 여러 공간에 공통으로 적힌 시간만 사용 (대관 전용·특정 공간 시간은 제외)
      if (!c.hours) {
        const tally = new Map<string, number>();
        let withHoursCount = 0;
        for (const sp of c.spaces) {
          if (!sp.hours) continue;
          withHoursCount++;
          if (!sp.hours.includes('대관')) tally.set(sp.hours, (tally.get(sp.hours) ?? 0) + 1);
        }
        const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
        if (top && top[1] >= 2 && top[1] * 2 >= withHoursCount) { c.hours = top[0]; withHours++; if (parseHours(top[0])) openable++; }
      }
      // 공간 데이터에 근거가 있을 때만 기능 추가 (기존 기능은 유지)
      const add = (f: Feature) => { if (!c.features.includes(f)) c.features.push(f); };
      for (const sp of c.spaces) {
        if (sp.kind === '청소년카페·휴게라운지') add('cafe');
        if (sp.kind === '스터디·독서실·북카페') add('study');
        if (sp.fee === '무료' && HANGOUT.includes(sp.kind)) add('free_space'); // 이용료가 '무료'로 적힌 휴식·자유 공간만
      }
    }
    console.log(`공간 정보 연결: ${matched}곳 (이름 중복으로 못 고른 ${ambiguous}곳) · 운영시간 ${withHours}곳 (그중 '지금 운영 중' 판단 가능 ${openable}곳)`);
  }

  writeFileSync('data/geocode-addresses.json', JSON.stringify(requested, null, 1));
  console.log(`좌표 출처: 네이버 ${geoStats.naver}곳, 그 외(OSM 등) ${geoStats.other}곳`);
  writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 1));
  writeFileSync('src/data/centers.json', JSON.stringify(centers, null, 1));
  console.log(`\n완료: ${centers.length}곳 저장 (원본 ${stats.raw}, 숙박 등 제외 ${stats.excluded}, 중복 ${stats.dup}, 지오코딩 ${stats.geocoded}, 좌표 누락 제외 ${stats.noCoord})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
