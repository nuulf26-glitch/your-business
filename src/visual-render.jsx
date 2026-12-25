import {createRoot} from 'react-dom/client';
import WebsiteRenderer from './editor/WebsiteRenderer';
import ProductGallery from './components/ProductGallery';
import {formatProductPrice} from './services/productPolicy';
import {actionForeground} from './editor/contrast';
import './styles/productPage.css';
const data=window.__CYB_VISUAL_INPUT__;
if(data?.model){
  const page=data.model.pages?.find(p=>(p.slug||'')===(data.slug||''))||data.model.pages?.[0];
  const product=data.products?.find(p=>p.id===data.productId);
  document.title=[product?.name||page?.title,data.model.brandName].filter(Boolean).join(' | ');
  document.documentElement.lang=data.model.language==='ar'?'ar':'en';
  document.documentElement.dir=data.model.language==='ar'?'rtl':'ltr';
}
export function ProductPreview({product,model}){
  const ar=model.language==='ar';
  return <div className="product-page" data-folio-system={model.folioSystem} data-product-layout={model.productPageLayout||'split'}
    lang={ar?'ar':'en'} dir={ar?'rtl':'ltr'} style={{'--product-bg':model.backgroundColor||'#f6f6f3',
      '--product-ink':model.textColor||'#111','--product-accent':model.primaryColor||'#111',
      '--product-action-ink':actionForeground(model.primaryColor||'#111111'),
      '--product-heading':model.headingFont||'Georgia','--product-body':model.bodyFont||'Arial'}}>
    <header className="product-page-header"><span className="product-page-logo">{model.brandName}</span>
      <span>{ar?'العودة إلى المتجر':'Back to store'}</span></header>
    <main className="product-page-main"><section className="product-page-layout">
      <ProductGallery product={product} language={ar?'ar':'en'}/>
      <div className="product-page-content"><span className="product-page-category">{product.category}</span>
        <h1>{product.name}</h1><p className="product-page-price">{formatProductPrice(product)}</p>
        {product.variants?.length>0&&<label className="product-variant-select">{ar?'الخيارات':'Options'}
          <select>{product.variants.map((v,i)=><option key={i}>{v.name||v.label}</option>)}</select></label>}
        <div className="product-page-description"><h2>{ar?'تفاصيل المنتج':'Product details'}</h2><p>{product.description}</p></div>
        <dl className="product-specifications">{Object.entries(product.productDetails||{}).filter(([,v])=>typeof v==='string'&&v)
          .map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="product-page-stock"><span>{ar?'التوفر':'Availability'}</span><strong>{product.stock??'—'}</strong></div>
        <button className="product-add-cart-button">{ar?'أضف إلى السلة':'Add to cart'}</button>
      </div></section></main></div>;
}
if(data)createRoot(document.getElementById('root')).render(data.productId ?
  <ProductPreview product={data.products.find(p=>p.id===data.productId)} model={data.model}/> :
  <WebsiteRenderer model={data.model} products={data.products||[]} catalog={data.catalog||{}}
    slug={data.slug||''} device={data.device==='mobile'?'phone':data.device==='tablet'?'ipad':data.device==='auto'?'auto':'laptop'} baseUrl={data.baseUrl||'/visual'}/>
);
