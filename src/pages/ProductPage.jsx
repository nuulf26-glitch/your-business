import { websiteFontStack } from '../editor/typography';
import MediaDisplay from '../media/MediaDisplay';
import ProductGallery from '../components/ProductGallery';
import { mediaItems } from '../media/media';
import { productPrice } from "../services/productPolicy";
import { readCart, appendCart } from "../services/cartPolicy";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../styles/productPage.css";
import { getProductById, getProductsByStore } from "../services/productService";
import { relatedCatalog } from '../services/catalogBrowse';
import { storeLanguage, storeDirection } from '../services/storefrontLocale';
import { businessCall } from "../business/api";
import { trackWebsiteEvent } from "../services/websiteAnalytics";
import { actionForeground, contrastRatio } from '../editor/contrast';
import { productPageMetadata } from '../seo/metadata';
import { setDocumentSeo } from '../seo/document';
function ProductPage() {
  const navigate = useNavigate();
  const { productId } = useParams();

  const [products, setProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [related,setRelated]=useState([]);


  useEffect(() => {
    let active=true;
    async function loadProduct() {
      setSelectedVariantId('');
      setQuantity(1);
      setAdded(false);
      setRelated([]);
      setLoading(true);
      try {
        const data = await getProductById(productId);

        if (active && data) {
          setProducts([data]);
        } else if(active) {
          setProducts([]);
        }

      } catch (error) {
        console.error(
          "Could not load product:",
          error
        );
      } finally {
        if(active)setLoading(false);
      }
    }

    loadProduct();
    return ()=>{active=false;};

  }, [productId]);


  const product = useMemo(() => {
    return products.find((item) => item.id === productId);
  }, [products, productId]);
  useEffect(() => {
    if (product) setDocumentSeo(productPageMetadata(product));
  }, [product]);
  const language=storeLanguage(product?.storeLanguage);
  const design=product?.storeDesign||{};
  const background=/^#[0-9a-f]{6}$/i.test(design.backgroundColor||'')?design.backgroundColor:'#f6f6f3';
  const ink=contrastRatio(design.textColor,background)>=4.5?design.textColor:actionForeground(background);
  const accent=/^#[0-9a-f]{6}$/i.test(design.primaryColor||'')?design.primaryColor:'#111111';
  const theme={'--product-bg':background,'--product-ink':ink,'--product-accent':accent,
    '--product-action-ink':actionForeground(accent),'--product-heading':design.typographySystem==='v1'?websiteFontStack(design.headingFont,language==='ar'):design.headingFont||'Georgia',
    '--product-body':design.typographySystem==='v1'?websiteFontStack(design.bodyFont,language==='ar'):design.bodyFont||'Arial'};
  useEffect(()=>{
    let active=true;
    if(product?.storeUrl)getProductsByStore(product.storeUrl).then(rows=>{if(active)setRelated(relatedCatalog(rows,product));}).catch(()=>{if(active)setRelated([]);});
    return ()=>{active=false;};
  },[product]);

  useEffect(() => {
    if (!product?.storeUrl) return;
    let active = true;
    businessCall('businessCatalog',{storeUrl:product.storeUrl}).then(catalog=>{
      if(active&&catalog?.analyticsEnabled)trackWebsiteEvent({storeUrl:product.storeUrl,type:'product_view',page:`/product/${product.id}`}).catch(()=>{});
    }).catch(()=>{});
    return ()=>{active=false;};
  },[product?.storeUrl,product?.id]);

  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const variantKey = variant => String(variant?.id || variant?.sku || variant?.name || "");
  const chosenVariantId = selectedVariantId || (variants.length ? variantKey(variants[0]) : "");
  const selectedVariant = variants.find(variant => variantKey(variant) === chosenVariantId);
  const selectedVariantPrice = selectedVariant?.sellingPrice ?? selectedVariant?.price;
  const purchaseProduct = selectedVariant
    ? { ...product, ...selectedVariant, ...(selectedVariantPrice !== undefined && selectedVariantPrice !== null && selectedVariantPrice !== '' ? { sellingPrice: selectedVariantPrice } : {}) }
    : product;
  const availableStock = selectedVariant?.stock ?? product?.stock;
  const hasTrackedStock = availableStock !== undefined && availableStock !== null && String(availableStock).trim() !== "";

  function addToCart() {
    if (!product) return;

    try {
      const updatedCart = appendCart(readCart(localStorage),{
        ...product,
        ...(selectedVariant ? { variantId: chosenVariantId, variantName: selectedVariant.name || selectedVariant.label || selectedVariant.sku || "Variant", sku: selectedVariant.sku || product.sku } : {}),
        price: productPrice(purchaseProduct),
        stock: availableStock,
      },quantity);
      localStorage.setItem("businessCart", JSON.stringify(updatedCart));
      if(product.storeUrl)trackWebsiteEvent({storeUrl:product.storeUrl,type:'add_to_cart',page:`/product/${product.id}`}).catch(()=>{});

      setAdded(true);

      window.setTimeout(() => {
        setAdded(false);
      }, 1800);
    } catch (error) {
      alert(error.message);
    }
  }

  if (loading) {
    return <main role="status" className="product-page-loading">Loading product…</main>;
  }

  if (!product) {
    return (
      <div className="product-page-not-found">
        <h1>Product not found</h1>
        <p>This product does not exist or has been removed.</p>

        <button type="button" onClick={() => navigate(-1)}>
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="product-page" data-folio-system={design.folioSystem==='folio-v1'?'folio-v1':undefined} data-product-layout={['split','gallery-first','stacked'].includes(design.productPageLayout)?design.productPageLayout:'split'} lang={language} dir={storeDirection(language)} style={theme}>
      <header className="product-page-header">
        <button
          type="button"
          className="product-page-logo"
          onClick={() => navigate(product.storeUrl?`/store/${encodeURIComponent(product.storeUrl)}`:'/')}
        >
          {product.storeName || product.storeUrl || 'CYB'}
        </button>

        <div className="product-page-header-actions">
          <button type="button" onClick={() => navigate(product.storeUrl?`/store/${encodeURIComponent(product.storeUrl)}`:-1)}>
            {language==='ar'?'العودة إلى المتجر':'Back to store'}
          </button>

          <button type="button" onClick={() => navigate("/cart")}>
            {language==='ar'?'السلة':'Cart'}
          </button>
        </div>
      </header>

      <main className="product-page-main">
        <section className="product-page-layout">
          <ProductGallery key={`${product.id}-${chosenVariantId}`} language={language}
            product={selectedVariant&&mediaItems(selectedVariant).length?selectedVariant:product}/>

          <div className="product-page-content">
            <span className="product-page-category">
              {product.category}
            </span>

            <h1>{product.name}</h1>

            <p className="product-page-price">
              {product.currency||'USD'} {productPrice(purchaseProduct).toFixed(2)}
            </p>

            {variants.length > 0 && (
              <label className="product-variant-select">{language==='ar'?'الخيارات':'Options'}
                <select value={chosenVariantId} onChange={event => { setSelectedVariantId(event.target.value); setQuantity(1); }}>
                  {variants.map((variant, index) => <option key={variantKey(variant) || index} value={variantKey(variant)}>{variant.name || variant.label || variant.sku || `Option ${index + 1}`}</option>)}
                </select>
              </label>
            )}

            <div className="product-page-description">
              <h2>{language==='ar'?'تفاصيل المنتج':'Product details'}</h2>

              <p>
                {product.description ||
                  "No product description has been added yet."}
              </p>
            </div>
            {Object.entries(product.productDetails||{}).some(([,v])=>typeof v==='string'&&v.trim())&&<dl className="product-specifications">
              {Object.entries(language==='ar'?{collection:'المجموعة',material:'الخامة',dimensions:'الأبعاد',care:'العناية',measurements:'المقاسات',colors:'الألوان'}:
                {collection:'Collection',material:'Material',dimensions:'Dimensions',care:'Care',measurements:'Size and fit',colors:'Colors'}).map(([key,label])=>
                product.productDetails[key]&&<div key={key}><dt>{label}</dt><dd>{product.productDetails[key]}</dd></div>)}
            </dl>}

            <div className="product-page-stock">
              <span>{language==='ar'?'التوفر':'Availability'}</span>

              <strong>
                {language==='ar'?(!hasTrackedStock?'متاح':Number(availableStock)>0?`المتوفر ${availableStock}`:'نفد المخزون'):(!hasTrackedStock ? "Available" : Number(availableStock) > 0 ? `${availableStock} in stock` : "Out of stock")}
              </strong>
            </div>

            <div className="product-page-purchase">
              <div className="product-quantity-control">
                <button
                  type="button"
                  aria-label={language==='ar'?'تقليل الكمية':'Decrease quantity'}
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(1, current - 1)
                    )
                  }
                >
                  −
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  aria-label={language==='ar'?'زيادة الكمية':'Increase quantity'}
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(
                        (hasTrackedStock ? Number(availableStock) : 99) || 99,
                        current + 1
                      )
                    )
                  }
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="product-add-cart-button"
                onClick={addToCart}
                disabled={(hasTrackedStock && Number(availableStock) <= 0) || (variants.length > 0 && !selectedVariant)}
              >
                {language==='ar'?(added?'أضيف إلى السلة':'أضف إلى السلة'):(added ? "Added to cart" : "Add to cart")}
              </button>
            </div>

          </div>
        </section>
        {related.length>0 && <section className="product-related"><h2>{language==='ar'?'منتجات ذات صلة':'Related products'}</h2>
          <div className="cyb-shop-grid">{related.map(item=><article key={item.id}><a href={`/product/${encodeURIComponent(item.id)}`}>
            <MediaDisplay value={item} title={item.name}/><h3>{item.name}</h3></a><strong>{item.currency||'USD'} {productPrice(item).toFixed(2)}</strong>
          </article>)}</div></section>}
      </main>
    </div>
  );


}

export default ProductPage;
