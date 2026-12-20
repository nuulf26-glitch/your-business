// Composition describes layout, not business facts. Explicit brief signals take
// precedence over a provider's general art-direction suggestion.
export const COMPOSITIONS = ['gallery','catalogue','journal','feature','product'] as const;
export type Composition = typeof COMPOSITIONS[number];
export const COMPOSITION_VARIANTS: Record<Composition, string> = {
  gallery: 'framed', catalogue: 'stacked', journal: 'editorial', feature: 'offset', product: 'split'
};
export function selectComposition(industry: unknown, brief: string, suggestion: unknown): Composition {
  const rules: Array<[boolean, RegExp, Composition]> = [
    [industry === 'jewelry', /commission|bespoke|made.to.order|custom gold|تفصيل|حسب الطلب/i, 'gallery'],
    [industry === 'jewelry' || industry === 'fashion', /shop|collection|ready.to.wear|catalog|boutique|متجر|مجموعة/i, 'catalogue'],
    [industry === 'fashion', /atelier|alteration|tailor|eveningwear|تعديل|خياطة/i, 'journal'],
    [industry === 'restaurant', /bakery|cafe|café|coffee|مخبز|قهوة/i, 'journal'],
    [industry === 'restaurant', /dining|restaurant|menu|مطعم|قائمة/i, 'feature'],
    [industry === 'beauty', /skincare|skin care|serum|عناية بالبشرة/i, 'gallery'],
    [industry === 'beauty', /bridal|appointment|consultation|عروس|استشارة/i, 'journal'],
    [industry === 'technology', /workflow|software|automation|برمجيات|أتمتة/i, 'product'],
    [industry === 'technology', /cloud|infrastructure|سحابة|بنية تحتية/i, 'feature']
  ];
  const match = rules.find(([applies, pattern]) => applies && pattern.test(brief));
  if (match) return match[2];
  return COMPOSITIONS.includes(suggestion as Composition) ? suggestion as Composition : 'feature';
}
export function compositionForSection(section: Record<string, any>): Composition | undefined {
  const composition = section.composition as Composition;
  return COMPOSITIONS.includes(composition) && COMPOSITION_VARIANTS[composition] === section.variant ? composition : undefined;
}
