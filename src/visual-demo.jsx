import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from './editor/WebsiteRenderer';
import jewelry from '../docs/qa/premium-art-direction-20261223/jewelry/generated.json';
import restaurant from '../docs/qa/premium-art-direction-20261223/restaurant/generated.json';
import technology from '../docs/qa/premium-art-direction-20261223/technology/generated.json';
import fashion from '../docs/qa/premium-art-direction-20261223/fashion/generated.json';
const sites={jewelry,restaurant,technology,fashion};
import fixtures from './visual-demo-data.json';
export function Demo(){
 const [page,setPage]=useState(''),[device,setDevice]=useState('laptop'),[site,setSite]=useState('jewelry');
 const model=sites[site];
 return <><div style={{background:'#151515',color:'white',padding:'12px 20px',display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
  <strong>CYB local preview</strong><span>Saved synthetic website</span>
  <label>Website <select aria-label="Website" value={site} onChange={e=>{setSite(e.target.value);setPage('');}}>{Object.keys(sites).map(s=><option key={s}>{s}</option>)}</select></label>
  <label>Page <select aria-label="Page" value={page} onChange={e=>setPage(e.target.value)}>{model.pages.map(p=><option key={p.id} value={p.slug}>{p.title}</option>)}</select></label>
  {['laptop','phone'].map(d=><button key={d} onClick={()=>setDevice(d)} aria-pressed={d===device}>{d==='phone'?'Mobile':'Desktop'}</button>)}
 </div><div style={{maxWidth:device==='phone'?390:'100%',margin:'auto'}}>
  <WebsiteRenderer key={site} model={model} products={Array.isArray(fixtures[site])?fixtures[site]:[]} catalog={Array.isArray(fixtures[site])?{}:fixtures[site]} slug={page} device={device} onPageChange={p=>setPage(p.slug)}/>
 </div></>;
}
createRoot(document.getElementById('root')).render(<Demo/>);
