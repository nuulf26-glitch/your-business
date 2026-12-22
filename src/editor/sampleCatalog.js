// Illustrative editor-only examples. These records never enter checkout or the public catalog.
const examples = {
  fashion: [['Evening dress','fashion-evening'],['Tailored outfit','modest-fashion'],['Editorial dress','fashion-dress']],
  jewelry: [['Statement ring','filigree-ring'],['Pendant necklace','filigree-necklace'],['Gemstone ring','gemstone-gold']],
  beauty: [['Serum','serum'],['Daily serum','serum-blue'],['Makeup brush set','makeup-brushes']],
  retail: [['Sample item A',null],['Sample item B',null],['Sample item C',null]]
};
const arNames = {
  fashion:['فستان سهرة','إطلالة رسمية','فستان تحريري'], jewelry:['خاتم بارز','قلادة','خاتم بحجر كريم'],
  beauty:['مصل','مصل يومي','مجموعة فرش مكياج'],retail:['منتج تجريبي أ','منتج تجريبي ب','منتج تجريبي ج']
};
export function sampleCatalog(industry, language) {
  const key=Object.hasOwn(examples,industry)?industry:'retail';
  return examples[key].map(([name,image],index)=>({id:`sample-${index}`,name:language==='ar'?arNames[key][index]:name,
    sellingPrice:[85,120,65][index],currency:'USD',category:language==='ar'?'أمثلة':'Examples',
    ...(image?{imageUrl:`/images/editorial/${image}.jpg`}:{}),sample:true}));
}
