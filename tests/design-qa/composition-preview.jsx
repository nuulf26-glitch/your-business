import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import '../../src/editor/website.css';
import '../../src/editor/editorial.css';
export function Preview(){
 const [model,setModel]=useState(null),[slug,setSlug]=useState('');
 useEffect(()=>{
  const params=new URLSearchParams(location.search),index=params.get('site')==='1'?'1':'0';
  const arm=params.get('arm')==='composition'?'composition':'baseline';
  fetch('/artifacts/composition-demo/'+index+'-'+arm+'.json').then(r=>r.json()).then(setModel);
 },[]);
 return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>setSlug(p.slug)}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
