// Accept a small, unambiguous subset of CSS colours from model output.
const names: Record<string, string> = {
  navy:'#000080', black:'#000000', white:'#ffffff', red:'#ff0000', blue:'#0000ff',
  green:'#008000', purple:'#800080', teal:'#008080', gray:'#808080', grey:'#808080',
  orange:'#ffa500', yellow:'#ffff00', maroon:'#800000', olive:'#808000', silver:'#c0c0c0',
  aqua:'#00ffff', lime:'#00ff00', fuchsia:'#ff00ff', coral:'#ff7f50',
  beige:'#f5f5dc', ivory:'#fffff0', gold:'#ffd700', burgundy:'#800020'
};
export function normalizeAiColor(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const color = value.trim().toLowerCase();
  if (Object.hasOwn(names, color)) return names[color];
  if (/^#[0-9a-f]{3}$/.test(color)) return '#' + [...color.slice(1)].map(char => char + char).join('');
  const rgb = color.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
  if (rgb && rgb.slice(1).every(channel => Number(channel) <= 255))
    return '#' + rgb.slice(1).map(channel => Number(channel).toString(16).padStart(2, '0')).join('');
  return color;
}
