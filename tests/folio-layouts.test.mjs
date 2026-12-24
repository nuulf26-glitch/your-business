import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogPresentationForView } from '../src/editor/folioLayouts.js';

test('catalog browsing preserves the index and uses a neutral grid after filtering',()=>{
  assert.equal(catalogPresentationForView('catalog-index',false),'catalog-index');
  assert.equal(catalogPresentationForView('selection-mosaic',true),'selection-mosaic');
  assert.equal(catalogPresentationForView('selection-mosaic',false),'catalog-grid');
  assert.equal(catalogPresentationForView('standard',false),'standard');
  assert.equal(catalogPresentationForView(undefined,false),undefined);
});
