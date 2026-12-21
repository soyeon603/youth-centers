import type { Center } from '../types';

const APP_NAME = 'com.example.youthcenters';

/** 네이버 지도 앱 대중교통 길찾기 (도착지만 지정, 출발지는 앱이 현재 위치로 채움) */
export function naverAppRouteUrl(c: Pick<Center, 'lat' | 'lng' | 'name'>): string {
  return `nmap://route/public?dlat=${c.lat}&dlng=${c.lng}&dname=${encodeURIComponent(c.name)}&appname=${APP_NAME}`;
}

/**
 * 네이버 지도 웹 길찾기. 이 주소는 네이버가 새 지도(map.naver.com/p/directions/…)로
 * 도착지 좌표·이름을 넣어 자동으로 넘겨 줍니다.
 */
export function naverWebRouteUrl(c: Pick<Center, 'lat' | 'lng' | 'name'>): string {
  const q = new URLSearchParams({ elng: String(c.lng), elat: String(c.lat), etext: c.name, menu: 'route', pathType: '1' });
  return `https://map.naver.com/index.nhn?${q.toString()}`;
}
