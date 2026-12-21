/**
 * 한국청소년활동진흥원 「청소년활동공간 장소선택」 CSV → data/spaces.json (시설별 공간 목록)
 *   npm run data:spaces -- <CSV 경로>
 * 원본: https://www.data.go.kr/data/15171648/fileData.do (이용허락범위 제한 없음)
 * 층정보·이용방식·이용대상·이용료구분·운영시간의 빈 칸은 시설이 적지 않은 값이므로 비워 둡니다(추측하지 않음).
 */
import { readFileSync, writeFileSync } from 'node:fs';

/** 따옴표·줄바꿈이 들어간 필드까지 처리하는 최소 CSV 파서 */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

type Space = { name: string; kind: string; floor?: string; target?: string; mode?: string; fee?: string; hours?: string };
type Facility = { name: string; type: string; sido: string; sigungu: string; address: string; phone?: string; spaces: Space[] };

const path = process.argv[2];
if (!path) {
  console.error('사용법: npm run data:spaces -- <CSV 경로>');
  process.exit(1);
}
const [head, ...body] = parseCsv(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const col = (n: string) => {
  const i = head.indexOf(n);
  if (i < 0) throw new Error(`CSV에 '${n}' 열이 없어요`);
  return i;
};
const C = Object.fromEntries(
  ['시설명', '시설유형', '시도명', '시군구명', '소재지도로명주소', '외부공간여부', '공간명', '공간유형', '층정보', '이용대상', '이용방식', '이용료구분', '운영시간', '시설전화번호'].map((n) => [n, col(n)]),
) as Record<string, number>;

const facilities = new Map<string, Facility>();
let skippedOutdoor = 0;
for (const r of body) {
  const g = (n: string) => (r[C[n]] ?? '').trim();
  if (g('외부공간여부') === 'Y') { skippedOutdoor++; continue; } // 시설 밖 공간은 센터 정보와 섞이지 않게 제외
  const key = `${g('시설명')}|${g('소재지도로명주소')}`;
  let f = facilities.get(key);
  if (!f) {
    f = { name: g('시설명'), type: g('시설유형'), sido: g('시도명'), sigungu: g('시군구명'), address: g('소재지도로명주소'), phone: g('시설전화번호') || undefined, spaces: [] };
    facilities.set(key, f);
  }
  const sp: Space = { name: g('공간명'), kind: g('공간유형') };
  for (const [k, n] of [['floor', '층정보'], ['target', '이용대상'], ['mode', '이용방식'], ['fee', '이용료구분'], ['hours', '운영시간']] as const) {
    if (g(n)) sp[k] = g(n);
  }
  f.spaces.push(sp);
}

const out = {
  source: '한국청소년활동진흥원_청소년활동공간 장소선택 (2026-09-30 기준, 공공데이터포털 15171648)',
  facilities: [...facilities.values()],
};
writeFileSync('data/spaces.json', JSON.stringify(out));
console.log(`data/spaces.json: 시설 ${out.facilities.length}곳 · 공간 ${out.facilities.reduce((n, f) => n + f.spaces.length, 0)}개 (시설 밖 공간 ${skippedOutdoor}개 제외)`);
