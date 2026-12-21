import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView as RNWebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

// react-native-webview 14 의 타입(WebViewProps & undefined)이 TypeScript 6 에서 never 가 되는 문제 우회
type WebViewHandle = { injectJavaScript: (script: string) => void };
const WebView = RNWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;
import { CenterCard } from './CenterCard';
import { TYPE_COLORS, type Center } from '../types';

/**
 * 지도 화면 — 네이버 지도 JavaScript API v3 를 웹뷰로 띄웁니다.
 * Xcode/네이티브 빌드 없이 Expo Go 에서 동작합니다.
 *
 * 필요: .env 의 EXPO_PUBLIC_NAVER_MAP_CLIENT_ID,
 *       네이버 클라우드 콘솔 > Application > Web 서비스 URL 에 `http://localhost` 등록
 *
 * 나중에 네이티브 지도(@mj-studio/react-native-naver-map)로 바꿀 때는
 * 이 파일만 교체하면 됩니다. Props 형태(centers/selected/onSelect/onOpen)를 유지하세요.
 */
// Client ID 는 .env 의 EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 에서 읽습니다 (여기서 값을 대입하면 오류)
const CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';
const BASE_URL = 'http://localhost';
/** 시작 위치: 한반도 전체 (데이터를 받으면 결과 범위로 맞춤) */
const START = { lat: 36.3, lng: 127.8, zoom: 7 };

const HTML = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body,#map{margin:0;width:100%;height:100%}</style>
<script>
function post(m){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(m))}
window.navermap_authFailure=function(){post({t:'authFailure'})};
</script>
<script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${CLIENT_ID}"
  onerror="post({t:'loadError'})"></script>
</head><body><div id="map"></div><script>
var map=new naver.maps.Map('map',{center:new naver.maps.LatLng(${START.lat},${START.lng}),zoom:${START.zoom}});
var markers={},data=[],selectedId=null;
function icon(color,on){var s=on?26:16;return{content:'<div style="width:'+s+'px;height:'+s+'px;border-radius:50%;background:'+color+';border:'+(on?3:2)+'px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></div>',anchor:new naver.maps.Point(s/2,s/2)}}
function render(){
  Object.keys(markers).forEach(function(id){markers[id].m.setMap(null)});markers={};
  data.forEach(function(c){
    var m=new naver.maps.Marker({position:new naver.maps.LatLng(c.lat,c.lng),map:map,icon:icon(c.color,c.id===selectedId),title:c.name,zIndex:c.id===selectedId?10:1});
    naver.maps.Event.addListener(m,'click',function(){post({t:'select',id:c.id})});
    markers[c.id]={m:m,color:c.color};
  });
  if(data.length){
    if(data.length===1){map.setCenter(new naver.maps.LatLng(data[0].lat,data[0].lng));map.setZoom(13);}
    else{var b=new naver.maps.LatLngBounds();data.forEach(function(c){b.extend(new naver.maps.LatLng(c.lat,c.lng))});
      map.fitBounds(b,{top:80,right:80,bottom:200,left:80});if(map.getZoom()>13)map.setZoom(13);}
  }
}
window.setData=function(d,sel){data=d;selectedId=sel;render()};
// 선택 강조는 이전/현재 마커 2개만 바꿈
window.setSelected=function(sel){
  var p=markers[selectedId];if(p){p.m.setIcon(icon(p.color,false));p.m.setZIndex(1);}
  selectedId=sel;var n=markers[sel];if(n){n.m.setIcon(icon(n.color,true));n.m.setZIndex(10);}
};
var meMarker=null;
window.setMe=function(p){
  if(!p){if(meMarker){meMarker.setMap(null);meMarker=null;}return;}
  var pos=new naver.maps.LatLng(p.lat,p.lng);
  if(meMarker){meMarker.setPosition(pos);return;}
  meMarker=new naver.maps.Marker({position:pos,map:map,zIndex:20,clickable:false,icon:{content:'<div style="width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(26,115,232,.25)"></div>',anchor:new naver.maps.Point(11,11)}});
};
naver.maps.Event.addListener(map,'click',function(){post({t:'select',id:null})});
post({t:'ready'});
</script></body></html>`;

type Props = {
  centers: Center[];
  selected: Center | null;
  onSelect: (c: Center | null) => void;
  onOpen: (c: Center) => void;
  /** 내 위치 (있으면 파란 점으로 표시) */
  me?: { lat: number; lng: number } | null;
};

export function MapScreen({ centers, selected, onSelect, onOpen, me }: Props) {
  const web = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<'auth' | 'load' | null>(null);

  const payload = useMemo(
    () => centers.map((c) => ({ id: c.id, lat: c.lat, lng: c.lng, name: c.name, color: TYPE_COLORS[c.type] })),
    [centers],
  );

  const run = useCallback((js: string) => web.current?.injectJavaScript(`${js};true;`), []);

  // 필터 결과가 바뀌면 마커를 다시 그리고 결과가 모두 보이게 이동
  useEffect(() => {
    if (ready) run(`window.setData(${JSON.stringify(payload)},${JSON.stringify(selected?.id ?? null)})`);
    // selected 변화는 아래 effect 에서 처리 (화면 이동 없이 강조만)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, payload, run]);

  useEffect(() => {
    if (ready) run(`window.setSelected(${JSON.stringify(selected?.id ?? null)})`);
  }, [ready, selected, run]);

  useEffect(() => {
    if (ready) run(`window.setMe(${JSON.stringify(me ?? null)})`);
  }, [ready, me, run]);

  const onMessage = (e: WebViewMessageEvent) => {
    let m: { t: string; id?: string | null };
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (m.t === 'ready') setReady(true);
    else if (m.t === 'authFailure') setError('auth');
    else if (m.t === 'loadError') setError('load');
    else if (m.t === 'select') onSelect(centers.find((c) => c.id === m.id) ?? null);
  };

  if (!CLIENT_ID || error) {
    const title = !CLIENT_ID
      ? '지도를 표시하려면 네이버 지도 키가 필요해요'
      : error === 'auth'
        ? '지도 인증에 실패했어요'
        : '지도를 불러오지 못했어요';
    const body = !CLIENT_ID
      ? '.env 의 EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 에 Client ID를 넣고 앱을 다시 시작해 주세요.'
      : error === 'auth'
        ? `네이버 클라우드 > Application > Web 서비스 URL에\n${BASE_URL} 이 등록돼 있는지 확인해 주세요.`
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
      <WebView
        ref={web}
        style={s.map}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: BASE_URL }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
      />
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
  root: { flex: 1 },
  map: { flex: 1 },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 24, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 6 },
  empty: { position: 'absolute', top: 24, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.75)', padding: 12, borderRadius: 10 },
  emptyText: { color: '#fff', textAlign: 'center', fontSize: 13 },
  notice: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 10, backgroundColor: '#f5f6f8' },
  noticeTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  noticeBody: { fontSize: 13, color: '#555', textAlign: 'center', lineHeight: 20 },
  noticeHint: { fontSize: 13, color: '#2f80ed', textAlign: 'center', marginTop: 6 },
});
