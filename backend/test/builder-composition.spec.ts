import { buildAiWebsite } from '../src/ai-website-builder';
import { selectComposition } from '../src/builder-composition';

describe('brief-specific editorial composition', () => {
  it.each([
    ['jewelry','Bespoke gold jewelry commissions','gallery','A gemstone jewelry boutique shop','catalogue'],
    ['fashion','Eveningwear alterations atelier','journal','A modest ready-to-wear fashion shop','catalogue'],
    ['restaurant','Italian restaurant with table reservations','feature','Seasonal bakery café','journal'],
    ['beauty','Bridal makeup appointments','journal','Skincare serum consultations','gallery'],
    ['technology','Cloud infrastructure consulting','feature','Workflow software automation','product'],
  ])('varies %s for different customer purposes', (industry, a, ca, b, cb) => {
    const plan = { industry, features: {}, pages: {
      home: {heading: 'A considered offering',intro: 'A short introduction.'},
      about: {}, offering: {}, contact: {}
    }, design: {composition:'feature'} };
    const first = buildAiWebsite(plan,'Studio',a).model.pages[0].sections[0];
    const second = buildAiWebsite(plan,'Studio',b).model.pages[0].sections[0];
    expect(first.composition).toBe(ca);
    expect(second.composition).toBe(cb);
    expect(first.variant).not.toBe(second.variant);
    expect(first.image).not.toBe(second.image);
    expect(first.targetPageId).toBeTruthy();
  });
  it('uses the provider suggestion for briefs without an explicit signal', () => {
    expect(selectComposition('jewelry','A jewelry studio','journal')).toBe('journal');
    expect(selectComposition('jewelry','A jewelry studio','invalid')).toBe('feature');
  });
  it('keeps Arabic composition and language direction', () => {
    const result = buildAiWebsite({industry:'jewelry',pages:{
      home:{heading:'مجوهرات حسب الطلب',intro:'تواصل معنا'},about:{},offering:{},contact:{}
    }},'استوديو','مجوهرات حسب الطلب باللغة العربية').model;
    expect(result.language).toBe('ar');
    expect(result.pages[0].sections[0].composition).toBe('gallery');
  });
});
