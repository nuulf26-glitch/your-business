import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { customBackendRequest } from '../services/customBackendSession';
import { uploadMedia } from '../services/imageService';
import { archiveProduct, getProducts } from '../services/productService';
import { WEBSITE_FONTS } from '../editor/typography';
import EditorProductForm from './EditorProductForm';
import { CatalogEditor } from '../business/BusinessWorkspace';

const industries = [['store','Online store'],['restaurant','Restaurant or café'],['salon','Salon or beauty'],['services','Service business'],['portfolio','Portfolio or personal brand'],['general','Other business']];
const questions = {
  store:[['materials','Materials, sizes or care guidance'],['location','Shipping or collection information']],
  restaurant:[['hours','Opening hours'],['location','Location'],['booking','Reservations information']],
  salon:[['services','Service approach'],['booking','Appointment information'],['hours','Opening hours']],
  services:[['services','Services and approach'],['booking','Booking information'],['location','Service area']],
  portfolio:[['projects','Selected work and process'],['contact','Inquiry information']],
  general:[['offerings','What you offer'],['contact','Contact information']]
};
const stepNames=['Business','Offerings','Design','Review'];
const initial=(business={})=>({industry:industries.some(([id])=>id===business.category)?business.category:'general',name:business.name||'',brief:'',audience:'',direction:'',language:'auto',details:{},preferences:{},assets:[],step:0});
const labels=Object.fromEntries(Object.values(questions).flat());
const factsFor=draft=>['Business type: '+(industries.find(([id])=>id===draft.industry)?.[1]||draft.industry),draft.audience&&'Audience: '+draft.audience,draft.direction&&'Design direction: '+draft.direction,draft.language==='ar'&&'Arabic website',draft.language==='en'&&'English website',...Object.entries(draft.details).filter(([k,v])=>questions[draft.industry].some(([key])=>key===k)&&v.trim()).map(([k,v])=>(labels[k]||k)+': '+v)].filter(Boolean).join('\n');
function guidedPayload(draft) {
  return {prompt:draft.brief.trim(),businessName:draft.name.trim(),businessType:draft.industry,...(draft.language&&draft.language!=='auto'?{websiteLanguage:draft.language}:{}),designPreferences:draft.preferences,
    merchantContent:{facts:factsFor(draft),assets:draft.assets.map(a=>({...a,alt:a.alt.trim()||draft.name+' '+a.role}))}};
}

export default function WebsiteGuidedCreation({ ref, onGenerate, onRecordsChanged, busy }) {
  const [currency,setCurrency]=useState('USD');
  const [draft,setDraft]=useState(null),[revision,setRevision]=useState(0),[error,setError]=useState(''),[status,setStatus]=useState('');
  const [products,setProducts]=useState(null),[productEdit,setProductEdit]=useState(null),[catalog,setCatalog]=useState(null),[catalogDirty,setCatalogDirty]=useState(false);
  const [resourceError,setResourceError]=useState(''),[resourceReload,setResourceReload]=useState(0);
  const [resourceBusy,setResourceBusy]=useState(false),[uploading,setUploading]=useState(false),[confirmed,setConfirmed]=useState(false);
  const [reload,setReload]=useState(0);
  const latest=useRef(null), saved=useRef(''), rev=useRef(0), pending=useRef(null), conflict=useRef(false);
  useEffect(()=>{
    let active=true;
    customBackendRequest('/businesses/mine/website-intake').then(result=>{
      if(!active)return;
      setCurrency(result.business.currency||'USD');
      const value=result.draft||initial(result.business);
      latest.current=value;saved.current=result.draft?JSON.stringify(value):'';
      rev.current=result.revision;setRevision(result.revision);setDraft(value);setError('');conflict.current=false;
    }).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[reload]);
  function change(patch){
    const next={...latest.current,...patch};latest.current=next;setDraft(next);setConfirmed(false);setStatus('Unsaved changes');
  }
  async function flush(){
    if(!latest.current)return;
    if(conflict.current)throw Error('Reload the saved draft before continuing.');
    if(pending.current){await pending.current;return flush();}
    if(JSON.stringify(latest.current)===saved.current)return;
    const work=(async()=>{
      while(latest.current&&JSON.stringify(latest.current)!==saved.current){
        const snapshot=JSON.stringify(latest.current);
        setStatus('Saving…');
        try{
          const result=await customBackendRequest('/businesses/mine/website-intake',{method:'PUT',body:JSON.stringify({data:{draft:JSON.parse(snapshot),revision:rev.current}})});
          rev.current=result.revision;setRevision(result.revision);saved.current=snapshot;setError('');
        }catch(e){if(e.status===409)conflict.current=true;setError(e.message);setStatus('Could not save');throw e;}
      }
      setStatus('Saved');
    })();
    pending.current=work;
    try{await work;}finally{pending.current=null;}
  }
  useImperativeHandle(ref,()=>({flush:async()=>{
    if(productEdit||catalogDirty||uploading||resourceBusy)throw Error('Save or cancel the open offering or upload before leaving.');
    await flush();
  }}));
  useEffect(()=>{
    if(!draft)return;
    const timer=setTimeout(()=>{void flush().catch(()=>{});},700);
    return()=>clearTimeout(timer);
  // The latest draft is held in a ref so a save never overwrites newer input.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[draft]);
  useEffect(()=>{
    if(!draft||![1,3].includes(draft.step))return;
    let active=true;
    if(draft.industry==='store')getProducts().then(p=>{if(active){setProducts(p);setResourceError('');}}).catch(e=>{if(active)setResourceError(e.message);});
    if(['restaurant','salon','services','portfolio'].includes(draft.industry))
      customBackendRequest('/businesses/mine/catalog').then(c=>{
        if(active){setCatalog(c||{businessCategory:draft.industry,currency,timeZone:'UTC',menu:[],services:[],projects:[]});setResourceError('');}
      }).catch(e=>{if(active)setResourceError(e.message);});
    return()=>{active=false;};
  },[draft?.step,draft?.industry,resourceReload]); // eslint-disable-line react-hooks/exhaustive-deps
  async function move(step){
    if(productEdit||catalogDirty||uploading||resourceBusy){setError('Save or cancel the open offering or upload before continuing.');return;}
    if(step>0&&(!draft.name.trim()||draft.brief.trim().length<8)){setError('Enter a business name and a short description of at least 8 characters.');return;}
    if(step===3&&factsFor(draft).length>1600){setError('Shorten the optional details to 1,600 characters in total.');return;}
    change({step});setError('');
    try{await flush();}catch{/* displayed above */}
  }
  async function image(role,file){
    if(!file)return;
    setUploading(true);setError('');
    try{
      const url=await uploadMedia(file),id=new URL(url,location.origin).pathname.match(/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/i)?.[1];
      if(!id)throw Error('Upload did not return a verified image.');
      change({assets:[...latest.current.assets.filter(a=>a.role!==role),{id,role,alt:draft.name||role}]});
    }catch(e){setError(e.message);}finally{setUploading(false);}
  }
  async function saveCatalog(){
    setResourceBusy(true);setError('');
    try{await customBackendRequest('/businesses/mine/catalog',{method:'PUT',body:JSON.stringify({data:catalog})});setCatalogDirty(false);onRecordsChanged?.({catalog});}
    catch(e){setError(e.message);}finally{setResourceBusy(false);}
  }
  async function generate(){
    if(!confirmed||busy||uploading||resourceError)return;
    if(factsFor(latest.current).length>1600){setError('Shorten the optional details to 1,600 characters in total.');return;}
    try{await flush();await onGenerate(guidedPayload(latest.current));}catch(e){setError(e.message);}
  }
  if(!draft)return <div className="guided-creation">{error?<><p role="alert">{error}</p><button type="button" onClick={()=>setReload(reload+1)}>Retry</button></>:<p role="status">Loading creation draft…</p>}</div>;
  const step=draft.step,kind=draft.industry==='restaurant'?'menu':draft.industry==='portfolio'?'projects':'services';
  const recordsReady=draft.industry==='store'?products!==null:['restaurant','salon','services','portfolio'].includes(draft.industry)?catalog!==null:true;
  return <div className="guided-creation">
    <div className="guided-progress" role="group" aria-label="Creation progress">{stepNames.map((name,i)=><button type="button" key={name} aria-current={i===step?'step':undefined} disabled={i>step||busy} onClick={()=>void move(i)}>{i+1}. {name}</button>)}</div>
    <p role="status" className="guided-status">{status|| (revision?'Saved draft':'New draft')}</p>
    {step===0&&<section data-guide="intake-basics"><h3>Tell us about your business</h3>
      <label>Business type<select value={draft.industry} onChange={e=>{setProducts(null);setCatalog(null);setResourceError('');change({industry:e.target.value});}}>{industries.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <label>Business name<input maxLength={200} value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
      <label>What does your business do?<textarea maxLength={1200} value={draft.brief} onChange={e=>change({brief:e.target.value})}/></label>
      <label>Target audience (optional)<input maxLength={400} value={draft.audience} onChange={e=>change({audience:e.target.value})}/></label>
    </section>}
    {step===1&&<section data-guide="intake-offerings"><h3>Your offerings</h3><p>Optional. Save actual records here or add them later in your workspace.</p>
      {draft.industry==='store'&&<>{productEdit?<EditorProductForm currency={currency} product={productEdit==='new'?undefined:productEdit} onCancel={()=>setProductEdit(null)} onSaved={(_,rows)=>{setProducts(rows);onRecordsChanged?.({products:rows});setProductEdit(null);}}/>:<>
        {products===null?<p>Loading products…</p>:products.map(p=><div className="guided-item" key={p.id}><span>{p.name} · {currency} {p.sellingPrice}</span><button type="button" onClick={()=>setProductEdit(p)}>Edit</button><button type="button" onClick={async()=>{if(!window.confirm('Archive '+p.name+'?'))return;try{await archiveProduct(p.id);const rows=await getProducts();setProducts(rows);onRecordsChanged?.({products:rows});}catch(e){setError(e.message);}}}>Archive</button></div>)}
        <button type="button" onClick={()=>setProductEdit('new')}>Add product</button></>}</>}
      {['restaurant','salon','services','portfolio'].includes(draft.industry)&&<>{catalog?<><CatalogEditor type={kind} items={catalog[kind]||[]} services={catalog.services||[]} currency={catalog.currency||currency} onChange={items=>{setCatalog({...catalog,[kind]:items});setCatalogDirty(true);}}/>
        {catalogDirty&&<button type="button" disabled={resourceBusy} onClick={()=>void saveCatalog()}>{resourceBusy?'Saving…':'Save business records'}</button>}</>:<p>Loading business records…</p>}</>}
      {questions[draft.industry].map(([key,label])=><label key={key}>{label} (optional)<textarea maxLength={400} value={draft.details[key]||''} onChange={e=>change({details:{...draft.details,[key]:e.target.value}})}/></label>)}
    </section>}
    {step===2&&<section data-guide="intake-brand"><h3>Design and brand</h3><p>Leave fields blank for a white background, dark text and a suitable typeface. You can change these in the editor.</p>
      {['logo','hero'].map(role=><label key={role}>{role==='logo'?'Logo':'Homepage image'} (optional)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void image(role,file);}}/>
        {draft.assets.some(a=>a.role===role)&&<button type="button" onClick={()=>change({assets:draft.assets.filter(a=>a.role!==role)})}>Remove {role}</button>}</label>)}
      <label>Design direction (optional)<textarea maxLength={300} value={draft.direction||''} onChange={e=>change({direction:e.target.value})} placeholder="For example, understated and editorial"/></label>
      <label>Website language<select value={draft.language||'auto'} onChange={e=>change({language:e.target.value})}><option value="auto">Choose from description</option><option value="en">English</option><option value="ar">Arabic</option></select></label>
      {['primaryColor','backgroundColor','textColor'].map((key,i)=><label key={key}>{['Primary color','Background color','Text color'][i]} (optional)<input placeholder="#ffffff" value={draft.preferences[key]||''} maxLength={7} onChange={e=>change({preferences:{...draft.preferences,[key]:e.target.value}})}/></label>)}
      {['headingFont','bodyFont'].map((key,i)=><label key={key}>{i?'Body font':'Heading font'} (optional)<select value={draft.preferences[key]||''} onChange={e=>change({preferences:{...draft.preferences,[key]:e.target.value}})}><option value="">Choose automatically</option>{WEBSITE_FONTS.map(f=><option key={f}>{f}</option>)}</select></label>)}
    </section>}
    {step===3&&<section data-guide="intake-review"><h3>Review your website brief</h3><p><strong>{draft.name}</strong> · {industries.find(([id])=>id===draft.industry)?.[1]}</p><p>{draft.brief}</p>
      {factsFor(draft)&&<p style={{whiteSpace:'pre-line'}}>{factsFor(draft)}</p>}
      <p>Brand images: {draft.assets.map(a=>a.role).join(', ')||'None'}</p>
      <p>Design: {Object.entries(draft.preferences).filter(([,v])=>v).map(([k,v])=>k+' '+v).join(' · ')||'Automatic'}</p>
      {draft.industry==='store'&&products?.length>0&&<ul>{products.map(p=><li key={p.id}>{p.name} · {currency} {p.sellingPrice}</li>)}</ul>}
      {['restaurant','salon','services','portfolio'].includes(draft.industry)&&catalog?.[kind]?.length>0&&<ul>{catalog[kind].map(item=><li key={item.id}>{item.name}{item.price!==''&&item.price!=null?' · '+(catalog.currency||currency)+' '+item.price:''}</li>)}</ul>}
      <p>Saved product and business records will be used as entered.</p>
      <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I have finished entering my information and confirm this brief.</label>
      <button type="button" className="ai-primary" disabled={!confirmed||busy||!recordsReady||!!resourceError} onClick={()=>void generate()}>{busy?'Creating your draft…':'Generate website'}</button>
    </section>}
    {resourceError&&<><p role="alert">{resourceError}</p><button type="button" onClick={()=>{setResourceError('');setResourceReload(n=>n+1);}}>Retry loading records</button></>}
    {error&&<p role="alert">{error}</p>}
    {conflict.current&&<button type="button" onClick={()=>{if(window.confirm('Discard local changes and reload the saved draft?')){latest.current=null;setDraft(null);setReload(reload+1);}}}>Reload saved draft</button>}
    <div className="guided-actions">{step>0&&<button type="button" onClick={()=>void move(step-1)}>Back</button>}
      <button type="button" onClick={()=>void flush().catch(()=>{})}>Save progress</button>
      {step<3&&<button type="button" className="ai-primary" disabled={busy||uploading||(step===1&&(!recordsReady||!!resourceError))} onClick={()=>{if(step===2&&Object.values(draft.preferences).some(v=>v&&!/^#[0-9a-f]{6}$/i.test(v)&&!WEBSITE_FONTS.includes(v))){setError('Use six-digit hex colors, such as #ffffff.');return;}void move(step+1);}}>Continue</button>}
    </div>
  </div>;
}
