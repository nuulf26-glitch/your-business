// Generated pages use opaque IDs. Resolve presentation from the page's role
// without changing its ID, navigation, content or saved document.
export function websitePagePurpose(page, pages) {
  if (!page) return undefined;
  const known = ['home','about','offering','journey','contact','booking'];
  if (known.includes(page.id)) return page.id;
  if (pages?.[0]?.id === page.id || page.slug === '') return 'home';
  const label = [page.title, page.slug].filter(Boolean).join(' ').replace(/[-_]/g, ' ');
  if (/\b(?:reservations?|bookings?|appointments?)\b|الحجز|المواعيد/iu.test(label)) return 'booking';
  if (/\b(?:contact|inquir(?:y|ies)|enquir(?:y|ies)|sales)\b|التواصل|الاستفسار/iu.test(label)) return 'contact';
  if (/\b(?:lookbook|portfolio|workflow|use cases|journey|projects|integrations)\b|الأعمال|التكاملات|حالات الاستخدام/iu.test(label)) return 'journey';
  if (/\b(?:shop|catalog(?:ue)?|products?|collections?|menu|pricing|plans|services)\b|المتجر|المنتجات|قائمة الطعام|الأسعار|الخدمات/iu.test(label)) return 'offering';
  if (/\b(?:about|story|studio|care|materials)\b|قصتنا|من نحن/iu.test(label)) return 'about';
  const types = new Set();
  const visit = sections => (sections || []).forEach(section => {
    types.add(section.type);
    if (Array.isArray(section.children)) visit(section.children);
  });
  visit(page.sections);
  if (types.has('booking')) return 'booking';
  if (types.has('contact')) return 'contact';
  if (['collection','menu','plans','services','integrations'].some(type => types.has(type))) return 'offering';
  return undefined;
}
