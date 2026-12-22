import { useMemo, useState } from 'react';
import MediaDisplay from '../media/MediaDisplay';
import { formatProductPrice } from '../services/productPolicy';
import { browseCatalog, catalogCategories, selectCatalogView } from '../services/catalogBrowse';
import { sampleCatalog } from './sampleCatalog';
import { mediaItems } from '../media/media';

const copy = {
  en: { search:'Search products', category:'Category', all:'All categories', sort:'Sort products', featured:'Featured', low:'Price: low to high', high:'Price: high to low', name:'Name', details:'View product', add:'Add to cart', options:'Choose options', sold:'Out of stock', empty:'No products match your selection.' },
  ar: { search:'البحث عن المنتجات', category:'الفئة', all:'كل الفئات', sort:'ترتيب المنتجات', featured:'المميزة', low:'السعر من الأقل', high:'السعر من الأعلى', name:'الاسم', details:'عرض المنتج', add:'أضف إلى السلة', options:'اختر الخيارات', sold:'نفد المخزون', empty:'لا توجد منتجات مطابقة.' }
};

export default function CatalogCollection({ products = [], addToCart, publicLinks = false, language = 'en', limit, browse = true, sampleIndustry, view='all', categoryFilter='' }) {
  const t = copy[language] || copy.en;
  const activeProducts=products.filter(product=>!['hidden','archived'].includes(product.status));
  const samples=!!sampleIndustry&&!activeProducts.length&&!publicLinks;
  const catalog=selectCatalogView(samples?sampleCatalog(sampleIndustry,language):activeProducts,view,categoryFilter);
  const [query,setQuery] = useState(''), [category,setCategory] = useState(''), [sort,setSort] = useState('featured');
  const categories = useMemo(()=>catalogCategories(catalog),[catalog]);
  const visible = browseCatalog(catalog,{query,category,sort});
  const rows = Number.isInteger(limit) && limit > 0 ? visible.slice(0,limit) : visible;
  return <div className="cyb-catalog">
    {samples && <p role="status" className="cyb-sample-notice">{language==='ar'?'أمثلة توضيحية بأسعار افتراضية. أضف منتجاتك قبل النشر.':'Sample products and prices for preview. Add your own products before publishing.'}</p>}
    {browse && catalog.length > 0 && <div className="cyb-catalog-tools">
      <label>{t.search}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label>{t.category}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">{t.all}</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>{t.sort}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">{t.featured}</option><option value="price-asc">{t.low}</option><option value="price-desc">{t.high}</option><option value="name">{t.name}</option></select></label>
    </div>}
    <div className="cyb-shop-grid">{rows.map(product=>{
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const sold = variants.length ? variants.every(v=>v.stock != null && Number(v.stock)<=0) : product.stock != null && Number(product.stock)<=0;
      const image = mediaItems(product).length ? <MediaDisplay value={product} title={product.name}/> :
        <span className="cyb-catalog-no-image">{language==='ar'?'الصورة غير متاحة':'Image unavailable'}</span>;
      return <article key={product.id} className="cyb-catalog-card">
        {publicLinks ? <a href={`/product/${encodeURIComponent(product.id)}`} className="cyb-catalog-image" aria-label={`${t.details}: ${product.name}`}>{image}</a> : image}
        {product.category && <p className="cyb-catalog-category">{product.category}</p>}
        <h3>{publicLinks ? <a href={`/product/${encodeURIComponent(product.id)}`}>{product.name}</a> : product.name}</h3>
        <strong>{samples && (language==='ar'?'سعر تجريبي · ':'Sample price · ')}{formatProductPrice(product)}</strong>
        {product.description && <p>{product.description}</p>}
        {publicLinks && <a className="cyb-catalog-detail" aria-label={`${t.details}: ${product.name}`} href={`/product/${encodeURIComponent(product.id)}`}>{t.details}</a>}
        {addToCart && !samples && <button className="cyb-action" disabled={sold} onClick={()=>addToCart(product)}>{sold?t.sold:variants.length?t.options:t.add}</button>}
      </article>;
    })}</div>
    {catalog.length > 0 && !rows.length && <p role="status">{t.empty}</p>}
  </div>;
}
