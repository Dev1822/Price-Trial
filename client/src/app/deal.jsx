import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { copyDealToClipboard, shareDeal } from '../utils/dealActions';
import { loadSavedDealsState, saveDealsState } from '../utils/savedDealsStorage';

const PLATFORM_DOTS = {
  amazon: '#ea580c',
  flipkart: '#2563eb',
  snapdeal: '#dc2626'
};

export default function DealDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const item = useMemo(() => {
    try {
      if (!params.item) return null;
      const raw = Array.isArray(params.item) ? params.item[0] : params.item;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [params.item]);

  const isLowestPrice = params.isLowestPrice === '1';
  const savingsVsNext = typeof params.savingsVsNext === 'string' && params.savingsVsNext
    ? params.savingsVsNext
    : null;

  const [savedState, setSavedState] = useState({ deals: [], biometricLockEnabled: false });
  const [copied, setCopied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadSavedDealsState().then((state) => {
        if (active) setSavedState(state);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const getDealKey = (deal) => deal?.id || deal?.link || `${deal?.platform}-${deal?.title}`;

  const isSaved = useMemo(() => {
    if (!item) return false;
    const key = getDealKey(item);
    return savedState.deals.some((d) => getDealKey(d) === key);
  }, [item, savedState.deals]);

  const handleToggleSave = () => {
    if (!item) return;
    const key = getDealKey(item);
    const exists = savedState.deals.some((d) => getDealKey(d) === key);
    const nextDeals = exists
      ? savedState.deals.filter((d) => getDealKey(d) !== key)
      : [{ ...item, savedAt: new Date().toISOString() }, ...savedState.deals];

    const nextState = { ...savedState, deals: nextDeals };
    setSavedState(nextState);
    saveDealsState(nextState);
  };

  const handleCopy = async () => {
    if (!item) return;
    const ok = await copyDealToClipboard(item);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenStore = () => {
    if (item?.link) Linking.openURL(item.link);
  };

  const handleCompareTitle = () => {
    if (!item?.title) return;
    router.replace({ pathname: '/', params: { q: item.title } });
  };

  if (!item) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={1}>
            <Ionicons name="arrow-back" size={18} color="#0f172a" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="alert-circle-outline" size={32} color="#64748b" />
          <Text style={styles.emptyTitle}>Deal not found</Text>
          <Text style={styles.emptyDesc}>Return to search results to select an offer.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const brandDotColor = PLATFORM_DOTS[item.platform?.toLowerCase()] || '#0f766e';
  const hasSavings = item.originalPrice && item.originalPrice > item.price;
  const savingsAmount = hasSavings ? item.originalPrice - item.price : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={1}>
          <Ionicons name="arrow-back" size={18} color="#0f172a" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.storePill}>
          <View style={[styles.storeDot, { backgroundColor: brandDotColor }]} />
          <Text style={styles.storePillText}>{item.platform}</Text>
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={handleToggleSave}
          activeOpacity={1}
          accessibilityLabel={isSaved ? 'Remove from Saved Deals' : 'Save Deal'}
        >
          <Ionicons
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={isSaved ? '#0f766e' : '#475569'}
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {isLowestPrice && (
          <View style={styles.lowestBanner}>
            <Ionicons name="pricetag-outline" size={14} color="#0f766e" />
            <Text style={styles.lowestLabel}>Lowest price</Text>
            {savingsVsNext && <Text style={styles.lowestSub}>· {savingsVsNext}</Text>}
          </View>
        )}

        {/* Product Image */}
        <View style={styles.imageCard}>
          <Image
            source={{ uri: item.image || 'https://via.placeholder.com/240' }}
            style={styles.productImage}
            resizeMode="contain"
          />
        </View>

        {/* Product Details */}
        <View style={styles.detailCard}>
          <View style={styles.metaRow}>
            {item.rating && (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color="#f59e0b" />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
            )}
            {item.badge && (
              <View style={styles.metaBadge}>
                <Text style={styles.metaBadgeText}>{item.badge}</Text>
              </View>
            )}
          </View>

          <Text style={styles.title}>{item.title}</Text>

          {/* Price Breakdown */}
          <View style={styles.priceSection}>
            <View style={styles.priceRow}>
              <Text style={[styles.priceText, isLowestPrice && styles.priceLowest]}>
                {item.formattedPrice || `₹${Number(item.price).toLocaleString('en-IN')}`}
              </Text>
              {hasSavings && (
                <Text style={styles.mrpText}>
                  {item.formattedOriginalPrice || `₹${Number(item.originalPrice).toLocaleString('en-IN')}`}
                </Text>
              )}
              {item.discount > 0 && (
                <View style={styles.discountPill}>
                  <Text style={styles.discountText}>{item.discount}% off</Text>
                </View>
              )}
            </View>
            {savingsAmount >= 1 && (
              <Text style={styles.savingsAmount}>
                You save ₹{Math.round(savingsAmount).toLocaleString('en-IN')} on MRP
              </Text>
            )}
          </View>

          {/* Primary CTA */}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleOpenStore}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Open in {item.platform}</Text>
            <Ionicons name="open-outline" size={16} color="#ffffff" />
          </TouchableOpacity>

          {/* Secondary Actions */}
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleToggleSave} activeOpacity={1}>
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isSaved ? '#0f766e' : '#475569'}
              />
              <Text style={[styles.secondaryBtnText, isSaved && styles.activeActionText]}>
                {isSaved ? 'Saved' : 'Save'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopy} activeOpacity={1}>
              <Ionicons
                name={copied ? 'checkmark-outline' : 'copy-outline'}
                size={16}
                color={copied ? '#15803d' : '#475569'}
              />
              <Text style={[styles.secondaryBtnText, copied && { color: '#15803d' }]}>
                {copied ? 'Copied' : 'Copy Link'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={() => shareDeal(item)} activeOpacity={1}>
              <Ionicons name="share-social-outline" size={16} color="#475569" />
              <Text style={styles.secondaryBtnText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Compare this exact title */}
        <TouchableOpacity
          style={styles.compareBtn}
          onPress={handleCompareTitle}
          activeOpacity={0.8}
        >
          <Ionicons name="search-outline" size={16} color="#0f766e" />
          <Text style={styles.compareBtnText}>Compare prices for this product</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc'
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 64
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a'
  },
  storePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  storeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  storePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155'
  },
  iconBtn: {
    minWidth: 64,
    alignItems: 'flex-end'
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32
  },
  lowestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0fdfa',
    borderColor: '#99f6e4',
    borderWidth: 1,
    borderRadius: 8
  },
  lowestLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
    textTransform: 'uppercase',
    letterSpacing: 0.4
  },
  lowestSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#475569'
  },
  imageCard: {
    height: 220,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  productImage: {
    width: '100%',
    height: '100%'
  },
  detailCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 12
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 4
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e'
  },
  metaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#f1f5f9',
    borderRadius: 4
  },
  metaBadgeText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#475569'
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    lineHeight: 22
  },
  priceSection: {
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
    gap: 4
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexWrap: 'wrap'
  },
  priceText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0f172a',
    fontVariant: ['tabular-nums']
  },
  priceLowest: {
    color: '#0f766e'
  },
  mrpText: {
    fontSize: 15,
    color: '#64748b',
    textDecorationLine: 'line-through'
  },
  discountPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#dcfce7',
    borderRadius: 4
  },
  discountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803d'
  },
  savingsAmount: {
    fontSize: 12,
    fontWeight: '500',
    color: '#15803d'
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    backgroundColor: '#0f766e',
    borderRadius: 8,
    marginTop: 4
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff'
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 8
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569'
  },
  activeActionText: {
    color: '#0f766e'
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    backgroundColor: '#ffffff',
    borderColor: '#99f6e4',
    borderWidth: 1,
    borderRadius: 8
  },
  compareBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f766e'
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a'
  },
  emptyDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center'
  }
});
