import test from 'node:test';
import assert from 'node:assert/strict';
import { safeMediaUrl } from '../src/media/media.js';

test('approved editorial illustrations render while arbitrary paths remain blocked', () => {
  for (const name of ['silver-earrings','approval-flow','raincoat-illustration','workflow-workspace']) {
    assert.equal(safeMediaUrl('/images/editorial/'+name+'.svg'), true);
  }
  assert.equal(safeMediaUrl('/images/editorial/unknown.svg'), false);
  assert.equal(safeMediaUrl('/images/editorial/../private.svg'), false);
});
