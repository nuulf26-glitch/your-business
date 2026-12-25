import { BadRequestException } from '@nestjs/common';

export const STORY_LAYOUTS = ['plate', 'diptych', 'sequence', 'margin'] as const;
export const STORY_MOBILE = ['inset', 'wide', 'stack'] as const;
const storyTypes = new Set(['about', 'text', 'gallery']);
export const STORY_SIDES = ['start', 'end'] as const;
export type StorySpec = { layout: typeof STORY_LAYOUTS[number]; mobile: typeof STORY_MOBILE[number]; side: typeof STORY_SIDES[number] };

export function validateStorySpec(section: Record<string, any>) {
  const spec = section.storySpec;
  if (spec === undefined) return;
  if (!storyTypes.has(section.type) || !spec || typeof spec !== 'object' || Array.isArray(spec) ||
      Object.keys(spec).some(k => !['layout', 'mobile', 'side'].includes(k)) ||
      !STORY_LAYOUTS.includes(spec.layout) || !STORY_MOBILE.includes(spec.mobile) ||
      (spec.side!==undefined&&!STORY_SIDES.includes(spec.side)))
    throw new BadRequestException('Invalid editorial story composition.');
}

/** Compose only sections with resolved, authorized media. Never add assets or copy.
 * Provider suggestions are bounded by the available image count. */
export function storyComposition(type: string, imageCount: number, suggestion: unknown,
  mobile: unknown, direction?: { profile?: string; imageTreatment?: string; rhythm?: string }, side?:unknown): StorySpec | undefined {
  if (!storyTypes.has(type) || imageCount < 1) return;
  const requested = STORY_LAYOUTS.includes(suggestion as any) ? suggestion as StorySpec['layout'] : undefined;
  const fallback = imageCount >= 3 && direction?.rhythm === 'sequence' ? 'sequence'
    : imageCount >= 2 && direction?.imageTreatment === 'detail' ? 'diptych'
    : direction?.profile === 'editorial' || direction?.profile === 'objects' ? 'margin' : 'plate';
  let layout = requested || fallback;
  if (imageCount < 2 && (layout === 'diptych' || layout === 'sequence')) layout = 'plate';
  if (layout === 'sequence' && imageCount < 3) layout = 'diptych';
  return { layout, side:STORY_SIDES.includes(side as any)?side as StorySpec['side']:'start', mobile: STORY_MOBILE.includes(mobile as any) ? mobile as StorySpec['mobile']
    : direction?.imageTreatment === 'environment' ? 'wide' : 'inset' };
}
