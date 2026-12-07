const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const F=require('../../core.js');
const D=require('../../demo.js');
const root=path.resolve(__dirname,'../..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf'};

async function openTestApp(t){
  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
      const relative=path.relative(root,file);
      if(relative.startsWith('..')||path.isAbsolute(relative)||relative.split(path.sep).some(p=>p.startsWith('.')))throw Error('Outside public files');
      const type=mime[path.extname(file)];if(!type)throw Error('Not a website asset');
      const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);
    }catch{res.writeHead(404);res.end('Not found');}
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
  const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
  t.after(()=>browser.close());
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  const base=`http://127.0.0.1:${server.address().port}`;
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  // Synthetic sample data in an ephemeral context; no persistent profile or real server is used.
  const state=F.validate({items:D.wardrobe().filter(item=>!D.sources[item.id]),outfits:[]});
  await context.addInitScript(data=>{
    localStorage.setItem('fitcheck-mode','demo');
    localStorage.setItem('fitcheck-demo-v1',JSON.stringify(data));
    localStorage.setItem('fitcheck-v1',JSON.stringify({items:[],outfits:[],plans:[]}));
  },state);
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base,{waitUntil:'load'});
  await page.locator('#style-temp').waitFor();
  return {page,errors,state};
}
module.exports={openTestApp};
