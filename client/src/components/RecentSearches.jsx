import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function RecentSearches({ searches = [], onSelect, onClear, visible = true }) {
  if (!visible || !searches || searches.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Recent</Text>
        <TouchableOpacity
          onPress={onClear}
          activeOpacity={1}
          hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
          accessibilityLabel="Clear recent searches"
          accessibilityRole="button"
        >
          <Text style={styles.clearText}>Clear</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {searches.map((query) => (
          <TouchableOpacity
            key={query.toLowerCase()}
            style={styles.chip}
            onPress={() => onSelect(query)}
            activeOpacity={1}
          >
            <Ionicons name="time-outline" size={13} color="#64748b" />
            <Text style={styles.chipText} numberOfLines={1}>
              {query}
            </Text>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 8
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  clearText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f766e'
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 6,
    minHeight: 36,
    maxWidth: 200
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155'
  }
});
