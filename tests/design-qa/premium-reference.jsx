import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
export default function Preview(){
 const params=new URLSearchParams(location.search);
 const [models,setModels]=useState([]),[slug,setSlug]=useState(params.get('slug')||'');
 useEffect(()=>{fetch('/artifacts/flexible-design/references.json').then(r=>r.json()).then(setModels);},[]);
 const model=models[Number(params.get('site')||0)];
 return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>setSlug(p.slug)}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
