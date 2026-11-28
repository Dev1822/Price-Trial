import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const SORT_OPTIONS = [
  { key: 'PRICE_ASC', label: 'Price: Low to High' },
  { key: 'PRICE_DESC', label: 'Price: High to Low' },
  { key: 'DISCOUNT_DESC', label: 'Discount %' },
  { key: 'RATING_DESC', label: 'Highest Rating' }
];

export const PLATFORM_OPTIONS = [
  { key: 'ALL', label: 'All Stores' },
  { key: 'AMAZON', label: 'Amazon' },
  { key: 'FLIPKART', label: 'Flipkart' },
  { key: 'SNAPDEAL', label: 'Snapdeal' }
];

export default function FilterSortBar({
  selectedPlatform,
  onSelectPlatform,
  availablePlatforms = [],
  sortBy,
  onSelectSort
}) {
  const [openMenu, setOpenMenu] = useState(null); // 'platform' | 'sort' | null

  const platforms = availablePlatforms.length > 0
    ? [{ key: 'ALL', label: 'All Stores' }, ...availablePlatforms.map((p) => ({ key: p.toUpperCase(), label: p }))]
    : PLATFORM_OPTIONS;

  const currentPlatform = platforms.find((p) => p.key === selectedPlatform) || platforms[0];
  const currentSort = SORT_OPTIONS.find((o) => o.key === sortBy) || SORT_OPTIONS[0];

  const activeOptions = openMenu === 'platform' ? platforms : SORT_OPTIONS;
  const selectedKey = openMenu === 'platform' ? selectedPlatform : sortBy;

  const handleSelect = (key) => {
    if (openMenu === 'platform') onSelectPlatform(key);
    if (openMenu === 'sort') onSelectSort(key);
    setOpenMenu(null);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.trigger}
          onPress={() => setOpenMenu(openMenu === 'platform' ? null : 'platform')}
        >
          <Ionicons name="storefront-outline" size={15} color="#475569" />
          <Text style={styles.triggerText} numberOfLines={1}>{currentPlatform.label}</Text>
          <Ionicons name={openMenu === 'platform' ? 'chevron-up' : 'chevron-down'} size={14} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.trigger}
          onPress={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
        >
          <Ionicons name="swap-vertical-outline" size={15} color="#475569" />
          <Text style={styles.triggerText} numberOfLines={1}>{currentSort.label}</Text>
          <Ionicons name={openMenu === 'sort' ? 'chevron-up' : 'chevron-down'} size={14} color="#64748b" />
        </TouchableOpacity>
      </View>

      {openMenu && (
        <ScrollView style={styles.dropdown} nestedScrollEnabled>
          {activeOptions.map((opt) => {
            const active = opt.key === selectedKey;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => handleSelect(opt.key)}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>{opt.label}</Text>
                {active && <Ionicons name="checkmark" size={16} color="#0f766e" />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 8 },
  trigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  triggerText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0f172a' },
  dropdown: {
    marginTop: 6,
    maxHeight: 200,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  optionActive: { backgroundColor: '#f0fdfa' },
  optionText: { fontSize: 13, color: '#334155' },
  optionTextActive: { color: '#0f766e', fontWeight: '700' }
});
