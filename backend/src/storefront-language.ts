// Only the published website determines the language of customer transactions.
export function publishedStoreLanguage(published: unknown): 'ar' | 'en' {
  return published && typeof published === 'object' && !Array.isArray(published) &&
    (published as Record<string, unknown>).language === 'ar' ? 'ar' : 'en';
}
