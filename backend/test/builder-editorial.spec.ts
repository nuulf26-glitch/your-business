import { selectEditorialImage } from '../src/builder-editorial';
import { selectComposition } from '../src/builder-composition';

describe('subject-aware editorial choices', () => {
  it.each([
    ['jewelry','Vintage pearl restoration','pearl-necklace','journal'],
    ['jewelry','Sculptural silver cuff commissions','silver-bracelet','gallery'],
    ['fashion','Clothing repair and sleeve alterations','sewing','journal'],
    ['fashion','Children’s outerwear rain layers','raincoat-illustration','catalogue'],
    ['restaurant','Plant-based takeaway lunch','vegetable-salad','catalogue'],
    ['restaurant','مقهى يقدم وجبة فطور','mezze','journal'],
    ['beauty','Theatrical stage makeup','color-palette','journal'],
    ['technology','Accessibility reporting dashboard','analytics-screen','product'],
    ['technology','Warehouse inventory software','warehouse','feature']
  ])('selects a subject and composition for %s: %s', (industry,brief,file,composition) => {
    expect(selectEditorialImage(industry,brief)?.image).toBe('/images/editorial/'+file+(file==='raincoat-illustration'?'.svg':'.jpg'));
    expect(selectComposition(industry,brief,'product')).toBe(composition);
    expect(selectEditorialImage(industry,brief,false,true)?.alt).toMatch(/[\u0600-\u06ff]/);
  });
  it('returns no stock for an unsupported industry', () => {
    expect(selectEditorialImage('education','A school')).toBeUndefined();
  });
});

describe('specific illustrative subjects', () => {
  it.each([
    ['jewelry','Geometric silver earrings','silver-earrings'],
    ['jewelry','Silver cuff commissions','silver-bracelet'],
    ['technology','Review document approvals','approval-flow']
  ])('matches the subject for %s / %s', (industry,brief,file) => {
    expect(selectEditorialImage(industry,brief)?.image).toBe('/images/editorial/'+file+(file==='silver-bracelet'?'.jpg':'.svg'));
    expect(selectEditorialImage(industry,brief,true)).toBeUndefined();
  });
});
