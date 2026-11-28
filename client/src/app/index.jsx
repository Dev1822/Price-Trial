import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Header from '../components/Header';
import SearchBar, { extractQueryFromText } from '../components/SearchBar';
import TrendingChips from '../components/TrendingChips';
import FilterSortBar from '../components/FilterSortBar';
import OfferCard from '../components/OfferCard';
import SkeletonLoader from '../components/SkeletonLoader';
import RecentSearches from '../components/RecentSearches';
import {
  getAuthState,
  subscribeAuth,
  toggleSavedDeal,
  recordRecentSearch,
  clearProfileRecentSearches
} from '../components/AuthGate';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

const DEFAULT_TRENDING = [
  { id: '1', title: 'iPhone 15', query: 'iphone 15' },
  { id: '2', title: 'MacBook Air M3 16GB', query: 'macbook air m3 16gb' },
  { id: '3', title: 'Sony WH-1000XM5', query: 'sony wh 1000xm5' },
  { id: '4', title: 'Samsung Galaxy S24', query: 'samsung galaxy s24' },
  { id: '5', title: 'iPhone 15 charger', query: 'iphone 15 charger' },
  { id: '6', title: 'iPhone 15 cover', query: 'iphone 15 cover' }
];

const getDealKey = (item) => item?.id || item?.link || `${item?.platform}-${item?.title}`;

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [trendingItems, setTrendingItems] = useState(DEFAULT_TRENDING);
  const [resultData, setResultData] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [selectedPlatform, setSelectedPlatform] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRICE_ASC');
  const [clipboardSuggestion, setClipboardSuggestion] = useState(null);
  const [auth, setAuth] = useState(getAuthState);

  useEffect(() => subscribeAuth(setAuth), []);

  const { activeProfile } = auth;
  const savedDeals = activeProfile?.savedDeals || [];
  const biometricLockEnabled = activeProfile?.biometricEnabled !== false;
  const recentSearches = activeProfile?.recentSearches || [];

  const handleSearch = async (queryToSearch) => {
    const cleanQuery = (queryToSearch ?? searchQuery ?? '').trim();
    if (!cleanQuery) return;

    setIsLoading(true);
    setErrorMessage(null);
    setActiveQuery(cleanQuery);
    setSearchQuery(cleanQuery);
    recordRecentSearch(cleanQuery);

    try {
      const res = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(cleanQuery)}`);
      const json = await res.json();
      if (json?.success) {
        setResultData(json.data);
      } else {
        setErrorMessage(json?.error || 'Failed to fetch prices');
      }
    } catch {
      setErrorMessage('Unable to connect to the server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch(`${API_URL}/api/trending`)
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json?.data)) setTrendingItems(json.data);
      })
      .catch(() => setTrendingItems(DEFAULT_TRENDING));

    Clipboard.getStringAsync()
      .then((text) => {
        if (!text) return;
        const parsed = extractQueryFromText(text);
        if (parsed.isProductUrl && parsed.query) setClipboardSuggestion(parsed);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const incoming = Array.isArray(params.q) ? params.q[0] : params.q;
    if (incoming?.trim()) {
      Promise.resolve().then(() => handleSearch(incoming));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q]);

  const allOffers = resultData?.results || resultData?.allDeals || [];
  const availablePlatforms = [...new Set(allOffers.map((o) => o.platform?.trim()).filter(Boolean))].sort();

  const sortedByPrice = allOffers.filter((o) => o.price > 0).sort((a, b) => a.price - b.price);
  const lowest = sortedByPrice[0];
  const nextCheapest = lowest ? sortedByPrice.find((o) => o.price > lowest.price) : null;
  const savingsVsNextText = nextCheapest && nextCheapest.price - lowest.price >= 1
    ? `₹${(nextCheapest.price - lowest.price).toLocaleString('en-IN')} less than ${nextCheapest.platform}`
    : null;

  const displayOffers = allOffers
    .filter((item) => selectedPlatform === 'ALL' || item.platform?.toUpperCase() === selectedPlatform.toUpperCase())
    .sort((a, b) => {
      if (sortBy === 'PRICE_DESC') return b.price - a.price;
      if (sortBy === 'DISCOUNT_DESC') return (b.discount || 0) - (a.discount || 0);
      if (sortBy === 'RATING_DESC') return (b.rating || 0) - (a.rating || 0);
      return a.price - b.price;
    });

  const hasSearched = Boolean(activeQuery && resultData);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        savedCount={savedDeals.length}
        biometricLockEnabled={biometricLockEnabled}
        onOpenSaved={() => router.push('/saved')}
        profile={activeProfile}
        onOpenProfile={() => router.push('/profile')}
      />

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        onSubmit={() => handleSearch(searchQuery)}
        onClear={() => setSearchQuery('')}
        onPasteSearch={(q) => {
          setSearchQuery(q);
          handleSearch(q);
        }}
        isLoading={isLoading}
      />

      {clipboardSuggestion && (
        <View style={styles.clipboardBanner}>
          <Ionicons name="link-outline" size={16} color="#0f766e" />
          <Text style={styles.clipboardText} numberOfLines={1}>
            {`Compare "${clipboardSuggestion.query}"?`}
          </Text>
          <TouchableOpacity
            style={styles.compareBtn}
            onPress={() => {
              const q = clipboardSuggestion.query;
              setClipboardSuggestion(null);
              handleSearch(q);
            }}
          >
            <Text style={styles.compareText}>Compare</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setClipboardSuggestion(null)}>
            <Ionicons name="close" size={16} color="#64748b" />
          </TouchableOpacity>
        </View>
      )}

      <RecentSearches
        searches={recentSearches}
        onSelect={handleSearch}
        onClear={clearProfileRecentSearches}
        visible={!hasSearched && !isLoading}
      />

      <TrendingChips
        trendingItems={trendingItems}
        onSelect={handleSearch}
        visible={!hasSearched && !isLoading}
      />

      <ScrollView style={styles.scrollView}>
        {isLoading && <SkeletonLoader count={4} />}

        {errorMessage && !isLoading && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Search Failed</Text>
            <Text style={styles.errorDesc}>{errorMessage}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => handleSearch(activeQuery || searchQuery)}>
              <Text style={styles.retryText}>Retry Search</Text>
            </TouchableOpacity>
          </View>
        )}

        {resultData && !isLoading && (
          <>
            <Text style={styles.resultsCount}>
              {`${displayOffers.length} ${displayOffers.length === 1 ? 'offer' : 'offers'} for "${resultData.query}"`}
            </Text>

            <FilterSortBar
              selectedPlatform={selectedPlatform}
              onSelectPlatform={setSelectedPlatform}
              availablePlatforms={availablePlatforms}
              sortBy={sortBy}
              onSelectSort={setSortBy}
            />

            {displayOffers.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptySubtitle}>No matching offers on {selectedPlatform}.</Text>
                <TouchableOpacity style={styles.resetBtn} onPress={() => setSelectedPlatform('ALL')}>
                  <Text style={styles.resetText}>Show all stores</Text>
                </TouchableOpacity>
              </View>
            ) : (
              displayOffers.map((item, index) => {
                const isTopDeal = index === 0 && sortBy === 'PRICE_ASC' && selectedPlatform === 'ALL';
                const isSaved = savedDeals.some((d) => getDealKey(d) === getDealKey(item));
                return (
                  <OfferCard
                    key={item.id || `offer-${index}`}
                    item={item}
                    isLowestPrice={isTopDeal}
                    savingsVsNext={isTopDeal ? savingsVsNextText : null}
                    isSaved={isSaved}
                    onToggleSave={toggleSavedDeal}
                  />
                );
              })
            )}
          </>
        )}

        {!resultData && !isLoading && !errorMessage && (
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={32} color="#64748b" />
            <Text style={styles.emptyTitle}>Compare Live Prices</Text>
            <Text style={styles.emptySubtitle}>
              Search for any product to compare prices across Amazon, Flipkart, and Snapdeal.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  scrollView: { flex: 1 },
  clipboardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f0fdfa',
    borderBottomWidth: 1,
    borderBottomColor: '#ccfbf1'
  },
  clipboardText: { flex: 1, fontSize: 13, fontWeight: '500', color: '#0f172a' },
  compareBtn: { backgroundColor: '#0f766e', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  compareText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  errorCard: {
    margin: 16,
    padding: 14,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 10,
    gap: 8
  },
  errorTitle: { fontSize: 14, fontWeight: '700', color: '#b91c1c' },
  errorDesc: { fontSize: 13, color: '#7f1d1d' },
  retryBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 6
  },
  retryText: { fontSize: 12, fontWeight: '600', color: '#b91c1c' },
  resultsCount: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, fontSize: 13, color: '#64748b', fontWeight: '500' },
  emptyBox: { alignItems: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  emptySubtitle: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 19 },
  resetBtn: { marginTop: 6, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderWidth: 1, borderRadius: 6 },
  resetText: { fontSize: 13, fontWeight: '600', color: '#0f766e' }
});
