import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import Header from '../components/Header';
import SearchBar from '../components/SearchBar';
import TrendingChips from '../components/TrendingChips';
import FilterSortBar from '../components/FilterSortBar';
import OfferCard from '../components/OfferCard';
import SkeletonLoader from '../components/SkeletonLoader';
import SavedDealsSection from '../components/SavedDealsSection';
import RecentSearches from '../components/RecentSearches';
import StoreComparisonStrip from '../components/StoreComparisonStrip';
import { extractQueryFromText } from '../utils/dealActions';
import { loadSavedDealsState, saveDealsState } from '../utils/savedDealsStorage';
import {
  loadRecentSearches,
  addRecentSearch,
  clearRecentSearches
} from '../utils/recentSearchesStorage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000';

const DEFAULT_TRENDING = [
  { id: '1', title: 'iPhone 15', query: 'iphone 15' },
  { id: '2', title: 'MacBook Air M3 16GB', query: 'macbook air m3 16gb' },
  { id: '3', title: 'Sony WH-1000XM5', query: 'sony wh 1000xm5' },
  { id: '4', title: 'Samsung Galaxy S24', query: 'samsung galaxy s24' },
  { id: '5', title: 'iPhone 15 charger', query: 'iphone 15 charger' },
  { id: '6', title: 'iPhone 15 cover', query: 'iphone 15 cover' }
];

export default function HomeScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [trendingItems, setTrendingItems] = useState(DEFAULT_TRENDING);
  const [resultData, setResultData] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const [selectedPlatform, setSelectedPlatform] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRICE_ASC');

  // Saved Deals state
  const [savedDeals, setSavedDeals] = useState([]);
  const [savedModalVisible, setSavedModalVisible] = useState(false);
  const [biometricLockEnabled, setBiometricLockEnabled] = useState(false);

  // Clipboard search suggestion
  const [clipboardSuggestion, setClipboardSuggestion] = useState(null);

  // Recent searches state
  const [recentSearches, setRecentSearches] = useState([]);

  useEffect(() => {
    initApp();
    loadSavedDealsState().then((state) => {
      setSavedDeals(state.deals);
      setBiometricLockEnabled(state.biometricLockEnabled);
    });
    loadRecentSearches().then(setRecentSearches);

    Clipboard.getStringAsync()
      .then((text) => {
        if (!text) return;
        const parsed = extractQueryFromText(text);
        if (parsed.isProductUrl && parsed.query) {
          setClipboardSuggestion(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const getDealKey = (item) => item?.id || item?.link || `${item?.platform}-${item?.title}`;

  const isDealSaved = (item) => {
    const key = getDealKey(item);
    return savedDeals.some((d) => getDealKey(d) === key);
  };

  const handleToggleSave = (item) => {
    if (!item) return;
    const key = getDealKey(item);
    const existingIndex = savedDeals.findIndex((d) => getDealKey(d) === key);

    let nextDeals;
    if (existingIndex >= 0) {
      nextDeals = savedDeals.filter((_, idx) => idx !== existingIndex);
    } else {
      nextDeals = [{ ...item, savedAt: new Date().toISOString() }, ...savedDeals];
    }

    setSavedDeals(nextDeals);
    saveDealsState({ deals: nextDeals, biometricLockEnabled });
  };

  const handleToggleBiometricLock = (nextValue) => {
    setBiometricLockEnabled(nextValue);
    saveDealsState({ deals: savedDeals, biometricLockEnabled: nextValue });
  };

  const initApp = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/trending`);
      const json = await res.json();
      if (json?.data && Array.isArray(json.data)) {
        setTrendingItems(json.data);
      }
    } catch (e) {
      setTrendingItems(DEFAULT_TRENDING);
    }
  };

  const handleSearch = async (queryToSearch) => {
    const q = queryToSearch !== undefined ? queryToSearch : searchQuery;
    if (!q || !q.trim()) return;

    setIsLoading(true);
    setErrorMessage(null);
    const cleanQuery = q.trim();
    setActiveQuery(cleanQuery);
    setSearchQuery(cleanQuery);
    addRecentSearch(cleanQuery, recentSearches).then(setRecentSearches);

    try {
      const res = await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(cleanQuery)}`);
      const json = await res.json();
      if (json && json.success) {
        setResultData(json.data);
      } else {
        setErrorMessage(json.error || 'Failed to scrape prices');
      }
    } catch (err) {
      setErrorMessage('Unable to connect to the server. Please check your internet connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const allOffers = resultData?.results || resultData?.allDeals || [];

  const sortedOverall = [...allOffers].filter(o => o.price > 0).sort((a, b) => a.price - b.price);
  const lowestOverall = sortedOverall[0] || null;
  let savingsVsNextText = null;

  if (lowestOverall && sortedOverall.length > 1) {
    const nextCheapest = sortedOverall.find(o => o.price > lowestOverall.price);
    if (nextCheapest) {
      const diff = nextCheapest.price - lowestOverall.price;
      if (diff >= 1) {
        savingsVsNextText = `₹${diff.toLocaleString('en-IN')} less than ${nextCheapest.platform}`;
      }
    }
  }

  const getFilteredOffers = () => {
    let filtered = [...allOffers];
    if (selectedPlatform !== 'ALL') {
      filtered = filtered.filter(
        item => item.platform?.toUpperCase() === selectedPlatform.toUpperCase()
      );
    }
    if (sortBy === 'PRICE_ASC') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'PRICE_DESC') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'DISCOUNT_DESC') {
      filtered.sort((a, b) => (b.discount || 0) - (a.discount || 0));
    } else if (sortBy === 'RATING_DESC') {
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return filtered;
  };

  const displayOffers = getFilteredOffers();
  const hasSearched = Boolean(activeQuery && resultData);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        savedCount={savedDeals.length}
        biometricLockEnabled={biometricLockEnabled}
        onOpenSaved={() => setSavedModalVisible((prev) => !prev)}
      />

      {savedModalVisible ? (
        <ScrollView style={styles.scrollView}>
          <SavedDealsSection
            onClose={() => setSavedModalVisible(false)}
            savedDeals={savedDeals}
            onToggleSave={handleToggleSave}
            biometricLockEnabled={biometricLockEnabled}
            onToggleBiometricLock={handleToggleBiometricLock}
          />
        </ScrollView>
      ) : (
        <>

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

      {/* Clipboard URL Detected Banner */}
      {clipboardSuggestion && (
        <View style={styles.clipboardBanner}>
          <View style={styles.clipboardLeft}>
            <Ionicons name="link-outline" size={16} color="#0f766e" />
            <Text style={styles.clipboardText} numberOfLines={1}>
              Compare "{clipboardSuggestion.query}"?
            </Text>
          </View>
          <View style={styles.clipboardActions}>
            <TouchableOpacity
              style={styles.clipboardCompareBtn}
              onPress={() => {
                const q = clipboardSuggestion.query;
                setClipboardSuggestion(null);
                handleSearch(q);
              }}
              activeOpacity={1}
            >
              <Text style={styles.clipboardCompareText}>Compare</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.clipboardDismissBtn}
              onPress={() => setClipboardSuggestion(null)}
              activeOpacity={1}
              accessibilityLabel="Dismiss clipboard suggestion"
            >
              <Ionicons name="close" size={16} color="#64748b" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <RecentSearches
        searches={recentSearches}
        onSelect={(query) => handleSearch(query)}
        onClear={() => clearRecentSearches().then(setRecentSearches)}
        visible={!hasSearched && !isLoading}
      />

      <TrendingChips
        trendingItems={trendingItems}
        onSelect={(query) => handleSearch(query)}
        visible={!hasSearched && !isLoading}
      />

      <ScrollView style={styles.scrollView}>
        {isLoading && <SkeletonLoader count={4} />}

        {errorMessage && !isLoading && (
          <View style={styles.errorCard}>
            <View style={styles.errorHeader}>
              <Ionicons name="alert-circle-outline" size={18} color="#b91c1c" />
              <Text style={styles.errorTitle}>Scraping Request Incomplete</Text>
            </View>
            <Text style={styles.errorDesc}>{errorMessage}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => handleSearch(activeQuery || searchQuery)}
              activeOpacity={1}
              accessibilityRole="button"
            >
              <Ionicons name="refresh-outline" size={14} color="#b91c1c" />
              <Text style={styles.retryText}>Retry Search</Text>
            </TouchableOpacity>
          </View>
        )}

        {resultData && !isLoading && (
          <>
            <View style={styles.resultsMetaBar}>
              <Text style={styles.resultsCountText}>
                {displayOffers.length} {displayOffers.length === 1 ? 'offer' : 'offers'} for "{resultData.query}"
              </Text>
            </View>

            <StoreComparisonStrip
              platformComparison={resultData.platformComparison}
              selectedPlatform={selectedPlatform}
              onSelectPlatform={setSelectedPlatform}
            />

            <FilterSortBar
              selectedPlatform={selectedPlatform}
              onSelectPlatform={setSelectedPlatform}
              sortBy={sortBy}
              onSelectSort={setSortBy}
            />

            <View style={styles.offersList}>
              {displayOffers.length === 0 ? (
                <View style={styles.noPlatformMatch}>
                  <Text style={styles.noMatchText}>
                    No matching offers found on {selectedPlatform}.
                  </Text>
                  <TouchableOpacity
                    style={styles.resetFilterBtn}
                    onPress={() => setSelectedPlatform('ALL')}
                    activeOpacity={1}
                  >
                    <Text style={styles.resetFilterText}>Show all stores</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                displayOffers.map((item, index) => {
                  const isTopDeal = (index === 0 && sortBy === 'PRICE_ASC' && selectedPlatform === 'ALL');
                  return (
                    <OfferCard
                      key={item.id || `offer-${index}`}
                      item={item}
                      isLowestPrice={isTopDeal}
                      savingsVsNext={isTopDeal ? savingsVsNextText : null}
                      isSaved={isDealSaved(item)}
                      onToggleSave={handleToggleSave}
                    />
                  );
                })
              )}
            </View>
          </>
        )}

        {!resultData && !isLoading && !errorMessage && (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrapper}>
              <Ionicons name="search-outline" size={32} color="#64748b" />
            </View>
            <Text style={styles.emptyTitle}>Compare Live Prices</Text>
            <Text style={styles.emptySubtitle}>
              Search for any electronics, phone, laptop or accessories. PriceTrail checks Amazon, Flipkart and Snapdeal concurrently to surface the best available price.
            </Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc'
  },
  scrollView: {
    flex: 1
  },
  clipboardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginVertical: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f0fdfa',
    borderColor: '#99f6e4',
    borderWidth: 1,
    borderRadius: 8
  },
  clipboardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8
  },
  clipboardText: {
    fontSize: 12,
    color: '#0f766e',
    fontWeight: '500'
  },
  clipboardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  clipboardCompareBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#0f766e',
    borderRadius: 4
  },
  clipboardCompareText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff'
  },
  clipboardDismissBtn: {
    padding: 4
  },
  errorCard: {
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 14,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#b91c1c'
  },
  errorDesc: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 10
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    alignSelf: 'flex-start',
    minHeight: 36
  },
  retryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#b91c1c'
  },
  resultsMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  resultsCountText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
    letterSpacing: -0.2
  },
  offersList: {
    paddingVertical: 12
  },
  noPlatformMatch: {
    marginHorizontal: 16,
    padding: 24,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  noMatchText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#475569'
  },
  resetFilterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 4
  },
  resetFilterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f766e'
  },
  emptyContainer: {
    paddingHorizontal: 32,
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 16
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    letterSpacing: -0.2
  },
  emptySubtitle: {
    textAlign: 'center',
    fontSize: 13,
    color: '#64748b',
    lineHeight: 20
  }
});
