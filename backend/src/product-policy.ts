export function productDataValidationError(value: Record<string, unknown>): string | null {
  const name=String(value.name||'').trim();
  if(!name)return 'Product name required';
  for(const field of ['sellingPrice','salePrice','costPrice','price']){
    const raw=value[field];
    if(raw===undefined||raw===null||String(raw).trim()==='')continue;
    const amount=Number(raw);
    if(!Number.isFinite(amount)||amount<0)return `${field} must be a non-negative amount`;
  }
  if(value.stock!==undefined&&value.stock!==null&&String(value.stock).trim()!==''){
    const stock=Number(value.stock);
    if(!Number.isInteger(stock)||stock<0)return 'Stock must be a non-negative whole number';
  }
  if(Array.isArray(value.variants)){
    if(value.variants.length>100)return 'A product cannot have more than 100 variants';
    for(const [index,variant] of value.variants.entries()){
      if(!variant||typeof variant!=='object'||Array.isArray(variant))return `Variant ${index+1} is invalid`;
      const row=variant as Record<string,unknown>;
      for(const field of ['price','sellingPrice','salePrice']){
        const raw=row[field];
        if(raw===undefined||raw===null||String(raw).trim()==='')continue;
        const amount=Number(raw);
        if(!Number.isFinite(amount)||amount<0)return `Variant ${index+1} ${field} must be a non-negative amount`;
      }
      if(row.stock!==undefined&&row.stock!==null&&String(row.stock).trim()!==''){
        const stock=Number(row.stock);
        if(!Number.isInteger(stock)||stock<0)return `Variant ${index+1} stock must be a non-negative whole number`;
      }
    }
  }
  if(value.sku!==undefined&&String(value.sku).length>100)return 'SKU cannot exceed 100 characters';
  if(value.productDetails!==undefined){
    const d=value.productDetails;
    if(!d||typeof d!=='object'||Array.isArray(d)||Object.entries(d).some(([k,v])=>
      !['collection','material','dimensions','care','measurements','colors'].includes(k)||typeof v!=='string'||v.length>400))
      return 'Product details must contain supported text fields of up to 400 characters.';
  }
  return null;
}
export function publicProductDetails(value:unknown){
  if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
  return Object.fromEntries(Object.entries(value).filter(([k,v])=>
    ['collection','material','dimensions','care','measurements','colors'].includes(k)&&typeof v==='string'&&v.trim())
    .map(([k,v])=>[k,String(v).slice(0,400)]));
}
export function publishedProductDesign(value:unknown){
  const model=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
  const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:undefined;
  const font=(v:unknown)=>typeof v==='string'&&['Georgia','Arial','Verdana','Trebuchet MS','Inter','Poppins','Montserrat','Roboto','Open Sans','Lato','DM Sans','Playfair Display','Tahoma','Geeza Pro','Noto Naskh Arabic','Noto Sans Arabic','Helvetica','Times New Roman'].includes(v)?v:undefined;
  return {primaryColor:color(model.primaryColor),backgroundColor:color(model.backgroundColor),
    textColor:color(model.textColor),headingFont:font(model.headingFont),bodyFont:font(model.bodyFont),
    folioSystem:model.folioSystem==='folio-v1'?'folio-v1':undefined,
    typographySystem:model.typographySystem==='v1'?'v1':undefined,
    productPageLayout:['split','gallery-first','stacked'].includes(String(model.productPageLayout))?model.productPageLayout:undefined};
}
