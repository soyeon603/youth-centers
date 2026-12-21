import RNWebView, { type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { useMemo, useRef, useState, type ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Center } from '../types';

// react-native-webview 타입이 TS 6 과 맞지 않아 감싸서 사용 (MapScreen.tsx 와 동일)
const WebView = RNWebView as unknown as ComponentType<WebViewProps>;
const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';

export type StreetViewProps = {
  center: Center;
  height: number;
  interactive?: boolean;
  onUnavailable: () => void;
};

/** 앱(iOS/Android)용 네이버 거리뷰 — 웹뷰 안에서 네이버 지도 JS API 파노라마를 띄웁니다. */
export function StreetView({ center, height, interactive = true, onUnavailable }: StreetViewProps) {
  const [ok, setOk] = useState(false);
  const failed = useRef(false);
  const fail = () => {
    if (failed.current) return;
    failed.current = true;
    onUnavailable();
  };

  const html = useMemo(
    () => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body,#p{margin:0;width:100%;height:100%;background:#dfe3e8}</style>
<script>window.navermap_authFailure=function(){post('fail')};function post(t){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(t)}</script>
<script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID)}&submodules=panorama" onerror="post('fail')"></script>
</head><body><div id="p"></div><script>
try{
  var T=new naver.maps.LatLng(${center.lat},${center.lng});
  var p=new naver.maps.Panorama('p',{position:T,pov:{pan:0,tilt:0,fov:100},aroundControl:${interactive},zoomControl:false});
  function brg(a,b,c,d){var r=Math.PI/180,y=Math.sin((d-b)*r)*Math.cos(c*r),x=Math.cos(a*r)*Math.sin(c*r)-Math.sin(a*r)*Math.cos(c*r)*Math.cos((d-b)*r);return (Math.atan2(y,x)/r+360)%360}
  naver.maps.Event.addListener(p,'pano_status',function(s){
    if(s!=='OK'){post('fail');return}
    var q=p.getPosition();p.setPov({pan:brg(q.lat(),q.lng(),${center.lat},${center.lng}),tilt:0,fov:100},true);post('ok');
  });
  setTimeout(function(){post('timeout')},8000);
}catch(e){post('fail')}
</script></body></html>`,
    [center.lat, center.lng, interactive],
  );

  if (!CLIENT_ID) {
    fail();
    return null;
  }

  const onMessage = (e: WebViewMessageEvent) => {
    const t = e.nativeEvent.data;
    if (t === 'ok') setOk(true);
    else if (t === 'fail' || (t === 'timeout' && !ok)) fail();
  };

  return (
    <View style={[s.box, { height }]} pointerEvents={interactive ? 'auto' : 'none'}>
      <WebView
        source={{ html, baseUrl: 'http://localhost' }}
        originWhitelist={['*']}
        onMessage={onMessage}
        onError={fail}
        scrollEnabled={false}
        style={StyleSheet.absoluteFill}
      />
      {ok && (
        <View style={s.badge} pointerEvents="none">
          <Text style={s.badgeText}>네이버 거리뷰{interactive ? ' · 드래그해서 둘러보기' : ''}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { width: '100%', borderRadius: 14, overflow: 'hidden', backgroundColor: '#dfe3e8' },
  badge: { position: 'absolute', zIndex: 10, left: 8, top: 8, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 11 },
});
