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

module.exports = { buildProduct };
