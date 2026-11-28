const { parsePrice, parseRating } = require('../utils/parser');
const { fetchHtml, buildProduct } = require('../utils/scraperHelper');

async function scrapeAmazon(query) {
  const url = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
  const dom = await fetchHtml(url, 'Amazon');
  if (!dom) return [];

  if (dom('title').text().includes('Robot Check')) {
    console.log('Amazon CAPTCHA encountered.');
    return [];
  }

  const results = [];
  dom('div[data-component-type="s-search-result"]').each((i, el) => {
    if (results.length >= 15) return false;

    const product = dom(el);
    const title = product.find('h2').text().trim();
    const price = parsePrice(product.find('.a-price .a-offscreen').first().text());
    if (!title || !price) return;

    const asin = product.attr('data-asin');
    const productLink = product.find('a[href*="/dp/"]').first().attr('href');
    const link = asin
      ? `https://www.amazon.in/dp/${asin}`
      : productLink ? `https://www.amazon.in${productLink}` : '';

    results.push(buildProduct({
      prefix: 'amz',
      index: i,
      platform: 'Amazon',
      platformKey: 'amazon',
      title,
      price,
      originalPrice: parsePrice(product.find('.a-price.a-text-price .a-offscreen').first().text()),
      rating: parseRating(product.find('.a-icon-alt').first().text()) || 4.2,
      reviews: product.find('.s-underline-text').first().text().trim() || '100+',
      image: product.find('img.s-image').attr('src'),
      link,
      badge: 'Fast Delivery with Prime'
    }));
  });

  console.log(`Scraped ${results.length} products for: ${query}`);
  return results;
}

module.exports = { scrapeAmazon };
