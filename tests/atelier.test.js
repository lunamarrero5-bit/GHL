const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const M=require('../model-core.js');
const F=require('../core.js');
function studio(saved) {
  const nodes=new Map(), storage=new Map();
  function node(id='') { return {id,value:'',checked:false,hidden:false,open:false,style:{},children:[],handlers:{},
    addEventListener(type,fn){this.handlers[type]=fn;},
    replaceChildren(...children){this.children=children;this.firstElementChild=children[0];},
    append(child){this.children.push(child);},getAttribute(key){return this[key];},
    showModal(){this.open=true;},close(){this.open=false;this.handlers.close?.();}}; }
  const $=selector=>{if(!nodes.has(selector))nodes.set(selector,node(selector.slice(1)));return nodes.get(selector);};
  $('#builder-view').hidden=true;
  const state=F.validate({items:[],outfits:[],...(saved?{modelPreference:saved}:{})});
  storage.set('wardrobe',JSON.stringify(state));
  const context={FitCheckModel:M,element:()=>node(),$,state,STORAGE_KEY:'wardrobe',localStorage:{getItem:key=>storage.get(key)??null},renderedOutfitImage:null,syncOutfitPreview(){},notify(){},commit(next){Object.assign(state,F.validate(next));storage.set('wardrobe',JSON.stringify(state));return true;}};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../atelier.js'),'utf8'),context);
  const change=(id,value)=>{$('#'+id).value=value;$('#avatar-form').handlers.change({target:$('#'+id)});};
  const save=()=>$('#avatar-form').handlers.submit({preventDefault(){}});
  return {$,context,change,save,storage,open:()=>context.openAvatar()};
}
const photo={modelId:'studio-balanced',preferences:M.defaults};
test('appearance changes leave fixed photo preset and immediately rematch the model',()=>{
  for(const [id,value,key] of [['model-build','full','build'],['model-skin','rich-deep','skinTone'],['model-hair-style','bob','hairStyle'],['model-hair-color','gray','hairColor']]) {
    const ui=studio(photo);ui.open();ui.change(id,value);
    assert.equal(ui.$('#model-reference').value,'');
    const selection=ui.context.activeModelSelection();
    assert.equal(selection.preferences[key],value);
    assert.equal(selection.modelId,M.pickModel(selection.preferences).id);
    assert.equal(ui.$('#setup-avatar').children.at(-1).src,M.pickModel(selection.preferences).image);
  }
});
test('selecting a photo synchronizes appearance while retaining chosen height',()=>{
  const ui=studio(photo);ui.open();ui.change('model-height','180');ui.change('model-reference','studio-curve');
  const selection=ui.context.activeModelSelection(), model=M.resolveSelection(selection);
  for(const [id,key] of [['model-build','build'],['model-skin','skinTone'],['model-hair-style','hairStyle'],['model-hair-color','hairColor']])assert.equal(ui.$('#'+id).value,model[key]);
  assert.equal(selection.preferences.heightCm,180);
  assert.equal(selection.modelId,'studio-curve');
});
test('name and height edits retain preset; bald hair disables irrelevant color control',()=>{
  const ui=studio(photo);ui.open();ui.change('model-name','Haley');ui.change('model-height','175');
  assert.equal(ui.$('#model-reference').value,'studio-balanced');
  ui.change('model-hair-style','none');assert.equal(ui.$('#model-hair-color').disabled,true);
  ui.change('model-hair-style','long');assert.equal(ui.$('#model-hair-color').disabled,false);
});
test('updated model preference survives storage reload and cancel preserves original save',()=>{
  const ui=studio(photo);ui.open();ui.change('model-build','full');ui.save();
  const saved=JSON.parse(ui.storage.get('wardrobe'));
  const reloaded=studio(saved.modelPreference);reloaded.open();
  assert.equal(reloaded.$('#model-build').value,'full');
  assert.equal(reloaded.context.activeModelSelection().modelId,saved.modelPreference.modelId);
  const before=reloaded.storage.get('wardrobe');
  reloaded.change('model-build','slim');reloaded.$('#avatar-dialog').close();
  assert.equal(reloaded.storage.get('wardrobe'),before);
});
test('old mismatched photo preferences display canonical photo controls without silently saving',()=>{
  const ui=studio({...photo,preferences:{...M.defaults,build:'full',skinTone:'deep'}});
  const before=ui.storage.get('wardrobe');ui.open();
  assert.equal(ui.$('#model-build').value,'regular');assert.equal(ui.$('#model-skin').value,'medium');
  assert.equal(ui.storage.get('wardrobe'),before);
});
