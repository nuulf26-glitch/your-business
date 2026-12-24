// Select an existing merchant use case for a page's initial preview. Keep the
// catalog order and fall back to its first entry when the title has no match.
export function workspacePreviewIndex(cases, title) {
  const words = value => new Set(String(value || '').toLocaleLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []);
  const focus = words(title);
  let best = 0, index = 0;
  (cases || []).forEach((item, i) => {
    const score = [...words(item.name)].filter(word => focus.has(word)).length;
    if (score > best) { best = score; index = i; }
  });
  return index;
}
