import test from 'node:test';
import assert from 'node:assert/strict';
import { criteria, resolveOwnedSite, assessEvidence, economics } from '../../scripts/commercial-staging/acceptance.mjs';

test('site identifiers must be resolved within the authenticated merchant', () => {
  const records = [
    { merchantId: 'a', localSiteId: 'one', providerSiteId: 'vendor-1' },
    { merchantId: 'b', localSiteId: 'two', providerSiteId: 'vendor-2' }
  ];
  assert.equal(resolveOwnedSite('a', 'one', records), 'vendor-1');
  assert.throws(() => resolveOwnedSite('a', 'two', records), /Unauthorized/);
  assert.throws(() => resolveOwnedSite('', 'one', records), /Unauthorized/);
  assert.throws(() => resolveOwnedSite('a', 'one', [...records, records[0]]), /Unauthorized/);
});

function review(score) {
  return {
    criteria: Object.fromEntries(criteria.map(k => [k, { score, evidence: 'fixture:' + k }])),
    checks: Object.fromEntries(['tenantIsolation','navigation','commerce','booking','editing','rtl','accessibility']
      .map(k => [k, { status: 'pass', evidence: 'fixture:' + k }]))
  };
}
test('quality requires evidence and the unchanged threshold', () => {
  assert.equal(assessEvidence(review(9.5)).accepted, true);
  assert.equal(assessEvidence(review(9.49)).accepted, false);
  const missing = review(10);
  delete missing.criteria.Imagery.evidence;
  assert.equal(assessEvidence(missing).accepted, false);
  const failed = review(10);
  failed.checks.tenantIsolation.status = 'fail';
  assert.equal(assessEvidence(failed).accepted, false);
});
test('optional business checks need an explicit documented decision', () => {
  const r = review(10);
  r.checks.booking = { status: 'not-applicable', evidence: 'Brief has no booking' };
  assert.equal(assessEvidence(r).accepted, true);
  r.checks.accessibility.status = 'not-applicable';
  assert.equal(assessEvidence(r).accepted, false);
});
test('economics includes recurring and initial costs', () => {
  assert.deepEqual(economics({ monthlyVariable: 5, initial: 6, lifetimeMonths: 60 }),
    { monthlyContribution: 15, lifetimeContribution: -60, breakEvenMonths: 48 });
  assert.equal(economics({ monthlyVariable: 0, initial: 6, lifetimeMonths: 120 }).breakEvenMonths, null);
  assert.throws(() => economics({ monthlyVariable: -1, initial: 0, lifetimeMonths: 12 }));
});

import { createMockWorkflow } from '../../scripts/commercial-staging/mock-workflow.mjs';

test('offline journey preserves tenant boundaries and requires publish authorization', () => {
  const workflow = createMockWorkflow();
  workflow.create('a', 'site', 'Design studio');
  workflow.create('b', 'site', 'Restaurant');
  workflow.edit('a', 'site', 'home', 'Studio collection');
  assert.equal(workflow.read('a', 'site').home, 'Studio collection');
  assert.equal(workflow.read('b', 'site').home, 'Restaurant');
  assert.throws(() => workflow.edit('a', 'site', 'missing', 'x'), /Unknown page/);
  assert.throws(() => workflow.read('c', 'site'), /Unauthorized/);
  assert.throws(() => workflow.publish('a', 'site', false), /authorization/);
  workflow.publish('a', 'site', true);
  workflow.edit('a', 'site', 'home', 'New draft');
  assert.equal(workflow.readPublished('a', 'site').home, 'Studio collection');
  workflow.publish('a', 'site', true);
  assert.equal(workflow.readPublished('a', 'site').home, 'New draft');
  assert.equal(workflow.readPublished('b', 'site'), undefined);
});
