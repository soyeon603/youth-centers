/** 웹에서 네이버 지도 JS API v3 를 한 번만 불러오는 공용 로더 (지도 + 거리뷰 파노라마) */
export const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Naver = any;
declare global {
  interface Window {
    naver?: Naver;
    navermap_authFailure?: () => void;
  }
}

let scriptPromise: Promise<Naver> | null = null;
const authListeners = new Set<() => void>();

export function loadNaver(onAuthFail?: () => void): Promise<Naver> {
  if (onAuthFail) authListeners.add(onAuthFail);
  window.navermap_authFailure = () => authListeners.forEach((f) => f());
  if (window.naver?.maps?.Panorama) return Promise.resolve(window.naver);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID)}&submodules=panorama`;
      s.async = true;
      s.onload = () => resolve(window.naver);
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('load'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

/** a → b 방향(북쪽 0°, 시계방향) — 거리뷰 카메라를 건물 쪽으로 돌릴 때 사용 */
export function bearingDeg(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180;
  const y = Math.sin((bLng - aLng) * r) * Math.cos(bLat * r);
  const x = Math.cos(aLat * r) * Math.sin(bLat * r) - Math.sin(aLat * r) * Math.cos(bLat * r) * Math.cos((bLng - aLng) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
