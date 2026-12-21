import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
export default function Preview(){
 const [models,setModels]=useState([]),[slug,setSlug]=useState(new URLSearchParams(location.search).get('slug')||'');
 const site=Number(new URLSearchParams(location.search).get('site')||0);
 useEffect(()=>{
  const pilot=new URLSearchParams(location.search).get('source')==='pilot';
  fetch(pilot?'/docs/qa/flexible-pilot-20261223/fixtures.json':'/artifacts/flexible-staging/samples.json')
   .then(r=>r.json()).then(values=>{
    const initial=values[site];
    if(initial){document.documentElement.lang=initial.language;document.documentElement.dir=initial.language==='ar'?'rtl':'ltr';}
    setModels(values);
   });
 },[site]);
 const model=models[site];
 useEffect(()=>{if(model){document.documentElement.lang=model.language;document.documentElement.dir=model.language==='ar'?'rtl':'ltr';}},[model]);
 return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>setSlug(p.slug)}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
