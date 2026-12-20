import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import sites from './fixtures.generated.json';
export function Preview() {
  const id = new URLSearchParams(location.search).get('site');
  const site = sites.find(item => item.id === id) || sites[0];
  const [slug, setSlug] = useState('');
  return <WebsiteRenderer model={site.model} slug={slug} onPageChange={page => setSlug(page.slug)} />;
}
createRoot(document.getElementById('root')).render(<Preview />);
