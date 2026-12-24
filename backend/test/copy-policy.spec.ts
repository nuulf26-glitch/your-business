import { isPlanningCopy } from '../src/copy-policy';
import { applyAiWebsiteOperations } from '../src/ai-website';
import { buildAiWebsite } from '../src/ai-website-builder';

describe('visitor copy review', () => {
  it('detects instructions in Arabic and English while preserving visitor language', () => {
    expect(isPlanningCopy('A concise introduction to the current storefront edit.')).toBe(true);
    expect(isPlanningCopy('Explore the current collection of tailored pieces.')).toBe(false);
    expect(isPlanningCopy('ادعُ الزائر إلى السؤال عن المكونات')).toBe(true);
    expect(isPlanningCopy('Invite the visitor to ask about ingredients')).toBe(true);
    expect(isPlanningCopy('اسألنا عن مكونات الأطباق')).toBe(false);
    expect(isPlanningCopy('Ask us about ingredients')).toBe(false);
  });
  it('rejects an edit containing planning instructions', () => {
    const model = buildAiWebsite({industry:'other',features:{},pages:{
      home:{heading:'Studio',intro:'Explore the studio.'},about:{heading:'About',intro:'Learn about the studio.'},
      offering:{heading:'Work',intro:'Explore the work.',highlights:[]},contact:{heading:'Contact',intro:'Ask a question.'}
    }},'Studio','A studio').model;
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'home',
      sectionId:model.pages[0].sections[0].id,fields:{body:'ادعُ الزائر إلى السؤال عن المكونات'}}]},'Change the hero body'))
      .toThrow(/instructions instead/);
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'home',
      sectionId:model.pages[0].sections[0].id,fields:{body:'A concise introduction to the current storefront edit.'}}]},'Shorten the introduction'))
      .toThrow(/instructions instead/);
  });
});
