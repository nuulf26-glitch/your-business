import { storyComposition, validateStorySpec } from '../src/editorial-story';

describe('editable image stories', () => {
  it('uses the available image count and never creates assets', () => {
    expect(storyComposition('gallery', 3, 'sequence', 'wide')).toEqual({layout:'sequence',mobile:'wide',side:'start'});
    expect(storyComposition('gallery', 2, 'sequence', 'inset')).toEqual({layout:'diptych',mobile:'inset',side:'start'});
    expect(storyComposition('about', 1, 'diptych', 'wide')).toEqual({layout:'plate',mobile:'wide',side:'start'});
    expect(storyComposition('about', 0, 'plate', 'wide')).toBeUndefined();
    expect(storyComposition('contact', 3, 'sequence', 'wide')).toBeUndefined();
  });
  it('uses direction for older drafts and rejects unbounded instructions', () => {
    expect(storyComposition('text', 1, undefined, undefined, {profile:'objects',imageTreatment:'environment'}))
      .toEqual({layout:'margin',mobile:'wide',side:'start'});
    expect(() => validateStorySpec({type:'text',storySpec:{layout:'plate',mobile:'wide'}})).not.toThrow();
    expect(() => validateStorySpec({type:'text',storySpec:{layout:'plate',mobile:'wide',css:'x'}})).toThrow();
    expect(() => validateStorySpec({type:'contact',storySpec:{layout:'plate',mobile:'wide'}})).toThrow();
    expect(() => validateStorySpec({type:'gallery',storySpec:{layout:'html',mobile:'wide'}})).toThrow();
  });
});
