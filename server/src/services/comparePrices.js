/**
 * comparePrices.js
 * 
 * Multi-platform price comparison orchestrator backed by SerpApi Google Shopping.
 */

const { fetchShoppingOffers } = require('./serpApiService');
const { filterAndRankOffers, calculateSavingsSummary } = require('./productMatcher');

async function executePriceComparison(query) {
  if (!query || !query.trim()) {
    throw new Error('Search query cannot be empty');
  }

  const cleanQuery = query.trim();
  const startTime = Date.now();

  // Fetch offers across Indian e-commerce stores via SerpApi
  const rawOffers = await fetchShoppingOffers(cleanQuery);

  // Filter out irrelevant accessories and mismatching models, then rank
  const results = filterAndRankOffers(rawOffers, cleanQuery);

  // Compute best deal and cross-store savings
  const { bestDeal, summary } = calculateSavingsSummary(results);

  // Build platform comparison mapping
  const platformComparison = {};
  for (const platform of ['amazon', 'flipkart', 'snapdeal']) {
    const matching = results.filter(item => item.platformKey === platform);
    platformComparison[platform] = matching[0] || null;
  }

  return {
    query: cleanQuery,
    totalResults: results.length,
    bestDeal,
    summary,
    platformComparison,
    results,
    allDeals: results,
    executionTimeMs: Date.now() - startTime
  };
}

module.exports = {
  executePriceComparison
};
