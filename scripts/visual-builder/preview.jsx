import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
export function Preview(){
 const params=new URLSearchParams(location.search), site=params.get('site'),version=params.get('version'),slug=params.get('slug')||'';
 const [model,setModel]=useState(null);
 useEffect(()=>{const published=site==='live-acceptance'&&version==='published';
  if(!published&&(!/^[a-z0-9-]+$/.test(site||'')||!['before','after','edited','final','repair-edit','iteration','iteration-corrected','curated','cycle3','cycle3-corrected'].includes(version)))return;
  fetch(published?'/docs/qa/live-acceptance/published-model.json':`/artifacts/visual-builder/${site}-${version}.json`).then(r=>{if(!r.ok)throw Error('Missing model');return r.json();}).then(m=>{
   document.documentElement.lang=m.language;document.documentElement.dir=m.language==='ar'?'rtl':'ltr';setModel(m);
  });},[site,version]);
 return model?<WebsiteRenderer model={model} slug={slug} onPageChange={p=>{const u=new URL(location.href);u.searchParams.set('slug',p.slug);history.pushState(null,'',u);location.reload();}} submitForm={async()=>{}}/>:null;
}
createRoot(document.getElementById('root')).render(<Preview/>);
