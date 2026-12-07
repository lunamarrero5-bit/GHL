const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const P=require('../photo-studio.js'),D=require('../demo.js'),F=require('../core.js');
const items=()=>F.validate({items:D.wardrobe(),outfits:[]}).items;
const casual=()=>items().filter(i=>P.outfits.casual.includes(i.id));
test('all twelve demo combinations match validated wardrobe records regardless of selection order',()=>{
  for(const shape of ['balanced','straight','curve'])for(const [key,ids] of Object.entries(P.outfits)){
    const selection=items().filter(i=>ids.includes(i.id)).reverse();
    assert.equal(P.lookup({shape},selection,{allowDemo:true})?.src,`assets/studio/photos/${shape}-${key}.png`);
  }
});
test('own wardrobes and incomplete demo outfits cannot show a styled sample photograph',()=>{
  assert.equal(P.lookup({},casual()),null);
  assert.equal(P.lookup({},casual().slice(1),{allowDemo:true}),null);
  assert.equal(P.lookup({},casual().map(i=>({...i,origin:'owned'})),{allowDemo:true}),null);
});
test('modified source photos, placements and live editor overrides fall back to placement',()=>{
  const a=casual();a[0].fitting.x=12;assert.equal(P.lookup({},a,{allowDemo:true}),null);
  const b=casual();b[0].image='replacement.png';assert.equal(P.lookup({},b,{allowDemo:true}),null);
  assert.equal(P.lookup({},casual(),{allowDemo:true,overrides:{'demo-top':{}}}),null);
  assert.equal(P.lookup({shape:'unknown'},casual(),{allowDemo:true}),null);
});
test('each styled photograph is bundled as an RGBA PNG on the shared canvas',()=>{
  assert.equal(P.images.length,12);
  for(const file of P.images){const data=fs.readFileSync(path.join(__dirname,'..',file));
    assert.equal(data.readUInt32BE(16),984);assert.equal(data.readUInt32BE(20),1599);assert.equal(data[25],6);
  }
});

test('the fitted tee layer is limited to the original demo tee on the standard model',()=>{
  const tee = items().find(item=>item.id==='demo-top');
  const layer = P.fittedLayer('balanced',tee);
  assert.equal(layer.src,P.lookup({},casual(),{allowDemo:true}).src);
  assert.match(layer.clipPath,/^polygon\(/);
  assert.equal(P.fittedLayer('curve',tee),null);
  assert.equal(P.fittedLayer('balanced',{...tee,origin:'owned'}),null);
  assert.equal(P.fittedLayer('balanced',{...tee,fitting:{...tee.fitting,x:5}}),null);
});

test('the fitted trousers use their own outline from the standard casual photo',()=>{
  const trousers = items().find(item=>item.id==='demo-pants');
  const tee = items().find(item=>item.id==='demo-top');
  const layer = P.fittedLayer('balanced',trousers);
  assert.equal(layer.src,P.fittedLayer('balanced',tee).src);
  assert.match(layer.clipPath,/^polygon\(/);
  assert.notEqual(layer.clipPath,P.fittedLayer('balanced',tee).clipPath);
  assert.equal(P.fittedLayer('balanced',{...trousers,image:'replacement.png'}),null);
});

test('the ivory blazer layer comes from the styled blazer photograph',()=>{
  const blazer = items().find(item=>item.id==='demo-blazer');
  const layer = P.fittedLayer('balanced',blazer);
  assert.equal(layer.src,'assets/studio/photos/balanced-casual-layer.png');
  assert.match(layer.clipPath,/^polygon\(/);
  assert.equal(P.fittedLayer('balanced',{...blazer,origin:'owned'}),null);
  const tee = items().find(item=>item.id==='demo-top');
  const underBlazer = P.fittedLayer('balanced',tee,{underBlazer:true});
  assert.equal(underBlazer.src,P.fittedLayer('balanced',tee).src);
  assert.notEqual(underBlazer.clipPath,P.fittedLayer('balanced',tee).clipPath);
});

test('the fitted dress can be worn as a single layer without adding the shoes',()=>{
  const dress = items().find(item=>item.id==='demo-dress');
  const layer = P.fittedLayer('balanced',dress);
  assert.equal(layer.src,'assets/studio/photos/balanced-dress.png');
  assert.match(layer.clipPath,/^polygon\(/);
  assert.equal(P.lookup({},[dress],{allowDemo:true}),null);
  assert.equal(P.fittedLayer('balanced',{...dress,origin:'owned'}),null);
});

test('fitted sneakers sit on the bare ankles or beneath the trouser hems',()=>{
  const shoes = items().find(item=>item.id==='demo-shoes');
  const layer = P.fittedLayer('balanced',shoes);
  const underTrousers = P.fittedLayer('balanced',shoes,{withTrousers:true});
  assert.equal(layer.src,'assets/studio/photos/balanced-dress.png');
  assert.equal(underTrousers.src,'assets/studio/photos/balanced-casual.png');
  assert.notEqual(layer.clipPath,underTrousers.clipPath);
  assert.equal(layer.baseClipPath,underTrousers.baseClipPath);
  assert.equal(P.lookup({},[shoes],{allowDemo:true}),null);
});

test('the Caprice heels have a fitted asset on the standard pose canvas',()=>{
  const heels = items().find(item=>item.id===D.capriceHeelId);
  const layer = P.fittedLayer('balanced',heels);
  assert.equal(layer.behindClothes,true);
  assert.ok(layer.baseClipPath);
  const png = fs.readFileSync(path.join(__dirname,'..',layer.src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[984,1599,6]);
  assert.equal(P.lookup({},[heels],{allowDemo:true}),null);
});

test('the Paisleigh skirt has a fitted demo layer and uses the bottoms slot',()=>{
  const skirt = items().find(item=>item.id===D.paisleighSkirtId);
  const layer = P.fittedLayer('balanced',skirt);
  assert.equal(skirt.category,'Bottoms');
  assert.match(layer.clipPath,/^polygon\(/);
  const png = fs.readFileSync(path.join(__dirname,'..',layer.src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[984,1599,6]);
});

test('the Soriya top has a fitted layer and a narrower outline beneath the blazer',()=>{
  const top = items().find(item=>item.id===D.soriyaTopId);
  const layer = P.fittedLayer('balanced',top);
  assert.equal(top.category,'Tops');
  assert.notEqual(layer.clipPath,P.fittedLayer('balanced',top,{underBlazer:true}).clipPath);
  const png = fs.readFileSync(path.join(__dirname,'..',layer.src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[984,1599,6]);
});

test('the eyelet shorts use a fitted bottoms layer and the Soriya styling reference',()=>{
  const shorts = items().find(item=>item.id===D.soriyaShortsId);
  const layer = P.fittedLayer('balanced',shorts);
  assert.equal(shorts.category,'Bottoms');
  assert.equal(D.sources[shorts.id].url,D.sources[D.soriyaTopId].url);
  assert.match(layer.clipPath,/^polygon\(/);
  const png = fs.readFileSync(path.join(__dirname,'..',layer.src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1004,1567,6]);
});

test('the rain jacket and coordinated workout separates have fitted layers',()=>{
  const fitted = id=>P.fittedLayer('balanced',items().find(item=>item.id===id));
  const jacket=fitted('demo-rain-jacket'),tank=fitted('demo-workout-tank'),leggings=fitted('demo-workout-leggings');
  assert.equal(tank.src,leggings.src);
  assert.notEqual(tank.clipPath,leggings.clipPath);
  assert.notEqual(jacket.src,tank.src);
  assert.equal(leggings.legMaskEnd,'90.65%');
  for(const layer of [jacket,tank]) {
    const png=fs.readFileSync(path.join(__dirname,'..',layer.src));
    assert.equal(png[25],6);
  }
});

test('demo suggestions match outfit-level occasion, temperature, and sheltered rain tags',()=>{
  const suggest = (occasion,weather,rain=false) => P.suggest(items(),{occasion,weather,rain}).looks.map(look=>look.key);
  assert.deepEqual(suggest('Casual','mild'),['casual','casual-layer','darden-crewneck-denim','harper-kayla','soriya-eyelet','rain-workout']);
  assert.deepEqual(suggest('Work','mild'),['casual-layer','harper-kayla']);
  assert.deepEqual(suggest('Going out','hot'),['dress','navy-midi-heels','soriya-skirt','satin-heels']);
  assert.deepEqual(suggest('Going out','cold'),['dress-layer','navy-midi-blazer','satin-blazer-heels']);
  assert.deepEqual(suggest('Work','cold'),['casual-layer','oatmeal-knit-boots','lexi-kayla-layer']);
  assert.ok(suggest('Going out','mild').includes('lexi-kayla'));
  assert.ok(!suggest('Going out','hot').includes('lexi-kayla'));
  assert.deepEqual(suggest('Casual','cold',true),['espresso-rain-trench','rain-workout','casual-layer','oatmeal-knit-boots','lexi-kayla-layer']);
  assert.deepEqual(suggest('Workout','hot'),['forest-workout','berry-studio-set','indoor-workout']);
  assert.deepEqual(suggest('Workout','mild',true),['rain-workout','berry-studio-set']);
  assert.deepEqual(suggest('Going out','mild',true),['navy-midi-rain-trench','satin-heels']);
  assert.deepEqual(suggest('Formal','mild'),['navy-midi-blazer','navy-midi-heels','satin-heels']);
  const rainLook = P.suggest(items(),{occasion:'Workout',weather:'mild',rain:true}).looks[0];
  assert.ok(rainLook.itemIds.includes('demo-rain-jacket'));
  assert.ok(rainLook.itemIds.includes('demo-workout-leggings'));
  const dryWardrobe=items().map(item=>item.id==='demo-blazer'?{...item,availability:'laundry'}:item);
  assert.deepEqual(P.suggest(dryWardrobe,{occasion:'Work',weather:'mild'}).looks.map(look=>look.key),['harper-kayla']);
});

test('demo and personal wardrobes provide the same fitted looks across conditions',()=>{
  const wardrobe = items();
  const samples = F.validate({items:P.missingWardrobeSamples([]),outfits:[]}).items;
  for (const occasion of F.occasions) for (const weather of ['cold','mild','hot']) for (const rain of [false,true]) {
    const {looks} = P.suggest(wardrobe,{occasion,weather,rain});
    const scenario = `${occasion} / ${weather} / ${rain?'rain':'dry'}`;
    assert.ok(looks.length,scenario);
    const personal = P.suggest(samples,{occasion,weather,rain,useSamples:true}).looks;
    assert.deepEqual(personal,looks.map(look=>({...look,itemIds:look.itemIds.map(id=>`sample-${id}`)})),scenario);
    for (const look of looks) {
      const pieces = look.itemIds.map(id=>wardrobe.find(item=>item.id===id));
      assert.ok(!rain || (look.style.rainLayer && pieces.some(F.isRainLayer)),scenario);
      assert.ok(pieces.every(item=>P.fittedLayer('balanced',item)),scenario);
      assert.ok(F.colorsMatch(pieces),`${scenario} / ${look.name}`);
      assert.ok(pieces.some(item=>item.category==='Shoes'),scenario);
      assert.ok(pieces.some(item=>item.category==='Dresses') ||
        (pieces.some(item=>item.category==='Tops') && pieces.some(item=>item.category==='Bottoms')),scenario);
    }
  }
});

test('ankle boots sit below other layers and both denim washes mask the underlying legs',()=>{
  const wardrobe = items();
  const layer = id=>P.fittedLayer('balanced',wardrobe.find(item=>item.id===id));
  const boots = layer(D.knitwearIds.boots);
  assert.ok(boots.behindClothes && boots.baseClipPath);
  for (const id of [D.denimIds.harper,D.denimIds.lexi]) assert.match(layer(id).legMaskEnd,/^\d+(?:\.\d+)?%$/);
  for (const id of Object.values(D.knitwearIds)) assert.ok(fs.existsSync(path.join(__dirname,'..',layer(id).src)));
});

test('both denim washes and both Kayla shirts have distinct fitted images',()=>{
  const layers = Object.values(D.denimIds).map(id=>P.fittedLayer('balanced',items().find(item=>item.id===id)));
  assert.equal(new Set(layers.map(layer=>layer.src)).size,4);
  for(const layer of layers) {
    assert.match(layer.clipPath,/^polygon\(/);
    assert.equal(fs.readFileSync(path.join(__dirname,'..',layer.src))[25],6);
  }
});

test('a matched product link shares the fitted preview without changing personal ownership',()=>{
  const productUrl = 'https://www.revolve.com/citizens-of-humanity-kayla-shirt-in-optic-white/dp/CITI-WS83/?d=Womens';
  const original = items().find(item=>item.id===D.denimIds.kaylaWhite);
  const linked = {id:'my-shirt',category:'Tops',origin:'owned',image:'',productUrl};
  assert.equal(D.productReference(productUrl).id,original.id);
  assert.equal(D.productImage(productUrl),original.image);
  assert.deepEqual(P.fittedProductLayer('balanced',linked),P.fittedLayer('balanced',original));
  assert.equal(P.fittedProductLayer('balanced',{...linked,category:'Layers'}),null);
  assert.equal(P.fittedProductLayer('balanced',{...linked,image:'data:image/jpeg;base64,AA=='}),null);
  assert.equal(P.fittedProductLayer('balanced',{...linked,productUrl:'https://revolve.com.example/dp/CITI-WS83/'}),null);
  assert.equal(P.lookup({},[linked],{allowDemo:true}),null);
});

test('Align leggings link to the official photo and fitted preview for Graphite Grey',()=>{
  const productUrl='https://shop.lululemon.com/p/align-pant-full-length-28/vggwe5mu1w?color=30210&sz=0';
  const legacyUrl='https://shop.lululemon.com/p/womens-leggings/Align-Pant-Full-Length-28/_/prod8780551?color=30210';
  const personal={id:'my-align',category:'Bottoms',origin:'owned',image:'',productUrl};
  const layer=P.fittedProductLayer('balanced',personal);
  assert.equal(F.productDetails(productUrl).color,'Graphite Grey');
  assert.equal(F.productDetails(productUrl).category,'Bottoms');
  assert.deepEqual(P.fittedProductLayer('balanced',{...personal,productUrl:legacyUrl}),layer);
  assert.ok(fs.existsSync(path.join(__dirname,'..',D.productImage(productUrl))));
  assert.ok(fs.existsSync(path.join(__dirname,'..',layer.src)));
  assert.equal(P.fittedProductLayer('balanced',{...personal,productUrl:productUrl.replace('30210','0001')}),null);
  assert.equal(D.productImage(productUrl.replace('shop.lululemon.com','shop.lululemon.com.example')),'');
  assert.equal(P.fittedProductLayer('balanced',{...personal,image:'data:image/jpeg;base64,AA=='}),null);
});

test('all fitted demo pieces can be copied into a personal wardrobe without duplicates',()=>{
  const wardrobe = items();
  const fitted = wardrobe.filter(item=>P.fittedLayer('balanced',item));
  const copies = P.missingWardrobeSamples(wardrobe);
  assert.deepEqual(copies.map(P.fittedSourceId),fitted.map(item=>item.id));
  assert.deepEqual(P.missingWardrobeSamples(copies),[]);
  const restored = F.validate({items:copies,outfits:[]}).items;
  assert.ok(restored.every(item=>F.isWardrobeSample(item) && P.fittedLayer('balanced',item) && !F.isOwned(item)));
  assert.ok(F.suggest(restored,{occasion:'Casual',weather:'mild'}).looks.length);
});

test('the rain jacket uses a garment-only tile for both the demo and copied wardrobe piece',()=>{
  const original = P.standardRainJacket;
  const copy = P.missingWardrobeSamples([]).find(item=>P.fittedSourceId(item)===original.id);
  const tile = P.thumbnailFor(original);
  assert.equal(P.thumbnailFor(copy),tile);
  assert.notEqual(tile,P.fittedLayer('balanced',copy).src);
  assert.ok(fs.existsSync(path.join(__dirname,'..',tile)));
});
