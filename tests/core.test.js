const {test} = require('node:test');
const assert = require('node:assert/strict');
const F = require('../core.js');
const item = (id,category,occasion='Casual',extra={}) => ({id,name:id,category,occasion,color:'Red',image:'data:image/png;base64,aGVsbG8=',...extra});
const wardrobe = [item('tee','Tops'),item('jeans','Bottoms'),item('sneakers','Shoes'),item('jacket','Layers'),item('dress','Dresses','Going out')];
const normalized = (items=wardrobe) => F.validate({items,outfits:[]});
test('old closets gain history, availability and plans without losing IDs',()=>{const s=normalized();assert.equal(s.items[0].id,'tee');assert.equal(s.items[0].availability,'unknown');assert.deepEqual(s.items[0].wears,[]);assert.deepEqual(s.plans,[]);});
test('every suggestion uses only cataloged IDs and supplies a full base and shoes',()=>{const result=F.suggest(normalized().items);assert.ok(result.looks.length);for(const look of result.looks){assert.ok(look.itemIds.every(id=>wardrobe.some(i=>i.id===id)));assert.ok(look.itemIds.includes('tee'));assert.ok(look.itemIds.includes('jeans'));assert.ok(look.itemIds.includes('sneakers'));}});
test('chilly dinner adds a real layer',()=>{const {looks}=F.suggest(normalized().items,{occasion:'Going out',weather:'cold'});assert.ok(looks[0].itemIds.includes('dress'));assert.ok(looks[0].itemIds.includes('jacket'));});
test('missing chilly layer produces an explicit gap',()=>{assert.equal(F.suggest(wardrobe.filter(i=>i.category!=='Layers'),{weather:'cold'}).looks.length,0);});
test('laundry pieces never appear in suggestions',()=>{assert.equal(F.suggest(wardrobe.map(i=>i.id==='tee'?{...i,availability:'laundry'}:i)).looks.length,0);});
test('formal attire is never inferred from a work outfit',()=>{const r=F.suggest(wardrobe,{occasion:'Formal'});assert.equal(r.looks.length,0);assert.match(r.message,/not a substitute/);});
test('formal items and outfits survive backup and require formal shoes and layers',()=>{
  const pieces=[item('gown','Dresses','Formal'),item('heels','Shoes','Formal'),item('coat','Layers','Formal',{rainReady:true}),...wardrobe];
  const saved={items:pieces,outfits:[{id:'formal-look',name:'Gala',occasion:'Formal',itemIds:['gown','heels']}]};
  const restored=F.validate(JSON.parse(JSON.stringify(F.validate(saved))));
  const {looks}=F.suggest(restored.items,{occasion:'Formal',weather:'cold',rain:true});
  assert.ok(looks.length);
  assert.ok(looks.every(l=>l.rain&&l.weather==='cold'&&l.itemIds.includes('coat')&&l.itemIds.includes('heels')&&!l.itemIds.includes('sneakers')));
  assert.equal(F.suggest(pieces.filter(i=>i.id!=='heels'),{occasion:'Formal'}).looks.length,0);
  assert.equal(F.suggest(pieces.filter(i=>i.id!=='coat'),{occasion:'Formal',weather:'cold'}).looks.length,0);
});
test('rain remains independent of temperature conditions',()=>{
  const rainLayer = item('shell','Layers','Casual',{rainReady:true});
  for(const weather of ['cold','mild','hot']) {
    const {looks}=F.suggest([...wardrobe,rainLayer],{weather,rain:true});
    assert.ok(looks.length);
    assert.ok(looks.every(l=>l.rain&&l.weather===weather&&l.itemIds.includes('shell')&&!l.itemIds.includes('jacket')&&!l.suggestedRainJacket));
  }
});
test('rain suggestions include a standard jacket when the wardrobe has no available rain layer',()=>{
  const shell = item('shell','Layers','Casual',{name:'Rain jacket',availability:'laundry'});
  const {looks} = F.suggest([...wardrobe,shell],{weather:'mild',rain:true});
  assert.ok(looks.length);
  assert.ok(looks.every(look=>look.suggestedRainJacket && !look.itemIds.includes(shell.id)));
  assert.equal(F.suggest([...wardrobe,shell],{weather:'mild'}).looks[0].suggestedRainJacket,false);
});
test('empty closet produces a useful gap rather than an invented item',()=>assert.equal(F.suggest([]).looks.length,0));
test('missing shoes prevents an incomplete recommendation',()=>assert.equal(F.suggest(wardrobe.filter(i=>i.category!=='Shoes')).looks.length,0));
test('hot recommendations do not add a layer',()=>assert.ok(F.suggest(wardrobe,{weather:'hot'}).looks.every(l=>!l.itemIds.includes('jacket'))));
test('suggestions pair one color family with neutrals and skip conflicting layers',()=>{
  const pieces = [
    item('tank','Tops','Workout',{color:'Forest Green'}),
    item('berry-shorts','Bottoms','Workout',{color:'Dusty Berry'}),
    item('green-leggings','Bottoms','Workout',{color:'Sage Green'}),
    item('white-trainers','Shoes','Workout',{color:'White'}),
    item('lavender-zip','Layers','Workout',{color:'Lavender Gray'}),
    item('white-zip','Layers','Workout',{color:'White'})
  ];
  const options = {occasion:'Workout',weather:'cold'};
  const {looks} = F.suggest(pieces,options);
  assert.deepEqual(looks.map(look=>look.itemIds),[['tank','green-leggings','white-trainers','white-zip']]);
  assert.match(F.suggest(pieces.filter(piece=>piece.id!=='white-zip'),options).message,/No color-coordinated outfit/);
});
test('recency signals favor underused pieces',()=>{const pieces=[...wardrobe,item('fresh-top','Tops','Casual',{wears:[]})].map(i=>i.id==='tee'?{...i,wears:[F.day()]}:i);assert.equal(F.suggest(pieces).looks[0].itemIds[0],'fresh-top');});
test('at most three proposals are returned',()=>{const pieces=[...wardrobe,...Array.from({length:10},(_,n)=>item(`top-${n}`,'Tops'))];assert.equal(F.suggest(pieces).looks.length,3);});
test('duplicate IDs are rejected',()=>assert.throws(()=>normalized([wardrobe[0],wardrobe[0]]),/Duplicate/));
test('dangling outfit references are rejected',()=>assert.throws(()=>F.validate({items:wardrobe,outfits:[{id:'o',name:'Look',occasion:'Casual',itemIds:['not-owned']}]}),/missing/));
test('empty outfits and duplicate selected pieces are rejected',()=>{for(const itemIds of [[],['tee','tee']])assert.throws(()=>F.validate({items:wardrobe,outfits:[{id:'o',name:'Look',occasion:'Casual',itemIds}]}));});
test('invalid dates and future wear logs are rejected',()=>{assert.equal(F.dateOK('2026-02-30'),false);assert.throws(()=>normalized([item('a','Tops','Casual',{wears:['2099-01-01']})]));});
test('calendar references must resolve to a saved look',()=>assert.throws(()=>F.validate({items:wardrobe,outfits:[],plans:[{id:'p',date:F.day(),outfitId:'missing'}]}),/Calendar/));
test('valid calendar data survives a backup round trip',()=>{const s={items:wardrobe,outfits:[{id:'o',name:'Dinner',occasion:'Going out',itemIds:['dress','sneakers']}],plans:[{id:'p',date:F.day(),outfitId:'o'}]};assert.deepEqual(F.validate(JSON.parse(JSON.stringify(F.validate(s)))),F.validate(s));});
test('external image URLs and unknown availability are rejected',()=>{assert.throws(()=>normalized([item('a','Tops','Casual',{image:'https://example.com/photo.png'})]));assert.throws(()=>normalized([item('a','Tops','Casual',{availability:'maybe'})]));});
test('30 day threshold is inclusive, and dates are timezone independent',()=>{assert.equal(F.underused({wears:['2026-01-01']},'2026-01-31'),true);assert.equal(F.underused({wears:['2026-01-02']},'2026-01-31'),false);});

test('Workout is saved and uses workout-tagged pieces, shoes, and chilly layers',()=>{
  const workoutItems = [item('tank','Tops','Workout'),item('leggings','Bottoms','Workout'),item('trainers','Shoes','Workout'),item('shell','Layers','Workout')];
  const saved = {items:[...workoutItems,...wardrobe],outfits:[{id:'gym',name:'Gym',occasion:'Workout',itemIds:['tank','leggings','trainers']}]};
  const restored = F.validate(JSON.parse(JSON.stringify(F.validate(saved))));
  assert.equal(restored.outfits[0].occasion,'Workout');
  assert.deepEqual(F.suggest(restored.items,{occasion:'Workout',weather:'cold'}).looks[0].itemIds,['tank','leggings','trainers','shell']);
  assert.equal(F.suggest(restored.items.filter(item=>item.id!=='trainers'),{occasion:'Workout'}).looks.length,0);
});
test('a personal piece can be saved and suggested from its product link alone',()=>{
  const C = require('../core.js');
  const productUrl = 'https://www.revolve.com/citizens-of-humanity-kayla-shirt-in-optic-white/dp/CITI-WS83/?d=Womens';
  assert.deepEqual(C.productDetails(productUrl),{name:'Citizens Of Humanity Kayla Shirt',category:'Tops',color:'Optic White'});
  const top = {id:'linked',name:'Kayla Shirt',color:'White',category:'Tops',occasion:'Work',origin:'owned',image:'',productUrl};
  const boots = {...top,id:'boots',category:'Shoes',name:'Boots',productUrl:'https://shop.example/boots'};
  const pants = {...top,id:'pants',category:'Bottoms',name:'Trousers',productUrl:'https://shop.example/trousers'};
  const wardrobe = C.validate({items:[top,boots,pants],outfits:[]});
  assert.equal(wardrobe.items[0].productUrl,productUrl);
  assert.deepEqual(C.suggest(wardrobe.items,{occasion:'Work'}).looks[0].itemIds,['linked','pants','boots']);
  assert.throws(()=>C.validate({items:[{...top,productUrl:'javascript:alert(1)'}],outfits:[]}),/invalid data/);
  assert.throws(()=>C.validate({items:[{...top,productUrl:undefined}],outfits:[]}),/invalid data/);
});
