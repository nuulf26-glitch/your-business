import test from 'node:test';
import assert from 'node:assert/strict';
import { browseCatalog, catalogCategories, selectCatalogView, relatedCatalog } from '../src/services/catalogBrowse.js';
import { sampleCatalog } from '../src/editor/sampleCatalog.js';
const products=[{id:'a',name:'Dress',category:'Evening',sellingPrice:90,featured:true,createdAt:'2025-01-01'},
 {id:'b',name:'Coat',category:'Outerwear',sellingPrice:50,createdAt:'2026-01-01'},
 {id:'c',name:'Gown',category:'Evening',sellingPrice:75,createdAt:'2025-06-01'}];
test('catalog browsing, price sorting, category and related items use actual inventory',()=>{
 assert.deepEqual(browseCatalog(products,{query:'dress'}).map(p=>p.id),['a']);
 assert.deepEqual(browseCatalog(products,{category:'Evening',sort:'price-asc'}).map(p=>p.id),['c','a']);
 assert.deepEqual(catalogCategories(products),['Evening','Outerwear']);
 assert.deepEqual(selectCatalogView(products,'featured').map(p=>p.id),['a']);
 assert.deepEqual(selectCatalogView(products,'new').map(p=>p.id),['b','c','a']);
 assert.deepEqual(relatedCatalog(products,products[0]).map(p=>p.id),['c']);
 assert.ok(sampleCatalog('fashion','ar').every(p=>p.sample===true));
});
