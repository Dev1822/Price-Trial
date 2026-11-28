import React, { useState, useEffect } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { copyDealToClipboard, shareDeal } from '../components/OfferCard';
import { getAuthState, subscribeAuth, toggleSavedDeal } from '../components/AuthGate';

const PLATFORM_DOTS = { amazon: '#ea580c', flipkart: '#2563eb', snapdeal: '#dc2626' };
const getDealKey = (deal) => deal?.id || deal?.link || `${deal?.platform}-${deal?.title}`;

function parseDealItem(rawParam) {
  try {
    const raw = Array.isArray(rawParam) ? rawParam[0] : rawParam;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function DealDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [auth, setAuth] = useState(getAuthState);
  const [copied, setCopied] = useState(false);

  useEffect(() => subscribeAuth(setAuth), []);

  const item = parseDealItem(params.item);
  const isLowestPrice = params.isLowestPrice === '1';
  const savingsVsNext = typeof params.savingsVsNext === 'string' && params.savingsVsNext ? params.savingsVsNext : null;
  const savedDeals = auth.activeProfile?.savedDeals || [];
  const isSaved = item ? savedDeals.some((d) => getDealKey(d) === getDealKey(item)) : false;

  if (!item) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#0f172a" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="alert-circle-outline" size={32} color="#64748b" />
          <Text style={styles.emptyTitle}>Deal not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dotColor = PLATFORM_DOTS[item.platform?.toLowerCase()] || '#0f766e';
  const hasSavings = item.originalPrice && item.originalPrice > item.price;
  const savingsAmount = hasSavings ? item.originalPrice - item.price : 0;

  const handleCopy = async () => {
    if (await copyDealToClipboard(item)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={18} color="#0f172a" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.storePill}>
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
          <Text style={styles.storeText}>{item.platform}</Text>
        </View>

        <TouchableOpacity onPress={() => toggleSavedDeal(item)}>
          <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={20} color={isSaved ? '#0f766e' : '#475569'} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {isLowestPrice && (
          <View style={styles.lowestBanner}>
            <Ionicons name="pricetag-outline" size={14} color="#0f766e" />
            <Text style={styles.lowestText}>Lowest price {savingsVsNext ? `· ${savingsVsNext}` : ''}</Text>
          </View>
        )}

        <View style={styles.imageCard}>
          <Image
            source={{ uri: item.image || 'https://via.placeholder.com/240' }}
            style={styles.productImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.card}>
          <View style={styles.metaRow}>
            {item.rating && (
              <View style={styles.badge}>
                <Ionicons name="star" size={12} color="#f59e0b" />
                <Text style={styles.badgeText}>{item.rating}</Text>
              </View>
            )}
            {item.badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            )}
          </View>

          <Text style={styles.title}>{item.title}</Text>

          <View style={styles.priceRow}>
            <Text style={[styles.price, isLowestPrice && { color: '#0f766e' }]}>
              {item.formattedPrice || `₹${Number(item.price).toLocaleString('en-IN')}`}
            </Text>
            {hasSavings && (
              <Text style={styles.mrp}>
                {item.formattedOriginalPrice || `₹${Number(item.originalPrice).toLocaleString('en-IN')}`}
              </Text>
            )}
            {item.discount > 0 && <Text style={styles.discount}>{item.discount}% off</Text>}
          </View>

          {savingsAmount >= 1 && (
            <Text style={styles.savings}>You save ₹{Math.round(savingsAmount).toLocaleString('en-IN')} on MRP</Text>
          )}

          <TouchableOpacity style={styles.primaryBtn} onPress={() => item.link && Linking.openURL(item.link)}>
            <Text style={styles.primaryBtnText}>Open in {item.platform}</Text>
            <Ionicons name="open-outline" size={16} color="#ffffff" />
          </TouchableOpacity>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => toggleSavedDeal(item)}>
              <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={16} color={isSaved ? '#0f766e' : '#475569'} />
              <Text style={styles.secondaryText}>{isSaved ? 'Saved' : 'Save'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopy}>
              <Ionicons name={copied ? 'checkmark-outline' : 'copy-outline'} size={16} color={copied ? '#15803d' : '#475569'} />
              <Text style={styles.secondaryText}>{copied ? 'Copied' : 'Copy Link'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={() => shareDeal(item)}>
              <Ionicons name="share-social-outline" size={16} color="#475569" />
              <Text style={styles.secondaryText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.compareBtn}
          onPress={() => router.replace({ pathname: '/', params: { q: item.title } })}
        >
          <Ionicons name="search-outline" size={16} color="#0f766e" />
          <Text style={styles.compareText}>Compare prices for this product</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  storePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#f1f5f9', borderRadius: 999 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  storeText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  content: { padding: 16, gap: 12 },
  lowestBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, backgroundColor: '#f0fdfa', borderRadius: 8, borderWidth: 1, borderColor: '#ccfbf1' },
  lowestText: { fontSize: 12, fontWeight: '700', color: '#0f766e' },
  imageCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  productImage: { width: 200, height: 200 },
  card: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, gap: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  metaRow: { flexDirection: 'row', gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a', lineHeight: 22 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  price: { fontSize: 22, fontWeight: '700', color: '#0f172a' },
  mrp: { fontSize: 14, color: '#94a3b8', textDecorationLine: 'line-through' },
  discount: { fontSize: 12, fontWeight: '700', color: '#15803d' },
  savings: { fontSize: 12, fontWeight: '600', color: '#0f766e' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0f766e', paddingVertical: 12, borderRadius: 8, marginTop: 4 },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8 },
  secondaryText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  compareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8 },
  compareText: { fontSize: 13, fontWeight: '600', color: '#0f766e' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' }
});
