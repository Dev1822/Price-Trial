import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

const SUPPORTED_STORE_HOSTS = ['amazon.', 'flipkart.', 'snapdeal.', 'amzn.in', 'dl.flipkart.com'];

/**
 * Extracts a clean search query from a pasted string or supported e-commerce URL.
 */
export function extractQueryFromText(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return { isProductUrl: false, query: '', rawUrl: null };
  }

  const lower = trimmed.toLowerCase();
  const looksLikeUrl = lower.startsWith('http://') || lower.startsWith('https://');
  const isSupportedStore = SUPPORTED_STORE_HOSTS.some((host) => lower.includes(host));

  if (!looksLikeUrl || !isSupportedStore) {
    return { isProductUrl: false, query: trimmed, rawUrl: null };
  }

  try {
    const url = new URL(trimmed);
    const searchParamQuery =
      url.searchParams.get('q') ||
      url.searchParams.get('k') ||
      url.searchParams.get('keyword');

    if (searchParamQuery && searchParamQuery.trim()) {
      return {
        isProductUrl: true,
        query: searchParamQuery.replace(/\+/g, ' ').trim(),
        rawUrl: trimmed
      };
    }

    // Extract readable product slug from path segments (e.g. /Apple-iPhone-15/dp/B0...)
    const segments = url.pathname
      .split('/')
      .filter((seg) => seg && !['dp', 'gp', 'product', 'p', 's', 'itm'].includes(seg.toLowerCase()));

    const slugSegment = segments.find((seg) => seg.includes('-') && seg.length > 4) || segments[0] || '';
    const cleaned = decodeURIComponent(slugSegment)
      .replace(/[-_+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      isProductUrl: true,
      query: cleaned || trimmed,
      rawUrl: trimmed
    };
  } catch {
    return { isProductUrl: false, query: trimmed, rawUrl: null };
  }
}

/**
 * Copies the deal link (or formatted summary) to the system clipboard.
 */
export async function copyDealToClipboard(item) {
  if (!item) return false;
  const price = item.formattedPrice || `₹${Number(item.price || 0).toLocaleString('en-IN')}`;
  const textToCopy = item.link || `${item.title} — ${price} on ${item.platform}`;
  await Clipboard.setStringAsync(textToCopy);
  return true;
}

/**
 * Shares a deal's text summary and product link via the native share sheet (with clipboard fallback).
 */
export async function shareDeal(item) {
  if (!item) return { shared: false, method: null };

  const price = item.formattedPrice || `₹${Number(item.price || 0).toLocaleString('en-IN')}`;
  const lines = [
    `Check out this deal on PriceTrail:`,
    item.title,
    `Price: ${price} on ${item.platform}`,
    item.discount > 0 ? `Discount: ${item.discount}% off` : null,
    item.link || null
  ].filter(Boolean);
  const summary = lines.join('\n');

  try {
    const result = await Share.share({
      message: summary,
      title: item.title,
      url: item.link || undefined
    });
    return { shared: result.action === Share.sharedAction, method: 'share' };
  } catch {
    await Clipboard.setStringAsync(summary);
    return { shared: true, method: 'clipboard-fallback' };
  }
}
