import { isPlanningCopy } from './copy-policy';
import { BadRequestException } from '@nestjs/common';
import { selectEditorialImage } from './builder-editorial';

type Check = { criterion: string; status: 'pass' | 'review' | 'corrected'; detail: string };
const planning = /^(?:the|this) (?:website|site|brief|prompt|description) (?:should|must|needs to|is intended to|only|does|supports|mentions|specifies|provides|includes|leads|helps)\b|^(?:يجب أن|ينبغي أن) (?:يعرض|يشرح|يوجه|يتضمن) الموقع/iu;
const normalized = (value: unknown) => String(value || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, ' ').trim();
const flattenSections = (sections: any[]): any[] => sections.flatMap(s =>
  [s, ...(Array.isArray(s.children) ? flattenSections(s.children) : [])]);
export const requestedFeature = (brief: string, pattern: RegExp) => {
  // Ignore an explicit exclusion immediately before the feature.
  const match = pattern.exec(brief);
  if (!match) return false;
  return !/(?:no|without|do not (?:include|add)|don't (?:include|add)|لا|بدون)\s+(?:\w+\s+){0,2}$/iu.test(brief.slice(Math.max(0, match.index - 35), match.index));
};

// A deterministic pre-preview review. Findings describe observable checks, never a visual score.
export function reviewGeneratedWebsite(model: Record<string, any>, context: {
  brief: string; industry: unknown; features?: Record<string, unknown>; preserveAssets?: boolean; facts?:string;
}) {
  const checks: Check[] = [], blockers: string[] = [];
  const pages: any[] = Array.isArray(model.pages) ? model.pages : [];
  const add = (criterion: string, status: Check['status'], detail: string) => checks.push({criterion,status,detail});
  if (!pages.length || !pages[0]?.sections?.some((s: any) => s.type === 'hero')) blockers.push('A home page with a hero is required.');
  const ids = new Set(pages.map(p => p.id));
  const titles = new Set<string>(), bodies = new Map<string,string>();
  let duplicate = 0, removed = 0, thin = 0, broken = 0;
  const structures = new Set<string>();
  for (const page of pages) {
    const sections: any[] = flattenSections(Array.isArray(page.sections) ? page.sections : []);
    const signature = sections.filter(s => s.type !== 'footer').map(s => s.type).join(',');
    if (signature) structures.add(signature);
    for (const section of sections) {
      for (const field of ['title','body']) {
        if (typeof section[field] !== 'string') continue;
        const claims = section[field].match(/(?:\$|£|€|AED\s*|USD\s*)\d+(?:[.,]\d+)?|\b\d+(?:\.\d+)?\s*(?:%|stars|years of experience|customers)\b/giu) || [];
        if (claims.some((claim: string) => !normalized(context.brief+' '+(context.facts||'')).includes(normalized(claim))))
          blockers.push('A numeric business claim was not supplied in the brief. Provide verified details or retry.');
        if ((planning.test(section[field].trim()) || isPlanningCopy(section[field]))) {
          if (field === 'body') { section[field] = ''; removed++; }
          else blockers.push('A page heading contains planning commentary.');
        }
      }
      if (section.type !== 'footer') {
        const body = normalized(section.body);
        if (body.length >= 35) {
          if (bodies.has(body) && bodies.get(body) !== page.id) duplicate++;
          else bodies.set(body,page.id);
        }
        if (section.targetPageId && !ids.has(section.targetPageId)) broken++;
      }
    }
    const heading = normalized(sections.find(s => s.type !== 'footer')?.title);
    if (heading && titles.has(heading)) duplicate++;
    if (heading) titles.add(heading);
    if (!sections.some(s => s.type !== 'footer' && (String(s.body || '').trim().length >= 25 || s.items?.length || s.dataSource))) thin++;
  }
  if (broken) blockers.push('A navigation action points to a missing page.');
  for (const page of pages) if (typeof page.description === 'string' && (planning.test(page.description.trim()) || isPlanningCopy(page.description))) {
    page.description = ''; removed++;
  }
  add('navigation',broken?'review':'pass',broken ? 'A page link is missing.' : 'All internal section targets exist.');
  add('content',removed?'corrected':duplicate||thin?'review':'pass',
    [removed ? 'Removed planning commentary from body copy.' : '',duplicate ? 'Some page headings or paragraphs repeat.' : '',thin ? 'Some pages need more specific content.' : ''].filter(Boolean).join(' ') || 'No repeated page copy or empty page bodies detected.');
  const hero=pages[0]?.sections?.find((s:any)=>s.type==='hero');
  const expected=selectEditorialImage(context.industry,context.brief,false,model.language==='ar');
  if (!context.preserveAssets && hero && expected && typeof hero.image==='string' && hero.image.startsWith('/images/editorial/') && hero.image !== expected.image) {
    hero.image=expected.image; hero.alt=expected.alt; delete hero.media; delete hero.images;
    add('image subject','corrected','Replaced mismatched editorial imagery with the selected subject illustration or photograph.');
  } else add('image subject',hero?.image?'pass':'review',hero?.image?'Image source retained. Merchant verification remains necessary.':'No hero image was identified.');
  add('page structure',structures.size >= 3?'pass':'review',
    structures.size >= 3?'Multiple section structures are present.':'Several pages share a structure. Review their composition.');
  const allTypes=new Set(pages.flatMap(p=>flattenSections(p.sections||[]).map((s:any)=>s.type)));
  const features = [
    {key:'commerce',pattern:/\b(?:online store|sell products|e-commerce|ecommerce|shopping cart)\b|متجر إلكتروني/iu,types:['collection','product']},
    {key:'booking',pattern:/\b(?:online booking|appointment booking|accept bookings)\b|حجز المواعيد/iu,types:['booking']},
    {key:'menu',pattern:/\b(?:browse (?:the )?menu|restaurant menu|food menu)\b|قائمة الطعام/iu,types:['menu']},
    {key:'portfolio',pattern:/\b(?:portfolio gallery|showcase portfolio)\b|معرض الأعمال/iu,types:['gallery']}
  ];
  for(const feature of features) if(requestedFeature(context.brief,feature.pattern) && !feature.types.some(t=>allTypes.has(t)))
    blockers.push('The requested '+feature.key+' feature is missing. Revise the brief or try again.');
  add('requested functionality',blockers.some(b=>b.includes('feature'))?'review':'pass','Checked explicit feature requests against editable section types.');
  add('prompt adherence','review','Confirm business facts, visual intent and relevance with the merchant. Automated checks cannot verify them.');
  if(blockers.length) throw new BadRequestException(blockers.join(' '));
  return {checks, limitations:'Deterministic checks do not certify originality, factual accuracy or visual quality.'};
}
