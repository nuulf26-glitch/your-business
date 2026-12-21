import { useState } from 'react';
import { uploadMedia } from '../services/imageService';

const roles = [['hero','Homepage image'],['logo','Brand logo'],['product','Product photo'],['portfolio','Portfolio image'],['software','Software screenshot'],['other','Other business image']];
export default function MerchantContentFields({ value, onChange, onBusyChange }) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [status,setStatus] = useState('');
  const update = (index, patch) => onChange({...value, assets:value.assets.map((a,i)=>i===index?{...a,...patch}:a)});
  async function upload(event) {
    const file=event.target.files?.[0]; event.target.value='';
    if(!file) return;
    if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) { setError('Choose a JPG, PNG, WebP or GIF image.'); return; }
    setBusy(true); onBusyChange(true); setError(''); setStatus('Uploading image…');
    try {
      const url=await uploadMedia(file);
      const id=new URL(url,location.origin).pathname.match(/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/i)?.[1];
      if(!id) throw new Error('The upload did not return a verified image ID.');
      const role=value.assets.some(a=>a.role==='hero')?'other':'hero';
      onChange({...value,assets:[...value.assets,{id,role,alt:'',preview:url}]});
      setStatus('Image uploaded. Add a description and select its purpose.');
    } catch(e) { setError(e.message || 'Upload failed. Please retry.'); setStatus(''); }
    finally { setBusy(false); onBusyChange(false); }
  }
  return <details className="merchant-content">
    <summary>Provide business details and images</summary>
    <p>Optional. Facts and image descriptions are sent to the AI provider when you generate. Upload only material you have permission to use.</p>
    <label htmlFor="merchant-facts">Verified business details</label>
    <textarea id="merchant-facts" maxLength={1600} value={value.facts} disabled={busy} onChange={e=>onChange({...value,facts:e.target.value})} placeholder="Services, audience, menu items, business hours or contact details you can verify"/>
    {value.assets.map((asset,index)=><fieldset key={asset.id}>
      <legend>Image {index+1}</legend>
      <img src={asset.preview} alt="" width="80" height="64"/>
      <label>Purpose<select value={asset.role} disabled={busy} onChange={e=>update(index,{role:e.target.value})}>{roles.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Image description<input required maxLength={200} value={asset.alt} disabled={busy} onChange={e=>update(index,{alt:e.target.value})}/></label>
      <button type="button" disabled={busy} onClick={()=>onChange({...value,assets:value.assets.filter((_,i)=>i!==index)})}>Remove image</button>
    </fieldset>)}
    <label>Upload image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={busy||value.assets.length>=8} onChange={upload}/></label>
    <small>Up to eight images. Product and menu records can be managed in your business workspace.</small>
    {status && <p role="status">{status}</p>}{error && <p role="alert">{error}</p>}
  </details>;
}
