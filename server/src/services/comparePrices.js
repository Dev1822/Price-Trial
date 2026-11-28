/**
 * comparePrices.js
 * 
 * Concurrent multi-platform scraping & price comparison orchestrator.
 */

const { scrapeAmazon } = require('../scrapers/amazonScraper');
const { scrapeFlipkart } = require('../scrapers/flipkartScraper');
const { scrapeSnapdeal } = require('../scrapers/snapdealScraper');
const { filterAndRankOffers, calculateSavingsSummary } = require('./productMatcher');

async function executePriceComparison(query) {
  if (!query || !query.trim()) {
    throw new Error('Search query cannot be empty');
  }

  const cleanQuery = query.trim();
  const startTime = Date.now();

  // Scrape all 3 e-commerce platforms concurrently
  const [amazonRes, flipkartRes, snapdealRes] = await Promise.allSettled([
    scrapeAmazon(cleanQuery),
    scrapeFlipkart(cleanQuery),
    scrapeSnapdeal(cleanQuery)
  ]);

  const rawOffers = [
    ...(amazonRes.status === 'fulfilled' ? amazonRes.value : []),
    ...(flipkartRes.status === 'fulfilled' ? flipkartRes.value : []),
    ...(snapdealRes.status === 'fulfilled' ? snapdealRes.value : [])
  ];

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
