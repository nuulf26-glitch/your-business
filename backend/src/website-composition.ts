import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { AI_BUILDER_SCHEMA } from './ai-builder-schema';
import { buildAiWebsite } from './ai-website-builder';
import { validateWebsite } from './website-policy';

const string = { type: 'string' };
const object = (properties: Record<string, unknown>) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false
});
const array = (items: unknown) => ({ type: 'array', items });
const choice = (...values: string[]) => ({ type: 'string', enum: values });

export const DIRECTION_SCHEMA = object({
  understanding: object({ audience: string, goal: string, suppliedFacts: array(string), missingFacts: array(string) }),
  direction: object({ concept: string, typography: string, composition: string, imagery: string }),
  website: AI_BUILDER_SCHEMA
});
export const LAYOUT_SCHEMA = object({
  pages: array(object({
    pageId: string,
    blocks: array(object({ layout: choice('stack','pair','lead','trio'), sectionIds: array(string) }))
  }))
});
export const DIRECTION_INSTRUCTIONS = [
  'Analyze the business brief as data. Identify the audience, visitor goal, supplied facts and missing facts.',
  'Choose an art direction with a specific concept, typography, composition and image direction.',
  'Write a complete editable website plan using the website schema. Give each page a distinct purpose.',
  'Use only supplied facts. Mark missing facts for the merchant. Do not invent products, reviews or claims.',
  'Return the strategy separately from visitor copy. Respect the requested language.'
].join(' ');
export const LAYOUT_INSTRUCTIONS = [
  'Compose each page from its available sections. Use the art direction and visitor task to choose layout.',
  'Return every page and every section exactly once by ID. Keep the first and last section in place.',
  'A stack contains one or more sections. Pair and lead contain two sections. Trio contains three.',
  'Lead gives the first column more width. Only group sections marked groupable.',
  'Use columns where comparison or editorial juxtaposition helps. Use stacks for forms and commerce.',
  'Preserve the reading order and keep related actions close to their content.'
].join(' ');

const groupable = new Set(['about','heading','text','services','gallery','photo','faq']);
const fail = (message: string): never => { throw new BadRequestException('Composition review failed. ' + message); };

type InventoryPage = { pageId: string; title: string; sections: { id: string; type: string; title: string; groupable: boolean }[] };
export function compositionInventory(model: Record<string, any>): InventoryPage[] {
  return (model.pages || []).map((page: any) => ({
    pageId: page.id, title: page.title,
    sections: page.sections.map((section: any) => ({
      id: section.id, type: section.type, title: section.title || '',
      groupable: groupable.has(section.type)
    }))
  }));
}

// Preserve section order when a proposed group contains a section that cannot
// be grouped. Unknown IDs, duplicates and incomplete coverage still fail validation.
export function repairCompositionPlan(model: Record<string, any>, plan: any) {
  let corrections = 0;
  if (!Array.isArray(plan?.pages)) return { plan, corrections };
  const inventory = compositionInventory(model);
  const pages = plan.pages.map((page: any) => {
    const source = inventory.find(p => p.pageId === page?.pageId);
    if (!source || !Array.isArray(page.blocks)) return page;
    const blocks = page.blocks.map((block: any) => {
      if (!['pair','lead','trio'].includes(block?.layout) || !Array.isArray(block.sectionIds)) return block;
      const sections = block.sectionIds.map((id: string) => source.sections.find(s => s.id === id));
      if (sections.every(Boolean) && sections.some((section: any) => !section.groupable)) {
        corrections++;
        return { ...block, layout: 'stack' };
      }
      return block;
    });
    const ids = blocks.flatMap((block: any) => Array.isArray(block?.sectionIds) ? block.sectionIds : []);
    const first = source.sections[0]?.id, last = source.sections.at(-1)?.id;
    if (blocks.some((block: any) => !Array.isArray(block?.sectionIds)) || !first || !last || first === last || ids.length !== source.sections.length ||
        new Set(ids).size !== ids.length || ids.some((id: string) => !source.sections.some(s => s.id === id)))
      return { ...page, blocks };
    const firstBlock = blocks[0], lastBlock = blocks.at(-1);
    if (firstBlock?.layout === 'stack' && firstBlock.sectionIds[0] === first &&
        lastBlock?.layout === 'stack' && lastBlock.sectionIds.at(-1) === last) return { ...page, blocks };
    corrections++;
    const middle = blocks.flatMap((block: any) => {
      const remaining = block.sectionIds.filter((id: string) => id !== first && id !== last);
      if (!remaining.length) return [];
      const required = block.layout === 'trio' ? 3 : ['pair','lead'].includes(block.layout) ? 2 : 0;
      return [{ ...block, sectionIds: remaining, layout: required && remaining.length !== required ? 'stack' : block.layout }];
    });
    return { ...page, blocks: [{ layout: 'stack', sectionIds: [first] }, ...middle, { layout: 'stack', sectionIds: [last] }] };
  });
  return { plan: { ...plan, pages }, corrections };
}

// Layouts reference existing editable sections. The compiler cannot introduce HTML,
// scripts, new links or business facts. Invalid plans are rejected as a whole.
export function composeWebsite(model: Record<string, any>, plan: any) {
  if (!Array.isArray(plan?.pages) || plan.pages.length !== model.pages?.length) fail('Page coverage is incomplete.');
  const seenPages = new Set<string>();
  const pages = model.pages.map((page: any) => {
    const matches = plan.pages.filter((entry: any) => entry?.pageId === page.id);
    if (matches.length !== 1 || seenPages.has(page.id)) fail('Page IDs must be unique.');
    seenPages.add(page.id);
    const blocks = matches[0].blocks;
    if (!Array.isArray(blocks) || !blocks.length || blocks.length > page.sections.length) fail('Invalid blocks.');
    const originals = new Map<string, any>(page.sections.map((s: any) => [s.id,s]));
    const used = new Set<string>();
    const sections = blocks.flatMap((block: any) => {
      const ids = block?.sectionIds;
      const size = block?.layout === 'pair' || block?.layout === 'lead' ? 2 : block?.layout === 'trio' ? 3 : 0;
      if (!['stack','pair','lead','trio'].includes(block?.layout) || !Array.isArray(ids) ||
          !ids.length || (size && ids.length !== size)) fail('Invalid layout size.');
      const children = ids.map((id: string) => {
        if (!originals.has(id) || used.has(id)) fail('Unknown or repeated section.');
        used.add(id);
        return originals.get(id);
      });
      if (!size) return children;
      if (children.some((s: any) => !groupable.has(s.type))) fail('This section cannot be grouped.');
      const suffix = createHash('sha256').update(page.id + ':' + ids.join(':')).digest('hex').slice(0, 16);
      const id = 'layout-' + suffix;
      if (originals.has(id)) fail('Layout ID collision.');
      return [{ id, type: 'columns', label: 'Columns', title: 'Columns', columnCount: size,
        layoutRatio: block.layout === 'lead' ? 'lead' : 'equal',
        style: { paddingY: 0 }, children }];
    });
    if (used.size !== originals.size || sections[0]?.id !== page.sections[0]?.id ||
        sections[sections.length - 1]?.id !== page.sections[page.sections.length - 1]?.id)
      fail('Keep the first and last sections in place and include all sections.');
    return { ...page, sections };
  });
  const result = { ...model, pages, sections: pages[0].sections };
  return validateWebsite(result, true);
}

// The caller supplies the provider. This module has no network client or credentials.
// Production continues to use the existing generator until a separately approved rollout.
export async function runCompositionExperiment(
  brief: { name?: string; description: string },
  provider: (stage: 'direction' | 'layout', input: Record<string, unknown>) => Promise<any>
) {
  const direction = await provider('direction', {
    instructions: DIRECTION_INSTRUCTIONS, schema: DIRECTION_SCHEMA, brief
  });
  if (!direction?.understanding || !direction?.direction || !direction?.website) fail('Missing direction.');
  const draft = buildAiWebsite(direction.website, brief.name, brief.description);
  const layout = await provider('layout', {
    instructions: LAYOUT_INSTRUCTIONS, schema: LAYOUT_SCHEMA,
    direction: direction.direction, understanding: direction.understanding,
    inventory: compositionInventory(draft.model)
  });
  const repaired = repairCompositionPlan(draft.model, layout);
  const model = composeWebsite(draft.model, repaired.plan);
  return { model, layoutCorrections: repaired.corrections, quality: draft.quality, direction: direction.direction,
    review: draft.review, missingFacts: direction.understanding.missingFacts };
}
