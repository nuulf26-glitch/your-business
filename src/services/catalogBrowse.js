import { productPrice } from './productPolicy.js';

export function browseCatalog(products, { query = '', category = '', sort = 'featured' } = {}) {
  const term = query.trim().toLocaleLowerCase();
  const result = products.filter(product => (!category || product.category === category) &&
    (!term || [product.name, product.description, product.category].some(value => String(value || '').toLocaleLowerCase().includes(term))));
  if (sort === 'price-asc') result.sort((a,b) => productPrice(a)-productPrice(b));
  if (sort === 'price-desc') result.sort((a,b) => productPrice(b)-productPrice(a));
  if (sort === 'name') result.sort((a,b) => String(a.name).localeCompare(String(b.name)));
  return result;
}

export function catalogCategories(products) {
  return [...new Set(products.map(product => product.category).filter(Boolean))];
}

export function selectCatalogView(products, view = 'all', category = '') {
  const rows=products.filter(product=>(!category||product.category===category)&&(view!=='featured'||product.featured===true)&&(view!=='sale'||product.status==='onSale'));
  if(view==='new')rows.sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));
  return rows;
}

export function relatedCatalog(products, current, limit = 4) {
  return products.filter(product => product.id !== current.id && product.category && product.category === current.category).slice(0,limit);
}
