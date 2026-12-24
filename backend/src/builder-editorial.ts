// Curated editorial references. These images illustrate a subject, never merchant inventory.
// Source and license records live alongside the assets in public/images/editorial.
type EditorialImage = { file: string; alt: string };
const library: Record<string, EditorialImage[]> = {
  jewelry: [
    { file: 'filigree-ring', alt: 'An ornate gold ring on black velvet' },
    { file: 'gemstone-gold', alt: 'A gold gemstone ring on pink stone' },
    { file: 'filigree-necklace', alt: 'A gold necklace displayed on black velvet' },
    { file: 'gold-chain', alt: 'A gold chain on a reflective surface' },
    { file: 'ring-detail', alt: 'Two rings on a patterned surface' },
    { file: 'gemstone-sapphire', alt: 'A gold ring with a purple gemstone' }
  ],
  fashion: [
    { file: 'fashion-dress', alt: 'Fashion editorial with a model in a pink dress' },
    { file: 'fashion-evening', alt: 'Two models in evening gowns' },
    { file: 'modest-fashion', alt: 'A model wearing a hijab and a tailored coat' },
    { file: 'modest-editorial', alt: 'A model in a patterned modest outfit' },
    { file: 'evening-green', alt: 'A model wearing an elegant green evening dress' }
  ],
  restaurant: [
    { file: 'food-table', alt: 'A table set with dishes and glasses of wine' },
    { file: 'food-plating', alt: 'A chef presenting a carefully plated dish' },
    { file: 'bakery', alt: 'Fresh croissants displayed at a bakery counter' },
    { file: 'bakery-counter', alt: 'A display of pastries in a bakery' }
  ],
  beauty: [
    { file: 'serum', alt: 'Serum being applied with a dropper in warm light' },
    { file: 'serum-blue', alt: 'A glass serum bottle against a blue background' },
    { file: 'bridal-makeup', alt: 'A makeup artist applying makeup to a bride' },
    { file: 'makeup-brushes', alt: 'Makeup brushes arranged for application' }
  ],
  technology: [
    { file: 'tech-glass', alt: 'An abstract arrangement of illuminated blue glass bars' },
    { file: 'tech-architecture', alt: 'A geometric glass structure seen from below' },
    { file: 'tech-purple', alt: 'Abstract reflective purple and blue forms' }
  ]
};
const arabicAlt: Record<string, string> = {
  'filigree-ring': 'خاتم ذهبي مزخرف على مخمل أسود',
  'gemstone-gold': 'خاتم ذهبي بحجر كريم على حجر وردي',
  'filigree-necklace': 'قلادة ذهبية على مخمل أسود',
  'gold-chain': 'سلسلة ذهبية على سطح عاكس',
  'ring-detail': 'خاتمان على سطح مزخرف',
  'gemstone-sapphire': 'خاتم ذهبي بحجر بنفسجي',
  'fashion-dress': 'عارضة ترتدي فستاناً وردياً',
  'fashion-evening': 'عارضتان ترتديان فساتين سهرة',
  'modest-fashion': 'عارضة ترتدي حجاباً ومعطفاً مفصلاً',
  'modest-editorial': 'عارضة ترتدي ملابس محتشمة مزخرفة',
  'evening-green': 'عارضة ترتدي فستان سهرة أخضر',
  'food-table': 'مائدة عليها أطباق وكؤوس',
  'food-plating': 'طاه يعرض طبقاً منسقاً',
  'bakery': 'قطع كرواسون معروضة في مخبز',
  'bakery-counter': 'معروضات من المعجنات في مخبز',
  'serum': 'تطبيق مصل بقطارة في إضاءة دافئة',
  'serum-blue': 'زجاجة مصل زجاجية على خلفية زرقاء',
  'bridal-makeup': 'خبيرة تضع المكياج لعروس',
  'makeup-brushes': 'فرش مكياج مرتبة للاستخدام',
  'tech-glass': 'أشكال زجاجية زرقاء مضاءة',
  'tech-architecture': 'بنية زجاجية هندسية',
  'tech-purple': 'أشكال مجردة لامعة بالبنفسجي والأزرق'
};
// Specific subjects take precedence over broad industry imagery. Stock remains illustrative.
const subjects: Array<{ industry: string; pattern: RegExp; file: string; alt: string; ar: string }> = [
  { industry: 'jewelry', pattern: /(?:silver.{0,35}(?:earrings?|ear rings?)|(?:earrings?|ear rings?).{0,35}silver|أقراط.{0,30}فضية|اقراط.{0,30}فضية)/i, file: 'silver-earrings', alt: 'Editorial illustration of geometric silver earrings', ar: 'رسم توضيحي لأقراط فضية هندسية' },
  { industry: 'jewelry', pattern: /pearl|perles|لؤلؤ|لآلئ/i, file: 'pearl-necklace', alt: 'Pearl strands resting on dark fabric', ar: 'خيوط لؤلؤ على قماش داكن' },
  { industry: 'jewelry', pattern: /(?:reset|re-set|resetting|re-setting).{0,40}(?:stone|gem)|(?:stone|gem).{0,40}(?:reset|re-set)|إعادة تثبيت|اعادة تثبيت/i, file: 'gemstone-gold', alt: 'A gold gemstone ring on pink stone', ar: 'خاتم ذهبي بحجر كريم على حجر وردي' },
  { industry: 'jewelry', pattern: /silver|cuff|فضة|فضي|أسورة/i, file: 'silver-bracelet', alt: 'A silver open cuff on a pale background', ar: 'سوار فضي مفتوح على خلفية فاتحة' },
  { industry: 'fashion', pattern: /repair|alteration|sewing|sleeve|تعديل|إصلاح|خياطة/i, file: 'sewing', alt: 'A sewing machine stitching fabric', ar: 'آلة خياطة تخيط القماش' },
  { industry: 'fashion', pattern: /raincoat|rain layer|rainwear|outerwear|معطف المطر|ملابس المطر/i, file: 'raincoat-illustration', alt: 'Illustration of a yellow hooded rain jacket', ar: 'رسم توضيحي لمعطف مطر أصفر بغطاء للرأس' },
  { industry: 'restaurant', pattern: /breakfast|mezze|regional café|regional cafe|إفطار|افطار|فطور/i, file: 'mezze', alt: 'Flatbread and vegetable dips on a plate', ar: 'خبز مسطح ومقبلات خضار على طبق' },
  { industry: 'restaurant', pattern: /plant.based|vegan|vegetarian|نباتي/i, file: 'vegetable-salad', alt: 'Vegetables arranged for a fresh salad', ar: 'خضروات مرتبة لتحضير سلطة طازجة' },
  { industry: 'beauty', pattern: /theatrical|stage makeup|stage production|مكياج مسرحي/i, file: 'color-palette', alt: 'A colorful makeup palette', ar: 'لوحة مكياج ملونة' },
  { industry: 'technology', pattern: /(?:document.{0,35}approv|approv.{0,35}document|موافقات المستندات|اعتماد المستندات)/i, file: 'approval-flow', alt: 'Illustration of a request, review and decision workflow', ar: 'رسم توضيحي لمسار الطلب والمراجعة والقرار' },
  { industry: 'technology', pattern: /(?:reporting|analytics|dashboard|inventory software|inventory reporting|تقارير|تحليلات|لوحة معلومات)/i, file: 'reporting-flow', alt: 'Illustrative reporting interface with a chart and review panel', ar: 'واجهة توضيحية للتقارير تتضمن رسماً بيانياً ولوحة مراجعة' },
  { industry: 'technology', pattern: /warehouse|inventory|مستودع|مخزون/i, file: 'warehouse', alt: 'Shelving and stacked boxes in a warehouse aisle', ar: 'رفوف وصناديق في ممر مستودع' },
  { industry: 'technology', pattern: /reporting|analytics|dashboard|تقارير|تحليلات|لوحة معلومات/i, file: 'analytics-screen', alt: 'An analytics dashboard on a laptop screen', ar: 'لوحة تحليلات على شاشة حاسوب محمول' },
  { industry: 'technology', pattern: /\b(?:workflow|automation|operations|software|SaaS)\b|سير العمل|أتمتة|برمجيات/iu, file: 'workflow-workspace', alt: 'Conceptual software workspace with a task queue and review stages', ar: 'تصور لواجهة برمجية تتضمن قائمة مهام ومراحل مراجعة' }
];
// General store categories often describe the sales channel. Resolve an
// editorial subject only when the brief names a recognizable industry.
export function editorialIndustry(category:unknown,brief:string):string|undefined {
  if(typeof category==='string'&&Object.hasOwn(library,category))return category;
  const matches:Array<[string,RegExp]>=[
    ['jewelry',/\b(?:jewel(?:ry|lery)|jewels|earrings|necklaces)\b|مجوهرات|أقراط/iu],
    ['fashion',/\b(?:fashion|eveningwear|clothing|couture)\b|أزياء|ملابس/iu],
    ['restaurant',/\b(?:restaurant|café|cafe|bakery|bistro)\b|مطعم|مقهى/iu],
    ['beauty',/\b(?:beauty|skincare|makeup)\b|تجميل|عناية بالبشرة/iu],
    ['technology',/\b(?:software|SaaS|technology|platform)\b|برمجيات|تقنية/iu]
  ];
  const found=matches.filter(([,pattern])=>pattern.test(brief));
  return found.length===1?found[0][0]:undefined;
}
export function selectEditorialImage(industry: unknown, brief: string, alternate = false, arabic = false) {
  if (typeof industry !== 'string' || !Object.hasOwn(library, industry)) return undefined;
  const subject = subjects.find(item => item.industry === industry && item.pattern.test(brief));
  if (subject && alternate) return undefined;
  if (subject) return { image: '/images/editorial/' + subject.file + (['raincoat-illustration', 'silver-earrings', 'approval-flow', 'reporting-flow', 'workflow-workspace'].includes(subject.file) ? '.svg' : '.jpg'), alt: arabic ? subject.ar : subject.alt };
  const list = library[industry];
  let index = 0;
  if (industry === 'jewelry') {
    if (/necklace|pendant|necklaces|قلادة|قلائد/i.test(brief)) index = 2;
    else if (/gemstone|sapphire|emerald|حجر كريم|أحجار كريمة/i.test(brief)) index = 1;
    else if (/wedding|bridal|engagement|زفاف|خطوبة/i.test(brief)) index = 4;
  } else if (industry === 'fashion' && /modest|hijab|abaya|محتشم/i.test(brief)) index = 2;
  else if (industry === 'fashion' && /evening|gown|couture|سهرة|فساتين السهرة/i.test(brief)) index = 1;
  else if (industry === 'restaurant' && /bakery|bakeries|patisserie|مخبز/i.test(brief)) index = 2;
  else if (industry === 'restaurant' && /fine dining|tasting|chef|gourmet|فاخر/i.test(brief)) index = 1;
  else if (industry === 'beauty' && /bridal|wedding makeup|عروس/i.test(brief)) index = 2;
  else if (industry === 'beauty' && /clinical|blue|science|technology|علمي/i.test(brief)) index = 1;
  else if (industry === 'technology' && /workflow|software|automation|برمجيات/i.test(brief)) index = 2;
  else if (industry === 'technology' && /architecture|building|urban/i.test(brief)) index = 1;
  const alternatives: Record<string, number[]> = {
    jewelry: [2, 5, 3, 0, 5, 1], fashion: [1, 4, 3, 2, 1], restaurant: [1, 0, 3, 2],
    beauty: [1, 0, 3], technology: [1, 2, 0]
  };
  const item = list[alternate ? alternatives[industry][index] : index];
  return { image: '/images/editorial/' + item.file + '.jpg', alt: arabic ? arabicAlt[item.file] : item.alt, ...(['gold-chain','food-plating'].includes(item.file) ? { focalY: 85 } : {}) };
}
