import { describe, expect, it } from 'vitest';
import type { Center } from '../types';
import { EMPTY_FILTERS, distanceKm, filterCenters, listSigungu, listSido, listTypes } from './filterCenters';

const base = {
  address: '',
  lat: 37.5,
  lng: 127,
  source: 'manual' as const,
};

const centers: Center[] = [
  { ...base, id: 'a', name: 'A', type: 'youth_center', sido: '서울특별시', sigungu: '마포구', ageMin: 9, ageMax: 24, features: ['wifi', 'free_space'] },
  { ...base, id: 'b', name: 'B', type: 'youth_hub', sido: '서울특별시', sigungu: '강남구', ageMin: 19, ageMax: 34, features: ['wifi', 'cafe', 'charging'] },
  { ...base, id: 'c', name: 'C', type: 'youth_hub', sido: '부산광역시', sigungu: '해운대구', ageMin: 19, ageMax: 39, features: [] },
];

const ids = (list: Center[]) => list.map((c) => c.id);

describe('filterCenters', () => {
  it('필터가 없으면 전부 반환', () => {
    expect(ids(filterCenters(centers, EMPTY_FILTERS))).toEqual(['a', 'b', 'c']);
  });

  it('나이 경계값(포함)', () => {
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 9 }))).toEqual(['a']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 8 }))).toEqual([]);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 19 }))).toEqual(['a', 'b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 24 }))).toEqual(['a', 'b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 25 }))).toEqual(['b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 34 }))).toEqual(['b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, age: 35 }))).toEqual(['c']);
  });

  it('기능은 모두 가진 센터만(AND)', () => {
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, features: ['wifi'] }))).toEqual(['a', 'b']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, features: ['wifi', 'charging'] }))).toEqual(['b']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, features: ['cafe', 'free_space'] }))).toEqual([]);
  });

  it('지역 필터', () => {
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, sido: '서울특별시' }))).toEqual(['a', 'b']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, sido: '서울특별시', sigungu: '강남구' }))).toEqual(['b']);
  });

  it('분류는 선택한 것 중 하나라도 해당(OR)', () => {
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['youth_hub'] }))).toEqual(['b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['youth_center', 'youth_hub'] }))).toEqual(['a', 'b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['dream_center'] }))).toEqual([]);
  });

  it('나이+기능+지역+분류 조합', () => {
    const f = { age: 20, features: ['wifi' as const], types: ['youth_hub' as const], sido: '서울특별시', sigungu: null };
    expect(ids(filterCenters(centers, f))).toEqual(['b']);
  });

  it('나이+기능+지역 조합', () => {
    const f = { age: 20, features: ['wifi' as const], types: [], sido: '서울특별시', sigungu: null };
    expect(ids(filterCenters(centers, f))).toEqual(['a', 'b']);
  });
});

describe('helpers', () => {
  it('시/도, 시/군/구 목록', () => {
    expect(listSido(centers)).toEqual(['부산광역시', '서울특별시']);
    expect(listSigungu(centers, '서울특별시')).toEqual(['강남구', '마포구']);
    expect(listSigungu(centers, null)).toEqual([]);
  });

  it('분류 목록(많은 순, 개수 포함)', () => {
    expect(listTypes(centers)).toEqual([
      { type: 'youth_hub', count: 2 },
      { type: 'youth_center', count: 1 },
    ]);
  });

  it('거리 계산', () => {
    expect(distanceKm(37.5665, 126.978, 37.5665, 126.978)).toBeCloseTo(0, 5);
    // 서울시청 ~ 부산시청 약 325km
    expect(distanceKm(37.5665, 126.978, 35.1796, 129.0756)).toBeGreaterThan(300);
    expect(distanceKm(37.5665, 126.978, 35.1796, 129.0756)).toBeLessThan(350);
  });
});
