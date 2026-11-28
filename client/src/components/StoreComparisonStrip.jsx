import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const STORES = [
  { key: 'amazon', filterKey: 'AMAZON', label: 'Amazon', dotColor: '#ea580c' },
  { key: 'flipkart', filterKey: 'FLIPKART', label: 'Flipkart', dotColor: '#2563eb' },
  { key: 'snapdeal', filterKey: 'SNAPDEAL', label: 'Snapdeal', dotColor: '#dc2626' }
];

export default function StoreComparisonStrip({
  platformComparison,
  selectedPlatform = 'ALL',
  onSelectPlatform
}) {
  if (!platformComparison) return null;

  const validPrices = STORES
    .map((s) => platformComparison[s.key]?.price)
    .filter((p) => typeof p === 'number' && p > 0);

  if (validPrices.length === 0) return null;

  const minPrice = Math.min(...validPrices);

  return (
    <View style={styles.container}>
      {STORES.map((store) => {
        const offer = platformComparison[store.key];
        const hasOffer = Boolean(offer && offer.price > 0);
        const isCheapest = hasOffer && offer.price === minPrice;
        const isActive = selectedPlatform === store.filterKey;

        return (
          <TouchableOpacity
            key={store.key}
            style={[
              styles.storeBox,
              isCheapest && styles.storeBoxCheapest,
              isActive && styles.storeBoxActive
            ]}
            onPress={() => {
              if (!onSelectPlatform || !hasOffer) return;
              onSelectPlatform(isActive ? 'ALL' : store.filterKey);
            }}
            activeOpacity={hasOffer ? 0.7 : 1}
            disabled={!hasOffer}
          >
            <View style={styles.storeHeader}>
              <View style={[styles.dot, { backgroundColor: store.dotColor }]} />
              <Text style={styles.storeLabel} numberOfLines={1}>
                {store.label}
              </Text>
            </View>
            <Text
              style={[
                styles.priceText,
                !hasOffer && styles.noMatchText,
                isCheapest && styles.priceCheapest
              ]}
              numberOfLines={1}
            >
              {hasOffer
                ? offer.formattedPrice || `₹${Number(offer.price).toLocaleString('en-IN')}`
                : 'No match'}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  storeBox: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8,
    gap: 4
  },
  storeBoxCheapest: {
    backgroundColor: '#f0fdfa',
    borderColor: '#99f6e4'
  },
  storeBoxActive: {
    borderColor: '#0f766e',
    borderWidth: 1.5
  },
  storeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  storeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569'
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    fontVariant: ['tabular-nums']
  },
  priceCheapest: {
    color: '#0f766e'
  },
  noMatchText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94a3b8'
  }
});
