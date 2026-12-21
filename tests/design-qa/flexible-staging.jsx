import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
export default function Preview(){
 const [models,setModels]=useState([]),[slug,setSlug]=useState('');
 const site=Number(new URLSearchParams(location.search).get('site')||0);
 useEffect(()=>{fetch('/artifacts/flexible-staging/samples.json').then(r=>r.json()).then(setModels);},[]);
 const model=models[site];
 useEffect(()=>{if(model){document.documentElement.lang=model.language;document.documentElement.dir=model.language==='ar'?'rtl':'ltr';}},[model]);
 return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>setSlug(p.slug)}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
