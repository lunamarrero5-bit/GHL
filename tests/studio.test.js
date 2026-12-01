const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const F=require('../core.js');
const S=require('../studio-core.js');
const D=require('../demo.js');
const M=require('../model-core.js');
const storage=raw=>({raw,getItem(){return this.raw;},setItem(key,value){this.raw=value;}});
test('the simplified UI has three destinations and removes model setup, weather, and separate wardrobe screens',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.deepEqual([...html.matchAll(/data-view="([^"]+)"/g)].map(match=>match[1]),['builder','saved','planner']);
 assert.deepEqual([...html.matchAll(/data-app-view="([^"]+)"/g)].map(match=>match[1]),['builder','saved','planner']);
 for(const removed of ['avatar-dialog','model-height','model-reference','show-measurement-notes','style-weather','style-temp','closet-view','insights-view'])assert.ok(!html.includes(`id="${removed}"`),removed);
 for(const old of ['script.js?','experience.js?','atelier.js?','temperature.js?'])assert.ok(!html.includes(old),old);
 for(const current of ['piece-photo','pieces-grid','sample-grid','calendar-grid','style-occasion'])assert.ok(html.includes(`id="${current}"`));
});
test('only the fixed balanced model drives previews while old preferences stay intact in saved data',()=>{
 const old={items:D.wardrobe(),outfits:[],modelPreference:{modelId:'studio-curve',preferences:{...M.defaults,heightCm:190,heightClass:'tall',build:'full'}}};
 const data=storage(JSON.stringify(old)),loaded=S.read(data,'demo',true);
 assert.equal(S.MODEL.id,'studio-balanced');assert.equal(S.MODEL.heightCm,168);assert.ok(Object.isFrozen(S.MODEL));
 assert.deepEqual(loaded.state.modelPreference,old.modelPreference);
 const updated=S.write(data,'demo',{...loaded.state,outfits:[{id:'look',name:'Old data retained',occasion:'Formal',itemIds:['demo-dress','demo-shoes']}]},loaded.raw);
 assert.deepEqual(updated.modelPreference,old.modelPreference);
 assert.equal(S.MODEL.image,'assets/models/studio-balanced.png');
});
test('all four inspiration outfits match their actual prepared balanced photographs',()=>{
 assert.equal(S.samples.length,4);
 for(const sample of S.samples){
  const items=sample.itemIds.map(id=>D.wardrobe().find(item=>item.id===id));
  assert.equal(S.sampleFor(items).src,sample.image);
  assert.ok(fs.existsSync(require.resolve('../'+sample.image)));
 }
 assert.equal(S.sampleFor(D.wardrobe().filter(item=>['demo-top','demo-revolve-agol-wj496','demo-shoes'].includes(item.id))),null);
});
test('trying a prepared sample preserves altered demo pieces and saved outfits',()=>{
 const items=D.wardrobe();items[0]={...items[0],image:'data:image/png;base64,aGVsbG8=',origin:'owned',fitting:undefined};
 const old=F.validate({items,outfits:[{id:'saved',name:'Custom tee',occasion:'Casual',itemIds:['demo-top']}]});
 const result=S.materializeSample(old,S.samples[0],()=> 'new-id');
 assert.equal(result.items.find(item=>item.id==='demo-top').image,old.items[0].image);
 assert.notEqual(result.itemIds[0],'demo-top');assert.deepEqual(old.outfits,[{id:'saved',name:'Custom tee',occasion:'Casual',itemIds:['demo-top']}]);
 const selected=result.itemIds.map(id=>result.items.find(item=>item.id===id));assert.equal(S.sampleFor(selected).src,S.samples[0].image);
 assert.equal(F.validate({...old,items:result.items}).outfits[0].itemIds[0],'demo-top');
});
test('new occasions save and reload while legacy Work and Going out outfits remain valid',()=>{
 for(const occasion of ['Casual','Formal','Workout','Work','Going out']){
  const items=D.wardrobe().map(item=>({...item,occasion}));
  const data=storage(null);S.write(data,'x',{items,outfits:[{id:'x',name:'My look',occasion,itemIds:['demo-top']}]},null);
  assert.equal(S.read(data,'x',true).state.outfits[0].occasion,occasion);
 }
 assert.equal(S.occasionLabel('Work'),'Formal');
});
test('invalid data and stale-tab writes cannot replace a saved collection',()=>{
 const raw=JSON.stringify({items:D.wardrobe(),outfits:[]}),data=storage(raw);
 assert.throws(()=>S.write(data,'x',{items:[],outfits:[{id:'bad'}]},raw));assert.equal(data.raw,raw);
 assert.throws(()=>S.write(data,'x',{items:[],outfits:[]},'stale'),/another tab/);assert.equal(data.raw,raw);
 const broken=storage('{broken'),loaded=S.read(broken,'x',false);assert.ok(loaded.error);assert.equal(loaded.raw,'{broken');assert.equal(broken.raw,'{broken');
 const full={getItem:()=>raw,setItem(){throw Error('Full');}};assert.throws(()=>S.write(full,'x',{items:[],outfits:[]},raw),/Full/);
});
test('month mode includes real calendar dates and correct year and leap-year boundaries',()=>{
 for(const [year,month]of [[2026,11],[2027,0],[2028,1]]){
  const cells=S.monthDays(year,month);assert.equal(cells.length,42);assert.equal(new Set(cells.map(c=>c.date)).size,42);
  assert.ok(cells.every(c=>F.dateOK(c.date)));assert.equal(new Date(cells[0].date+'T12:00:00').getDay(),0);
 }
 assert.ok(S.monthDays(2028,1).some(cell=>cell.date==='2028-02-29'&&cell.inMonth));
 assert.ok(S.monthDays(2026,11).some(cell=>cell.date.startsWith('2027-')));
});
test('dress and separates exclusion still applies without removing hidden selections from category filters',()=>{
 const items=D.wardrobe();const withDress=S.choose(['demo-top','demo-pants','demo-shoes','demo-dress'],items);
 assert.deepEqual(withDress,['demo-shoes','demo-dress']);assert.deepEqual(S.choose([...withDress,'demo-top'],items),['demo-shoes','demo-top']);
});

test('reusing sample looks after validation and reload never duplicates their pieces',()=>{
 const state=F.validate({items:D.wardrobe(),outfits:[]});
 for(const sample of S.samples){const result=S.materializeSample(state,sample,()=>{throw Error('No new ID should be needed');});assert.equal(result.items,state.items);assert.equal(result.items.length,state.items.length);}
});
