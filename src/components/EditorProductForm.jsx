import { useState } from 'react';
import { addProduct, updateProduct, getProducts } from '../services/productService';
import MediaFields from '../media/MediaFields';
import { mediaItems, primaryImage } from '../media/media';
export default function EditorProductForm({ product, onSaved, onCancel, currency = 'USD' }) {
  const [form,setForm]=useState(()=>({name:'',sellingPrice:'',stock:'',category:'',description:'',status:'active',...product,media:mediaItems(product||{})}));
  const [busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState('');
  const field=(key,value)=>setForm(current=>({...current,[key]:value}));
  async function save(event){event.preventDefault();if(busy||uploading)return;setBusy(true);setError('');try{
    if(form.sellingPrice===''||form.stock==='')throw Error('Enter a price and stock quantity.');
    const variants=(form.variants||[]).map(v=>({...v,name:String(v.name||'').trim(),price:Number(v.price),...(v.stock!==''&&v.stock!=null?{stock:Number(v.stock)}:{})}));
    if(variants.some(v=>!v.name||!Number.isFinite(v.price)||v.price<0||(v.stock!=null&&v.stock!==''&&(!Number.isInteger(v.stock)||v.stock<0))))throw Error('Enter valid option names, prices and stock quantities.');
    const data={...form,variants,name:form.name.trim(),sellingPrice:Number(form.sellingPrice),stock:Number(form.stock),imageUrl:primaryImage(form.media)};
    if(!data.name||!Number.isFinite(data.sellingPrice)||data.sellingPrice<0||!Number.isInteger(data.stock)||data.stock<0)throw new Error('Enter a product name, valid price and whole stock quantity.');
    const id=product?product.id:await addProduct(data);if(product)await updateProduct(id,data);const products=await getProducts();onSaved(products.find(item=>item.id===id),products);
  }catch(e){setError(e.message);}finally{setBusy(false);}}
  const variants=form.variants||[];
  const changeVariant=(index,key,value)=>field('variants',variants.map((v,i)=>i===index?{...v,[key]:value}:v));
  return <form className="cyb-product-form" onSubmit={save}><h2>{product?'Edit product':'Create a product'}</h2><p>Saved to your Products page and available in this website.</p>{[['name','Product name','text'],['sellingPrice',`Price (${currency})`,'number'],['stock','Stock quantity','number'],['category','Category','text']].map(([key,label,type])=><label key={key}>{label}<input type={type} required={key!=='category'} min={type==='number'?0:undefined} step={key==='stock'?1:'any'} value={form[key]??''} onChange={e=>field(key,e.target.value)}/></label>)}<label>Description<textarea value={form.description||''} onChange={e=>field('description',e.target.value)}/></label><label>Status<select value={form.status} onChange={e=>field('status',e.target.value)}><option value="active">Active</option><option value="hidden">Hidden</option><option value="onSale">On sale</option></select></label><label><input type="checkbox" checked={!!form.featured} onChange={e=>field('featured',e.target.checked)}/> Feature in collections</label>
    <fieldset><legend>Product specifications</legend>{[['collection','Collection'],['material','Material'],['dimensions','Dimensions'],['care','Care instructions'],['measurements','Size and fit measurements'],['colors','Available colors']].map(([key,label])=><label key={key}>{label}<input maxLength={400} value={form.productDetails?.[key]||''} onChange={e=>field('productDetails',{...form.productDetails,[key]:e.target.value})}/></label>)}</fieldset>
    <fieldset><legend>Sizes, colors and options</legend>{variants.map((v,i)=><div key={v.id||i}>
      <label>Option name<input required value={v.name||''} onChange={e=>changeVariant(i,'name',e.target.value)}/></label>
      <label>SKU<input value={v.sku||''} onChange={e=>changeVariant(i,'sku',e.target.value)}/></label>
      <label>Option price<input type="number" min="0" step="any" required value={v.price??''} onChange={e=>changeVariant(i,'price',e.target.value)}/></label>
      <label>Option stock<input type="number" min="0" step="1" value={v.stock??''} onChange={e=>changeVariant(i,'stock',e.target.value)}/></label>
      <button type="button" onClick={()=>field('variants',variants.filter((_,j)=>i!==j))}>Remove option</button>
    </div>)}<button type="button" onClick={()=>field('variants',[...variants,{id:crypto.randomUUID(),name:'',price:form.sellingPrice||'',stock:''}])}>Add option</button></fieldset>
    <MediaFields items={form.media} onChange={media=>field('media',media)} onBusyChange={setUploading} disabled={busy}/>{error&&<p role="alert">{error}</p>}<button disabled={busy||uploading}>{busy?'Saving…':'Save product'}</button><button type="button" onClick={onCancel} disabled={busy||uploading}>Cancel</button></form>;
}
