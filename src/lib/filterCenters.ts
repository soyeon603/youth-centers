import type { Center, CenterType, Feature } from '../types';

export type Filters = {
  /** 만 나이. null이면 나이 필터 없음 */
  age: number | null;
  /** 선택한 기능 (모두 가진 센터만, AND) */
  features: Feature[];
  /** 선택한 분류(유형) 중 하나에 해당하는 센터만 (OR). 비어 있으면 전체 */
  types: CenterType[];
  sido: string | null;
  sigungu: string | null;
  /** 내 위치 기준 반경(km). null이면 거리 필터 없음 (위치를 모르면 적용하지 않음) */
  nearKm: number | null;
};

export type LatLng = { lat: number; lng: number };

export const EMPTY_FILTERS: Filters = {
  age: null,
  features: [],
  types: [],
  sido: null,
  sigungu: null,
  nearKm: null,
};

export function filterCenters(centers: Center[], f: Filters, origin?: LatLng | null): Center[] {
  return centers.filter((c) => {
    if (f.nearKm !== null && origin && distanceKm(origin.lat, origin.lng, c.lat, c.lng) > f.nearKm) return false;
    if (f.age !== null && (f.age < c.ageMin || f.age > c.ageMax)) return false;
    if (f.features.length > 0 && !f.features.every((x) => c.features.includes(x))) return false;
    if (f.types.length > 0 && !f.types.includes(c.type)) return false;
    if (f.sido && c.sido !== f.sido) return false;
    if (f.sigungu && c.sigungu !== f.sigungu) return false;
    return true;
  });
}

/** 두 좌표 사이 거리(km), Haversine */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function listSido(centers: Center[]): string[] {
  return [...new Set(centers.map((c) => c.sido))].sort((a, b) => a.localeCompare(b, 'ko'));
}

export function listSigungu(centers: Center[], sido: string | null): string[] {
  if (!sido) return [];
  return [...new Set(centers.filter((c) => c.sido === sido).map((c) => c.sigungu))].sort((a, b) =>
    a.localeCompare(b, 'ko'),
  );
}

/** 데이터에 실제로 있는 분류만, 개수와 함께 (많은 순) */
export function listTypes(centers: Center[]): { type: CenterType; count: number }[] {
  const m = new Map<CenterType, number>();
  centers.forEach((c) => m.set(c.type, (m.get(c.type) ?? 0) + 1));
  return [...m.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}
