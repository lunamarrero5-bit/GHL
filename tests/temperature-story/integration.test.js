const {test}=require('node:test');
const assert=require('node:assert/strict');
const {openTestApp}=require('./browser-fixture.js');

test('integration: controller waits for confirmation, then real suggestions and renderer preserve Chilly with a layer',async t=>{
  const {page,errors,state}=await openTestApp(t);
  const before=await page.evaluate(()=>{
    document.querySelector('#style-occasion').value='Going out';
    document.querySelector('#style-weather').value='cold';
    document.querySelector('#style-temp').value='92';
    findStyleIdeas();
    return {count:activeLooks.length,visible:!document.querySelector('#temperature-conflict').hidden};
  });
  assert.deepEqual(before,{count:0,visible:true});
  const result=await page.evaluate(()=>{
    findStyleIdeas('keep');
    return {looks:activeLooks,weather:document.querySelector('#style-weather').value,
      layerRendered:!!document.querySelector('#suggestions .look-preview [data-id="demo-blazer"]'),
      rendered:document.querySelectorAll('#suggestions .look-card').length,
      demo:JSON.parse(localStorage.getItem('fitcheck-demo-v1')),
      personal:JSON.parse(localStorage.getItem('fitcheck-v1'))};
  });
  assert.ok(result.looks.length>0);
  assert.ok(result.looks.every(look=>look.weather==='cold'&&look.itemIds.includes('demo-blazer')));
  assert.equal(result.weather,'cold');
  assert.equal(result.rendered,1);
  assert.equal(result.layerRendered,true);
  assert.deepEqual(result.demo,state,'Requesting ideas must not write wardrobe data');
  assert.deepEqual(result.personal,{items:[],outfits:[],plans:[]});
  assert.deepEqual(errors,[]);
});
