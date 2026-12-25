import { buildVisualReviewPayload, normalizeVisualAssessment } from '../src/visual-review-request';
import { VISUAL_CRITERIA } from '../src/visual-correction-pipeline';

describe('visual review request',()=>{
  it('mentions JSON in an input message for JSON mode and preserves image evidence',()=>{
    const frames=[{pageId:'home',device:'mobile' as const,image:'data:image/png;base64,AAAA'}];
    const payload=buildVisualReviewPayload('gpt-5.4-mini-2026-03-17',{pages:[{id:'home'}]},frames);
    expect(payload.text.format.type).toBe('json_object');
    expect(payload.input[0].content[0]).toMatchObject({type:'input_text',text:expect.stringMatching(/json/i)});
    expect(payload.input[0].content[2]).toEqual({type:'input_image',image_url:frames[0].image,detail:'original'});
  });
  it('normalizes case-insensitive criteria and explicit unscored evidence',()=>{
    const criteria=VISUAL_CRITERIA.map((name,index)=>({name:index===12?'SEO':name.toUpperCase(),
      score:index===8?null:8,evidence:index===8?null:'Visible evidence.'}));
    const review=normalizeVisualAssessment({findings:[],corrections:[],criteria});
    expect(review.criteria).toHaveLength(13);
    expect(review.criteria.at(-1)).toEqual({name:'SEO',score:8,evidence:'Visible evidence.'});
    expect(review.criteria.find((entry:any)=>entry.name==='accessibility')).toEqual({
      name:'accessibility',score:null,evidence:'Evidence unavailable.'
    });
  });
  it('supplies only the merchant product facts visible in the reviewed frames',()=>{
    const frames=[{pageId:'product:one',device:'desktop' as const,image:'data:image/jpeg;base64,AAAA'}];
    const payload=buildVisualReviewPayload('model',{pages:[{id:'home'}]},frames,[
      {id:'one',name:'Silver ring',sellingPrice:120,stock:3},
      {id:'two',name:'Unrelated product',sellingPrice:999}
    ]);
    const text=JSON.stringify(payload.input[0].content[0]);
    expect(text).toContain('Silver ring');
    expect(text).toContain('120');
    expect(text).not.toContain('Unrelated product');
    expect(payload.input[0].content[2]).toMatchObject({image_url:frames[0].image});
  });
  it('rejects a missing or duplicated criterion without altering the target',()=>{
    const criteria=VISUAL_CRITERIA.map(name=>({name,score:8,evidence:'Evidence.'}));
    expect(()=>normalizeVisualAssessment({findings:[],corrections:[],criteria:criteria.slice(1)})).toThrow();
    expect(()=>normalizeVisualAssessment({findings:[],corrections:[],criteria:[...criteria,criteria[0]]})).toThrow();
  });
  it('does not count a score with blank evidence',()=>{
    const criteria=VISUAL_CRITERIA.map(name=>({name,score:9.5,evidence:'  '}));
    const review=normalizeVisualAssessment({findings:[],corrections:[],criteria});
    expect(review.criteria.every((c:{score:number|null})=>c.score===null)).toBe(true);
  });
});

it('limits review context to visible pages and advertises native grid and mobile actions',()=>{
  const model={brandName:'Studio',folioSystem:'folio-v1',pages:[
    {id:'home',sections:[{id:'g',type:'group',children:[{id:'a',type:'text'},{id:'b',type:'text'}]},
      {id:'gallery',type:'gallery',media:[{type:'image'},{type:'image'}],storySpec:{layout:'diptych',mobile:'wide'}}]},
    {id:'private',sections:[{id:'secret',type:'text',body:'Unrelated page'}]}
  ]};
  const payload=buildVisualReviewPayload('model',model,[{pageId:'home',device:'mobile',image:'data:image/png;base64,AAAA'}]);
  const context=JSON.stringify(payload.input[0].content[0]);
  expect(context).toContain('grid');
  expect(context).toContain('stack');
  expect(context).not.toContain('Unrelated page');
});
