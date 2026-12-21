import { selectEditorialImage } from '../src/builder-editorial';
import { selectComposition } from '../src/builder-composition';
import { validateWebsite } from '../src/website-policy';

describe('subject-aware editorial choices', () => {
  it.each([
    ['jewelry','Vintage pearl restoration','pearl-necklace','journal'],
    ['jewelry','Sculptural silver cuff commissions','silver-bracelet','gallery'],
    ['fashion','Clothing repair and sleeve alterations','sewing','journal'],
    ['fashion','Children’s outerwear rain layers','raincoat-illustration','catalogue'],
    ['restaurant','Plant-based takeaway lunch','vegetable-salad','catalogue'],
    ['restaurant','مقهى يقدم وجبة فطور','mezze','journal'],
    ['beauty','Theatrical stage makeup','color-palette','journal'],
    ['technology','Accessibility reporting dashboard','reporting-flow','product'],
    ['technology','Warehouse inventory software','reporting-flow','feature']
  ])('selects a subject and composition for %s: %s', (industry,brief,file,composition) => {
    expect(selectEditorialImage(industry,brief)?.image).toBe('/images/editorial/'+file+(['raincoat-illustration','reporting-flow'].includes(file)?'.svg':'.jpg'));
    expect(selectComposition(industry,brief,'product')).toBe(composition);
    expect(selectEditorialImage(industry,brief,false,true)?.alt).toMatch(/[\u0600-\u06ff]/);
  });
  it('returns no stock for an unsupported industry', () => {
    expect(selectEditorialImage('education','A school')).toBeUndefined();
  });
});

describe('specific illustrative subjects', () => {
  it('permits the bundled reporting illustration during publication only when allowlisted', () => {
    const model = { brandName: 'Demo', sections: [{ id: 'hero', type: 'hero', image: '/images/editorial/reporting-flow.svg' }] };
    expect(() => validateWebsite(model)).not.toThrow();
    expect(() => validateWebsite({ ...model, sections: [{ ...model.sections[0], image: '/images/editorial/untrusted.svg' }] })).toThrow();
  });
  it.each([
    ['jewelry','Geometric silver earrings','silver-earrings'],
    ['jewelry','Silver cuff commissions','silver-bracelet'],
    ['technology','Review document approvals','approval-flow']
  ])('matches the subject for %s / %s', (industry,brief,file) => {
    expect(selectEditorialImage(industry,brief)?.image).toBe('/images/editorial/'+file+(file==='silver-bracelet'?'.jpg':'.svg'));
    expect(selectEditorialImage(industry,brief,true)).toBeUndefined();
  });
});
