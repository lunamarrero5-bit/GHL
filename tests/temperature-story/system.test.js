const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {openTestApp}=require('./browser-fixture.js');

test('system: S1–S4 work through the real browser form, including both conflict choices',async t=>{
  const {page,errors}=await openTestApp(t);
  const output=path.resolve(__dirname,'../../test-results/temperature-story');
  await fs.mkdir(output,{recursive:true});
  const cards=page.locator('#suggestions .look-card');
  async function submit(occasion,weather,temp){
    await page.locator('#style-occasion').selectOption(occasion);
    await page.locator('#style-weather').selectOption(weather);
    await page.getByRole('button',{name:'Fahrenheit',exact:true}).click();
    await page.locator('#style-temp').fill(temp);
    await page.getByRole('button',{name:'Find outfit ideas',exact:false}).click();
  }
  const snapshot=name=>page.screenshot({path:path.join(output,name+'.png'),fullPage:true});

  await submit('Casual','mild','68');
  assert.equal(await cards.count(),1);
  assert.equal(await page.locator('#temperature-error').textContent(),'');
  assert.equal(await page.locator('#temperature-conflict').isVisible(),false);
  await snapshot('S1-valid');t.diagnostic('S1 PASS: 68°F/Mild shows ideas without feedback.');

  await submit('Work','mild','500');
  assert.equal(await cards.count(),0);
  assert.match(await page.locator('#temperature-error').textContent(),/realistic temperature/);
  assert.equal(await page.locator('#style-temp').getAttribute('aria-invalid'),'true');
  await snapshot('S2-invalid');t.diagnostic('S2 PASS: 500°F shows inline error and clears the S1 card.');

  await submit('Going out','cold','92');
  assert.equal(await cards.count(),0);
  assert.match(await page.locator('#temperature-note').textContent(),/92°F seems warm.*Chilly/);
  assert.equal(await page.locator('#temperature-conflict').isVisible(),true);
  await snapshot('S3-conflict');
  await page.locator('#keep-temperature-conditions').click();
  assert.equal(await page.locator('#style-weather').inputValue(),'cold');
  assert.equal(await cards.count(),1);
  assert.match(await page.locator('#suggestions .look-preview').textContent(),/Ivory tailored blazer/);
  await snapshot('S3-continue');
  await submit('Going out','cold','92');
  await page.locator('#switch-temperature-conditions').click();
  assert.equal(await page.locator('#style-weather').inputValue(),'hot');
  assert.equal(await cards.count(),1);
  assert.doesNotMatch(await page.locator('#suggestions .look-preview').textContent(),/Ivory tailored blazer/);
  await snapshot('S3-switch');t.diagnostic('S3 PASS: waits for choice; Continue keeps Chilly/layer; Switch selects Hot without layer.');

  await page.locator('#style-rain').check();
  await submit('Casual','cold','');
  assert.equal(await page.locator('#style-weather').inputValue(),'cold');
  assert.equal(await page.locator('#style-rain').isChecked(),true);
  assert.equal(await page.locator('#style-temp').inputValue(),'');
  assert.equal(await cards.count(),1);
  assert.equal(await page.locator('#temperature-error').textContent(),'');
  assert.equal(await page.locator('#temperature-conflict').isVisible(),false);
  assert.match(await page.locator('#suggestions .look-preview').textContent(),/Black hooded rain jacket/);
  assert.match(await page.locator('#suggestions').textContent(),/Rain expected/);
  await snapshot('S4-rain');t.diagnostic('S4 PASS: Cold plus rain and blank temperature include a layer and rain reminder.');
  assert.deepEqual(errors,[]);
});
