import { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { shareCenter } from '../lib/shareCenter';
import { useFavorites } from '../store/favorites';
import { naverAppRouteUrl, naverWebRouteUrl } from '../lib/naverLinks';
import { CenterImage } from './CenterImage';
import { FEATURE_LABELS, TYPE_LABELS, type Center } from '../types';

export function CenterDetail({ center, onBack }: { center: Center; onBack: () => void }) {
  // 거리뷰는 16:9 비율로 (넓은 화면에서 가로로 길쭉한 띠처럼 보이지 않게 최대 640px)
  const [imgW, setImgW] = useState(0);
  const saved = useFavorites((st) => st.ids.includes(center.id));
  const toggleSaved = useFavorites((st) => st.toggle);
  const [toast, setToast] = useState('');
  const share = async () => {
    const msg = await shareCenter(center);
    if (msg) {
      setToast(msg);
      setTimeout(() => setToast(''), 2000);
    }
  };
  const route = () => {
    const web = naverWebRouteUrl(center);
    // 웹: nmap:// 은 브라우저가 열 수 없어 "잘못된 주소"가 됨 → 네이버 지도 웹 길찾기로 바로 이동
    if (Platform.OS === 'web') return Linking.openURL(web);
    // 앱: 네이버 지도 앱이 있으면 앱으로, 없으면(열기 실패) 웹 길찾기로
    return Linking.openURL(naverAppRouteUrl(center)).catch(() => Linking.openURL(web));
  };

  return (
    <View style={s.root}>
      <Pressable onPress={onBack} style={s.back}><Text style={s.backText}>‹ 뒤로</Text></Pressable>
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.imgWrap} onLayout={(e) => setImgW(e.nativeEvent.layout.width)}>
          {imgW > 0 && <CenterImage center={center} height={Math.round(imgW * 9 / 16)} />}
        </View>
        <Text style={s.type}>{TYPE_LABELS[center.type]}</Text>
        <Text style={s.name}>{center.name}</Text>
        <Row k="주소" v={center.address} />
        <Row k="이용 연령" v={`만 ${center.ageMin}~${center.ageMax}세${center.ageIsDefault ? ' (유형 기준 · 시설에 확인 필요)' : ''}`} />
        <Row k="운영시간" v={center.hours ?? '정보 없음'} />
        <Row k="보유 기능" v={center.features.length ? center.features.map((f) => FEATURE_LABELS[f]).join(', ') : '정보 없음'} />
        {center.phone && (
          <Pressable onPress={() => Linking.openURL(`tel:${center.phone}`)}>
            <Row k="전화" v={center.phone} link />
          </Pressable>
        )}
        {center.homepage && (
          <Pressable onPress={() => Linking.openURL(center.homepage!)}>
            <Row k="홈페이지" v={center.homepage} link />
          </Pressable>
        )}
        {center.reservationUrl && (
          <Pressable
            style={s.reserve}
            accessibilityRole="link"
            onPress={() => Linking.openURL(center.reservationUrl!)}
          >
            <Text style={s.reserveText}>예약하기</Text>
            <Text style={s.reserveSub}>
              {center.reservationSource ? `${center.reservationSource}에서 대관·예약 방법 확인` : '대관·예약 방법 확인'}
            </Text>
          </Pressable>
        )}
        <Pressable style={s.btn} onPress={route}><Text style={s.btnText}>네이버 지도로 길찾기</Text></Pressable>
        <View style={s.actions}>
          <Pressable style={[s.action, saved && s.actionOn]} onPress={() => toggleSaved(center.id)} accessibilityRole="button">
            <Text style={[s.actionText, saved && s.actionTextOn]}>{saved ? '♥ 저장됨' : '♡ 저장'}</Text>
          </Pressable>
          <Pressable style={s.action} onPress={share} accessibilityRole="button">
            <Text style={s.actionText}>공유하기</Text>
          </Pressable>
        </View>
        {toast ? <Text style={s.toast}>{toast}</Text> : null}
      </ScrollView>
    </View>
  );
}

function Row({ k, v, link }: { k: string; v: string; link?: boolean }) {
  return (
    <View style={s.row}>
      <Text style={s.k}>{k}</Text>
      <Text style={[s.v, link && s.link]}>{v}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  back: { padding: 14, paddingTop: 54 },
  backText: { fontSize: 16, color: '#2f80ed' },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, borderWidth: 1, borderColor: '#d5d9df', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  actionOn: { borderColor: '#e5484d', backgroundColor: '#fff1f1' },
  actionText: { fontSize: 14, color: '#333', fontWeight: '600' },
  actionTextOn: { color: '#e5484d' },
  toast: { textAlign: 'center', color: '#2f80ed', fontSize: 13 },
  imgWrap: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  body: { padding: 18, gap: 12 },
  type: { fontSize: 13, color: '#666' },
  name: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 12 },
  k: { width: 64, color: '#888', fontSize: 14 },
  v: { flex: 1, fontSize: 14 },
  link: { color: '#2f80ed' },
  reserve: { marginTop: 16, backgroundColor: '#2f80ed', padding: 14, borderRadius: 10, alignItems: 'center' },
  reserveText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  reserveSub: { color: '#dbe8ff', fontSize: 12, marginTop: 2 },
  btn: { marginTop: 16, backgroundColor: '#03c75a', padding: 14, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
