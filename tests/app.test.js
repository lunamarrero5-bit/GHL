const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const scope='https://fitcheck.test/GHL/';
function worker(){
  const listeners={},stores=new Map();let down=false,claims=0,updates=0;
  const key=r=>typeof r==='string'?new URL(r,scope).href:r.url;
  const cache=()=>{const values=new Map();return {values,async put(r,v){values.set(key(r),v.clone());},async match(r){return values.get(key(r))?.clone();},async keys(){return [...values.keys()].map(url=>new Request(url));},async delete(r){return values.delete(key(r));},async addAll(requests){for(const r of requests)await this.put(r,new Response('cached '+key(r)));}};};
  const caches={async open(name){if(!stores.has(name))stores.set(name,cache());return stores.get(name);},async keys(){return [...stores.keys()];},async delete(name){return stores.delete(name);}};
  const self={registration:{scope},clients:{async claim(){claims++;}},skipWaiting(){updates++;},addEventListener(type,handler){listeners[type]=handler;}};
  const context={self,caches,URL,Request,Response,Set,Promise,fetch:async request=>{if(down)throw Error('Offline');const url=key(request);return new Response('network '+url,{headers:{'Content-Type':/\.(png|svg)$/.test(url)?'image/png':'text/plain'}});}};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../sw.js'),'utf8'),context);
  async function dispatch(type,props={}){const pending=[];let response;listeners[type]({...props,waitUntil(p){pending.push(p);},respondWith(p){response=p;}});if(response)response=await response;await Promise.all(pending);return response;}
  return {context,stores,caches,dispatch,set down(value){down=value;},get claims(){return claims;},get updates(){return updates;}};
}
test('install metadata and all shell dependencies work beneath a repository subpath',async()=>{
  const manifest=JSON.parse(fs.readFileSync(require.resolve('../manifest.webmanifest'),'utf8'));
  assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.id,'./');
  for(const icon of manifest.icons){assert.ok(!icon.src.startsWith('/'));const data=fs.readFileSync(path.join(__dirname,'..',icon.src));const [w,h]=icon.sizes.split('x').map(Number);assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);}
  const w=worker();await w.dispatch('install');
  const shell=[...w.stores.values()][0];const urls=[...shell.values.keys()];assert.ok(urls.every(url=>url.startsWith(scope)));
  const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
  for(const match of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g)){
    const asset=match[1];if(!asset.startsWith('http'))assert.ok(urls.includes(new URL(asset,scope).href),'Missing shell asset '+asset);
  }
  for(const url of urls)assert.ok(fs.existsSync(path.join(__dirname,'..',decodeURIComponent(new URL(url).pathname.slice('/GHL/'.length)))),'Missing file '+url);
});
test('offline launch returns the cached app for root and index launch URLs',async()=>{
  const w=worker();await w.dispatch('install');w.down=true;
  for(const suffix of ['', '?launch=app','index.html']){
    const response=await w.dispatch('fetch',{request:{url:scope+suffix,method:'GET',mode:'navigate'}});
    assert.equal(response.status,200);assert.match(await response.text(),/cached.*index.html/);
  }
  const script=await w.dispatch('fetch',{request:new Request(scope+'app.js?v=simple-2')});assert.match(await script.text(),/cached/);
});
test('API, private files, external links and non-GET traffic are never intercepted or replayed',async()=>{
  const w=worker();await w.dispatch('install');
  const cases=[['api/tryon/status','GET','cors'],['api/tryon/render','POST','cors'],['.fitcheck/usage.sqlite3','GET','cors'],['output/pdf/board-current.jpg','GET','cors'],['README.md','GET','navigate']];
  for(const [url,method,mode]of cases)assert.equal(await w.dispatch('fetch',{request:{url:scope+url,method,mode}}),undefined);
  assert.equal(await w.dispatch('fetch',{request:{url:'https://other.test/photo.png',method:'GET',mode:'cors'}}),undefined);
});
test('image cache is bounded, survives disconnection, and ignores private warming requests',async()=>{
  const w=worker();let messages=[];
  await w.dispatch('message',{data:{type:'CACHE_IMAGES',urls:['assets/models/test.png','.env','output/pdf/board-current.jpg','https://other.test/private.png']},source:{postMessage:m=>messages.push(m)}});
  const imageStore=[...w.stores.entries()].find(([name])=>name.endsWith(':images'))[1];assert.deepEqual([...imageStore.values.keys()],[scope+'assets/models/test.png']);assert.equal(messages[0].type,'OFFLINE_READY');
  w.down=true;const response=await w.dispatch('fetch',{request:new Request(scope+'assets/models/test.png')});assert.equal(response.status,200);
  w.down=false;
  for(let n=0;n<102;n++)await w.dispatch('fetch',{request:new Request(scope+`assets/models/model-${n}.png`)});
  assert.equal(imageStore.values.size,100);
});
test('activation clears only this app scope caches and never forces an update',async()=>{
  const w=worker();const prefix='fitcheck-app:'+scope+':';
  await w.caches.open(prefix+'obsolete:shell');await w.caches.open('fitcheck-app:https://fitcheck.test/other/:old');await w.caches.open('unrelated-app');await w.dispatch('install');await w.dispatch('activate');
  assert.equal(w.stores.has(prefix+'obsolete:shell'),false);assert.equal(w.stores.has('unrelated-app'),true);assert.equal(w.stores.has('fitcheck-app:https://fitcheck.test/other/:old'),true);assert.equal(w.claims,1);assert.equal(w.updates,0);
  await w.dispatch('message',{data:{type:'ACTIVATE_UPDATE'}});assert.equal(w.updates,1);
});
function appHarness({supported=true,standalone=false}={}){
  const events={},swEvents={},nodes=new Map();let prompted=0,reloaded=0;
  const node=id=>({id,hidden:false,textContent:'',disabled:false,handlers:{},attributes:{},dataset:{},addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];},focus(){},showModal(){this.open=true;},close(){this.open=false;this.handlers.close?.();},click(){return this.handlers.click?.();}});
  const get=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id);};
  const sources=['builder','saved','planner'].map(view=>{const n=node(view);n.attributes['aria-pressed']=String(view==='builder');n.handlers.click=()=>sources.forEach(s=>s.attributes['aria-pressed']=String(s===n));return n;});
  const appButtons=sources.map(source=>{const n=node('app-'+source.id);n.dataset.appView=source.id;return n;});
  const registration={waiting:null,active:{postMessage(){}},addEventListener(){}};
  const document={documentElement:{classList:{add(){}}},images:[],getElementById:get,querySelectorAll:()=>appButtons,querySelector:selector=>selector==='.header nav'?node('nav'):sources.find(source=>selector.includes('"'+source.id+'"'))};
  const navigator={onLine:true,...(supported?{serviceWorker:{addEventListener:(type,fn)=>swEvents[type]=fn,register:async()=>registration,ready:Promise.resolve(registration)}}:{})};
  const window={isSecureContext:true,location:{hostname:'127.0.0.1',reload(){reloaded++;}},addEventListener:(type,fn)=>events[type]=fn};
  const context={window,document,navigator,matchMedia:()=>({matches:standalone}),MutationObserver:class{observe(){}},console};
  vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../app.js'),'utf8'),context);
  return {get,events,swEvents,navigator,registration,appButtons,sources,get reloaded(){return reloaded;}};
}
test('installation help works without browser install support and offline status reflects connectivity',()=>{
  const h=appHarness({supported:false});h.get('app-install-open').click();assert.equal(h.get('app-install-dialog').open,true);assert.equal(h.get('app-native-install').hidden,true);assert.equal(h.get('app-local-note').hidden,false);
  h.navigator.onLine=false;h.events.offline();assert.equal(h.get('app-offline-note').hidden,false);assert.match(h.get('app-connection').textContent,/Offline/);
  assert.equal(appHarness({standalone:true}).get('app-install-open').hidden,true);
});
test('install permission is requested only from the explicit button and a dismissed prompt can be retried',async()=>{
  const h=appHarness();let prompts=0,prevented=0;
  h.events.beforeinstallprompt({preventDefault(){prevented++;},async prompt(){prompts++;},userChoice:Promise.resolve({outcome:'dismissed'})});
  assert.equal(prompts,0);assert.equal(prevented,1);assert.equal(h.get('app-native-install').hidden,false);
  await h.get('app-native-install').click();assert.equal(prompts,1);assert.equal(h.get('app-native-install').hidden,true);assert.equal(h.get('app-native-install').disabled,false);
});
test('phone navigation delegates to the existing views and app updates reload only after user action',async()=>{
  const h=appHarness();h.appButtons[2].click();assert.equal(h.sources[2].getAttribute('aria-pressed'),'true');assert.equal(h.appButtons[2].getAttribute('aria-current'),'page');
  let messages=[];h.registration.waiting={postMessage:message=>messages.push(message)};await h.events.load();h.swEvents.controllerchange();assert.equal(h.reloaded,0);
  h.get('app-update').click();assert.equal(messages[0].type,'ACTIVATE_UPDATE');h.swEvents.controllerchange();assert.equal(h.reloaded,1);
});
