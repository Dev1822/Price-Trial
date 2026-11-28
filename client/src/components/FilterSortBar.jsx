import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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

const PLATFORM_DOTS = {
  AMAZON: '#ea580c',
  FLIPKART: '#2563eb',
  SNAPDEAL: '#dc2626'
};

function DropdownSheet({ visible, title, options, selectedKey, onSelect, onClose }) {
  if (!visible) return null;

  return (
    <View style={styles.dropdownContainer}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={styles.sheetCard}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} activeOpacity={1} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={18} color="#64748b" />
          </TouchableOpacity>
        </View>
        {options.map((opt) => {
          const isSelected = selectedKey === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.optionRow, isSelected && styles.optionSelected]}
              onPress={() => { onSelect(opt.key); onClose(); }}
              activeOpacity={1}
            >
              <View style={styles.optionLeft}>
                {opt.dotColor ? (
                  <View style={[styles.brandDot, { backgroundColor: opt.dotColor }]} />
                ) : (
                  <Ionicons name="funnel-outline" size={14} color="#475569" />
                )}
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {opt.label}
                </Text>
              </View>
              {isSelected && <Ionicons name="checkmark-outline" size={16} color="#0f766e" />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function FilterSortBar({
  selectedPlatform,
  onSelectPlatform,
  sortBy,
  onSelectSort
}) {
  const [platformOpen, setPlatformOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const currentPlatform = PLATFORM_OPTIONS.find(p => p.key === selectedPlatform) || PLATFORM_OPTIONS[0];
  const currentSort = SORT_OPTIONS.find(o => o.key === sortBy) || SORT_OPTIONS[0];

  const platformOptionsWithDots = PLATFORM_OPTIONS.map(opt => ({
    ...opt,
    dotColor: PLATFORM_DOTS[opt.key] || null
  }));

  const handleTogglePlatform = () => {
    setSortOpen(false);
    setPlatformOpen(prev => !prev);
  };

  const handleToggleSort = () => {
    setPlatformOpen(false);
    setSortOpen(prev => !prev);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={handleTogglePlatform}
          activeOpacity={1}
        >
          <View style={styles.triggerContent}>
            {PLATFORM_DOTS[currentPlatform.key] ? (
              <View style={[styles.brandDot, { backgroundColor: PLATFORM_DOTS[currentPlatform.key] }]} />
            ) : (
              <Ionicons name="storefront-outline" size={15} color="#475569" />
            )}
            <Text style={styles.triggerText} numberOfLines={1}>
              {currentPlatform.key === 'ALL' ? 'All Stores' : currentPlatform.label}
            </Text>
          </View>
          <Ionicons name={platformOpen ? 'chevron-up-outline' : 'chevron-down-outline'} size={14} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={handleToggleSort}
          activeOpacity={1}
        >
          <View style={styles.triggerContent}>
            <Ionicons name="swap-vertical-outline" size={15} color="#475569" />
            <Text style={styles.triggerText} numberOfLines={1}>
              {currentSort.label}
            </Text>
          </View>
          <Ionicons name={sortOpen ? 'chevron-up-outline' : 'chevron-down-outline'} size={14} color="#64748b" />
        </TouchableOpacity>
      </View>

      <DropdownSheet
        visible={platformOpen}
        title="Filter by Store"
        options={platformOptionsWithDots}
        selectedKey={selectedPlatform}
        onSelect={onSelectPlatform}
        onClose={() => setPlatformOpen(false)}
      />

      <DropdownSheet
        visible={sortOpen}
        title="Sort Results"
        options={SORT_OPTIONS}
        selectedKey={sortBy}
        onSelect={onSelectSort}
        onClose={() => setSortOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    zIndex: 50
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  dropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    height: 40,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  triggerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0f172a'
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  dropdownContainer: {
    position: 'absolute',
    top: 52,
    left: 16,
    right: 16,
    zIndex: 100
  },
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0
  },
  sheetCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    overflow: 'hidden'
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#f8fafc'
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a'
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f1f5f9'
  },
  optionSelected: {
    backgroundColor: '#f0fdfa'
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  optionText: {
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '400'
  },
  optionTextSelected: {
    color: '#0f766e',
    fontWeight: '600'
  }
});
