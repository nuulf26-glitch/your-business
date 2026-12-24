export const folioLayouts = {
  collection: ['catalog-folio', 'selection-folio', 'catalog-grid', 'catalog-index', 'selection-mosaic', 'standard'],
  menu: ['menu-register', 'menu-columns', 'standard'], plans: ['plan-ledger', 'standard'],
  services: ['service-index', 'service-grid', 'standard'], integrations: ['service-index', 'service-grid', 'standard'],
  gallery: ['image-sequence', 'standard'], about: ['story-spread', 'standard'],
  text: ['text-chapter', 'standard'],
};

export const folioLabels = {
  'catalog-folio': 'Editorial catalog', 'selection-folio': 'Curated selection',
  'menu-register': 'Menu register', 'plan-ledger': 'Plan comparison',
  'service-index': 'Service index', 'image-sequence': 'Image sequence',
  'catalog-grid': 'Product grid', 'catalog-index': 'Product index', 'selection-mosaic': 'Curated mosaic', 'menu-columns': 'Menu columns', 'service-grid': 'Service grid',
  'story-spread': 'Story spread', 'text-chapter': 'Text chapter', standard: 'Standard',
};

export function catalogPresentationForView(layout, unfilteredFirstPage) {
  if (unfilteredFirstPage || !layout || layout === 'standard') return layout;
  return layout === 'catalog-index' ? 'catalog-index' : 'catalog-grid';
}
