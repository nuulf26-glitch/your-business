export const privateReadPaths = [
  '/businesses/mine/stores',
  '/businesses/mine/commerce-settings',
  '/businesses/mine/catalog',
  '/businesses/mine/records?type=bookings',
  '/businesses/mine/clients',
  '/businesses/mine/analytics',
  '/businesses/mine/commerce-analytics',
  '/websites/draft',
  '/websites/publication-diagnostic',
  '/websites/versions',
  '/products',
  '/orders',
  '/customers',
  '/crm/customers',
  '/crm/leads',
  '/crm/deals',
  '/crm/tasks',
  '/crm/analytics',
  '/crm/segments',
  '/crm/pipeline/stages',
  '/cms/collections',
  '/analytics/overview',
  '/analytics/reports',
  '/uploads/status',
];

export function stableIsolationValue(value) {
  if (Array.isArray(value)) {
    return value.map(stableIsolationValue).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .filter((key) => !['createdAt', 'updatedAt', 'publishedAt', 'lastSeenAt', 'computedAt'].includes(key))
        .sort()
        .map((key) => [key, stableIsolationValue(value[key])]),
    );
  }
  return value;
}

export function compareIsolationReads(baseline, attempted) {
  if (baseline.status !== 200) return false;
  if ([400, 401, 403, 404].includes(attempted.status)) return true;
  if (attempted.status !== 200) return false;
  return JSON.stringify(stableIsolationValue(baseline.data)) === JSON.stringify(stableIsolationValue(attempted.data));
}
