import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

export default function TrendingChips({ trendingItems, onSelect, visible = true }) {
  if (!visible || !trendingItems?.length) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Popular</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {trendingItems.map((item) => (
          <TouchableOpacity key={item.id} style={styles.chip} onPress={() => onSelect(item.query)}>
            <Text style={styles.chipText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 10, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  label: { paddingHorizontal: 16, marginBottom: 8, fontSize: 11, fontWeight: '600', color: '#64748b', textTransform: 'uppercase' },
  scrollContent: { paddingHorizontal: 16, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 6 },
  chipText: { fontSize: 13, fontWeight: '500', color: '#475569' }
});
