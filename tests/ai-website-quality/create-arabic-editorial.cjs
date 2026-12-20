// Hand-authored, non-billable Arabic fixture for directional layout review.
const fs = require('node:fs');
const { buildAiWebsite } = require('../../backend/dist/ai-website-builder.js');
const pages = {
 home: { heading: 'مجوهرات ذهبية بتصاميم خاصة', intro: 'تعرّف على خدمة تصميم المجوهرات حسب الطلب.' },
 about: { heading: 'عن الاستوديو', intro: 'نناقش تفاصيل التصميم معك قبل بدء العمل.' },
 offering: { heading: 'خدمات التصميم', intro: 'استفسر عن تصميم قطعة تناسب طلبك.' },
 contact: { heading: 'تواصل معنا', intro: 'أرسل تفاصيل استفسارك عبر النموذج.' }
};
const { model } = buildAiWebsite({ industry:'jewelry', features:{commerce:true,booking:true}, pages }, 'استوديو المجوهرات', 'مجوهرات ذهبية حسب الطلب باللغة العربية');
fs.writeFileSync('tests/ai-website-quality/arabic-editorial.json',JSON.stringify([{id:'arabic-jewelry',source:'manual Arabic fixture',model}],null,2)+'\n');
