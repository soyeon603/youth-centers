import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CenterCard } from './CenterCard';
import { TYPE_COLORS, type Center } from '../types';

/**
 * 웹(브라우저/Vercel)용 지도 화면 — 네이버 지도 JavaScript API v3 를 페이지에 직접 띄웁니다.
 * 앱(iOS/Android)은 MapScreen.tsx(웹뷰 버전)를 사용합니다. Props 형태는 동일합니다.
 *
 * 필요: 네이버 클라우드 콘솔 > Application > Web 서비스 URL 에 배포 주소(예: https://xxx.vercel.app) 등록
 */
const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';
/** 시작 위치: 한반도 전체 (데이터를 받으면 결과 범위로 맞춤) */
const START = { lat: 36.3, lng: 127.8, zoom: 7 };
/** 필터 결과에 맞춰 자동으로 확대할 때의 최대 단계 (너무 가깝게 붙지 않게) */
const AUTO_MAX_ZOOM = 13;
const FIT_PADDING = { top: 80, right: 80, bottom: 200, left: 80 };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Naver = any;
declare global {
  interface Window {
    naver?: Naver;
    navermap_authFailure?: () => void;
  }
}

let scriptPromise: Promise<Naver> | null = null;
function loadNaver(onAuthFail: () => void): Promise<Naver> {
  window.navermap_authFailure = onAuthFail;
  if (window.naver?.maps) return Promise.resolve(window.naver);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID)}`;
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

function markerIcon(naver: Naver, color: string, on: boolean) {
  const size = on ? 26 : 16;
  return {
    content: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:${on ? 3 : 2}px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45);cursor:pointer"></div>`,
    anchor: new naver.maps.Point(size / 2, size / 2),
  };
}

type Props = {
  centers: Center[];
  selected: Center | null;
  onSelect: (c: Center | null) => void;
  onOpen: (c: Center) => void;
  /** 내 위치 (있으면 파란 점으로 표시) */
  me?: { lat: number; lng: number } | null;
};

export function MapScreen({ centers, selected, onSelect, onOpen, me }: Props) {
  const el = useRef<HTMLDivElement | null>(null);
  const map = useRef<Naver>(null);
  const markers = useRef<Naver[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<'auth' | 'load' | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // 지도 생성 (1회)
  useEffect(() => {
    if (!CLIENT_ID) return;
    let alive = true;
    loadNaver(() => alive && setError('auth'))
      .then((naver) => {
        if (!alive || !el.current) return;
        map.current = new naver.maps.Map(el.current, {
          center: new naver.maps.LatLng(START.lat, START.lng),
          zoom: START.zoom,
        });
        naver.maps.Event.addListener(map.current, 'click', () => onSelectRef.current(null));
        setReady(true);
      })
      .catch(() => alive && setError('load'));
    return () => {
      alive = false;
    };
  }, []);

  // 마커 그리기 + 필터 결과가 바뀌면 화면 맞추기 (centers 가 바뀔 때만 전체 다시 그림)
  const markerById = useRef(new Map<string, Naver>());
  const lastFitKey = useRef('');
  useEffect(() => {
    const naver = window.naver;
    if (!ready || !naver) return;
    markers.current.forEach((m) => m.setMap(null));
    markerById.current.clear();
    markers.current = centers.map((c) => {
      const m = new naver.maps.Marker({
        position: new naver.maps.LatLng(c.lat, c.lng),
        map: map.current,
        title: c.name,
        zIndex: 1,
        icon: markerIcon(naver, TYPE_COLORS[c.type], false),
      });
      naver.maps.Event.addListener(m, 'click', () => onSelectRef.current(c));
      markerById.current.set(c.id, m);
      return m;
    });
    selectedMarker.current = null;

    const fitKey = centers.map((c) => c.id).join(',');
    if (fitKey !== lastFitKey.current && centers.length) {
      lastFitKey.current = fitKey;
      if (centers.length === 1) {
        map.current.setCenter(new naver.maps.LatLng(centers[0].lat, centers[0].lng));
        map.current.setZoom(AUTO_MAX_ZOOM);
      } else {
        const b = new naver.maps.LatLngBounds();
        centers.forEach((c) => b.extend(new naver.maps.LatLng(c.lat, c.lng)));
        map.current.fitBounds(b, FIT_PADDING);
        if (map.current.getZoom() > AUTO_MAX_ZOOM) map.current.setZoom(AUTO_MAX_ZOOM);
      }
    }
  }, [ready, centers]);

  // 내 위치 표시
  const meMarker = useRef<Naver>(null);
  useEffect(() => {
    const naver = window.naver;
    if (!ready || !naver) return;
    if (!me) {
      meMarker.current?.setMap(null);
      meMarker.current = null;
      return;
    }
    const pos = new naver.maps.LatLng(me.lat, me.lng);
    if (meMarker.current) meMarker.current.setPosition(pos);
    else
      meMarker.current = new naver.maps.Marker({
        position: pos,
        map: map.current,
        zIndex: 20,
        clickable: false,
        icon: { content: '<div style="width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(26,115,232,.25)"></div>', anchor: new naver.maps.Point(11, 11) },
      });
  }, [ready, me]);

  // 선택 강조: 이전/현재 선택 마커 2개만 바꿈 (마커가 수백 개여도 가볍게)
  const selectedMarker = useRef<{ id: string; color: string } | null>(null);
  useEffect(() => {
    const naver = window.naver;
    if (!ready || !naver) return;
    const prev = selectedMarker.current;
    if (prev) {
      const m = markerById.current.get(prev.id);
      m?.setIcon(markerIcon(naver, prev.color, false));
      m?.setZIndex(1);
    }
    selectedMarker.current = null;
    if (selected) {
      const m = markerById.current.get(selected.id);
      if (m) {
        const color = TYPE_COLORS[selected.type];
        m.setIcon(markerIcon(naver, color, true));
        m.setZIndex(10);
        selectedMarker.current = { id: selected.id, color };
      }
    }
  }, [ready, centers, selected]);

  if (!CLIENT_ID || error) {
    const title = !CLIENT_ID
      ? '지도를 표시하려면 네이버 지도 키가 필요해요'
      : error === 'auth'
        ? '지도 인증에 실패했어요'
        : '지도를 불러오지 못했어요';
    const body = !CLIENT_ID
      ? 'EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 환경변수를 설정해 주세요.'
      : error === 'auth'
        ? `네이버 클라우드 > Application > Web 서비스 URL에\n${typeof window !== 'undefined' ? window.location.origin : ''} 이 등록돼 있는지 확인해 주세요.`
        : '인터넷 연결을 확인해 주세요.';
    return (
      <View style={s.notice}>
        <Text style={s.noticeTitle}>{title}</Text>
        <Text style={s.noticeBody}>{body}</Text>
        <Text style={s.noticeHint}>그동안 위쪽 "목록" 탭에서 {centers.length}곳을 볼 수 있어요.</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <div ref={el} style={{ position: 'absolute', inset: 0 }} />
      {centers.length === 0 && (
        <View style={s.empty}>
          <Text style={s.emptyText}>조건에 맞는 센터가 없어요.{'\n'}필터를 조금 줄여보세요.</Text>
        </View>
      )}
      {selected && (
        <View style={s.sheet}>
          <CenterCard center={selected} withImage onPress={() => onOpen(selected)} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, position: 'relative' },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 24, maxWidth: 480, alignSelf: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8 },
  empty: { position: 'absolute', top: 24, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.75)', padding: 12, borderRadius: 10 },
  emptyText: { color: '#fff', textAlign: 'center', fontSize: 13 },
  notice: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10, backgroundColor: '#f5f6f8' },
  noticeTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  noticeBody: { fontSize: 13, color: '#555', textAlign: 'center', lineHeight: 20 },
  noticeHint: { fontSize: 13, color: '#2f80ed', textAlign: 'center', marginTop: 6 },
});
