import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {categories} from '../src/services/catalog.js';
test('every draft supports six players with subject-specific local artwork',()=>{
 assert.equal(categories.length,14);
 const all=categories.flatMap(c=>c.cards);
 assert.equal(all.length,354);
 assert.equal(new Set(all.map(c=>c.id)).size,all.length);
 for(const id of ['cartoons','superheroes','indianfood','bollywood','cricket','india','animals','gaming'])assert.ok(categories.some(c=>c.id===id),id);
 for(const category of categories){
  assert.ok(category.cards.length>=24,category.id);
  for(const card of category.cards){
   assert.ok(card.imageUrl?.startsWith('/cards/'),`Missing cached image: ${card.name}`);
   assert.ok(existsSync(new URL(`../../frontend/public${card.imageUrl}`,import.meta.url)),card.name);
   assert.match(card.imageSource||'',/^https:\/\/(en\.wikipedia\.org|commons\.wikimedia\.org)\/wiki\//,`Missing attribution: ${card.name}`);
  }
 }
});
test('ice cream and burgers never reuse each other’s artwork',()=>{
 const cards=categories.find(c=>c.id==='food').cards;
 const ice=cards.find(c=>c.name==='Ice cream'),burger=cards.find(c=>c.name==='Hamburger');
 assert.notEqual(ice.imageUrl,burger.imageUrl);
 assert.match(ice.imageSource,/Ice_cream/);
 assert.match(burger.imageSource,/Hamburger/);
});
