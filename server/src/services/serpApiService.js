const axios = require('axios');
const { parsePrice, parseRating } = require('../utils/parser');
const { buildProduct } = require('../utils/scraperHelper');

const SERPAPI_URL = 'https://serpapi.com/search.json';

/**
 * Maps a Google Shopping merchant name to PriceTrail's normalized platform fields.
 */
function normalizePlatform(source) {
  const raw = (source || '').trim();
  const lower = raw.toLowerCase();

  if (lower.includes('amazon')) {
    return {
      platform: 'Amazon',
      platformKey: 'amazon',
      prefix: 'amz',
      defaultBadge: 'Fast Delivery with Prime'
    };
  }
  if (lower.includes('flipkart')) {
    return {
      platform: 'Flipkart',
      platformKey: 'flipkart',
      prefix: 'fk',
      defaultBadge: 'Flipkart Assured'
    };
  }
  if (lower.includes('snapdeal')) {
    return {
      platform: 'Snapdeal',
      platformKey: 'snapdeal',
      prefix: 'sd',
      defaultBadge: 'Snapdeal Certified'
    };
  }

  const slug = lower.replace(/[^a-z0-9]+/g, '') || 'store';
  return {
    platform: raw || 'Online Store',
    platformKey: slug,
    prefix: slug.slice(0, 4) || 'api',
    defaultBadge: raw || 'Verified Store'
  };
}

/**
 * Fetches product offers for a search query via SerpApi Google Shopping (India).
 */
async function fetchShoppingOffers(query) {
  const apiKey = (process.env.SERPAPI_KEY || '').trim();
  if (!apiKey || apiKey === 'your_serpapi_key_here') {
    throw new Error('SERPAPI_KEY is not configured. Add your SerpApi key to server/.env.');
  }

  const response = await axios.get(SERPAPI_URL, {
    params: {
      engine: 'google_shopping',
      q: query,
      gl: 'in',
      hl: 'en',
      num: 40,
      api_key: apiKey
    },
    timeout: 15000
  });

  if (response.data?.error) {
    throw new Error(`SerpApi error: ${response.data.error}`);
  }

  const items = Array.isArray(response.data?.shopping_results)
    ? response.data.shopping_results
    : [];

  const offers = [];
  items.forEach((item, index) => {
    const title = (item.title || '').trim();
    const price =
      typeof item.extracted_price === 'number'
        ? item.extracted_price
        : parsePrice(item.price);

    if (!title || !price || price <= 0) return;

    const originalPrice =
      typeof item.extracted_old_price === 'number'
        ? item.extracted_old_price
        : parsePrice(item.old_price);

    const { platform, platformKey, prefix, defaultBadge } = normalizePlatform(item.source);
    const rating =
      typeof item.rating === 'number'
        ? item.rating
        : parseRating(String(item.rating || '')) || 4.2;

    const reviews = item.reviews ? `${item.reviews} Reviews` : '100+ Reviews';
    const badge =
      item.delivery ||
      (Array.isArray(item.extensions) && item.extensions[0]) ||
      defaultBadge;

    offers.push(
      buildProduct({
        prefix,
        index,
        platform,
        platformKey,
        title,
        price,
        originalPrice,
        rating,
        reviews,
        image: item.thumbnail || '',
        link: item.product_link || item.link || '',
        badge
      })
    );
  });

  console.log(`Fetched ${offers.length} offers via SerpApi for: "${query}"`);
  return offers;
}

module.exports = { fetchShoppingOffers };
