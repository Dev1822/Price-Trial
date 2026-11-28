const { parsePrice } = require('../utils/parser');
const { fetchHtml, buildProduct } = require('../utils/scraperHelper');

async function scrapeSnapdeal(query) {
  const url = `https://www.snapdeal.com/search?keyword=${encodeURIComponent(query)}&categoryId=0&vertical=p&noOfResults=20&sort=rlvncy`;
  const dom = await fetchHtml(url, 'Snapdeal');
  if (!dom) return [];

  const results = [];
  dom('div.product-tuple-listing, div.favDp, div.product-tuple-description').each((i, el) => {
    if (results.length >= 15) return false;

    const product = dom(el);
    const title = product.find('p.product-title').first().text().trim();
    const price = parsePrice(product.find('span.product-price').first().text());
    if (!title || !price) return;

    const ratingWidth = product.find('div.filled-stars').attr('style') || '';
    const match = ratingWidth.match(/width:\s*([\d.]+)%/);
    const rating = match ? Math.round((parseFloat(match[1]) / 20) * 10) / 10 : 4.0;

    const relativeLink = product.find('a.dp-widget-link').attr('href') || '';
    const link = relativeLink.startsWith('http')
      ? relativeLink
      : relativeLink ? `https://www.snapdeal.com${relativeLink}` : url;

    results.push(buildProduct({
      prefix: 'sd',
      index: i,
      platform: 'Snapdeal',
      platformKey: 'snapdeal',
      title,
      price,
      originalPrice: parsePrice(product.find('span.product-desc-price').first().text()),
      rating,
      reviews: product.find('p.product-rating-count').first().text().trim() || '150+ Reviews',
      image: product.find('img.product-image').attr('data-src') || product.find('img.product-image').attr('src'),
      link,
      badge: 'Snapdeal Certified'
    }));
  });

  console.log(`Scraped ${results.length} products from Snapdeal`);
  return results;
}

module.exports = { scrapeSnapdeal };
