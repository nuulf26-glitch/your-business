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
export function selectEditorialImage(industry: unknown, brief: string, alternate = false, arabic = false) {
  if (typeof industry !== 'string' || !Object.hasOwn(library, industry)) return undefined;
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
