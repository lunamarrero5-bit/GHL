const {test}=require('node:test');
const assert=require('node:assert/strict');
const Temperature=require('../../temperature.js');

test('unit: evaluate rejects 500°F instead of classifying it as Hot',()=>{
  // Pure function: no I/O or external dependencies need mocking.
  const result=Temperature.evaluate('500','F','mild');
  assert.match(result.error,/realistic temperature/);
  assert.equal(result.weather,undefined);
  assert.equal(result.suggested,undefined);
  assert.equal(result.conflict,undefined);
});
