// Art direction follows the visitor task described in the brief.
export type DesignProfile = 'objects' | 'process' | 'scene' | 'interface' | 'editorial';
export type HeroLayout = 'split' | 'masthead' | 'image-first' | 'overlay';

// Explicit spatial requests take precedence. The result is stored on the editable
// section so merchants can change it independently of the business profile.
export function selectHeroLayout(profile: DesignProfile, brief: string): HeroLayout {
  if (/\b(?:image|photo|photography)[ -]first\b|الصورة أولاً|الصورة اولا/i.test(brief)) return 'image-first';
  if (/\b(?:full.width|wide|panoramic) (?:hero|banner|image)\b|صورة عريضة/i.test(brief)) return 'masthead';
  if (/\b(?:text overlay|text over (?:the )?(?:image|photo))\b|نص فوق الصورة/i.test(brief)) return 'overlay';
  return profile === 'process' || profile === 'editorial' ? 'masthead'
    : profile === 'objects' || profile === 'scene' ? 'image-first' : 'split';
}
export function designProfile(industry: unknown, brief: string): DesignProfile {
  if (industry === 'technology' && /software|dashboard|report|workflow|inventory|برمج|تقارير|مخزون/i.test(brief)) return 'interface';
  if (industry === 'restaurant' || /restaurant|café|cafe|breakfast|dining|hotel|مطعم|فطور|فندق/i.test(brief)) return 'scene';
  if (industry === 'beauty') return 'editorial';
  if (/repair|restor|resetting|re-setting|alteration|atelier|craft|ترميم|إصلاح|تعديل|إعادة تثبيت|اعادة تثبيت/i.test(brief)) return 'process';
  if (/consultation|appointment|استشارة/i.test(brief)) return 'process';
  if (/shop|collection|commission|jewelry|jewellery|catalog|products|outerwear|ready.to.wear|متجر|مجوهرات|مجموعة/i.test(brief) || industry === 'jewelry') return 'objects';
  return 'editorial';
}

export const CONTENT_ROLES = ['logo','hero','portfolio','product','software','other'] as const;
export type ContentRole = typeof CONTENT_ROLES[number];
export type MerchantAsset = { id: string; role: ContentRole; alt: string };
export type MerchantContent = { facts: string; assets: MerchantAsset[] };
export function parseMerchantContent(value: unknown): MerchantContent {
  if (value === undefined) return { facts: '', assets: [] };
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid merchant content.');
  const { facts = '', assets = [] } = value as Record<string, unknown>;
  if (typeof facts !== 'string' || facts.length > 1600 || !Array.isArray(assets) || assets.length > 8)
    throw new Error('Use up to 1,600 characters and eight images.');
  const seen = new Set<string>();
  const checked = assets.map((asset: any): MerchantAsset => {
    if (!asset || typeof asset.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(asset.id) ||
      !CONTENT_ROLES.includes(asset.role) || typeof asset.alt !== 'string' || !asset.alt.trim() || asset.alt.length > 200 || seen.has(asset.id))
      throw new Error('Each image needs a unique ID, role and description.');
    seen.add(asset.id);
    return { id: asset.id, role: asset.role, alt: asset.alt.trim() };
  });
  if (checked.filter(a => a.role === 'logo').length > 1 || checked.filter(a => a.role === 'hero').length > 1)
    throw new Error('Choose one logo and one hero image.');
  return { facts: facts.trim(), assets: checked };
}
export function applyMerchantAssets(model: Record<string, any>, assets: MerchantAsset[]) {
  const url = (asset: MerchantAsset) => '/api/v1/uploads/media/' + asset.id;
  const logo = assets.find(a => a.role === 'logo');
  const hero = assets.find(a => a.role === 'hero');
  if (logo) model.logo = url(logo);
  const pages = model.pages || [];
  if (hero && pages[0]) {
    const section = pages[0].sections.find((s: any) => s.type === 'hero');
    if (section) { section.image = url(hero); section.alt = hero.alt; delete section.media; delete section.images; }
  }
  const supporting = assets.filter(a => ['portfolio','product','software','other'].includes(a.role));
  if (supporting.length) {
    const ar = model.language === 'ar';
    const title = ar ? 'صور من أعمالنا' : 'Images from the business';
    const id = 'merchant-gallery-' + supporting[0].id;
    const gallery = { id, type: 'gallery', label: title, title, body: '', media: supporting.map(a => ({
      id: a.id, type: 'image', url: url(a), alt: a.alt, width: 100, unit: '%', fit: 'cover'
    })) };
    const work = pages.find((p: any) => p.id === 'portfolio');
    if (work) work.sections.splice(1, 0, gallery);
    else {
      const about = pages.find((p: any) => p.id === 'about');
      if (about) about.sections.splice(1, 0, gallery);
    }
  }
  model.sections = pages[0]?.sections || model.sections;
  return model;
}
