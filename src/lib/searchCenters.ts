import type { Center } from '../types';

const norm = (v: string) => v.replace(/\s+/g, '').toLowerCase();

/** "경상북도" → "경북" 처럼 두 글자 줄임말로도 찾을 수 있게 */
const shortSido = (sido: string) =>
  /^(충청|전라|경상)[남북]도$/.test(sido) ? sido[0] + sido[2] : sido.slice(0, 2);

/** 0: 시/도·시/군/구 이름이 맞음, 1: 센터 이름에 포함, 2: 주소 중간에 포함, null: 해당 없음 */
export function searchRank(c: Center, query: string): 0 | 1 | 2 | null {
  const q = norm(query);
  if (!q) return 0;
  const sido = norm(c.sido);
  const sigungu = norm(c.sigungu);
  if (sido.includes(q) || [sigungu, sido + sigungu, shortSido(sido) + sigungu].some((r) => r.startsWith(q))) return 0;
  if (norm(c.name).includes(q)) return 1;
  if (norm(c.name + c.address).includes(q)) return 2;
  return null;
}

/** 검색 순위 → (위치를 알면) 가까운 순. 나머지는 원래 순서를 유지합니다. */
export function sortCenters(centers: Center[], query: string, distances: Record<string, number>): Center[] {
  return centers
    .map((c) => ({ c, rank: searchRank(c, query) ?? 3, dist: distances[c.id] ?? 0 }))
    .sort((a, b) => a.rank - b.rank || a.dist - b.dist)
    .map((x) => x.c);
}
