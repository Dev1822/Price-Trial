/**
 * productMatcher.js
 * 
 * Unified Product Matching & Relevance Engine:
 * - Normalizes titles and removes noise
 * - Filters out accessories (cases, covers, cables) from device searches
 * - Enforces model tier precision (e.g. iPhone 15 vs 15 Pro vs 14)
 * - Scores relevance (0-100) and computes deal savings
 */

const { formatCurrency } = require('../utils/parser');

const ACCESSORY_PATTERNS = [
  /\b(?:back\s*)?covers?\b/i,
  /\b(?:phone\s*|protective\s*)?cases?\b/i,
  /\btempered\s*glass\b/i,
  /\bscreen\s*(?:protectors?|guards?|replacement|display|digitizer)\b/i,
  /\b(?:camera\s*lens\s*)?protectors?\b/i,
  /\b(?:charging\s*|data\s*|usb-?c\s*|lightning\s*|type-?c\s*)cables?\b/i,
  /\b(?:wall\s*|fast\s*|power\s*|magsafe\s*)?chargers?\b/i,
  /\b(?:power\s*)?adapters?\b/i,
  /\b(?:laptop\s*)?(?:bags?|backpacks?|sleeves?|skins?)\b/i,
  /\b(?:watch\s*)?(?:straps?|bands?)\b/i,
  /\bfor\s+(?:iphone|galaxy|macbook|ipad|pixel|oneplus)\b/i,
  /\bcompatible\s+with\b/i,
  /\bdigitizer\b/i,
  /\breplacement\b/i
];

const DEVICE_PATTERNS = [
  /\biphone\b/i,
  /\bgalaxy\b/i,
  /\bmacbook\b/i,
  /\bipad\b/i,
  /\b(?:smartphone|laptop|tablet|smartwatch)\b/i
];

/**
 * Clean and standardize product titles
 */
function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[,;:@_=+*~`!#$%^&?<>|]/g, ' ')
    .replace(/(\d+)\s*[-_]?\s*(gb|tb|mb)\b/gi, '$1$2')
    .replace(/(\d+(?:\.\d+)?)\s*[-_]?\s*(?:inch(?:es)?|["'])\b/gi, '$1inch')
    .replace(/\bm\s*[-_]?\s*([1-4])\b/gi, 'm$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if the text represents an accessory
 */
function isAccessory(text) {
  const norm = normalizeText(text);
  return ACCESSORY_PATTERNS.some(p => p.test(norm));
}

/**
 * Check if query is looking for a main device (not an accessory)
 */
function isDeviceSearch(query) {
  const norm = normalizeText(query);
  const mentionsDevice = DEVICE_PATTERNS.some(p => p.test(norm));
  const mentionsAccessory = ACCESSORY_PATTERNS.some(p => p.test(norm));
  return mentionsDevice && !mentionsAccessory;
}

/**
 * Enforce model tier compatibility (e.g. base vs Pro vs different gen)
 */
function isModelCompatible(query, title) {
  const qNorm = normalizeText(query);
  const tNorm = normalizeText(title);

  // iPhone check
  const qIphone = qNorm.match(/\biphone\s*(\d{1,2}|se)\b/i);
  if (qIphone) {
    const tIphone = tNorm.match(/\biphone\s*(\d{1,2}|se)\b/i);
    if (!tIphone || tIphone[1] !== qIphone[1]) return false;

    const qPro = /\bpro\b/i.test(qNorm);
    const qProMax = /\bpro\s*max\b/i.test(qNorm);
    const qPlus = /\bplus\b/i.test(qNorm);
    const qIsBase = !qPro && !qProMax && !qPlus;

    const tProMax = /\bpro\s*max\b/i.test(tNorm);
    const tPro = !tProMax && /\bpro\b/i.test(tNorm);
    const tPlus = /\bplus\b/i.test(tNorm);

    if (qIsBase && (tPro || tProMax || tPlus)) return false;
    if (qPro && !tPro) return false;
    if (qProMax && !tProMax) return false;
    if (qPlus && !tPlus) return false;
    return true;
  }

  // MacBook check
  const qMac = qNorm.match(/\bmacbook\s*(air|pro)\b/i);
  if (qMac) {
    const tMac = tNorm.match(/\bmacbook\s*(air|pro)\b/i);
    if (!tMac || tMac[1] !== qMac[1]) return false;

    const qChip = qNorm.match(/\bm[1-4]\b/i);
    const tChip = tNorm.match(/\bm[1-4]\b/i);
    if (qChip && tChip && qChip[0] !== tChip[0]) return false;
    return true;
  }

  return true;
}

/**
 * Compute relevance score (0-100) based on query token matches
 */
function scoreRelevance(query, title) {
  const qTokens = normalizeText(query).split(' ').filter(Boolean);
  const tNorm = normalizeText(title);

  if (qTokens.length === 0) return 50;
  let matches = 0;
  for (const token of qTokens) {
    if (tNorm.includes(token)) matches++;
  }
  return Math.round((matches / qTokens.length) * 100);
}

/**
 * Filter, score, and rank scraped items
 */
function filterAndRankOffers(items, query) {
  const isDevice = isDeviceSearch(query);

  const accepted = items.filter(item => {
    if (!item.title || !item.price || item.price <= 0) return false;

    // Filter out accessories if user searched for a device
    if (isDevice && isAccessory(item.title)) return false;

    // Filter out mismatched model generations or tiers
    if (!isModelCompatible(query, item.title)) return false;

    return true;
  });

  // Calculate scores and format prices
  const scored = accepted.map(item => ({
    ...item,
    relevanceScore: scoreRelevance(query, item.title),
    formattedPrice: formatCurrency(item.price),
    formattedOriginalPrice: formatCurrency(item.originalPrice || item.price)
  }));

  // Sort: highest relevance first, then lowest price
  scored.sort((a, b) => b.relevanceScore - a.relevanceScore || a.price - b.price);

  return scored;
}

/**
 * Calculate best deal and savings summary
 */
function calculateSavingsSummary(offers) {
  if (!offers || offers.length === 0) {
    return { bestDeal: null, summary: null };
  }

  const sortedByPrice = [...offers].sort((a, b) => a.price - b.price);
  const bestDeal = sortedByPrice[0];
  const lowestPrice = bestDeal.price;
  const highestPrice = sortedByPrice[sortedByPrice.length - 1].price;
  const maxSavings = highestPrice - lowestPrice;
  const savingsPercent = highestPrice > 0 ? Math.round((maxSavings / highestPrice) * 100) : 0;

  return {
    bestDeal: {
      ...bestDeal,
      isBestDeal: true,
      savingsVsHighest: formatCurrency(maxSavings),
      savingsPercent
    },
    summary: {
      lowestPrice,
      highestPrice,
      lowestPriceFormatted: formatCurrency(lowestPrice),
      highestPriceFormatted: formatCurrency(highestPrice),
      maxSavings,
      maxSavingsFormatted: formatCurrency(maxSavings),
      savingsPercent,
      winnerPlatform: bestDeal.platform,
      recommendationText: maxSavings > 0
        ? `Best deal on ${bestDeal.platform} at ${formatCurrency(lowestPrice)}. Save up to ${formatCurrency(maxSavings)} (${savingsPercent}%).`
        : `Best deal on ${bestDeal.platform} at ${formatCurrency(lowestPrice)}.`
    }
  };
}

module.exports = {
  normalizeText,
  isAccessory,
  filterAndRankOffers,
  calculateSavingsSummary
};
