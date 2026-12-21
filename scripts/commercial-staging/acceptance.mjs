// Offline planning harness only. No network, credentials, billing or publish operations.
export const criteria = [
  'Prompt adherence', 'Industry relevance', 'Originality', 'Layout', 'Typography', 'Imagery',
  'Brand consistency', 'Responsiveness', 'Accessibility', 'Navigation and functionality', 'Content quality', 'Editing', 'SEO'
];

export function resolveOwnedSite(merchantId, localSiteId, records) {
  if (typeof merchantId !== 'string' || !merchantId || typeof localSiteId !== 'string') {
    throw new Error('Unauthorized site');
  }
  // Provider identifiers are resolved from CYB-owned records, never from client input.
  const matches = records.filter(r => r.merchantId === merchantId && r.localSiteId === localSiteId);
  if (matches.length !== 1 || !matches[0].providerSiteId) throw new Error('Unauthorized site');
  return matches[0].providerSiteId;
}

export function assessEvidence(review) {
  const blockers = [];
  if (!review || typeof review !== 'object') return { accepted: false, blockers: ['missing review'] };
  for (const criterion of criteria) {
    const item = review.criteria?.[criterion];
    if (!item || !Number.isFinite(item.score) || item.score < 0 || item.score > 10 ||
        typeof item.evidence !== 'string' || !item.evidence.trim()) {
      blockers.push('missing or invalid evidence: ' + criterion);
    }
  }
  for (const check of ['tenantIsolation', 'navigation', 'commerce', 'booking', 'editing', 'rtl', 'accessibility']) {
    // A documented non-applicable result is allowed only for optional business integrations.
    const result = review.checks?.[check];
    const optional = ['commerce', 'booking'].includes(check);
    if (!(result?.status === 'pass' || (optional && result?.status === 'not-applicable')) ||
        typeof result.evidence !== 'string' || !result.evidence.trim()) blockers.push('unverified: ' + check);
  }
  if (blockers.length) return { accepted: false, blockers };
  const average = criteria.reduce((n, key) => n + review.criteria[key].score, 0) / criteria.length;
  if (average < 9.5) blockers.push('quality below 9.5');
  return { accepted: blockers.length === 0, average, blockers };
}

export function economics({ monthlyVariable, initial, lifetimeMonths, monthlyPrice = 20, lifetimePrice = 246 }) {
  if (![monthlyVariable, initial, monthlyPrice, lifetimePrice].every(n => Number.isFinite(n) && n >= 0) ||
      !Number.isInteger(lifetimeMonths) || lifetimeMonths < 1) throw new Error('Invalid cost assumptions');
  return {
    monthlyContribution: monthlyPrice - monthlyVariable,
    lifetimeContribution: lifetimePrice - initial - monthlyVariable * lifetimeMonths,
    breakEvenMonths: monthlyVariable ? Math.max(0, (lifetimePrice - initial) / monthlyVariable) : null
  };
}
