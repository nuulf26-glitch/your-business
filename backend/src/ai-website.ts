import { isPlanningCopy } from './copy-policy';
import { BadRequestException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { validateWebsite } from './website-policy';
import { validateLayoutSpec } from './layout-policy';

import { normalizeAiColor as safeColor } from './ai-color';
const siteFields = new Set(['brandName', 'tagline', 'description', 'primaryColor', 'backgroundColor', 'textColor', 'bodyFont', 'headingFont', 'buttonRadius']);
const sectionTypes = new Set(['hero', 'about', 'services', 'menu', 'booking', 'hours', 'plans', 'integrations', 'cta', 'gallery', 'collection', 'faq', 'reviews', 'contact', 'footer', 'heading', 'text', 'button', 'photo', 'divider', 'spacer']);

function generatedText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.slice(0, 2000);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) return value.map(item => generatedText(item)).filter(Boolean).join(' ').slice(0, 2000);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.text === 'string') return record.text.slice(0, 2000);
    const question = generatedText(record.question);
    const answer = generatedText(record.answer);
    if (question || answer) return [question, answer].filter(Boolean).join(' — ').slice(0, 2000);
  }
  return fallback;
}

function generatedCopy(value: unknown, fallback = ''): string {
  const text=generatedText(value).trim();
  if(/^\[[\s\S]*\]$/.test(text)||/^(?:add|insert|enter|replace|write)\b/i.test(text))return fallback;
  return text;
}

export function normalizeGeneratedWebsite(generated: Record<string, any>) {
  const model = { ...generated };
  for (const key of ['brandName', 'tagline', 'description', 'bodyFont', 'headingFont', 'buttonRadius']) {
    if (model[key] !== undefined) model[key] = generatedCopy(model[key], key==='brandName'?'Your business':'');
  }
  model.sections = model.sections.map((section: Record<string, any>) => {
    const clean = { ...section };
    if (clean.label !== undefined) clean.label = generatedCopy(clean.label, clean.type||'Section');
    if (clean.title !== undefined) clean.title = generatedCopy(clean.title, ({hero:model.brandName||'Welcome',about:'About the business',services:'Services',collection:'Our collection',gallery:'Selected work',faq:'Frequently asked questions',reviews:'Customer feedback',contact:'Get in touch',footer:model.brandName||'Get in touch'} as Record<string,string>)[clean.type]||'');
    if (clean.body !== undefined) clean.body = generatedCopy(clean.body, ({hero:'Discover what this business offers and how to get started.',about:'Learn more about the business, its approach, and the work it does.',services:'Explore the services and choose a next step that works for you.',collection:'Explore the products available in this collection.',gallery:'A visual look at the work and details that shape this business.',faq:'Find answers to common questions about this business.',reviews:'Customer feedback will appear here when it is available.',contact:'Get in touch to ask a question or learn more.',footer:'Get in touch to learn more.'} as Record<string,string>)[clean.type]||'');
    if (clean.buttonText !== undefined) clean.buttonText = generatedCopy(clean.buttonText, 'Get in touch');
    if (clean.eyebrow !== undefined) clean.eyebrow = generatedCopy(clean.eyebrow);
    if (clean.href !== undefined) clean.href = generatedCopy(clean.href);
    if (Array.isArray(clean.items) && clean.type === 'faq') {
      clean.items = clean.items.slice(0, 12).map((item: unknown) => {
        if (typeof item === 'string') return { question: generatedCopy(item), answer: '' };
        const record = item && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : {};
        return { question: generatedCopy(record.question, 'Question'), answer: generatedCopy(record.answer) };
      }).filter((item: any) => item.question);
    } else if (Array.isArray(clean.items) && clean.type === 'services') {
      clean.items = clean.items.slice(0, 12).map((item: unknown) => {
        if (typeof item === 'string') return generatedCopy(item);
        const record = item && typeof item === 'object' && !Array.isArray(item) ? item as Record<string, unknown> : {};
        return { name: generatedCopy(record.name ?? record.title ?? record.question), description: generatedCopy(record.description ?? record.answer) };
      }).filter((item: any) => typeof item === 'string' ? !!item : !!item.name);
    }
    return clean;
  });
  return model;
}
const sectionFields = new Set(['title', 'body', 'buttonText', 'eyebrow', 'href', 'variant', 'alt', 'limit', 'catalogView', 'categoryFilter', 'responsive', 'image', 'images', 'media', 'imagePlaceholderCount', 'layoutRatio', 'layoutSpec', 'layoutSpan', 'heroLayout']);
const styleFields = new Set(['fontFamily', 'fontSize', 'color', 'backgroundColor', 'textAlign', 'paddingY', 'letterSpacing', 'lineHeight', 'maxWidth', 'minHeight', 'hidden']);
const deleteIntent = /\b(delete|remove|take out|erase|get rid of)\b|احذف|حذف|ازل|أزل/i;
const sectionPosition = /\b(first|1st|second|2nd|third|3rd|fourth|4th|last)\s+(?:section|part)\b/i;

function deletionTargetIsClear(prompt: string, sections: any[]) {
  if (sectionPosition.test(prompt)) return true;
  const lowerPrompt = prompt.toLocaleLowerCase();
  const matches = sections.filter(section => [section.title, section.label, section.type]
    .some(value => typeof value === 'string' && value.length > 1 && lowerPrompt.includes(value.toLocaleLowerCase())));
  return matches.length === 1;
}

function editableSiblings(sections: any[], id: string): any[] | null {
  if (!Array.isArray(sections)) return null;
  if (sections.some(section => section.id === id)) return sections;
  for (const section of sections) {
    if (section.locked || !Array.isArray(section.children)) continue;
    const found = editableSiblings(section.children, id);
    if (found) return found;
  }
  return null;
}

function safeImage(value: unknown) {
  if (['/images/editorial/raincoat-illustration.svg', '/images/editorial/silver-earrings.svg', '/images/editorial/approval-flow.svg', '/images/editorial/reporting-flow.svg', '/images/editorial/workflow-workspace.svg', '/images/editorial/reporting-workspace.svg'].includes(String(value)) || (typeof value === 'string' && /^\/images\/editorial\/(?:pearl-necklace|silver-bracelet|mezze|vegetable-salad|analytics-screen|color-palette|sewing|warehouse)\.jpg$/.test(value))) return true;
  return typeof value === 'string' && value.length <= 2000 && /^(https:\/\/|\/api\/v1\/uploads\/(?:media\/)?[a-zA-Z0-9_/-]+$|\/images\/cyb-builder-(?:pilates|architecture|eveningwear|bakery|city|desert|breathwork|gold-craft|gemstone|wardrobe|italian-table|cafe-table|bridal-beauty|skin-ritual|cloud-system|workflow-system|(beauty|restaurant|fashion|jewelry|home|fitness|education|technology|realestate|wellness|travel|creative|retail|professional|other)(?:-line)?)\.svg$)/i.test(value);
}

function validateStyleFields(style: Record<string, unknown>) {
  if (Object.keys(style).some(key => !styleFields.has(key))) throw new BadRequestException('AI returned unsupported style settings. Please try again.');
  for (const [key, value] of Object.entries(style)) {
    if (['color', 'backgroundColor'].includes(key) && (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))) throw new BadRequestException('AI returned an invalid colour. Please try again.');
    if (['fontSize', 'paddingY', 'maxWidth', 'minHeight', 'letterSpacing', 'lineHeight'].includes(key) && (typeof value !== 'number' || !Number.isFinite(value))) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'fontSize' && (Number(value) < 8 || Number(value) > 180)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'paddingY' && (Number(value) < 0 || Number(value) > 400)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'maxWidth' && (Number(value) < 160 || Number(value) > 2400)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'minHeight' && (Number(value) < 100 || Number(value) > 2400)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'letterSpacing' && (Number(value) < -0.2 || Number(value) > 1)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'lineHeight' && (Number(value) < 0.8 || Number(value) > 2.5)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'textAlign' && !['left', 'center', 'right', 'justify'].includes(String(value))) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'hidden' && typeof value !== 'boolean') throw new BadRequestException('AI returned invalid layout settings. Please try again.');
    if (key === 'fontFamily' && (typeof value !== 'string' || value.length > 80)) throw new BadRequestException('AI returned invalid layout settings. Please try again.');
  }
}

export function applyAiWebsiteOperations(input: Record<string, any>, raw: unknown, prompt: string) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BadRequestException('AI returned an invalid edit. Please try again.');
  const operations = (raw as any).operations;
  if (!Array.isArray(operations) || operations.length > 30) throw new BadRequestException('AI returned an incomplete edit. Please try again.');
  const model = JSON.parse(JSON.stringify(input));
  const pages: any[] = Array.isArray(model.pages) && model.pages.length
    ? model.pages
    : [{ id: 'home', slug: '', title: 'Home', sections: Array.isArray(model.sections) ? model.sections : [] }];
  const touched = new Set<string>();
  const snapshot = () => JSON.stringify([pages, [...siteFields].map(key => model[key]), model.navigation]);
  const before = snapshot();
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // A page's business purpose may have a common name different from its
  // merchant-facing title (for example, Pricing and Plans). Resolve aliases
  // only when they identify one existing page.
  const aliases: Record<string, string[]> = {
      plans: ['pricing', 'pricing plans', 'subscription plans'],
      menu: ['food menu'],
      booking: ['reservations', 'appointments'],
      collection: ['catalog', 'catalogue', 'products'],
  };
  const normalizeName=(value:unknown)=>String(value||'').trim().toLocaleLowerCase().replace(/-/g,' ');
  // A homepage can preview a catalog or plans. It must not compete with the
  // dedicated destination when resolving a named page in an edit request.
  const aliasOwners=new Map<string,string>();
  for(const [type,names] of Object.entries(aliases)){
    const candidates=pages.filter(p=>(p.sections||[]).some((s:any)=>s.type===type));
    const titled=pages.filter(p=>[p.title,p.slug].some(v=>
      [type,...names].includes(normalizeName(v))));
    const secondary=candidates.filter(p=>p.id!==pages[0]?.id);
    const owner=titled.length===1?titled[0]:secondary.length===1?secondary[0]:candidates.length===1?candidates[0]:null;
    if(owner)aliasOwners.set(type,owner.id);
  }
  const pageNames = (page: any): string[] => {
    const names = [page.title, page.slug].filter((value): value is string => typeof value === 'string');
    // The first page is the homepage even when its brand-facing title is not Home.
    if(page.id===pages[0]?.id)names.push('home','homepage','home page','الرئيسية','الصفحة الرئيسية');
    if (names.some(name => /^(?:plans|pricing|pricing plans|subscription plans)$/i.test(name)))
      names.push(...aliases.plans);
    for (const [type,owner] of aliasOwners)
      if(owner===page.id)names.push(...aliases[type]);
    return [...new Set(names.map(name => name.trim().toLocaleLowerCase().replace(/-/g, ' ')).filter(Boolean))];
  };
  const namedPages = pages.filter(page => {
    return pageNames(page).some(value => {
      const title = String(value || '').trim().replace(/-/g, ' ');
      if (title.length < 2) return false;
      const name = escape(title);
      return new RegExp('(?:\\b(?:on|in|from|to) (?:the )?' + name + '(?: page| section| form|[ ,.?!]|$)|' + name + ' page\\b|(?:في|صفحة|بصفحة)\\s+' + name + ')', 'iu').test(prompt);
    });
  });
  const namedPage = namedPages.length === 1 ? namedPages[0] : null;
  const requestedPage = prompt.match(/\b(?:on|in|from|to)\s+(?:the\s+)?([\p{L}\p{N}][\p{L}\p{N} -]{0,60}?)\s+page\b/iu)?.[1]?.trim();
  if (requestedPage && pages.filter(page => pageNames(page).includes(requestedPage.toLocaleLowerCase().replace(/-/g, ' '))).length !== 1)
    throw new BadRequestException('The requested page was not found. Your website was not changed.');
  const namedSections = pages.filter(page => !namedPage || page.id === namedPage.id).flatMap(page => {
    const found: {pageId:string; id:string}[] = [];
    const visit = (sections: any[]) => { for (const section of sections || []) {
      const title = String(section.title || '').trim();
      if (title.length >= 4 && new RegExp('(?:section (?:titled |called )?["“]' + escape(title) + '["”]|["“]' + escape(title) + '["”] section)', 'iu').test(prompt))
        found.push({pageId:page.id,id:section.id});
      if (Array.isArray(section.children)) visit(section.children);
    }};
    visit(page.sections); return found;
  });
  const namedSection = namedSections.length === 1 ? namedSections[0] : null;

  // Older model responses sometimes omit pageId. Resolve only an unambiguous
  // existing section, including nested grids, before enforcing named targets.
  for (const operation of operations) {
    if(operation && !operation.pageId && typeof operation.sectionId==='string' &&
      ['update_section','move_section','delete_section'].includes(operation.type)){
      const matches=pages.filter(page=>!!editableSiblings(page.sections,operation.sectionId));
      if(matches.length===1)operation.pageId=matches[0].id;
    }
    if (namedSection && ['update_section','move_section','delete_section'].includes(operation?.type) &&
        (operation.pageId !== namedSection.pageId || operation.sectionId !== namedSection.id))
      throw new BadRequestException('AI targeted a different section than the one requested. Your website was not changed.');
    if (namedPage && ['site_style','site_design'].includes(operation?.type) &&
        !/\b(?:whole|entire|all pages|sitewide|site-wide)\b|الموقع بالكامل/i.test(prompt))
      throw new BadRequestException('This request names a page. Ask for a change to that page or explicitly request a site-wide change.');
    if (namedPage && ['update_section','move_section','delete_section','add_section','update_page'].includes(operation?.type) &&
        operation.pageId !== namedPage.id)
      throw new BadRequestException('AI targeted a different page than the one requested. Your website was not changed.');
    if (!operation || typeof operation !== 'object' || Array.isArray(operation)) throw new BadRequestException('AI returned an invalid edit. Please try again.');
    if (operation.type === 'site_style') {
      const fields = operation.fields;
      if (!fields || typeof fields !== 'object' || Array.isArray(fields) || Object.keys(fields).some(key => !siteFields.has(key))) throw new BadRequestException('AI returned an unsupported site setting. Please try again.');
      for (const [key, rawValue] of Object.entries(fields)) {
        const value = key.toLowerCase().includes('color') ? safeColor(rawValue) : rawValue;
        if (key.toLowerCase().includes('color') && (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))) throw new BadRequestException('AI returned an invalid colour. Please try again.');
        if (typeof value !== 'string' || value.length > 200) throw new BadRequestException('AI returned an invalid site setting. Please try again.');
        model[key] = value;
        touched.add(key.replace(/([A-Z])/g, ' $1').toLowerCase());
      }
      continue;
    }
    if (operation.type === 'site_design') {
      if (!/\b(redesign|layout|design|mobile|responsive|spacing)\b|تصميم|تجاوب|الجوال|الهاتف/i.test(prompt))
        throw new BadRequestException('Please request a design or responsive layout change explicitly.');
      const fields = operation.fields;
      if (!fields || typeof fields !== 'object' || Array.isArray(fields) ||
          Object.keys(fields).some(key => !['heroVariant','sectionVariant','density','responsive'].includes(key)) ||
          (fields.heroVariant !== undefined && !['split','editorial','framed','stacked','offset'].includes(fields.heroVariant)) ||
          (fields.sectionVariant !== undefined && !['standard','centered','offset','columns'].includes(fields.sectionVariant)) ||
          (fields.density !== undefined && !['compact','comfortable','airy'].includes(fields.density)) ||
          (fields.responsive !== undefined && typeof fields.responsive !== 'boolean'))
        throw new BadRequestException('AI returned unsupported design settings.');
      const visit = (sections: any[]) => {
        for (const section of sections || []) {
          if (section.locked) continue;
          if (section.type === 'hero' && fields.heroVariant) section.variant = fields.heroVariant;
          else if (fields.sectionVariant && !['group','container','columns'].includes(section.type)) section.variant = fields.sectionVariant;
          if (fields.density) section.style = { ...section.style, paddingY: ({compact:48,comfortable:72,airy:96} as Record<string,number>)[fields.density] };
          if (fields.responsive) section.responsive = { ...section.responsive,
            phone: { ...section.responsive?.phone, fontSize: section.type === 'hero' ? 34 : 24, paddingY: 32 } };
          if (Array.isArray(section.children)) visit(section.children);
        }
      };
      pages.forEach(page => visit(page.sections));
      touched.add('updated website layout');
      continue;
    }
    if (operation.type === 'delete_page') {
      const target = pages.find(page => page.id === operation.pageId);
      if (!target || target === pages[0] || pages.length <= 1 || !deleteIntent.test(prompt) ||
          !String(prompt).toLocaleLowerCase().includes(String(target.title).toLocaleLowerCase()))
        throw new BadRequestException('Specify the title of the page to remove. The home page cannot be removed.');
      pages.splice(pages.indexOf(target), 1);
      if (Array.isArray(model.navigation)) model.navigation = model.navigation.filter((item: any) => item.type !== 'page' || item.pageId !== target.id);
      const unlink = (sections: any[]) => { for (const section of sections || []) {
        if (section.targetPageId === target.id) { delete section.targetPageId; delete section.buttonText; }
        if (Array.isArray(section.children)) unlink(section.children);
      } };
      pages.forEach(page => unlink(page.sections));
      touched.add('removed ' + target.title);
      continue;
    }
    if (operation.type === 'set_navigation') {
      if (!/\b(navigation|menu|nav)\b|القائمة|التنقل/i.test(prompt) || !Array.isArray(operation.pageIds) ||
          operation.pageIds.length !== pages.length || new Set(operation.pageIds).size !== pages.length ||
          operation.pageIds.some((id: unknown) => !pages.some(page => page.id === id)))
        throw new BadRequestException('AI returned an invalid navigation order.');
      const previous = Array.isArray(model.navigation) ? model.navigation : [];
      const links = operation.pageIds.map((id: string) => previous.find((item: any) => item.type === 'page' && item.pageId === id)
        || { id: 'nav-' + randomBytes(8).toString('hex'), type: 'page', pageId: id });
      model.navigation = [...links, ...previous.filter((item: any) => item.type === 'external')];
      touched.add('updated navigation');
      continue;
    }
    if (operation.type === 'add_page') {
      if (!/\b(add|create|new|make)\b[\s\S]{0,60}\bpage\b|(?:اضف|أضف|انشئ|أنشئ|صفحة جديدة)/i.test(prompt))
        throw new BadRequestException('Please ask explicitly to create a page.');
      const title = generatedCopy(operation.title).slice(0, 80);
      if (!title || !Array.isArray(operation.sections) || !operation.sections.length || operation.sections.length > 12)
        throw new BadRequestException('AI returned an incomplete page.');
      const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page';
      let slug = base, suffix = 2;
      while (pages.some(existing => existing.slug === slug)) slug = base + '-' + suffix++;
      const sections = operation.sections.map((item: any) => {
        if (!item || !sectionTypes.has(item.type)) throw new BadRequestException('AI returned an unsupported section.');
        const section: any = {
          id: 'ai-' + randomBytes(10).toString('hex'), type: item.type, label: item.type,
          title: generatedCopy(item.title).slice(0, 240), body: generatedCopy(item.body),
          style: { fontFamily: model.headingFont || 'Georgia', fontSize: item.type === 'hero' ? 56 : 32, color: model.textColor || '#222222' }
        };
        if (['menu','services','gallery','plans','integrations'].includes(item.type)) section.dataSource = 'catalog';
        if (item.type === 'faq' && Array.isArray(item.items)) section.items = item.items.slice(0, 8).map((entry: any) => ({
          question: generatedCopy(entry?.question).slice(0, 200), answer: generatedCopy(entry?.answer)
        })).filter((entry: any) => entry.question && entry.answer);
        return section;
      });
      const pageId = 'page-' + randomBytes(10).toString('hex');
      validateWebsite({ brandName: model.brandName || 'Your business', pages: [{ id: 'home', slug: '', title, sections }] }, true);
      pages.push({ id: pageId, title, slug, sections, seoTitle: (title + ' | ' + (model.brandName || '')).slice(0, 65), description: String(sections[0].body || '').slice(0, 155) });
      if (Array.isArray(model.navigation)) model.navigation.push({ id: 'nav-' + randomBytes(8).toString('hex'), type: 'page', pageId, label: title });
      touched.add('added ' + title);
      continue;
    }
    if (operation.type === 'update_page') {
      const target = pages.find(existing => existing.id === operation.pageId);
      const fields = operation.fields;
      if (!target || !fields || typeof fields !== 'object' || Array.isArray(fields) ||
          Object.keys(fields).some(key => !['title','seoTitle','description'].includes(key)))
        throw new BadRequestException('AI referenced an invalid page edit.');
      for (const [key, value] of Object.entries(fields)) {
        const max = key === 'description' ? 160 : key === 'seoTitle' ? 65 : 80;
        if (typeof value !== 'string' || !value.trim() || value.length > max)
          throw new BadRequestException('AI returned invalid page metadata.');
        target[key] = value;
      }
      touched.add('updated ' + target.title);
      continue;
    }
    const page = operation.pageId ? pages.find(item => item.id === operation.pageId) : (pages.length === 1 ? pages[0] : null);
    if (operation.type === 'add_section') {
      if (!page || !sectionTypes.has(operation.section?.type)) throw new BadRequestException('AI tried to add an unsupported section. Please try again.');
      const section = operation.section;
      const clean:Record<string,any> = { id: `ai-${randomBytes(8).toString('hex')}`, type: section.type, label: typeof section.label === 'string' ? section.label.slice(0, 80) : section.type, title: typeof section.title === 'string' ? section.title.slice(0, 240) : '', body: typeof section.body === 'string' ? section.body.slice(0, 2000) : '', style: { fontFamily: 'Arial', fontSize: 28, color: model.textColor || '#171513' } };
      for (const key of ['buttonText', 'eyebrow', 'href', 'variant']) {
        if (section[key] === undefined) continue;
        if (typeof section[key] !== 'string' || section[key].length > 500) throw new BadRequestException('AI returned invalid section content.');
        if (key === 'href' && !/^(https:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(section[key])) throw new BadRequestException('AI returned an unsafe link.');
        clean[key] = section[key];
      }
      // The model sometimes represents gallery placeholders as `items`, even though
      // the editor's gallery renderer consumes image fields. Keep those requests
      // editable and visible instead of rejecting the whole edit.
      if (section.type === 'gallery' && Array.isArray(section.items)) {
        clean.imagePlaceholderCount = Math.max(1, Math.min(8, section.items.length || 3));
      }
      if (section.type === 'gallery' && Number.isInteger(section.imagePlaceholderCount)) {
        clean.imagePlaceholderCount = Math.max(1, Math.min(8, section.imagePlaceholderCount));
      }
      if (section.type === 'gallery' && Array.isArray(section.images)) {
        clean.images = section.images.filter((value: unknown) => safeImage(value)).slice(0, 8);
      }
      if (section.type === 'collection' && section.limit !== undefined) {
        if (!Number.isInteger(section.limit) || section.limit < 1 || section.limit > 24) throw new BadRequestException('AI returned an invalid product collection size. Please try again.');
        clean.limit = section.limit;
      }
      if (['menu','services','plans','integrations'].includes(section.type)) clean.dataSource = 'catalog';
      if (section.type === 'reviews') clean.items = [{ name: 'Customer name', quote: 'Add a real customer review here.' }];
      else if (section.items !== undefined) {
        if (!Array.isArray(section.items) || section.items.length > 12) throw new BadRequestException('AI returned invalid section content. Please try again.');
        if (section.type === 'gallery') clean.imagePlaceholderCount = Math.max(1, Math.min(8, section.items.length || 3));
        else if (['faq','services'].includes(section.type)) clean.items = section.items;
        else throw new BadRequestException('AI returned invalid section content. Please try again.');
      }
      const siblings = operation.afterSectionId ? editableSiblings(page.sections, operation.afterSectionId) : page.sections;
      if (!siblings) throw new BadRequestException('AI referenced a missing section. Please try again.');
      const after = operation.afterSectionId ? siblings.findIndex((item: any) => item.id === operation.afterSectionId) : siblings.length - 1;
      siblings.splice(after + 1, 0, clean);
      touched.add(`added ${clean.label}`);
      continue;
    }
    const siblings = page ? editableSiblings(page.sections, operation.sectionId) : null;
    if (operation.type === 'delete_section') {
      if (!deleteIntent.test(prompt)) throw new BadRequestException('AI tried to remove content you did not ask to remove. Please try again.');
      if (!page || !siblings) throw new BadRequestException('AI referenced a missing page. Please try again.');
      if (!deletionTargetIsClear(prompt, siblings)) throw new BadRequestException('Please specify the section by its title or position. Your website was not changed.');
      const index = siblings.findIndex((item: any) => item.id === operation.sectionId);
      if (index < 0 || siblings[index].locked || siblings.length <= 1) throw new BadRequestException('AI could not safely remove that section. Please try again.');
      siblings.splice(index, 1);
      touched.add('removed a section');
      continue;
    }
    if (!page || !siblings) throw new BadRequestException('AI could not identify the page to edit. Please try again.');
    const index = siblings.findIndex((item: any) => item.id === operation.sectionId);
    if (operation.type === 'update_section') {
      if (index < 0 || siblings[index].locked || !operation.fields || typeof operation.fields !== 'object' || Array.isArray(operation.fields)) throw new BadRequestException('AI referenced a missing section. Please try again.');
      const fields = operation.fields;
      if (Object.keys(fields).some(key => !sectionFields.has(key) && key !== 'style' && key !== 'items')) throw new BadRequestException('AI returned an unsupported section edit. Please try again.');
      if((fields.catalogView!==undefined||fields.categoryFilter!==undefined)&&siblings[index].type!=='collection')throw new BadRequestException('Catalog filters require a product collection.');
      if(fields.catalogView!==undefined&&!['all','featured','new','sale'].includes(fields.catalogView))throw new BadRequestException('Invalid catalog view.');
      if(fields.categoryFilter!==undefined&&(typeof fields.categoryFilter!=='string'||fields.categoryFilter.length>100))throw new BadRequestException('Invalid catalog category.');
      if (fields.style !== undefined && (!fields.style || typeof fields.style !== 'object' || Array.isArray(fields.style) || Object.keys(fields.style).some(key => !styleFields.has(key)))) throw new BadRequestException('AI returned unsupported style settings. Please try again.');
      for (const [key, value] of Object.entries(fields)) {
        if (['style', 'responsive', 'limit', 'media', 'images', 'imagePlaceholderCount', 'items', 'layoutSpec', 'layoutSpan'].includes(key)) continue;
        if (key === 'image' && typeof value === 'string' && value.length <= 2000) continue;
        if ((key === 'title' || key === 'body') && typeof value === 'string' && isPlanningCopy(value))
          throw new BadRequestException('AI returned instructions instead of website copy. Please try a more specific edit.');
        if (typeof value !== 'string' || value.length > (key === 'body' ? 2000 : 500)) throw new BadRequestException('AI returned invalid section content. Please try again.');
      }
      if (fields.image !== undefined && fields.image && !safeImage(fields.image)) throw new BadRequestException('AI returned an unsafe image.');
      if (fields.imagePlaceholderCount !== undefined && (!Number.isInteger(fields.imagePlaceholderCount) || fields.imagePlaceholderCount < 0 || fields.imagePlaceholderCount > 8)) throw new BadRequestException('AI returned invalid section content. Please try again.');
      if (fields.images !== undefined && (!Array.isArray(fields.images) || fields.images.length > 8 || fields.images.some((value: unknown) => !safeImage(value)))) throw new BadRequestException('AI returned invalid section content. Please try again.');
      if (fields.media !== undefined && (!Array.isArray(fields.media) || fields.media.length > 12 || fields.media.some((item: any) => !item || typeof item !== 'object' || !['image','video'].includes(item.type) || !safeImage(item.url)))) throw new BadRequestException('AI returned invalid section content. Please try again.');
      if (fields.items !== undefined) {
        const target = siblings[index];
        if (!['faq','services'].includes(target.type) || target.dataSource === 'catalog' || !Array.isArray(fields.items) || fields.items.length > 12)
          throw new BadRequestException('AI returned unsupported item changes.');
        fields.items = fields.items.map((item: any) => target.type === 'faq'
          ? { question: generatedCopy(item?.question).slice(0, 200), answer: generatedCopy(item?.answer) }
          : { name: generatedCopy(item?.name ?? item?.title).slice(0, 200), description: generatedCopy(item?.description) });
        if (fields.items.some((item: any) => target.type === 'faq' ? !item.question || !item.answer : !item.name))
          throw new BadRequestException('AI returned incomplete section items.');
      }
      const normalizeStyle = (style: Record<string, unknown>) => {
        const next = { ...style };
        for (const key of ['color', 'backgroundColor']) if (key in next) next[key] = safeColor(next[key]);
        return next;
      };
      if (fields.style && typeof fields.style === 'object') fields.style = normalizeStyle(fields.style);
      if (fields.responsive && typeof fields.responsive === 'object')
        fields.responsive = Object.fromEntries(Object.entries(fields.responsive).map(([device, style]) =>
          [device, style && typeof style === 'object' && !Array.isArray(style) ? normalizeStyle(style as Record<string, unknown>) : style]));
      // Models sometimes express full phone width as 100 (percent). The
      // editor stores pixel widths. A generous pixel cap preserves fluid width
      // on phones while keeping the same validation for other values.
      if (fields.responsive?.phone?.maxWidth === 100)
        fields.responsive.phone.maxWidth = 2400;
      if (fields.style !== undefined) validateStyleFields(fields.style);
      if (fields.layoutSpec !== undefined || fields.layoutSpan !== undefined) validateLayoutSpec({...siblings[index],...fields});
      if (fields.layoutRatio !== undefined && (siblings[index].type !== 'columns' ||
          Number(siblings[index].columnCount || 2) !== 2 || !['equal','lead'].includes(String(fields.layoutRatio))))
        throw new BadRequestException('Column proportions can only be changed on a two column layout.');
      if (fields.limit !== undefined && (siblings[index].type !== 'collection' || !Number.isInteger(fields.limit) || fields.limit < 1 || fields.limit > 24)) throw new BadRequestException('AI returned an invalid product collection size. Please try again.');
      if (fields.responsive !== undefined) {
        if (!fields.responsive || typeof fields.responsive !== 'object' || Array.isArray(fields.responsive) || Object.keys(fields.responsive).some(device => !['laptop', 'ipad', 'phone'].includes(device))) throw new BadRequestException('AI returned invalid responsive settings. Please try again.');
        for (const style of Object.values(fields.responsive)) {
          if (!style || typeof style !== 'object' || Array.isArray(style)) throw new BadRequestException('AI returned invalid responsive settings. Please try again.');
          validateStyleFields(style as Record<string, unknown>);
        }
      }
      // A model may return an existing page ID in href. Resolve it as an
      // internal page link rather than treating it as a URL.
      const internal = typeof fields.href === 'string'
        ? pages.filter(p => p.id === fields.href || (p.slug && p.slug === fields.href)) : [];
      if (internal.length === 1) delete fields.href;
      if (fields.href !== undefined && !/^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(String(fields.href))) throw new BadRequestException('AI returned an unsafe link. Please try again.');
      siblings[index] = { ...siblings[index], ...fields, ...(internal.length === 1 ? { targetPageId: internal[0].id, href: undefined } : fields.href !== undefined ? { targetPageId: undefined } : {}), ...(fields.style ? { style: { ...siblings[index].style, ...fields.style } } : {}), ...(fields.responsive ? { responsive: { ...siblings[index].responsive, ...Object.fromEntries(Object.entries(fields.responsive).map(([device, style]) => [device, { ...siblings[index].responsive?.[device], ...(style as object) }])) } } : {}) };
      touched.add(`updated ${siblings[index].label || siblings[index].type}`);
      continue;
    }
    if (operation.type === 'move_section') {
      const target = siblings.findIndex((item: any) => item.id === operation.beforeSectionId);
      if (index < 0 || target < 0 || index === target || siblings[index].locked) throw new BadRequestException('AI could not safely reorder those sections. Please try again.');
      if (index + 1 === target) throw new BadRequestException('That section is already in the requested position. Your website was not changed.');
      const [section] = siblings.splice(index, 1);
      siblings.splice(siblings.findIndex((item: any) => item.id === operation.beforeSectionId), 0, section);
      touched.add('reordered sections');
      continue;
    }
    throw new BadRequestException('AI returned an unsupported edit. Please try again.');
  }

  if (!operations.length) {
    if (deleteIntent.test(prompt)) throw new BadRequestException('Please specify the section by its title or position. Your website was not changed.');
    throw new BadRequestException('AI could not find a safe change to make. Try a more specific instruction.');
  }
  const checkLayout = (sections: any[]) => { for (const section of sections) { validateLayoutSpec(section); if (Array.isArray(section.children)) checkLayout(section.children); } };
  for (const page of pages) checkLayout(page.sections);
  model.pages = pages;
  model.sections = pages[0]?.sections || [];
  if (snapshot() === before) throw new BadRequestException('The requested edit made no changes. Your website was not changed. Specify the page and element to edit.');
  return { model: validateWebsite(model, false), changesSummary: [...touched].join(', ') };
}
