import { describe, expect, it } from 'vitest';
import data from '../data/centers.json';
import type { Center } from '../types';
import { cleanAddress } from './cleanAddress';
import { searchRank, sortCenters } from './searchCenters';

const c = (id: string, name: string, sido: string, sigungu: string, address: string) =>
  ({ id, name, sido, sigungu, address }) as Center;

const suncheon = c('s', '순천시센터', '전라남도', '순천시', '전라남도 순천시 장천안길 9');
const far = c('far', '천안먼곳', '충청남도', '천안시', '충청남도 천안시 동남구 1');
const near = c('near', '가까운곳', '충청남도', '천안시', '충청남도 천안시 서북구 2');
const named = c('n', '천안사랑센터', '충청남도', '아산시', '충청남도 아산시 3');

describe('검색 순서', () => {
  it('지역 → 이름 → 주소 중간 순서로, 같은 순위는 거리순', () => {
    const r = sortCenters([suncheon, named, far, near], '천안', { s: 1, n: 2, far: 50, near: 5 });
    expect(r.map((x) => x.id)).toEqual(['near', 'far', 'n', 's']);
  });
  it('위치를 모르면 같은 순위 안에서 원래 순서를 유지', () => {
    expect(sortCenters([suncheon, far, near], '천안', {}).map((x) => x.id)).toEqual(['far', 'near', 's']);
  });
  it('줄임말과 띄어쓰기도 지역으로 인식', () => {
    expect(searchRank(far, '충남 천안')).toBe(0);
    expect(searchRank(far, '충청남도 천안시')).toBe(0);
    expect(searchRank(far, '없는말')).toBeNull();
  });
});

describe('주소 중복 정리', () => {
  it('반복된 도로명·지역명을 한 번만 남김', () => {
    expect(cleanAddress('경기도 가평군 조종면 청군로 1270 청군로 1270')).toBe('경기도 가평군 조종면 청군로 1270');
    expect(cleanAddress('경상북도 안동시 경북 안동시 축제장길 20, 1층')).toBe('경상북도 안동시 축제장길 20, 1층');
  });
  it('정상 주소는 그대로', () => {
    for (const a of ['충청북도 괴산군 괴산읍 읍내로6길 20-9(센터) / 괴산읍 읍내로2길 27-8. 2층', '서울 강남구 테헤란로 1 테헤란로 12']) {
      expect(cleanAddress(a)).toBe(a);
    }
  });
  it('번들 데이터에 중복 주소가 남아 있지 않음', () => {
    expect((data as Center[]).filter((x) => cleanAddress(x.address) !== x.address)).toEqual([]);
  });
});
