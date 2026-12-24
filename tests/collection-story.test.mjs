import test from 'node:test';
import assert from 'node:assert/strict';
import { collectionStoryProduct } from '../src/editor/collectionStory.js';

test('collection stories use only exact active merchant matches and their own images', () => {
  const products = [
    {id:'hidden',status:'hidden',productDetails:{collection:'Studio'},imageUrl:'https://example.test/hidden.jpg'},
    {id:'other',productDetails:{collection:'Studio 2'},imageUrl:'https://example.test/other.jpg'},
    {id:'plain',productDetails:{collection:'Studio'},imageUrl:'https://example.test/plain.jpg'},
    {id:'featured',featured:true,productDetails:{collection:'Studio'},imageUrl:'https://example.test/featured.jpg'},
  ];
  const result=collectionStoryProduct('  STUDIO ',products);
  assert.equal(result.product.id,'featured');
  assert.equal(result.image.url,'https://example.test/featured.jpg');
  assert.equal(collectionStoryProduct('Stud',products),null);
  assert.equal(collectionStoryProduct('Studio',[{id:'unsafe',productDetails:{collection:'Studio'},imageUrl:'javascript:alert(1)'}]),null);
});
