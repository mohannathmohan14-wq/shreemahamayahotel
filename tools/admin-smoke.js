const http = require('http'); const { spawn } = require('child_process'); const fs = require('fs');
let STORE = { menu: null, gallery: null, updatedAt: '' };
const gas = http.createServer((req, res) => { let raw=''; req.on('data',c=>raw+=c); req.on('end',()=>{
  res.setHeader('Content-Type','application/json');
  const u = new URL(req.url,'http://x');
  if (req.method==='GET' && u.searchParams.get('action')==='content') return res.end(JSON.stringify({ok:true,...STORE}));
  let b={}; try{b=JSON.parse(raw);}catch(e){}
  if (b.token!=='tok') return res.end(JSON.stringify({ok:false,error:'bad-token'}));
  if (b.action==='setcontent'){ STORE={menu:b.menu,gallery:b.gallery,updatedAt:new Date().toISOString()}; return res.end(JSON.stringify({ok:true,updatedAt:STORE.updatedAt})); }
  if (b.action==='upload') return res.end(JSON.stringify({ok:true,url:'https://lh3.googleusercontent.com/d/SMOKE'}));
  res.end(JSON.stringify({ok:false})); });});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(r=>gas.listen(8797,'127.0.0.1',r));
  fs.rmSync('/tmp/smm-admin-smoke',{recursive:true,force:true});
  const srv = spawn('node',['/home/user/shri-maha-maya/server/server.js'],{env:Object.assign({},process.env,{PORT:'8786',OWNER_PASSWORD:'pw',CMS_URL:'http://127.0.0.1:8797/exec',CMS_TOKEN:'tok',DATA_DIR:'/tmp/smm-admin-smoke',ALLOWED_ORIGIN:'http://127.0.0.1:8000'}),stdio:['ignore','pipe','pipe']});
  await sleep(900);
  const puppeteer=require('puppeteer');
  const b=await puppeteer.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
  const p=await b.newPage(); await p.setViewport({width:900,height:1000});
  let ok=true; const log=(n,v)=>{console.log((v?'PASS':'FAIL')+' | '+n); if(!v) ok=false;};
  await p.goto('http://127.0.0.1:8786/admin/',{waitUntil:'networkidle2'});
  await p.type('#pw','pw'); await p.click('#login'); await sleep(1200);
  log('dashboard login + CMS card load', await p.evaluate(()=>!document.querySelector('#dash').classList.contains('hidden') && !!document.querySelector('#cm-save')));
  log('CMS khali status dikhta hai', /CMS khali|Load ho gaya/i.test(await p.$eval('#cm-status',e=>e.textContent)));
  /* naya tab + item add karke save */
  await p.click('#cm-add'); await sleep(200);
  const rows = await p.$$('#cm-rows .cmrow:not(.cmhead)');
  log('naya item row render hua', rows.length===1);
  await p.evaluate(()=>{ const r=document.querySelector('#cm-rows .cmrow:not(.cmhead)'); r.querySelector('[data-f=en]').value='Smoke Dal'; r.querySelector('[data-f=hi]').value='स्मोक दाल'; r.querySelector('[data-f=price]').value='140'; });
  await p.click('#cm-save'); await sleep(1200);
  log('save ✅ status', /Save ho gaya/.test(await p.$eval('#cm-status',e=>e.textContent)));
  /* gallery tab + upload stub */
  await p.click('#cmstab-gal'); await sleep(200);
  const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await p.evaluate(async (png)=>{ const r=await fetch('/api/upload',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionStorage.getItem('smm-token')},body:JSON.stringify({dataUrl:png})}); const d=await r.json(); window.__up=d; }, png);
  log('upload endpoint dashboard se chalta hai', await p.evaluate(()=>window.__up && window.__up.ok && /lh3/.test(window.__up.url)));
  /* import button: live site ka menu editor me */
  await p.click('#cm-import'); await sleep(1500);
  const impRows = await p.evaluate(()=>document.querySelectorAll('#cm-rows .cmrow:not(.cmhead)').length);
  const impTabs = await p.evaluate(()=>document.querySelectorAll('#cm-tab option').length);
  log('import button poora site menu lata hai (12 tabs, rows bhari)', impTabs >= 10 && impRows >= 3 && /editor me aa gaya/.test(await p.$eval('#cm-status',e=>e.textContent)));
  /* reload → saved content wapas */
  await p.click('#cmstab-menu'); await p.click('#cm-reload'); await sleep(1200);
  const val = await p.evaluate(()=>document.querySelector('#cm-rows .cmrow:not(.cmhead) [data-f=en]').value);
  log('reload par saved item wapas aaya', val==='Smoke Dal');
  await b.close(); srv.kill(); gas.close();
  console.log(ok?'ADMIN SMOKE OK':'ADMIN SMOKE FAIL'); process.exit(ok?0:1);
})();
