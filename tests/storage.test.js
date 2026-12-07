const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const F=require('../core.js');
const source=fs.readFileSync(require.resolve('../script.js'),'utf8').split("document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener")[0];
function harness(raw=null,fail=false,mode='own'){
  let stored=raw;let writes=0;
  const context=vm.createContext({FitCheck:F,FitCheckDemo:require('../demo.js'),FitCheckPhotoStudio:require('../photo-studio.js'),localStorage:{getItem:key=>key==='fitcheck-mode'?mode:stored,setItem:(key,value)=>{if(fail)throw Error('QuotaExceededError');stored=value;writes++;}},document:{querySelector:()=>({hidden:true})},crypto:require('node:crypto').webcrypto,console,Date,Set,clearTimeout,setTimeout});
  vm.runInContext(source,context);vm.runInContext('render = () => {}; notify = () => {};',context);
  return {run:s=>vm.runInContext(s,context),get stored(){return stored;},get writes(){return writes;}};
}
test('failed storage write leaves the previous state intact',()=>{const h=harness(null,true);const before=h.run('state');assert.equal(h.run('commit({...state,items:[]})'),false);assert.equal(h.run('state'),before);assert.equal(h.writes,0);});
test('corrupt original data is retained and editing is blocked',()=>{const h=harness('{broken');assert.equal(h.run('recoveryMode'),true);assert.equal(h.run('commit({...state,items:[]})'),false);assert.equal(h.stored,'{broken');});
test('successful commits persist and retain an undo snapshot',()=>{const h=harness(JSON.stringify({items:[{id:'mine',name:'My tee',category:'Tops',color:'Red',occasion:'Casual',image:'data:image/jpeg;base64,aGVsbG8='}],outfits:[]}));const count=h.run('state.items.length');assert.equal(h.run('commit({...state,items:state.items.slice(1)})'),true);assert.equal(JSON.parse(h.stored).items.length,count-1);assert.equal(h.run('undoState.items.length'),count);assert.equal(h.run('commit(undoState)'),true);assert.equal(JSON.parse(h.stored).items.length,count);});
test('invalid state cannot overwrite a valid closet',()=>{const h=harness();assert.equal(h.run('commit({items:[],outfits:[{id:"bad"}]})'),false);assert.equal(h.writes,0);});
test('new wardrobes include the fitted demo pieces without claiming they are owned',()=>{
  const h=harness();
  assert.ok(h.run('state.items.length > 0 && state.items.every(item => FitCheck.isWardrobeSample(item) && !FitCheck.isOwned(item))'));
  assert.equal(h.run('FitCheckPhotoStudio.missingWardrobeSamples(state.items).length'),0);
  assert.equal(h.writes,0);
});
test('older personal wardrobes gain missing starter pieces and respect removals on reload',()=>{
  const sample = require('../photo-studio.js').missingWardrobeSamples([])[0];
  const h = harness(JSON.stringify({items:[{...sample,availability:'laundry'}],outfits:[]}));
  assert.equal(h.run('state.items[0].availability'),'laundry');
  assert.equal(h.run('FitCheckPhotoStudio.missingWardrobeSamples(state.items).length'),0);
  assert.equal(h.writes,0);
  assert.equal(h.run('commit({...state,items:state.items.slice(1)})'),true);
  const reloaded = harness(h.stored);
  assert.deepEqual(JSON.parse(JSON.stringify(reloaded.run('FitCheckPhotoStudio.missingWardrobeSamples(state.items).map(item=>item.id)'))),[sample.id]);
});
test('the weather update adds its four new pieces to existing personal wardrobes',()=>{
  const studio=require('../photo-studio.js');
  const weatherIds=Object.values(require('../demo.js').weatherIds);
  const newIds=weatherIds.map(id=>`sample-${id}`);
  const oldPieces=studio.missingWardrobeSamples([]).filter(item=>!newIds.includes(item.id)).slice(1);
  const h=harness(JSON.stringify({items:oldPieces,outfits:[],starterPiecesAdded:true}));
  const migrated=JSON.parse(JSON.stringify(h.run('state')));
  assert.deepEqual(migrated.items.map(item=>item.id),[...oldPieces.map(item=>item.id),...newIds]);
  assert.equal(migrated.weatherPiecesAdded,true);
  assert.equal(h.writes,0);
});
test('earlier illustrated examples are quarantined without breaking saved IDs or history',()=>{
  const old={items:[{id:'tee',name:'Everyday cotton tee',category:'Tops',color:'Red',occasion:'Casual',image:'data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E',wears:[F.day()],availability:'ready'}],outfits:[{id:'look',name:'Monday',occasion:'Casual',itemIds:['tee']}],plans:[{id:'plan',date:F.day(),outfitId:'look'}]};
  const h=harness(JSON.stringify(old));const loaded=JSON.parse(JSON.stringify(h.run('state')));
  assert.equal(loaded.items[0].id,'tee');assert.equal(loaded.items[0].origin,'unconfirmed');
  assert.deepEqual(loaded.items[0].wears,old.items[0].wears);assert.deepEqual(loaded.outfits,old.outfits);assert.deepEqual(loaded.plans,old.plans);assert.equal(h.writes,0);
});
test('uploaded user photographs are preserved during starter migration',()=>{
  const item={id:'mine',name:'Everyday cotton tee',category:'Tops',color:'Red',occasion:'Casual',image:'data:image/jpeg;base64,aGVsbG8='};
  const h=harness(JSON.stringify({items:[item],outfits:[]}));
  assert.equal(h.run('state.items[0].image'),item.image);
  assert.equal(h.run('state.items[0].name'),item.name);
});

test('demo examples are explicitly separate from uploaded ownership',()=>{
  const h=harness(null,false,'demo');
  assert.equal(h.run('state.items.length'),30);
  assert.equal(h.run('state.items.every(item=>item.origin==="demo" && !FitCheck.isOwned(item))'),true);
  assert.equal(h.run('selected.size'),0,'The demo builder starts with no pieces selected');
});

test('older demo wardrobes gain the fitted REVOLVE pieces without writing to storage',()=>{
  const demo = require('../demo.js');
  const addedIds = [demo.dardenCrewneckId,...Object.values(demo.weatherIds),...Object.values(demo.knitwearIds),...Object.values(demo.workoutIds)];
  const old = JSON.stringify({items:demo.wardrobe().filter(item=>!demo.sources[item.id] && !addedIds.includes(item.id)),outfits:[]});
  const h = harness(old,false,'demo');
  assert.equal(h.run('state.items.filter(item=>item.id === FitCheckDemo.capriceHeelId).length'),1);
  assert.equal(h.run('state.items.filter(item=>item.id === FitCheckDemo.paisleighSkirtId).length'),1);
  assert.equal(h.run('state.items.filter(item=>item.id === FitCheckDemo.soriyaTopId).length'),1);
  assert.equal(h.run('state.items.filter(item=>item.id === FitCheckDemo.soriyaShortsId).length'),1);
  assert.ok(h.run('Object.values(FitCheckDemo.denimIds).every(id => state.items.some(item=>item.id===id))'));
  assert.ok(h.run('Object.values(FitCheckDemo.knitwearIds).every(id => state.items.some(item=>item.id===id))'));
  assert.ok(h.run('Object.values(FitCheckDemo.workoutIds).every(id => state.items.some(item=>item.id===id))'));
  assert.ok(h.run('state.items.some(item=>item.id===FitCheckDemo.dardenCrewneckId)'));
  assert.ok(h.run('Object.values(FitCheckDemo.weatherIds).every(id=>state.items.some(item=>item.id===id))'));
  assert.equal(h.run('state.items.length'),26);
  assert.equal(h.writes,0);
});

test('a saved slate-blue demo jacket loads as black with its history intact',()=>{
  const jacket = require('../demo.js').wardrobe().find(item=>item.id==='demo-rain-jacket');
  const old = {...jacket,name:'Slate-blue hooded rain jacket',color:'Slate Blue',wears:[F.day()]};
  const h = harness(JSON.stringify({items:[old],outfits:[]}),false,'demo');
  const current = h.run('state.items.find(item=>item.id==="demo-rain-jacket")');
  assert.equal(current.name,'Black hooded rain jacket');
  assert.equal(current.color,'Black');
  assert.equal(current.wears[0],old.wears[0]);
  assert.equal(h.writes,0);
});

test('a Workout outfit and garment load from browser storage',()=>{
  const item={id:'tank',name:'Gym tank',category:'Tops',color:'Green',occasion:'Workout',image:'data:image/jpeg;base64,aGVsbG8='};
  const saved={items:[item],outfits:[{id:'gym',name:'Gym',occasion:'Workout',itemIds:['tank']}]};
  const h=harness(JSON.stringify(saved));
  assert.equal(h.run('recoveryMode'),false);
  assert.equal(h.run('state.items[0].occasion'),'Workout');
  assert.equal(h.run('state.outfits[0].occasion'),'Workout');
});
