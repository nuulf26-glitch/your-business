import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import sites from './sites.json';

const menu = [
  {id:'breakfast',name:'Breakfast plate',description:'A sample savory breakfast selection.',price:12,active:true},
  {id:'pastry',name:'Morning pastry',description:'A sample bakery selection.',price:5,active:true}
];
const read = () => {
  const params = new URLSearchParams(location.search);
  const index = Number(params.get('site') || 0);
  return {index: Number.isInteger(index) && sites[index] ? index : 0, slug: params.get('page') || ''};
};
export function Demo() {
  const [state,setState] = useState(read);
  useEffect(() => {
    const pop = () => setState(read());
    window.addEventListener('popstate',pop);
    return () => window.removeEventListener('popstate',pop);
  }, []);
  const navigate = (index,slug) => {
    const params = new URLSearchParams({site:String(index)});
    if(slug) params.set('page',slug);
    history.pushState(null,'','?'+params);
    setState({index,slug});
  };
  const site = sites[state.index];
  return <>
    <div className="demo-bar" lang="en">
      <span>CYB local demo · Fictional businesses · No live submissions</span>
      <label>Example {' '}<select value={state.index} onChange={event=>navigate(Number(event.target.value),'')}>
        {sites.map((entry,index)=><option key={entry.name} value={index}>{entry.name}</option>)}
      </select></label>
    </div>
    <WebsiteRenderer key={state.index} model={site.model} slug={state.slug}
      catalog={{menu}} onPageChange={page=>navigate(state.index,page.slug)}
      submitForm={async()=>{ /* Local demonstration only. */ }} />
  </>;
}
createRoot(document.getElementById('root')).render(<Demo/>);
