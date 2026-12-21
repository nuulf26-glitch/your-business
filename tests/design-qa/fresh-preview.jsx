import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
export function FreshPreview(){
 const params=new URLSearchParams(location.search);
 const index=Number(params.get('site')||0), refined=params.has('refined');
 const [site,setSite]=useState(null),[slug,setSlug]=useState('');
 useEffect(()=>{fetch('/artifacts/fresh-pilot/'+(refined?'refined-':'site-')+index+'.json').then(r=>r.json()).then(setSite).catch(()=>setSite({error:true}));},[index,refined]);
 if(!site)return <p>Loading local pilot…</p>;
 const model=params.has('edited')?site.edited:site.model;
 if(!model)return <p>Review unavailable</p>;
 return <WebsiteRenderer model={model} slug={slug} onPageChange={page=>setSlug(page.slug)}/>;
}
createRoot(document.getElementById('root')).render(<FreshPreview/>);
