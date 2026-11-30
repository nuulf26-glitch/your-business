import test from 'node:test';
import assert from 'node:assert/strict';
import { compareIsolationReads, privateReadPaths, stableIsolationValue } from '../src/stagingIsolationMatrix.js';

test('the staging isolation matrix covers private read surfaces across V1 areas', () => {
  for (const path of ['/websites/draft', '/products', '/orders', '/customers', '/crm/leads', '/cms/collections', '/businesses/mine/records?type=bookings', '/analytics/overview']) {
    assert.ok(privateReadPaths.includes(path), `${path} is included`);
  }
});

test('scope comparison ignores volatile timestamps but preserves record identities and values', () => {
  const left = [{ id: 'own-1', title: 'My content', updatedAt: '2026-11-30T09:00:00.000Z' }];
  const right = [{ id: 'own-1', title: 'My content', updatedAt: '2026-11-30T09:00:01.000Z' }];
  assert.deepEqual(stableIsolationValue(left), stableIsolationValue(right));
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 200, data: right }), true);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 200, data: [{ ...right[0], id: 'foreign-1' }] }), false);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 403, data: null }), true);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 404, data: null }), true);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 401, data: null }), false);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 400, data: null }), false);
  assert.equal(compareIsolationReads({ status: 200, data: left }, { status: 500, data: null }), false);
  assert.equal(compareIsolationReads({ status: 401, data: null }, { status: 401, data: null }), false);
});
