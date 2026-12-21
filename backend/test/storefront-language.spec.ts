import { publishedStoreLanguage } from '../src/storefront-language';

describe('published storefront language', () => {
  it.each([
    [{language:'ar'},'ar'], [{language:'en'},'en'], [{language:'fr'},'en'],
    [null,'en'], [[], 'en'], ['ar','en']
  ])('resolves only a supported published language', (published,expected) => {
    expect(publishedStoreLanguage(published)).toBe(expected);
  });
});
