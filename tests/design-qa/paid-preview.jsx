import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import before from './paid-pilot-fixtures.json';
import after from './paid-after.generated.json';
export function PaidPreview() {
  const params=new URLSearchParams(location.search);
  const sites=params.has('after') ? after : before;
  const site=sites.find(row=>String(row.index)===params.get('site')) || sites[0];
  const model=params.has('edited') ? site.edited : site.model;
  const [slug,setSlug]=useState('');
  return <WebsiteRenderer model={model} slug={slug} onPageChange={page=>setSlug(page.slug)} />;
}
createRoot(document.getElementById('root')).render(<PaidPreview />);
