// Convert only supported layout values into CSS. Saved documents never supply CSS code.
export const layoutDevices = ['laptop','ipad','phone'];
export const defaultLayoutSpec = () => ({
  tracks:{laptop:[1,1],ipad:[1,1],phone:[1]},gap:'normal',align:'start',inset:'none',motion:'none'
});
const tracks = value => Array.isArray(value) && value.length && value.length <= 6 &&
  value.every(n=>Number.isInteger(n)&&n>=1&&n<=4) ? value.map(n=>'minmax(0,'+n+'fr)').join(' ') : 'minmax(0,1fr)';
export function layoutVariables(spec) {
  if (!spec || typeof spec !== 'object') return {};
  const gaps={none:'0px',tight:'clamp(8px, 1cqw, 18px)',normal:'clamp(16px, 2.5cqw, 40px)',wide:'clamp(24px, 5cqw, 88px)'};
  const insets={none:'0px',small:'clamp(12px, 2cqw, 28px)',medium:'clamp(20px, 4cqw, 60px)',large:'clamp(28px, 7cqw, 110px)'};
  return Object.fromEntries([
    ...layoutDevices.map(device=>['--cyb-tracks-'+device,tracks(spec.tracks?.[device])]),
    ['--cyb-layout-gap',Object.hasOwn(gaps,spec.gap)?gaps[spec.gap]:gaps.normal],
    ['--cyb-layout-inset',Object.hasOwn(insets,spec.inset)?insets[spec.inset]:insets.none],
    ['--cyb-layout-align',['start','center','end','stretch'].includes(spec.align)?spec.align:'start']
  ]);
}
export function spanVariables(span) {
  return Object.fromEntries(layoutDevices.map(device=>['--cyb-span-'+device,
    Number.isInteger(span?.[device])&&span[device]>=1&&span[device]<=6?span[device]:1]));
}
