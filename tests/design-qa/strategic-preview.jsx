import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import '../../src/editor/website.css';
import '../../src/editor/editorial.css';
export function Preview() {
  const params=new URLSearchParams(location.search);
  const [sites,setSites]=useState([]),[slug,setSlug]=useState(params.get('slug')||'');
  useEffect(()=>{fetch('/artifacts/strategic-pilot/sites.json').then(r=>r.json()).then(setSites);},[]);
  const site=sites[Number(params.get('site')||0)];
  const model=params.get('edited')==='1'?site?.edited:site?.website;
  return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>setSlug(p.slug)}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
