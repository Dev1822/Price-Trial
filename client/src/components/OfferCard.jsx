import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { copyDealToClipboard, shareDeal } from '../utils/dealActions';

const PLATFORM_DOTS = {
  amazon: '#ea580c',
  flipkart: '#2563eb',
  snapdeal: '#dc2626'
};

export default function OfferCard({
  item,
  isLowestPrice = false,
  savingsVsNext = null,
  isSaved = false,
  onToggleSave = null
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const handleOpenDetails = () => {
    router.push({
      pathname: '/deal',
      params: {
        item: JSON.stringify(item),
        isLowestPrice: isLowestPrice ? '1' : '0',
        savingsVsNext: savingsVsNext || ''
      }
    });
  };

  const handleOpenStore = () => {
    if (item.link) Linking.openURL(item.link);
  };

  const handleCopy = async () => {
    const success = await copyDealToClipboard(item);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    await shareDeal(item);
  };

  const brandDotColor = PLATFORM_DOTS[item.platform?.toLowerCase()] || '#0f766e';

  return (
    <View style={[styles.card, isLowestPrice && styles.cardLowest]}>
      {/* Lowest Price Banner */}
      {isLowestPrice && (
        <View style={styles.topBanner}>
          <Text style={styles.lowestPriceLabel}>Lowest price</Text>
          {savingsVsNext && (
            <Text style={styles.savingsText}>· {savingsVsNext}</Text>
          )}
        </View>
      )}

      <TouchableOpacity
        style={styles.cardContent}
        onPress={handleOpenDetails}
        activeOpacity={1}
      >
        {/* Product Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: item.image || 'https://via.placeholder.com/120' }}
            style={styles.thumbnail}
            resizeMode="contain"
          />
        </View>

        {/* Product Info */}
        <View style={styles.body}>
          <View style={styles.storeHeader}>
            <View style={[styles.storeDot, { backgroundColor: brandDotColor }]} />
            <Text style={styles.storeName}>{item.platform}</Text>
            {item.rating && (
              <View style={styles.ratingBox}>
                <Ionicons name="star" size={11} color="#f59e0b" />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
            )}
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>

          {/* Pricing Row */}
          <View style={styles.priceRow}>
            <Text style={[styles.priceText, isLowestPrice && styles.priceLowest]}>
              {item.formattedPrice || `₹${Number(item.price).toLocaleString('en-IN')}`}
            </Text>
            {item.originalPrice && item.originalPrice > item.price && (
              <>
                <Text style={styles.strikethroughPrice}>
                  {item.formattedOriginalPrice || `₹${Number(item.originalPrice).toLocaleString('en-IN')}`}
                </Text>
                {item.discount > 0 && (
                  <Text style={styles.discountText}>{item.discount}% off</Text>
                )}
              </>
            )}
          </View>

          {item.badge && <Text style={styles.metaText}>{item.badge}</Text>}
        </View>

        {/* "View" Action Button */}
        <TouchableOpacity
          style={[styles.viewBtn, isLowestPrice && styles.viewBtnLowest]}
          onPress={handleOpenStore}
          activeOpacity={1}
        >
          <Text style={[styles.viewBtnText, isLowestPrice && styles.viewBtnTextLowest]}>
            View
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Card Action Footer: Save, Copy Link, Share */}
      <View style={[styles.actionFooter, { borderTopColor: '#e2e8f0', backgroundColor: '#f1f5f9' }]}>
        {onToggleSave && (
          <TouchableOpacity
            style={styles.footerAction}
            onPress={() => onToggleSave(item)}
            activeOpacity={1}
            accessibilityLabel={isSaved ? 'Remove from Saved Deals' : 'Save Deal'}
            accessibilityRole="button"
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={14}
              color={isSaved ? '#0f766e' : '#475569'}
            />
            <Text style={[styles.footerActionText, { color: isSaved ? '#0f766e' : '#475569' }]}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.footerAction}
          onPress={handleCopy}
          activeOpacity={1}
          accessibilityLabel="Copy deal link"
          accessibilityRole="button"
        >
          <Ionicons
            name={copied ? 'checkmark-outline' : 'copy-outline'}
            size={14}
            color={copied ? '#15803d' : '#475569'}
          />
          <Text style={[styles.footerActionText, { color: copied ? '#15803d' : '#475569' }]}>
            {copied ? 'Copied' : 'Copy link'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.footerAction}
          onPress={handleShare}
          activeOpacity={1}
          accessibilityLabel="Share deal"
          accessibilityRole="button"
        >
          <Ionicons name="share-social-outline" size={14} color="#475569" />
          <Text style={[styles.footerActionText, { color: '#475569' }]}>
            Share
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden'
  },
  cardLowest: {
    borderColor: '#94a3b8'
  },
  topBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  lowestPriceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f766e',
    textTransform: 'uppercase',
    letterSpacing: 0.4
  },
  savingsText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#475569'
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12
  },
  imageContainer: {
    width: 72,
    height: 72,
    backgroundColor: '#ffffff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4
  },
  thumbnail: {
    width: '100%',
    height: '100%'
  },
  body: {
    flex: 1,
    justifyContent: 'center'
  },
  storeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2
  },
  storeDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  storeName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569'
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 4
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#475569'
  },
  title: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0f172a',
    lineHeight: 18,
    marginBottom: 4
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 2
  },
  priceText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a'
  },
  priceLowest: {
    color: '#0f766e'
  },
  strikethroughPrice: {
    fontSize: 13,
    color: '#64748b',
    textDecorationLine: 'line-through'
  },
  discountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803d'
  },
  metaText: {
    fontSize: 11,
    fontWeight: '400',
    color: '#64748b'
  },
  viewBtn: {
    minWidth: 52,
    height: 38,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center'
  },
  viewBtnLowest: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e'
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a'
  },
  viewBtnTextLowest: {
    color: '#ffffff'
  },
  actionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingHorizontal: 12
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 16,
    paddingVertical: 2
  },
  footerActionText: {
    fontSize: 12,
    fontWeight: '500'
  }
});
