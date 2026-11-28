import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

export default function TrendingChips({ trendingItems, onSelect, visible = true }) {
  if (!visible || !trendingItems || trendingItems.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Popular</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {trendingItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.chip}
            onPress={() => onSelect(item.query)}
            activeOpacity={1}
          >
            <Text style={styles.chipText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  label: {
    paddingHorizontal: 16,
    marginBottom: 8,
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 6,
    minHeight: 36,
    justifyContent: 'center'
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569'
  }
});
