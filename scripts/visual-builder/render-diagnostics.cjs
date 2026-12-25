// Runs inside the isolated browser. Only reports section IDs and measured
// image clipping. It never reads image pixels, URLs or merchant text.
function measureMobileStoryCrops(){
  return [...document.querySelectorAll('.cyb-story-composition[data-story-section]')].flatMap(story=>{
    const clipped=[...story.querySelectorAll('.cyb-story-plate img')].some(img=>{
      const rect=img.getBoundingClientRect(),fit=getComputedStyle(img).objectFit;
      if(!img.naturalWidth||!img.naturalHeight||rect.width<1||rect.height<1||!['cover','fill'].includes(fit))return false;
      const natural=img.naturalWidth/img.naturalHeight,box=rect.width/rect.height;
      return Math.min(natural/box,box/natural)<0.65;
    });
    return clipped&&story.dataset.storySection?[story.dataset.storySection]:[];
  }).slice(0,200);
}
// Measure generated section padding without collecting text or media.
function measureSectionSpacing(){
  return [...document.querySelectorAll('.cyb-section[data-cyb-section-id]')].flatMap(el=>{
    const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
    if(rect.width<1||rect.height<1||style.display==='none')return [];
    return [{id:el.dataset.cybSectionId,top:Math.round(parseFloat(style.paddingTop)||0),
      bottom:Math.round(parseFloat(style.paddingBottom)||0)}];
  }).slice(0,400);
}
module.exports={measureMobileStoryCrops,measureSectionSpacing};
