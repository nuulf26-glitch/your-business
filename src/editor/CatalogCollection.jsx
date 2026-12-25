import { useState } from 'react';
import MediaDisplay from '../media/MediaDisplay';
import { formatProductPrice } from '../services/productPolicy';
import { browseCatalog, catalogCategories, selectCatalogView } from '../services/catalogBrowse';
import { sampleCatalog } from './sampleCatalog';
import { mediaItems } from '../media/media';
import { catalogPresentationForView } from './folioLayouts';

const copy = {
  en: { search:'Search products', category:'Category', all:'All categories', sort:'Sort products', featured:'Featured', low:'Price: low to high', high:'Price: high to low', name:'Name', details:'View product', add:'Add to cart', options:'Choose options', sold:'Out of stock', empty:'No products match your selection.' },
  ar: { search:'البحث عن المنتجات', category:'الفئة', all:'كل الفئات', sort:'ترتيب المنتجات', featured:'المميزة', low:'السعر من الأقل', high:'السعر من الأعلى', name:'الاسم', details:'عرض المنتج', add:'أضف إلى السلة', options:'اختر الخيارات', sold:'نفد المخزون', empty:'لا توجد منتجات مطابقة.' }
};

function CatalogImage({product,publicLinks,language,detailLabel,fallback,interactive}) {
  const images=mediaItems(product).filter(item=>item.type==='image');
  const [active,setActive]=useState(0);
  const index=Math.min(active,Math.max(0,images.length-1));
  const image=interactive&&images.length>1
    ? <MediaDisplay value={{media:[images[index]]}} title={product.name}/> : fallback;
  const link=publicLinks ? <a href={`/product/${encodeURIComponent(product.id)}`} className="cyb-catalog-image"
    aria-label={`${detailLabel}: ${product.name}`}>{image}</a> : image;
  if(!interactive||images.length<2)return link;
  const ar=language==='ar';
  return <div className="cyb-catalog-visual">{link}<div className="cyb-catalog-image-controls">
    <button type="button" aria-label={ar?`الصورة السابقة لـ ${product.name}`:`Previous image of ${product.name}`}
      onClick={()=>setActive((index+images.length-1)%images.length)}>{ar?'الصورة السابقة':'Previous'}</button>
    <span aria-live="polite" aria-atomic="true">{index+1} / {images.length}</span>
    <button type="button" aria-label={ar?`الصورة التالية لـ ${product.name}`:`Next image of ${product.name}`}
      onClick={()=>setActive((index+1)%images.length)}>{ar?'الصورة التالية':'Next'}</button>
  </div></div>;
}

export default function CatalogCollection({ products = [], addToCart, publicLinks = false, language = 'en', limit, browse = true, sampleIndustry, view='all', categoryFilter='', collectionFilter='', presentation='catalog', sectionLabel='', folioLayout }) {
  const t = copy[language] || copy.en;
  const activeProducts=products.filter(product=>!['hidden','archived'].includes(product.status));
  const samples=!!sampleIndustry&&!activeProducts.length&&!publicLinks;
  const scoped=selectCatalogView(samples?sampleCatalog(sampleIndustry,language):activeProducts,view,categoryFilter);
  const catalog=collectionFilter?scoped.filter(p=>p.productDetails?.collection===collectionFilter):scoped;
  const [query,setQuery] = useState(''), [category,setCategory] = useState(''), [sort,setSort] = useState('featured'), [collection,setCollection] = useState('');
  const [page,setPage]=useState(0);
  const [compared,setCompared] = useState([]);
  const comparable=publicLinks&&browse&&catalog.some(p=>p.productDetails?.material||p.productDetails?.dimensions||p.productDetails?.measurements);
  const selected=compared.map(id=>catalog.find(p=>p.id===id)).filter(Boolean);
  const compareLabels=language==='ar'?{title:'مقارنة المنتجات',add:'أضف للمقارنة',remove:'إزالة من المقارنة',clear:'مسح المقارنة',material:'الخامة',dimensions:'الأبعاد',measurements:'المقاسات',price:'السعر',hint:'اختر حتى ثلاثة منتجات للمقارنة.'}:{title:'Compare products',add:'Add to comparison',remove:'Remove from comparison',clear:'Clear comparison',material:'Material',dimensions:'Dimensions',measurements:'Size and fit',price:'Price',hint:'Select up to three products to compare.'};
  function toggleCompare(id){setCompared(current=>current.includes(id)?current.filter(x=>x!==id):current.length<3?[...current,id]:current);}
  const collections=[...new Set(catalog.map(p=>p.productDetails?.collection).filter(Boolean))];
  const categories = catalogCategories(catalog);
  const visible = browseCatalog(collection?catalog.filter(p=>p.productDetails?.collection===collection):catalog,{query,category,sort});
  const pageSize=12;
  const limited=Number.isInteger(limit)&&limit>0;
  const pages=limited?1:Math.max(1,Math.ceil(visible.length/pageSize));
  const currentPage=Math.min(page,pages-1);
  const rows=limited?visible.slice(0,limit):visible.slice(currentPage*pageSize,(currentPage+1)*pageSize);
  const collectionIndex=folioLayout==='catalog-folio'&&browse&&collections.length>1&&!collectionFilter;
  const folio=catalogPresentationForView(folioLayout,!query&&!category&&sort==='featured'&&currentPage===0);
  return <div className="cyb-catalog">
    {samples && <p role="status" className="cyb-sample-notice">{language==='ar'?'أمثلة توضيحية بأسعار افتراضية. أضف منتجاتك قبل النشر.':'Sample products and prices for preview. Add your own products before publishing.'}</p>}
    {collectionIndex&&<nav className="cyb-collection-index" aria-label={language==='ar'?'تصفح المجموعات':'Browse collections'}>
      {['',...collections].map(c=><button key={c} type="button" aria-pressed={collection===c} onClick={()=>{setCollection(c);setPage(0);}}>{c||(language==='ar'?'كل المجموعات':'All collections')}</button>)}
    </nav>}
    {browse && catalog.length > 0 && <div className="cyb-catalog-tools">
      <label>{t.search}<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label>
      <label>{t.category}<select value={category} onChange={e=>{setCategory(e.target.value);setPage(0);}}><option value="">{t.all}</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      {!collectionIndex&&collections.length>0&&<label>{language==='ar'?'المجموعة':'Collection'}<select value={collection} onChange={e=>{setCollection(e.target.value);setPage(0);}}><option value="">{language==='ar'?'كل المجموعات':'All collections'}</option>{collections.map(c=><option key={c}>{c}</option>)}</select></label>}
      <label>{t.sort}<select value={sort} onChange={e=>{setSort(e.target.value);setPage(0);}}><option value="featured">{t.featured}</option><option value="price-asc">{t.low}</option><option value="price-desc">{t.high}</option><option value="name">{t.name}</option></select></label>
    </div>}
    <div className="cyb-shop-grid" data-folio-catalog={['catalog-folio','selection-folio','catalog-grid','catalog-index','selection-mosaic'].includes(folio)?folio:undefined} data-presentation={['catalog','edit','index'].includes(presentation)?presentation:'catalog'}>{rows.map(product=>{
      const variants = Array.isArray(product.variants) ? product.variants : [];
      const sold = variants.length ? variants.every(v=>v.stock != null && Number(v.stock)<=0) : product.stock != null && Number(product.stock)<=0;
      const image = mediaItems(product).length ? <MediaDisplay value={product} title={product.name}/> :
        <span className="cyb-catalog-no-image">{language==='ar'?'الصورة غير متاحة':'Image unavailable'}</span>;
      return <article key={product.id} className="cyb-catalog-card">
        {<CatalogImage product={product} publicLinks={publicLinks} language={language} detailLabel={t.details} fallback={image} interactive={!!folio && folio!=='standard'}/>}
        <div className="cyb-catalog-info">
        {product.category && <p className="cyb-catalog-category">{product.category}</p>}
        <h3>{publicLinks ? <a href={`/product/${encodeURIComponent(product.id)}`}>{product.name}</a> : product.name}</h3>
        <strong>{samples && (language==='ar'?'سعر تجريبي · ':'Sample price · ')}{formatProductPrice(product)}</strong>
        {product.description && <p>{product.description}</p>}
        {publicLinks && <a className="cyb-catalog-detail" aria-label={`${t.details}: ${product.name}`} href={`/product/${encodeURIComponent(product.id)}`}>{t.details}</a>}
        {comparable&&<button type="button" className="cyb-catalog-detail" aria-pressed={compared.includes(product.id)} disabled={compared.length>=3&&!compared.includes(product.id)} onClick={()=>toggleCompare(product.id)}>{compared.includes(product.id)?compareLabels.remove:compareLabels.add}</button>}
        {addToCart && !samples && <button className="cyb-action" disabled={sold} onClick={()=>addToCart(product)}>{sold?t.sold:variants.length?t.options:t.add}</button>}
        </div>
      </article>;
    })}</div>
    {catalog.length > 0 && !rows.length && <p role="status">{t.empty}</p>}
    {pages>1&&<nav className="cyb-catalog-pagination" aria-label={(language==='ar'?'صفحات المنتجات':'Product pages') + (sectionLabel ? ' — '+sectionLabel : '')}>
      <button type="button" disabled={!currentPage} onClick={()=>setPage(currentPage-1)}>{language==='ar'?'السابق':'Previous'}</button>
      <span role="status">{language==='ar'?`صفحة ${currentPage+1} من ${pages}`:`Page ${currentPage+1} of ${pages}`}</span>
      <button type="button" disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>{language==='ar'?'التالي':'Next'}</button>
    </nav>}
    {comparable&&selected.length>0&&<section className="cyb-product-compare" aria-label={compareLabels.title}>
      <h2>{compareLabels.title}</h2><p>{compareLabels.hint}</p>
      <div className="cyb-compare-scroll"><table><thead><tr><th scope="col">{t.name}</th>{selected.map(p=><th scope="col" key={p.id}>{p.name}</th>)}</tr></thead>
        <tbody>{['price','material','dimensions','measurements'].filter(key=>key==='price'||selected.some(p=>p.productDetails?.[key])).map(key=><tr key={key}><th scope="row">{compareLabels[key]}</th>{selected.map(p=><td key={p.id}>{key==='price'?formatProductPrice(p):p.productDetails?.[key]||'—'}</td>)}</tr>)}</tbody></table></div>
      <button type="button" className="cyb-catalog-detail" onClick={()=>setCompared([])}>{compareLabels.clear}</button>
    </section>}
  </div>;
}
