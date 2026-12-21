import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { TYPE_COLORS, TYPE_LABELS, type Center, type CenterType } from '../types';

/** 유형별 기본 그림 구성: 큰 아이콘 + 배경 장식 */
const ART: Record<CenterType, { icon: string; deco: string[] }> = {
  youth_center: { icon: '🏫', deco: ['🏀', '🎨', '🎵'] },
  culture_house: { icon: '🎭', deco: ['🎸', '📚', '🎮'] },
  counseling: { icon: '💬', deco: ['🤝', '🌱', '☕'] },
  youth_hub: { icon: '🏢', deco: ['💼', '💡', '☕'] },
  young_adult_space: { icon: '🛋️', deco: ['💻', '☕', '📖'] },
  dream_center: { icon: '🌈', deco: ['📚', '🧭', '✏️'] },
};

/** 이름으로 고정된 0~1 값 (같은 센터는 항상 같은 그림) */
function seed(name: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

function GeneratedArt({ center, height }: { center: Center; height: number }) {
  const color = TYPE_COLORS[center.type];
  const art = ART[center.type];
  return (
    <View style={[s.box, { height, backgroundColor: color }]} accessibilityLabel={`${TYPE_LABELS[center.type]} 기본 이미지`}>
      {/* 겹친 원으로 만든 배경 (센터마다 위치가 조금씩 다름) */}
      {[0, 1, 2].map((i) => {
        const size = height * (0.7 + seed(center.name, i) * 0.6);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: 'rgba(255,255,255,0.12)',
              left: `${seed(center.name, i + 10) * 90 - 20}%`,
              top: -size * 0.3 + seed(center.name, i + 20) * height * 0.6,
            }}
          />
        );
      })}
      {art.deco.map((d, i) => (
        <Text
          key={d}
          style={[s.deco, { left: `${12 + i * 32 + seed(center.name, i + 30) * 10}%`, top: `${10 + seed(center.name, i + 40) * 55}%` }]}
        >
          {d}
        </Text>
      ))}
      <Text style={[s.icon, { fontSize: height * 0.34 }]}>{art.icon}</Text>
      <Text style={s.caption} numberOfLines={1}>{center.name}</Text>
      <Text style={s.note}>기본 이미지 · 실제 시설 사진 아님</Text>
    </View>
  );
}

/** 시설 사진이 있으면 사진(출처 표시), 없거나 불러오지 못하면 유형별 기본 그림 */
export function CenterImage({ center, height = 180 }: { center: Center; height?: number }) {
  const [failed, setFailed] = useState(false);
  if (!center.imageUrl || failed) return <GeneratedArt center={center} height={height} />;
  return (
    <View style={[s.box, { height }]}>
      <Image
        source={{ uri: center.imageUrl }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        onError={() => setFailed(true)}
        accessibilityLabel={`${center.name} 사진`}
      />
      {center.imageSource && (
        <View style={s.credit}>
          <Text style={s.creditText}>사진: {center.imageSource}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { width: '100%', borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#eee' },
  icon: { textAlign: 'center' },
  deco: { position: 'absolute', fontSize: 22, opacity: 0.55 },
  caption: { color: '#fff', fontWeight: '800', fontSize: 15, marginTop: 4, paddingHorizontal: 16 },
  note: { position: 'absolute', right: 10, bottom: 8, color: 'rgba(255,255,255,0.8)', fontSize: 10 },
  credit: { position: 'absolute', right: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  creditText: { color: '#fff', fontSize: 10 },
});
