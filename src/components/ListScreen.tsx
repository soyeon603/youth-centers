import { FlatList, StyleSheet, Text, View } from 'react-native';
import { CenterCard } from './CenterCard';
import type { Center } from '../types';

export function ListScreen({
  centers, distances, onOpen,
}: { centers: Center[]; distances: Record<string, number>; onOpen: (c: Center) => void }) {
  return (
    <FlatList
      style={s.list}
      contentContainerStyle={s.content}
      data={centers}
      keyExtractor={(c) => c.id}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      renderItem={({ item, index }) => (
        <View id={index === 0 ? 'guide-first-card' : undefined}>
          <CenterCard center={item} distance={distances[item.id]} onPress={() => onOpen(item)} />
        </View>
      )}
      ListEmptyComponent={<Text style={s.empty}>조건에 맞는 센터가 없어요.</Text>}
    />
  );
}

const s = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#f5f6f8' },
  content: { padding: 12 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
});
