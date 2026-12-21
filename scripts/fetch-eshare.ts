/**
 * 공유누리(eshare.go.kr) 공유자원 목록에서 센터별 예약 페이지를 찾아 data/reservations.json 에 저장.
 *
 * 준비: eshare.go.kr 회원가입 → OPEN API → 사용할 API 인증키 발급신청 (심의승인, 3~5일)
 *       발급된 키를 .env 의 ESHARE_API_KEY 에 넣기
 * 실행: npm run data:eshare  → 이어서 npm run data:build
 *
 * 매칭 규칙 (둘 중 하나라도 맞으면 연결, 아니면 버림):
 *  - 자원명(rsrcNm)·주소에 센터 이름이 들어 있음
 *  - 자원 좌표가 센터 좌표에서 150m 이내
 * 예약 URL은 응답의 instUrlAddr(해당기관 예약 URL)만 사용합니다.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { distanceKm } from '../src/lib/filterCenters';
import type { Center } from '../src/types';

const KEY = process.env.ESHARE_API_KEY;
// 자원 분류 코드: 040000 = 교육·강좌, 020000 = 물품 (공유누리 OPEN API 상세 페이지 기준)
// 모임시설(강의실·회의실) 등 다른 분류 코드는 승인 후 기술문서에서 확인해 추가하세요.
const CATEGORIES = (process.env.ESHARE_CATEGORIES ?? '040000').split(',').map((s: string) => s.trim()).filter(Boolean);
const OUT = 'data/reservations.json';
const NEAR_KM = 0.15;

type Rsrc = { rsrcNo?: string; rsrcNm?: string; addr?: string; daddr?: string; lat?: string | number; lot?: string | number; instUrlAddr?: string; imgFileUrlAddr?: string };

async function fetchAll(category: string): Promise<Rsrc[]> {
  const out: Rsrc[] = [];
  for (let page = 1; page < 500; page++) {
    // 공유누리 OPEN API 는 POST + JSON 본문으로 요청해야 함 (GET 은 "잘못된요청")
    const url = `https://www.eshare.go.kr/eshare-openapi/rsrc/list/${category}/${KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageNo: page, numOfRows: 100 }),
      signal: AbortSignal.timeout(30000),
    });
    const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok && typeof j.resultCode !== 'string') throw new Error(`공유누리 ${category} ${page}쪽: HTTP ${res.status}`);
    if (typeof j.resultCode === 'string' && j.resultCode !== '00' && !/^(OK|SUCCESS|NORMAL)/i.test(j.resultCode)) {
      // 예: INVALID AUTHORIZED(잘못된권한) = 이 분류에 대한 활용 승인이 없음
      console.log(`공유누리 ${category}: ${j.resultCode} ${j.resultMsg ?? ''} — 건너뜀`);
      break;
    }
    // 응답 구조가 문서에 예시로만 있어 흔한 위치를 차례로 찾음
    const body = (j.response as Record<string, unknown> | undefined)?.body ?? j.body ?? j;
    const raw = (body as Record<string, unknown>).items ?? (body as Record<string, unknown>).data ?? body;
    const items = (Array.isArray(raw) ? raw : (raw as Record<string, unknown>)?.item ?? []) as Rsrc[] | Rsrc;
    const list = Array.isArray(items) ? items : [items];
    out.push(...list.filter(Boolean));
    if (list.length < 100) break;
  }
  return out;
}

const norm = (s = '') => s.replace(/\s|\(.*?\)/g, '');

async function main() {
  if (!KEY) {
    console.log('ESHARE_API_KEY 가 없습니다. eshare.go.kr 에서 OPEN API 인증키를 발급받아 .env 에 넣어 주세요.');
    return;
  }
  const centers = JSON.parse(readFileSync('src/data/centers.json', 'utf8')) as Center[];
  const prev: Record<string, { url: string; source?: string }> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  // 수동으로 확인해 넣은 항목은 유지하고, 공유누리 항목만 새로 만듦
  const result: Record<string, { url: string; source?: string; image?: string }> = Object.fromEntries(Object.entries(prev).filter(([, v]) => v.source !== '공유누리'));

  let total = 0;
  for (const cat of CATEGORIES) {
    const rsrcs = await fetchAll(cat);
    total += rsrcs.length;
    for (const r of rsrcs) {
      const url = r.instUrlAddr?.trim();
      if (!url || !/^https?:\/\//.test(url)) continue;
      const text = norm(`${r.rsrcNm} ${r.addr} ${r.daddr}`);
      const lat = Number(r.lat), lng = Number(r.lot);
      const hit = centers.find(
        (c) =>
          text.includes(norm(c.name)) ||
          (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && distanceKm(c.lat, c.lng, lat, lng) <= NEAR_KM),
      );
      if (!hit) continue;
      const k = norm(hit.name);
      const image = r.imgFileUrlAddr?.trim();
      if (!result[k]) result[k] = { url, source: '공유누리', ...(image && /^https?:\/\//.test(image) ? { image } : {}) };
    }
  }
  writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(`공유누리 자원 ${total}건 확인 → 예약 링크 ${Object.values(result).filter((v) => v.source === '공유누리').length}곳 연결`);
}

main().catch((e) => { console.error(e); process.exit(1); });
