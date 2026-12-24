export function mediaItems(value = {}) {
  if (Array.isArray(value.media)) return value.media.map((item,index)=>({...item,id:item.id||`media-${index}`}));
  const images = value.images?.filter(Boolean) || [];
  const urls = images.length ? images : [value.imageUrl || value.image].filter(Boolean);
  return urls.map((url, index) => ({ id: `legacy-${index}`, type: 'image', url, alt: value.alt || value.name || '', focalX: value.focalX, focalY: value.focalY, width: 100, unit: '%', height: '', fit: 'cover' }));
}
export function safeMediaUrl(url) {
  if(typeof url==='string'&&/^\/images\/qa-studio\/(?:fashion|jewelry)-\d+(?:-detail)?\.jpg$/.test(url))return true;
  const illustration = /^\/images\/cyb-builder-(?:pilates|architecture|eveningwear|bakery|city|desert|breathwork|gold-craft|gemstone|wardrobe|italian-table|cafe-table|bridal-beauty|skin-ritual|cloud-system|workflow-system|(beauty|restaurant|fashion|jewelry|home|fitness|education|technology|realestate|wellness|travel|creative|retail|professional|other)(?:-line)?)\.svg$/i;
  return typeof url === 'string' && (illustration.test(url) || /^\/images\/editorial\/(?:raincoat-illustration|silver-earrings|approval-flow|reporting-flow|reporting-workspace|workflow-workspace)\.svg$/.test(url) || /^\/images\/editorial\/(?:rings|ring-detail|gold-necklace|fashion-dress|fashion-evening|food-table|food-plating|serum|serum-blue|tech-glass|tech-architecture|modest-fashion|bridal-makeup|bakery|tech-purple|filigree-ring|filigree-necklace|gold-chain|modest-editorial|makeup-brushes|gemstone-gold|gemstone-sapphire|evening-green|bakery-counter|pearl-necklace|silver-bracelet|mezze|vegetable-salad|analytics-screen|color-palette|sewing|warehouse)\.jpg$/.test(url) || /^https:\/\//i.test(url) || /^\/api\/v1\/uploads\/(?:media\/)?[a-zA-Z0-9_/-]+$/.test(url));
}
export function primaryImage(media) { return media.find(item => item.type === 'image')?.url || ''; }
export function mediaStyle(item) {
  const width = Number(item.width), height = Number(item.height);
  const w = `${Number.isFinite(width) && width > 0 ? Math.min(width,item.unit === 'px' ? 4000 : 100) : 100}${item.unit === 'px' ? 'px' : '%'}`;
  const h = height > 0 ? `${Math.min(height,4000)}px` : 'auto';
  const ratio = ['1 / 1','4 / 3','3 / 4','16 / 9','9 / 16'].includes(item.aspectRatio) ? item.aspectRatio : 'auto';
  const focal = value => Number.isFinite(Number(value)) ? Math.max(0,Math.min(100,Number(value))) : 50;
  const cropScale = Number.isFinite(Number(item.cropScale)) ? Math.max(1,Math.min(2.5,Number(item.cropScale))) : 1;
  return { width:w, maxWidth:'100%', height:h, objectFit:item.fit === 'contain' ? 'contain' : 'cover',
    '--media-width':w, '--media-height':h, '--media-ratio':ratio,
    '--media-mobile-width':`${Math.max(1,Math.min(100,Number(item.mobileWidth)||100))}%`,
    '--media-mobile-height':Number(item.mobileHeight)>0?`${Math.min(2000,Number(item.mobileHeight))}px`:'auto',
    '--media-position':`${focal(item.focalX??50)}% ${focal(item.focalY??50)}%`, '--media-crop-scale':cropScale,
    marginLeft: ['center','right'].includes(item.align)?'auto':0, marginRight:item.align==='center'?'auto':0 };
}

// Managed relative URLs resolve against the configured API on split deployments.
export function resolveMediaUrl(url) {
  // The isolated design QA bundle serves its synthetic editorial assets under
  // its own read-only prefix. The application build retains the normal paths.
  if (import.meta.env?.BASE_URL === '/qa-design/' && url?.startsWith('/images/editorial/')) return '/qa-design' + url;
  const api = (import.meta.env?.VITE_CUSTOM_BACKEND_URL || '').replace(/\/$/, '');
  return api && /^\/api\/v1\/uploads\/media\/[a-f0-9-]{36}$/.test(url || '') ? api + url : url;
}
