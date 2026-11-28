/**
 * productController.js
 * 
 * Central controller handling search, trending items, and server health.
 */

const { executePriceComparison } = require('../services/comparePrices');

const TRENDING_SEARCHES = [
  { id: '1', title: 'iPhone 15', query: 'iphone 15' },
  { id: '2', title: 'MacBook Air M3 16GB', query: 'macbook air m3 16gb' },
  { id: '3', title: 'Sony WH-1000XM5', query: 'sony wh 1000xm5' },
  { id: '4', title: 'Samsung Galaxy S24', query: 'samsung galaxy s24' },
  { id: '5', title: 'iPhone 15 charger', query: 'iphone 15 charger' },
  { id: '6', title: 'iPhone 15 cover', query: 'iphone 15 cover' }
];

async function handleSearch(req, res) {
  try {
    const query = req.query.q || req.body?.query;
    if (!query || !query.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a search query using ?q=your_product'
      });
    }

    const comparison = await executePriceComparison(query);
    return res.status(200).json({
      success: true,
      data: comparison
    });
  } catch (error) {
    console.error('[Search Error]:', error.message);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to compare product prices'
    });
  }
}

function handleTrending(req, res) {
  return res.status(200).json({
    success: true,
    data: TRENDING_SEARCHES
  });
}

module.exports = {
  handleSearch,
  handleTrending
};
