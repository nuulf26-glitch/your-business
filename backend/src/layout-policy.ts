import { BadRequestException } from '@nestjs/common';

export const layoutDevices = ['laptop','ipad','phone'] as const;
const gaps = ['none','tight','normal','wide'];
const alignments = ['start','center','end','stretch'];
const insets = ['none','small','medium','large'];
const motions = ['none','fade'];
const plain = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const invalid = (): never => { throw new BadRequestException('Invalid responsive layout settings.'); };

export function validateLayoutSpec(section: Record<string, any>) {
  if (section.heroLayout !== undefined && (section.type !== 'hero' || !['split','masthead','image-first','overlay'].includes(section.heroLayout))) invalid();
  if (section.layoutSpan !== undefined) {
    if (!plain(section.layoutSpan) || Object.keys(section.layoutSpan).some(k => !layoutDevices.includes(k as any)) ||
        Object.values(section.layoutSpan).some(v => !Number.isInteger(v) || Number(v) < 1 || Number(v) > 6)) invalid();
  }
  if (section.layoutSpec === undefined) return;
  const spec = section.layoutSpec;
  if (!['group','container','columns'].includes(section.type) || !plain(spec) ||
      Object.keys(spec).some(k => !['tracks','gap','align','inset','motion'].includes(k)) ||
      !plain(spec.tracks) || Object.keys(spec.tracks).some(k => !layoutDevices.includes(k as any)) ||
      layoutDevices.some(device => !Array.isArray(spec.tracks[device]) || spec.tracks[device].length < 1 ||
        spec.tracks[device].length > 6 || spec.tracks[device].some((n: unknown) => !Number.isInteger(n) || Number(n)<1 || Number(n)>4)) ||
      !gaps.includes(spec.gap) || !alignments.includes(spec.align) || !insets.includes(spec.inset) || !motions.includes(spec.motion)) invalid();
  if (!Array.isArray(section.children) && section.children !== undefined) invalid();
  for (const child of section.children || []) {
    if (child.layoutSpan && layoutDevices.some(device => Number(child.layoutSpan[device] || 1) > spec.tracks[device].length)) invalid();
  }
}
