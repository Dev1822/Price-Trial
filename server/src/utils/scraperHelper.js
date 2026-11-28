const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Fetches a URL and returns a Cheerio instance, or null on failure.
 */
async function fetchHtml(url, label) {
  try {
    const response = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 10000
    });
    if (response.status !== 200) return null;
    return cheerio.load(response.data);
  } catch (error) {
    console.error(`${label} scraping error:`, error.message);
    return null;
  }
}

/**
 * Builds a normalized product offer object with computed discount and defaults.
 */
function buildProduct({
  prefix,
  index,
  platform,
  platformKey,
  title,
  price,
  originalPrice,
  rating,
  reviews,
  image,
  link,
  badge
}) {
  const mrp = originalPrice && originalPrice > price ? originalPrice : price;
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  return {
    id: `${prefix}-${Date.now()}-${index}`,
    platform,
    platformKey,
    title,
    price,
    originalPrice: mrp,
    discount,
    currency: '₹',
    rating,
    reviews,
    image: image || '',
    link: link || '',
    badge,
    availability: 'In Stock'
  };
}

module.exports = { fetchHtml, buildProduct };
