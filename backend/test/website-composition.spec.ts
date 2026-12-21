import { runCompositionExperiment, composeWebsite, compositionInventory, repairCompositionPlan } from '../src/website-composition';
import { applyAiWebsiteOperations } from '../src/ai-website';
import { buildAiWebsite } from '../src/ai-website-builder';

const website = {
  industry: 'jewelry', features: { commerce: false, booking: false, menu: false, portfolio: false },
  palette: { primaryColor: '#453e63', backgroundColor: '#f4eff7', textColor: '#222222', headingFont: 'Georgia', bodyFont: 'Arial' },
  design: { composition: 'gallery' },
  pages: {
    home: { heading: 'Sculptural silver', intro: 'Explore sculptural silver jewelry.' },
    about: { heading: 'The studio', intro: 'Discuss the design approach.' },
    offering: { heading: 'Silver collection', intro: 'Browse the collection.', highlights: [{ name: 'Design inquiries', description: 'Discuss a sculptural design.' }] },
    contact: { heading: 'Discuss a piece', intro: 'Send your design questions.' }
  }
};
const direction = { understanding: { audience: 'Collectors', goal: 'Browse pieces', suppliedFacts: ['Silver jewelry'], missingFacts: ['Inventory'] },
  direction: { concept: 'Sculptural study', typography: 'Serif display', composition: 'Asymmetric', imagery: 'Silver details' }, website };

function flatPlan(model: any) {
  return { pages: compositionInventory(model).map(p => ({
    pageId: p.pageId, blocks: [{ layout: 'stack', sectionIds: p.sections.map(s => s.id) }]
  })) };
}

describe('experimental website composition', () => {
  it('runs two injected stages and produces editable responsive groups', async () => {
    const calls: string[] = [];
    const result = await runCompositionExperiment({ name: 'Silver Studio', description: 'Sculptural silver jewelry design inquiries' }, async (stage, input) => {
      calls.push(stage);
      if (stage === 'direction') return direction;
      const inventory = input.inventory as ReturnType<typeof compositionInventory>;
      const pages = inventory.map(p => ({ pageId: p.pageId, blocks: [{ layout: 'stack', sectionIds: p.sections.map(s => s.id) }] }));
      const home = inventory[0].sections;
      const group = home.filter(s => s.groupable).slice(0, 2);
      expect(group).toHaveLength(2);
      const first = home[0].id, last = home.at(-1)!.id;
      pages[0].blocks = [
        { layout: 'stack', sectionIds: [first] },
        { layout: 'lead', sectionIds: group.map(s => s.id) },
        { layout: 'stack', sectionIds: home.filter(s => s.id !== first && s.id !== last && !group.some(g => g.id === s.id)).map(s => s.id) },
        { layout: 'stack', sectionIds: [last] }
      ].filter(b => b.sectionIds.length);
      return { pages };
    });
    expect(calls).toEqual(['direction','layout']);
    const columns = result.model.pages[0].sections.find((s: any) => s.type === 'columns');
    expect(columns).toMatchObject({ columnCount: 2, layoutRatio: 'lead' });
    expect(columns.children).toHaveLength(2);
    const resized = applyAiWebsiteOperations(result.model, { operations: [{
      type: 'update_section', pageId: 'home', sectionId: columns.id, fields: { layoutRatio: 'equal' }
    }] }, 'Change the column proportions');
    expect(resized.model.pages[0].sections.find((s: any) => s.id === columns.id).layoutRatio).toBe('equal');
    const edited = applyAiWebsiteOperations(result.model, { operations: [{
      type: 'update_section', pageId: 'home', sectionId: columns.children[0].id, fields: { title: 'Updated studio' }
    }] }, 'Update the studio heading');
    expect(edited.model.pages[0].sections.find((s: any) => s.type === 'columns').children[0].title).toBe('Updated studio');
    expect(result.missingFacts).toEqual(['Inventory']);
  });

  it('rejects missing, duplicate, foreign, and interactive sections', () => {
    const model = buildAiWebsite(website, 'Silver Studio', 'Silver jewelry').model;
    const missing: any = flatPlan(model);
    missing.pages[0].blocks[0].sectionIds.pop();
    expect(() => composeWebsite(model, missing)).toThrow(/first and last|include all/);
    const duplicate: any = flatPlan(model);
    duplicate.pages[0].blocks[0].sectionIds.push(duplicate.pages[0].blocks[0].sectionIds[0]);
    expect(() => composeWebsite(model, duplicate)).toThrow(/repeated/);
    const foreign: any = flatPlan(model);
    foreign.pages[0].blocks[0].sectionIds[1] = model.pages[1].sections[0].id;
    expect(() => composeWebsite(model, foreign)).toThrow(/Unknown/);
    const unsafe: any = flatPlan(model);
    const ids = unsafe.pages[0].blocks[0].sectionIds;
    unsafe.pages[0].blocks = [{ layout: 'pair', sectionIds: ids.slice(0, 2) }, { layout: 'stack', sectionIds: ids.slice(2) }];
    expect(() => composeWebsite(model, unsafe)).toThrow(/cannot be grouped/);
  });
  it('repairs groups containing interactive sections without dropping content', () => {
    const model = buildAiWebsite(website, 'Silver Studio', 'Silver jewelry').model;
    const plan: any = flatPlan(model);
    const ids = plan.pages[0].blocks[0].sectionIds;
    plan.pages[0].blocks = [{ layout: 'pair', sectionIds: ids.slice(0, 2) }, { layout: 'stack', sectionIds: ids.slice(2) }];
    const repaired = repairCompositionPlan(model, plan);
    expect(repaired.corrections).toBe(1);
    expect(repaired.plan.pages[0].blocks[0].layout).toBe('stack');
    expect(composeWebsite(model, repaired.plan).pages[0].sections).toHaveLength(model.pages[0].sections.length);
    plan.pages[0].blocks[0].sectionIds[0] = 'unknown';
    expect(() => composeWebsite(model, repairCompositionPlan(model, plan).plan)).toThrow(/Unknown/);
  });
  it('keeps page boundaries outside groups when the layout includes them', () => {
    const model = buildAiWebsite(website, 'Silver Studio', 'Silver jewelry').model;
    const plan: any = flatPlan(model);
    const ids = plan.pages[0].blocks[0].sectionIds;
    plan.pages[0].blocks = [{ layout: 'stack', sectionIds: ids.slice(1) },
      { layout: 'pair', sectionIds: [ids[0], 'foreign'] }];
    expect(() => composeWebsite(model, repairCompositionPlan(model, plan).plan)).toThrow();
    plan.pages[0].blocks = [{ layout: 'stack', sectionIds: ids }];
    plan.pages[0].blocks[0].sectionIds = [...ids.slice(1), ids[0]];
    const repaired = repairCompositionPlan(model, plan);
    expect(composeWebsite(model, repaired.plan).pages[0].sections[0].id).toBe(ids[0]);
  });
  it('stops before layout when direction is incomplete', async () => {
    const provider = jest.fn(async () => ({}));
    await expect(runCompositionExperiment({ description: 'Jewelry' }, provider)).rejects.toThrow(/Missing direction/);
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
