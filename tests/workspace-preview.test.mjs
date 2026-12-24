import test from 'node:test';
import assert from 'node:assert/strict';
import { workspacePreviewIndex } from '../src/editor/selectWorkspacePreview.js';

test('selects a matching supplied workflow and preserves catalog fallback', () => {
  const cases = [{ name: 'Approval queue' }, { name: 'Reporting workspace' }];
  assert.equal(workspacePreviewIndex(cases, 'Review reporting'), 1);
  assert.equal(workspacePreviewIndex(cases, 'Unrelated title'), 0);
  assert.equal(workspacePreviewIndex([{ name: 'مراجعة التقارير' }], 'مراجعة التقارير'), 0);
});
