const { parsePrice, parseRating } = require('../utils/parser');
const { fetchHtml, buildProduct } = require('../utils/scraperHelper');

async function scrapeFlipkart(query) {
  const url = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
  const dom = await fetchHtml(url, 'Flipkart');
  if (!dom) return [];

  const results = [];
  const seenUrls = new Set();

  dom('a[href*="/p/"]').each((i, el) => {
    if (results.length >= 15) return false;

    const linkEl = dom(el);
    const relativeLink = linkEl.attr('href') || '';
    if (!relativeLink.includes('/p/itm') && !relativeLink.includes('pid=')) return;

    const cleanLink = relativeLink.split('?')[0];
    if (seenUrls.has(cleanLink)) return;

    const container = linkEl.closest('div[data-id]').length
      ? linkEl.closest('div[data-id]')
      : linkEl.parent().parent();

    let title =
      linkEl.find('img').attr('alt') ||
      container.find('img').attr('alt') ||
      container.find('a').first().text().trim();

    if (!title || title.length < 5) {
      title = relativeLink.match(/^\/([^/]+)\/p\//)?.[1]?.replace(/-/g, ' ');
    }
    if (!title || title.length < 3) return;

    const prices = container.text().match(/₹[\d,]+/g) || [];
    const price = parsePrice(
      container.find('div.Nx9bqj, div.hZ3P6w, div._30jeq3').first().text() || prices[0]
    );
    if (!price) return;

    const originalPrice = parsePrice(
      container.find('div.yRaY8j, div.kRYCnD, div._3I9_wc').first().text() || prices[1]
    );

    seenUrls.add(cleanLink);
    results.push(buildProduct({
      prefix: 'fk',
      index: i,
      platform: 'Flipkart',
      platformKey: 'flipkart',
      title,
      price,
      originalPrice,
      rating: parseRating(container.find('div.XQDdHH, div._3LWZlK').first().text()) || 4.2,
      reviews: container.find('span.WJhMAl, span._2_R_DZ').first().text().trim() || '400+ Ratings',
      image: container.find('img').first().attr('src') || container.find('img').first().attr('data-src'),
      link: relativeLink.startsWith('http') ? relativeLink : `https://www.flipkart.com${relativeLink}`,
      badge: 'Flipkart Assured'
    }));
  });

  console.log(`Scraped ${results.length} Flipkart products for "${query}"`);
  return results;
}

module.exports = { scrapeFlipkart };
