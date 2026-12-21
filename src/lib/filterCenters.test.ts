import { describe, expect, it } from 'vitest';
import type { Center } from '../types';
import { isQuickActive, QUICK_FILTERS } from './quickFilters';
import { naverAppRouteUrl, naverWebRouteUrl } from './naverLinks';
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

  it('내 주변: 반경 안의 센터만, 위치를 모르면 적용 안 함', () => {
    const near: Center[] = [
      { ...centers[0], id: 'n1', lat: 36.8151, lng: 127.1139 }, // 천안시청
      { ...centers[0], id: 'n2', lat: 36.8334, lng: 127.1437 }, // 약 3.3km
      { ...centers[0], id: 'n3', lat: 36.79, lng: 127.0 }, // 약 10.5km (아산)
    ];
    const me = { lat: 36.8151, lng: 127.1139 };
    expect(ids(filterCenters(near, { ...EMPTY_FILTERS, nearKm: 3 }, me))).toEqual(['n1']);
    expect(ids(filterCenters(near, { ...EMPTY_FILTERS, nearKm: 5 }, me))).toEqual(['n1', 'n2']);
    expect(ids(filterCenters(near, { ...EMPTY_FILTERS, nearKm: 20 }, me))).toEqual(['n1', 'n2', 'n3']);
    expect(ids(filterCenters(near, { ...EMPTY_FILTERS, nearKm: 3 }, null))).toEqual(['n1', 'n2', 'n3']);
  });

  it('빠른 찾기 활성 판정', () => {
    const nearFree = QUICK_FILTERS.find((q) => q.id === 'near_free')!;
    const study = QUICK_FILTERS.find((q) => q.id === 'study')!;
    expect(isQuickActive(nearFree, { ...EMPTY_FILTERS, features: ['free_space'], nearKm: 10 })).toBe(true);
    expect(isQuickActive(nearFree, { ...EMPTY_FILTERS, features: ['free_space'] })).toBe(false);
    expect(isQuickActive(study, { ...EMPTY_FILTERS, features: ['study'] })).toBe(true);
    expect(isQuickActive(study, { ...EMPTY_FILTERS, features: ['study', 'cafe'] })).toBe(false);
  });

  it('분류는 선택한 것 중 하나라도 해당(OR)', () => {
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['youth_hub'] }))).toEqual(['b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['youth_center', 'youth_hub'] }))).toEqual(['a', 'b', 'c']);
    expect(ids(filterCenters(centers, { ...EMPTY_FILTERS, types: ['dream_center'] }))).toEqual([]);
  });

  it('나이+기능+지역+분류 조합', () => {
    const f = { ...EMPTY_FILTERS, age: 20, features: ['wifi' as const], types: ['youth_hub' as const], sido: '서울특별시' };
    expect(ids(filterCenters(centers, f))).toEqual(['b']);
  });

  it('나이+기능+지역 조합', () => {
    const f = { ...EMPTY_FILTERS, age: 20, features: ['wifi' as const], sido: '서울특별시' };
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

  it('길찾기 링크: 웹은 https 네이버 지도, 앱은 nmap', () => {
    const c = { lat: 36.8133, lng: 127.1442, name: '천안 센터 & 1' };
    const web = new URL(naverWebRouteUrl(c));
    expect(web.protocol).toBe('https:');
    expect(web.hostname).toBe('map.naver.com');
    expect(web.searchParams.get('elat')).toBe('36.8133');
    expect(web.searchParams.get('elng')).toBe('127.1442');
    expect(web.searchParams.get('etext')).toBe('천안 센터 & 1');
    expect(naverAppRouteUrl(c)).toMatch(/^nmap:\/\/route\/public\?dlat=36\.8133&dlng=127\.1442&dname=/);
  });
});
