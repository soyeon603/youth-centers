import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { bearingDeg, CLIENT_ID, loadNaver, type Naver } from '../lib/naverWeb';
import type { Center } from '../types';

export type StreetViewProps = {
  center: Center;
  height: number;
  /** false면 드래그 불가(카드 미리보기용, 누르면 카드가 눌림) */
  interactive?: boolean;
  /** 거리뷰가 없거나 불러오지 못하면 호출 → 기본 그림으로 대체 */
  onUnavailable: () => void;
};

/**
 * 네이버 지도 거리뷰(파노라마)를 센터 좌표에 띄우고, 카메라를 건물 방향으로 돌립니다.
 * 사진을 저장·복제하지 않고 네이버 지도 API 로 그때그때 표시합니다(출처 표시 포함).
 */
export function StreetView({ center, height, interactive = true, onUnavailable }: StreetViewProps) {
  const el = useRef<HTMLDivElement | null>(null);
  const [ok, setOk] = useState(false);
  const failRef = useRef(onUnavailable);
  failRef.current = onUnavailable;

  useEffect(() => {
    if (!CLIENT_ID) return failRef.current();
    let alive = true;
    let pano: Naver = null;
    const timer = setTimeout(() => alive && !pano?.__ok && failRef.current(), 8000);
    loadNaver(() => alive && failRef.current())
      .then((naver) => {
        if (!alive || !el.current) return;
        const target = new naver.maps.LatLng(center.lat, center.lng);
        pano = new naver.maps.Panorama(el.current, {
          position: target,
          pov: { pan: 0, tilt: 0, fov: 100 },
          aroundControl: interactive,
          zoomControl: false,
          logoControl: true,
        });
        naver.maps.Event.addListener(pano, 'pano_status', (status: string) => {
          if (!alive) return;
          if (status !== 'OK') return failRef.current();
          pano.__ok = true;
          // 가장 가까운 촬영 지점에서 센터 좌표 쪽을 바라보게
          const p = pano.getPosition();
          pano.setPov({ pan: bearingDeg(p.lat(), p.lng(), center.lat, center.lng), tilt: 0, fov: 100 }, true);
          setOk(true);
        });
      })
      .catch(() => alive && failRef.current());
    return () => {
      alive = false;
      clearTimeout(timer);
      try {
        pano?.destroy?.();
      } catch {
        /* 무시 */
      }
    };
  }, [center.id, center.lat, center.lng, interactive]);

  return (
    <View style={[s.box, { height }]}>
      <div
        ref={el}
        style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: interactive ? 'auto' : 'none' }}
      />
      {!ok && <Text style={s.loading}>거리뷰 불러오는 중…</Text>}
      {ok && (
        // 네이버 파노라마가 자체 z-index 레이어를 쓰므로 DOM 요소로 맨 위에 올림
        <div
          style={{
            position: 'absolute', left: 8, top: 8, zIndex: 1000, pointerEvents: 'none',
            background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 11, padding: '3px 7px', borderRadius: 6,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          네이버 거리뷰{interactive ? ' · 드래그해서 둘러보기' : ''}
        </div>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { width: '100%', borderRadius: 14, overflow: 'hidden', backgroundColor: '#dfe3e8', justifyContent: 'center', alignItems: 'center' },
  loading: { color: '#667', fontSize: 12 },
});
