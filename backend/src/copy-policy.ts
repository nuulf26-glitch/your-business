// Detect common instructions accidentally written into visitor-facing copy.
export function isPlanningCopy(value: string): boolean {
  const text = value.normalize('NFKC').replace(/[\u064B-\u065F\u0670]/g, '').trim();
  if (/^(?:a|an) (?:concise|brief|short|focused) (?:introduction|overview|summary) (?:to|of|for) (?:the )?(?:current|existing|requested) (?:storefront|website|page|section|collection)\b/iu.test(text))
    return true;
  if (/^(?:use this page to|this page (?:is (?:designed|intended) to|is dedicated to))\b|^(?:لمحة (?:قصيرة|موجزة) عن|صفحة مخصصة (?:ل|لـ))/iu.test(text)) return true;
  return /^(?:the|this) (?:website|site|brief|prompt|description) (?:should|must|needs to|is intended to|only|does|supports|mentions|specifies|provides|includes|leads|helps)\b|^(?:invite|encourage|instruct|tell|ask) (?:the )?(?:visitor|customer|merchant)s? to\b|^(?:يجب أن|ينبغي أن) (?:يعرض|يشرح|يوجه|يتضمن) الموقع|^(?:ادع|ادعو|شجع|اطلب من) (?:الزائر|العميل|التاجر)(?=\s|[،.!؟]|$)/iu.test(text);
}
