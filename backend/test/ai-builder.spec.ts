import { selectEditorialImage } from '../src/builder-editorial';
import { buildAiWebsite } from '../src/ai-website-builder';
import { applyAiWebsiteOperations } from '../src/ai-website';
import { validateWebsite } from '../src/website-policy';

const plan = (industry: string, features: Record<string, boolean> = {}) => ({
  industry, features, palette: { primaryColor: '#514638', backgroundColor: '#f7f4ee', textColor: '#222222', headingFont: 'Georgia', bodyFont: 'Arial' },
  pages: {
    home: { heading: 'Explore our business', intro: 'Learn what we offer.' },
    about: { heading: 'Our approach', intro: 'Get to know us.' },
    offering: { heading: 'Our offerings', intro: 'Explore the catalogue.' },
    contact: { heading: 'Get in touch', intro: 'Send us a message.' },
    booking: { heading: 'Book a time', intro: 'Check available times.' }
  }
});

describe('multi-page AI builder', () => {
  it('keeps contact last and avoids promising an unconfigured booking form', () => {
    const input = plan('restaurant', { booking: true, menu: true });
    Object.assign(input.pages.home, { blocks: ['contact', 'about', 'contact'] });
    input.pages.booking = { heading: 'Reserve instantly', intro: 'Use our online booking form.' };
    const { model } = buildAiWebsite(input, 'Restaurant reservations');
    expect(model.pages[0].sections.at(-2)).toMatchObject({type:'cta',targetPageId:'contact'});
    expect(JSON.stringify(model.pages)).not.toMatch(/Reserve instantly|online booking form/);
    expect(model.pages.find((page: any) => page.id === 'booking').sections[1].targetPageId).toBe('contact');
  });

  it.each([
    ['beauty', { commerce: true }, 'collection'],
    ['restaurant', { menu: true, booking: true }, 'menu'],
    ['fashion', { commerce: true }, 'collection'],
    ['jewelry', { commerce: true }, 'collection'],
    ['home', { commerce: true }, 'collection'],
    ['fitness', { booking: true }, 'services'],
    ['education', {}, 'services'],
    ['technology', {}, 'services'],
    ['realestate', {}, 'services'],
    ['wellness', { booking: true }, 'services'],
    ['travel', { booking: true }, 'services'],
    ['creative', { portfolio: true }, 'gallery'],
    ['retail', { commerce: true }, 'collection'],
    ['professional', {}, 'services'],
    ['other', {}, 'services']
  ])('compiles %s to valid connected CYB pages', (industry, features, type) => {
    const { model, review } = buildAiWebsite(plan(industry as string, features as Record<string, boolean>), 'Synthetic business');
    expect(validateWebsite(model, true)).toEqual(model);
    expect(model.pages.length).toBeGreaterThanOrEqual(4);
    expect(model.pages[0].sections[0].targetPageId).toBe('offering');
    if (['beauty','restaurant','fashion','jewelry','technology'].includes(String(industry))) {
      expect(model.pages[0].sections[0].image).toMatch(/^\/images\/editorial\/[a-z-]+\.jpg$/);
      expect(model.designSystem).toBe('editorial-v1');
    } else {
      expect(model.pages[0].sections[0].image).toMatch(new RegExp('^/images/cyb-builder-' + industry + '(?:-line)?\\.svg$'));
    }
    expect(model.pages.find((page: any) => page.id === 'offering').sections[0].type).toBe(type);
    expect(model.pages.some((page: any) => page.id === 'booking')).toBe(Boolean((features as any).booking));
    expect(model.pages.every((page: any) => page.seoTitle && page.description)).toBe(true);
    expect(review.length).toBeGreaterThan(0);
    expect(JSON.stringify(model)).not.toContain('paymentCredentials');
  });

  it('uses a reviewable name and accessible colors when details are absent', () => {
    const input = plan('unknown');
    input.palette.textColor = '#f7f4ee';
    const result = buildAiWebsite(input);
    expect(result.model.brandName).toBe('Your business');
    expect(result.model.textColor).not.toBe(input.palette.backgroundColor);
    expect(result.review).toContain('Confirm your business name.');
  });

  it('rejects incomplete plans and unsafe page links', () => {
    expect(() => buildAiWebsite({ pages: {} })).toThrow();
    const { model } = buildAiWebsite(plan('beauty'));
    model.pages[0].sections[0].targetPageId = 'missing';
    expect(() => validateWebsite(model, true)).toThrow('missing page');
  });

  it('adds and edits pages without changing unrelated content', () => {
    const { model } = buildAiWebsite(plan('education'), 'Synthetic');
    const result = applyAiWebsiteOperations(model, { operations: [
      { type: 'add_page', title: 'Resources', sections: [{ type: 'text', body: 'Explore our resources.' }] },
      { type: 'update_page', pageId: 'about', fields: { seoTitle: 'About Synthetic' } }
    ] }, 'Add a Resources page and update the About SEO title');
    expect(result.model.pages.some((page: any) => page.slug === 'resources')).toBe(true);
    expect(result.model.pages.find((page: any) => page.id === 'about').seoTitle).toBe('About Synthetic');
    expect(model.pages.some((page: any) => page.slug === 'resources')).toBe(false);
    expect(() => applyAiWebsiteOperations(model, { operations: [
      { type: 'add_page', title: 'Unexpected', sections: [{ type: 'text', body: 'Text' }] }
    ] }, 'Make the site more elegant')).toThrow();
  });
});

describe('safe conversational design changes', () => {
  const original = () => buildAiWebsite(plan('fashion', { commerce: true }), 'Synthetic Atelier').model;
  it('accepts a full-width phone layout expressed as 100 percent', () => {
    const model = original();
    const section = model.pages[0].sections[0];
    const result = applyAiWebsiteOperations(model, { operations: [{
      type: 'update_section', pageId: model.pages[0].id, sectionId: section.id,
      fields: { responsive: { phone: { maxWidth: 100, fontSize: 22, lineHeight: 1.5 } } }
    }] }, 'Adjust the phone layout');
    expect(result.model.pages[0].sections[0].responsive.phone.maxWidth).toBe(2400);
    expect(() => applyAiWebsiteOperations(model, { operations: [{
      type: 'update_section', pageId: model.pages[0].id, sectionId: section.id,
      fields: { responsive: { phone: { maxWidth: -10 } } }
    }] }, 'Adjust the phone layout')).toThrow();
  });
  it('rejects edits to a missing named page rather than changing another page', () => {
    const model = original();
    expect(() => applyAiWebsiteOperations(model, { operations: [
      { type: 'update_section', pageId: model.pages[0].id, sectionId: model.pages[0].sections[0].id, fields: { title: 'Changed' } }
    ] }, 'On the workflow page, clarify the review heading')).toThrow('requested page was not found');
  });
  it('changes layouts across pages while preserving copy and locked sections', () => {
    const model = original();
    model.pages[0].sections[1].locked = true;
    const result = applyAiWebsiteOperations(model, { operations: [
      { type: 'site_design', fields: { heroVariant: 'framed', sectionVariant: 'centered', density: 'airy', responsive: true } }
    ] }, 'Redesign the whole site for mobile');
    expect(result.model.pages[0].sections[0].variant).toBe('framed');
    expect(result.model.pages[0].sections[0].title).toBe(model.pages[0].sections[0].title);
    expect(result.model.pages[0].sections[1]).toEqual(model.pages[0].sections[1]);
    expect(model.pages[0].sections[0].variant).not.toBe('framed');
    expect(() => applyAiWebsiteOperations(model, { operations: [{ type: 'site_design', fields: { heroVariant: 'script' } }] }, 'Redesign')).toThrow();
  });
  it('requires explicit page removal and clears dangling links', () => {
    const model = original();
    expect(() => applyAiWebsiteOperations(model, { operations: [{ type: 'delete_page', pageId: 'about' }] }, 'Make it elegant')).toThrow();
    const result = applyAiWebsiteOperations(model, { operations: [{ type: 'delete_page', pageId: 'about' }] }, 'Remove the About page');
    expect(result.model.pages.some((page: any) => page.id === 'about')).toBe(false);
    expect(JSON.stringify(result.model)).not.toContain('"targetPageId":"about"');
    expect(() => applyAiWebsiteOperations(model, { operations: [{ type: 'delete_page', pageId: 'home' }] }, 'Remove Home')).toThrow();
  });
  it('validates navigation order and preserves external links', () => {
    const model = original();
    model.navigation = [{ id: 'external', type: 'external', label: 'External', href: 'https://example.com' }];
    const ids = model.pages.map((page: any) => page.id);
    const result = applyAiWebsiteOperations(model, { operations: [{ type: 'set_navigation', pageIds: [...ids].reverse() }] }, 'Reorder navigation');
    expect(result.model.navigation[0].pageId).toBe(ids[ids.length - 1]);
    expect(result.model.navigation.at(-1).id).toBe('external');
    expect(() => applyAiWebsiteOperations(model, { operations: [{ type: 'set_navigation', pageIds: ['home'] }] }, 'Reorder navigation')).toThrow();
  });
});

it('normalizes supported named colours in AI edits and rejects unsafe CSS', () => {
  const model = buildAiWebsite(plan('technology'), 'Synthetic').model;
  const result = applyAiWebsiteOperations(model, { operations: [
    { type: 'site_style', fields: { primaryColor: 'navy' } }
  ] }, 'Change the primary color to navy');
  expect(result.model.primaryColor).toBe('#000080');
  expect(() => applyAiWebsiteOperations(model, { operations: [
    { type: 'site_style', fields: { primaryColor: 'url(javascript:alert(1))' } }
  ] }, 'Change the primary color')).toThrow();
});

describe('quality improvements', () => {
  it.each([
    ['fitness', 'mat Pilates', 'pilates'], ['creative', 'architectural photography', 'architecture'],
    ['fashion', 'eveningwear', 'eveningwear'], ['restaurant', 'bakery café', 'cafe-table'],
    ['travel', 'city walking tours', 'city'], ['travel', 'desert excursions', 'desert'],
    ['wellness', 'breathwork studio', 'breathwork']
  ])('matches %s artwork to %s', (industry, brief, asset) => {
    const { model } = buildAiWebsite(plan(industry), 'Synthetic', brief);
    const editorial = asset === 'eveningwear' ? 'fashion-evening' : asset === 'cafe-table' ? 'bakery' : null;
    if (editorial) {
      expect(model.pages[0].sections[0].image).toBe('/images/editorial/' + editorial + '.jpg');
      expect(model.pages[1].sections[0].image).toMatch(/^\/images\/editorial\//);
    } else {
      expect(model.pages[0].sections[0].image).toBe('/images/cyb-builder-' + asset + '.svg');
      expect(model.pages[1].sections[0].image).toBeUndefined();
    }
    expect(validateWebsite(model, true)).toEqual(model);
  });
  it('replaces boilerplate headings using only the provided description', () => {
    const input = plan('jewelry');
    input.pages.home.heading = 'Welcome to Synthetic Jewelry';
    const { model } = buildAiWebsite(input, 'Synthetic Jewelry', 'A bespoke gold jewelry studio offering repairs');
    expect(model.pages[0].sections[0].title).toBe('Bespoke gold jewelry studio');
    expect(model.visualTheme).toBe('jewelry');
    expect(model.pages[1].sections[0].image).toBe('/images/editorial/filigree-necklace.jpg');
  });
  it('uses an explicitly supplied managed image and retains it in the editable model', () => {
    const url = '/api/v1/uploads/media/12345678-1234-1234-1234-123456789abc';
    const { model } = buildAiWebsite(plan('fashion'), 'Synthetic', '', { url, alt: 'Studio image' });
    expect(model.pages[0].sections[0]).toMatchObject({ image: url, alt: 'Studio image' });
    expect(buildAiWebsite(plan('fashion'), 'Synthetic', '', { url: 'javascript:alert(1)', alt: '' }).model.pages[0].sections[0].image).toBe('/images/editorial/fashion-dress.jpg');
  });
  it('normalizes safe colors in section and responsive edits', () => {
    const { model } = buildAiWebsite(plan('technology'), 'Synthetic');
    const sectionId = model.pages[0].sections[0].id;
    const result = applyAiWebsiteOperations(model, { operations: [{ type: 'update_section', pageId: 'home', sectionId,
      fields: { style: { color: 'rgb(12, 34, 56)' }, responsive: { phone: { backgroundColor: '#abc' } } } }] }, 'Change the hero colors');
    expect(result.model.pages[0].sections[0].style.color).toBe('#0c2238');
    expect(result.model.pages[0].sections[0].responsive.phone.backgroundColor).toBe('#aabbcc');
  });
});

describe('industry palette fallback', () => {
  it('replaces generic navy with a distinct accessible industry palette', () => {
    const input = plan('jewelry');
    input.palette.primaryColor = '#000080';
    input.palette.backgroundColor = '#ffffff';
    const { model } = buildAiWebsite(input, 'Synthetic', 'A bespoke jewelry studio');
    expect(model.primaryColor).toBe('#755025');
    expect(model.backgroundColor).not.toBe('#ffffff');
  });
  it('preserves requested brand colors', () => {
    const input = plan('jewelry');
    input.palette.primaryColor = '#000080';
    input.palette.backgroundColor = '#ffffff';
    expect(buildAiWebsite(input, 'Synthetic', 'Our brand uses navy').model.primaryColor).toBe('#000080');
  });
});

describe('editorial navigation improvements', () => {
  it.each([
    ['jewelry', { commerce: true }, 'Explore the collection'],
    ['restaurant', { menu: true }, 'Explore the menu'],
    ['creative', { portfolio: true }, 'Explore our work'],
    ['technology', {}, 'Explore services']
  ])('adds specific, connected CTAs for %s without inventing catalog records', (industry, features, label) => {
    const { model } = buildAiWebsite(plan(industry as string, features as Record<string, boolean>), 'Synthetic');
    expect(model.pages[0].sections[0]).toMatchObject({ buttonText: label, targetPageId: 'offering' });
    expect(model.pages.find((p: any) => p.id === 'about').sections[0]).toMatchObject({ buttonText: label, targetPageId: 'offering' });
    expect(model.pages.find((p: any) => p.id === 'offering').sections[1]).toMatchObject({ targetPageId: 'contact' });
    expect(validateWebsite(model, true)).toEqual(model);
  });
});

describe('Arabic website direction', () => {
  it('uses Arabic labels and RTL metadata for Arabic generated content', () => {
    const input = plan('jewelry', {commerce:true});
    input.pages.home.heading = 'مجوهرات بتصاميم مميزة';
    const {model} = buildAiWebsite(input, 'دار المجوهرات', 'متجر مجوهرات فاخر');
    expect(model.language).toBe('ar');
    expect(model.pages[0].title).toBe('الرئيسية');
    expect(model.pages.find((page:any) => page.id === 'offering').title).toBe('المتجر');
  });
});

describe('editorial image selection', () => {
  it.each([
    ['jewelry', 'gold necklace', 'filigree-necklace'],
    ['fashion', 'modest ready to wear', 'modest-fashion'],
    ['restaurant', 'seasonal bakery', 'bakery'],
    ['beauty', 'bridal makeup', 'bridal-makeup'],
    ['technology', 'workflow software', 'workflow-workspace.svg']
  ])('matches %s imagery to the supplied brief', (industry, brief, file) => {
    const path='/images/editorial/' + file + (file.endsWith('.svg') ? '' : '.jpg');
    expect(selectEditorialImage(industry, brief)?.image).toBe(path);
    expect(selectEditorialImage(industry, brief, true)?.image).not.toBe(path);
  });
  it('preserves merchant-provided hero images and rejects arbitrary local assets', () => {
    const url = '/api/v1/uploads/media/12345678-1234-1234-1234-123456789abc';
    const { model } = buildAiWebsite(plan('jewelry'), 'Studio', 'Bespoke gold jewelry', { url, alt: 'Merchant image' });
    expect(model.pages[0].sections[0].image).toBe(url);
    expect(model.designSystem).toBe('editorial-v1');
    expect(model.pages[0].sections[0]).toMatchObject({ composition: 'gallery', alt: 'Merchant image' });
    model.pages[0].sections[0].image = '/images/editorial/untrusted.jpg';
    expect(() => validateWebsite(model)).toThrow();
  });
});
