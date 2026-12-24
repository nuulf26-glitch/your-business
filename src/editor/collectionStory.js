import { mediaItems, safeMediaUrl } from '../media/media.js';

// Match only an exact merchant collection name. The image is always the
// identified product's own media, and the link leads to that product.
export function collectionStoryProduct(title, products = []) {
  const normalize = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const key = normalize(title);
  if (!key) return null;
  const matches = products.filter(product => product.id && !['hidden', 'archived'].includes(product.status) &&
    normalize(product.productDetails?.collection) === key);
  for (const product of [...matches].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))) {
    const image = mediaItems(product).find(item => item.type === 'image' && safeMediaUrl(item.url));
    if (image) return { product, image };
  }
  return null;
}
