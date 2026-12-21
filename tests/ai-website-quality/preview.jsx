import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import syntheticSites from './fixtures.generated.json';
import pilotSites from './pilot-fixtures.json';
import revisedSites from './pilot-revised.json';
import editorialSites from './pilot-editorial.json';
import arabicSites from './arabic-editorial.json';
import professionalSite from './professional-fixture.json';
const pilotImages = import.meta.glob('../../docs/qa/commercial-pilot-20261220/hero/*.jpg', { eager:true, query:'?inline', import:'default' });
export function Preview() {
  const id = new URLSearchParams(location.search).get('site');
  const sites = new URLSearchParams(location.search).has('editorial') ? [...editorialSites, ...arabicSites] : new URLSearchParams(location.search).has('revised') ? revisedSites : new URLSearchParams(location.search).has('pilot') ? pilotSites : [...syntheticSites, professionalSite];
  const site = sites.find(item => item.id === id) || sites[0];
  const [slug, setSlug] = useState('');
  if (site.source === 'live AI pilot') {
    const hero = site.model.pages[0].sections.find(section => section.type === 'hero');
    if (hero?.image?.startsWith('/docs/')) {
      const key = '../..' + hero.image;
      const data = pilotImages[key];
      if (data) { hero.image = data; const mirror = site.model.sections?.find(section => section.type === 'hero'); if (mirror) mirror.image = data; }
    }
  }
  return <WebsiteRenderer model={site.model} slug={slug} onPageChange={page => setSlug(page.slug)} />;
}
createRoot(document.getElementById('root')).render(<Preview />);
