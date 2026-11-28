import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Linking, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';

const PLATFORM_DOTS = { amazon: '#ea580c', flipkart: '#2563eb', snapdeal: '#dc2626' };

export async function copyDealToClipboard(item) {
  if (!item) return false;
  const price = item.formattedPrice || `₹${Number(item.price || 0).toLocaleString('en-IN')}`;
  await Clipboard.setStringAsync(item.link || `${item.title} — ${price} on ${item.platform}`);
  return true;
}

export async function shareDeal(item) {
  if (!item) return { shared: false, method: null };
  const price = item.formattedPrice || `₹${Number(item.price || 0).toLocaleString('en-IN')}`;
  const summary = [
    item.title,
    `Price: ${price} on ${item.platform}`,
    item.discount > 0 ? `Discount: ${item.discount}% off` : null,
    item.link || null
  ].filter(Boolean).join('\n');

  try {
    const result = await Share.share({ message: summary, title: item.title, url: item.link || undefined });
    return { shared: result.action === Share.sharedAction, method: 'share' };
  } catch {
    await Clipboard.setStringAsync(summary);
    return { shared: true, method: 'clipboard-fallback' };
  }
}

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

  const dotColor = PLATFORM_DOTS[item.platform?.toLowerCase()] || '#0f766e';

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

  const handleCopy = async () => {
    if (await copyDealToClipboard(item)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <View style={[styles.card, isLowestPrice && styles.cardLowest]}>
      {isLowestPrice && (
        <View style={styles.topBanner}>
          <Text style={styles.lowestLabel}>Lowest price</Text>
          {savingsVsNext && <Text style={styles.savingsText}>· {savingsVsNext}</Text>}
        </View>
      )}

      <TouchableOpacity style={styles.cardContent} onPress={handleOpenDetails} activeOpacity={0.9}>
        <Image
          source={{ uri: item.image || 'https://via.placeholder.com/120' }}
          style={styles.thumbnail}
          resizeMode="contain"
        />

        <View style={styles.body}>
          <View style={styles.storeRow}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={styles.storeName}>{item.platform}</Text>
            {item.rating && (
              <View style={styles.ratingBox}>
                <Ionicons name="star" size={11} color="#f59e0b" />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
            )}
          </View>

          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>

          <View style={styles.priceRow}>
            <Text style={[styles.price, isLowestPrice && { color: '#0f766e' }]}>
              {item.formattedPrice || `₹${Number(item.price).toLocaleString('en-IN')}`}
            </Text>
            {item.originalPrice > item.price && (
              <>
                <Text style={styles.mrp}>
                  {item.formattedOriginalPrice || `₹${Number(item.originalPrice).toLocaleString('en-IN')}`}
                </Text>
                {item.discount > 0 && <Text style={styles.discount}>{item.discount}% off</Text>}
              </>
            )}
          </View>

          {item.badge && <Text style={styles.badgeText}>{item.badge}</Text>}
        </View>

        <TouchableOpacity
          style={[styles.viewBtn, isLowestPrice && styles.viewBtnLowest]}
          onPress={() => item.link && Linking.openURL(item.link)}
        >
          <Text style={[styles.viewBtnText, isLowestPrice && { color: '#ffffff' }]}>View</Text>
        </TouchableOpacity>
      </TouchableOpacity>

      <View style={styles.footer}>
        {onToggleSave && (
          <TouchableOpacity style={styles.footerBtn} onPress={() => onToggleSave(item)}>
            <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={14} color={isSaved ? '#0f766e' : '#475569'} />
            <Text style={[styles.footerText, isSaved && { color: '#0f766e' }]}>{isSaved ? 'Saved' : 'Save'}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.footerBtn} onPress={handleCopy}>
          <Ionicons name={copied ? 'checkmark-outline' : 'copy-outline'} size={14} color={copied ? '#15803d' : '#475569'} />
          <Text style={[styles.footerText, copied && { color: '#15803d' }]}>{copied ? 'Copied' : 'Copy link'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.footerBtn} onPress={() => shareDeal(item)}>
          <Ionicons name="share-social-outline" size={14} color="#475569" />
          <Text style={styles.footerText}>Share</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginBottom: 10, backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  cardLowest: { borderColor: '#0f766e' },
  topBanner: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#f0fdfa', borderBottomWidth: 1, borderBottomColor: '#ccfbf1' },
  lowestLabel: { fontSize: 11, fontWeight: '700', color: '#0f766e', textTransform: 'uppercase' },
  savingsText: { fontSize: 11, color: '#0f766e' },
  cardContent: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  thumbnail: { width: 64, height: 64, backgroundColor: '#f8fafc', borderRadius: 8 },
  body: { flex: 1, gap: 4 },
  storeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  storeName: { fontSize: 11, fontWeight: '600', color: '#475569' },
  ratingBox: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 4 },
  ratingText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  title: { fontSize: 13, fontWeight: '600', color: '#0f172a', lineHeight: 18 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  price: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  mrp: { fontSize: 12, color: '#94a3b8', textDecorationLine: 'line-through' },
  discount: { fontSize: 11, fontWeight: '700', color: '#15803d' },
  badgeText: { fontSize: 11, color: '#64748b' },
  viewBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#f8fafc' },
  viewBtnLowest: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  viewBtnText: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  footer: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e2e8f0', backgroundColor: '#f8fafc' },
  footerBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9 },
  footerText: { fontSize: 12, fontWeight: '600', color: '#475569' }
});
