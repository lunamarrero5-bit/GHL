const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {openTestApp}=require('./browser-fixture.js');
const {weatherIds}=require('../../demo.js');

const looks=[
  ['cold-rain-work','Work','cold',true,'Espresso Trench, Kayla Shirt & Chelsea Boots',[weatherIds.coat,weatherIds.boots]],
  ['cold-rain-formal','Formal','cold',true,'Midnight Navy Midi, Espresso Trench & Chelsea Boots',[weatherIds.dress,weatherIds.coat,weatherIds.boots]],
  ['cold-formal','Formal','cold',false,'Midnight Navy Midi, Ivory Blazer & Heels',[weatherIds.dress]],
  ['hot-formal','Formal','hot',false,'Midnight Navy Midi & Caprice Heels',[weatherIds.dress]],
  ['hot-work','Work','hot',false,'White Kayla Shirt & Olive Lightweight Trousers',[weatherIds.trousers]],
  ['hot-rain-work','Work','hot',true,'White Kayla Shirt, Olive Trousers & Rain Jacket',[weatherIds.trousers,'demo-rain-jacket']],
  ['hot-everyday','Casual','hot',false,'White Eyelet Top & Olive Lightweight Trousers',[weatherIds.trousers]],
  ['hot-rain-everyday','Casual','hot',true,'White Eyelet Top, Olive Trousers & Rain Jacket',[weatherIds.trousers,'demo-rain-jacket']],
];

test('each weather outfit fits in the real builder on desktop and mobile',async t=>{
  const {page,errors}=await openTestApp(t);
  const output=path.resolve(__dirname,'../../test-results/weather-looks');
  await fs.mkdir(output,{recursive:true});
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:900});
    for(const [slug,occasion,weather,rain,title,ids] of looks){
      await page.locator('[data-view="today"]').click();
      await page.locator('#style-occasion').selectOption(occasion);
      await page.locator('#style-weather').selectOption(weather);
      const rainControl=page.locator('#style-rain');
      if((await rainControl.isChecked())!==rain) await rainControl.press('Space');
      await page.getByRole('button',{name:/Find outfit ideas/}).click();
      const heading=page.locator('#suggestions h3');
      const another=page.getByRole('button',{name:/See another option/});
      for(let i=0;i<10 && (await heading.textContent())!==title;i++) await another.click();
      assert.equal(await heading.textContent(),title);
      await page.getByRole('button',{name:'Try on full look'}).click();
      for(const id of ids){
        const layer=page.locator(`#builder-avatar [data-garment-id="${id}"]:not([hidden])`);
        await layer.waitFor();
        assert.equal(await layer.evaluate(img=>img.complete && img.naturalWidth>0 && img.style.clipPath.startsWith('polygon')),true,id);
      }
      await page.waitForFunction(()=>[...document.querySelectorAll('#builder-avatar img')]
        .every(img=>!img.hidden && img.complete && img.naturalWidth>0));
      await page.locator('#builder-avatar').screenshot({path:path.join(output,`${width}-${slug}.png`)});
    }
    await page.getByRole('button',{name:'Tops',exact:true}).click();
    await page.locator('#demo-piece-grid [data-id="demo-top"]').click();
    await page.getByRole('button',{name:'Shoes',exact:true}).click();
    await page.locator(`#demo-piece-grid [data-id="${weatherIds.boots}"]`).click();
    assert.equal(await page.locator('#demo-piece-grid [data-id="demo-top"]').count(),0);
    assert.match(await page.locator('#selected-items').textContent(),/Cherry cotton tee/);
    assert.match(await page.locator('#selected-items').textContent(),/Black waterproof Chelsea boots/);
    const overflow=await page.evaluate(()=>({
      viewport:window.innerWidth, document:document.documentElement.scrollWidth,
      rightEdge:[...document.querySelectorAll('body *')].filter(node=>
        node.getBoundingClientRect().right>window.innerWidth+1 && !node.closest('.garment-crop'))
        .slice(0,12).map(node=>node.id||node.className||node.tagName),
    }));
    assert.ok(overflow.document<=overflow.viewport,JSON.stringify(overflow));
  }
  assert.deepEqual(errors,[]);
});
