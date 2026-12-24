import { buildVisualReviewPayload } from '../src/visual-review-request';

describe('visual review request',()=>{
  it('mentions JSON in an input message for JSON mode and preserves image evidence',()=>{
    const frames=[{pageId:'home',device:'mobile' as const,image:'data:image/png;base64,AAAA'}];
    const payload=buildVisualReviewPayload('gpt-5.4-mini-2026-03-17',{pages:[{id:'home'}]},frames);
    expect(payload.text.format.type).toBe('json_object');
    expect(payload.input[0].content[0]).toMatchObject({type:'input_text',text:expect.stringMatching(/json/i)});
    expect(payload.input[0].content[2]).toEqual({type:'input_image',image_url:frames[0].image,detail:'low'});
  });
});
