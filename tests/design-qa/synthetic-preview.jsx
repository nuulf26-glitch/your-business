import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import sites from './synthetic.generated.json';
export function Preview() {
  const index=Number(new URLSearchParams(location.search).get('site')||0);
  const [slug,setSlug]=useState('');
  return <WebsiteRenderer model={sites[index].model} slug={slug} onPageChange={page=>setSlug(page.slug)}/>;
}
createRoot(document.getElementById('root')).render(<Preview/>);
