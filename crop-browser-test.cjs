const {chromium}=require('./.qa/node_modules/playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1400,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.click('#demo');await page.waitForFunction(()=>panels.length===4);
  await page.click('#cropAll');await page.waitForSelector('#cropDialog[open]');
  await page.locator('#cropLock').check();
  await page.locator('#cropZoom').fill('2');
  await page.waitForFunction(()=>cropDraft.zoom===2&&cropView.r.w<500);
  const box=await page.locator('#cropCanvas').boundingBox();

  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();await page.mouse.move(box.x+box.width/2+60,box.y+box.height/2+30,{steps:30});await page.mouse.up();
  const crop=await page.evaluate(()=>({...cropDraft}));assert(crop.x>.5);assert(crop.y>.5);
  await page.click('#applyCrop');assert.equal(await page.locator('#cropDialog').evaluate(e=>e.open),false);
  assert.equal(await page.evaluate(()=>panels[0].crop.zoom),2);
  await page.click('#editCrop');await page.click('#closeCrop');
  await page.click('#editCrop');await page.keyboard.press('Escape');
  await page.locator('#columns').fill('3');await page.locator('#rows').fill('5');
  await page.waitForFunction(()=>document.getElementById('dimensions').textContent.includes('3 列 × 5 行'));
  await page.click('#editCrop');await page.click('#removeCrop');
  assert.equal(await page.evaluate(()=>panels[0].crop),null);
  await page.locator('#columns').fill('2');
  await page.click('#editCrop');
  await page.locator('#cropLock').check();
  await page.waitForFunction(()=>!cropDraft.free);
  const corner=await page.evaluate(()=>{
    const b=document.getElementById('cropCanvas').getBoundingClientRect(),v=cropView;
    const f=Math.min(b.width/1000,b.height/600);
    return{x:b.left+(b.width-1000*f)/2+(v.x+(v.r.x+v.r.w)*v.scale)*f,
      y:b.top+(b.height-600*f)/2+(v.y+(v.r.y+v.r.h)*v.scale)*f};
  });
  await page.mouse.move(corner.x,corner.y);await page.mouse.down();
  await page.mouse.move(corner.x-85,corner.y-60,{steps:15});await page.mouse.up();
  assert(await page.evaluate(()=>cropDraft.zoom>1.1));
  await page.locator('#cropScope').selectOption('row');
  await page.locator('#cropRow').fill('2');
  const before=await page.evaluate(()=>panels.slice(0,2).map(p=>JSON.stringify(p.crop)));
  await page.click('#applyCrop');
  assert.deepEqual(await page.evaluate(()=>panels.slice(0,2).map(p=>JSON.stringify(p.crop))),before);
  assert(await page.evaluate(()=>panels[2].crop.zoom>1.1&&panels[2].crop.zoom===panels[3].crop.zoom));
  await page.click('#editCrop');
  await page.locator('#cropScope').selectOption('column');
  assert((await page.locator('#cropIndexCaption').textContent()).includes('左から'));
  await page.locator('#cropRow').fill('2');
  const firstColumnBefore=await page.evaluate(()=>[panels[0],panels[2]].map(p=>JSON.stringify(p.crop)));
  await page.locator('#cropZoom').fill('3');await page.click('#applyCrop');
  assert(await page.evaluate(()=>panels[1].crop.zoom===3&&panels[3].crop.zoom===3));
  assert.deepEqual(await page.evaluate(()=>[panels[0],panels[2]].map(p=>JSON.stringify(p.crop))),firstColumnBefore);
  await page.click('#editCrop');await page.locator('#cropScope').selectOption('column');await page.locator('#cropRow').fill('2');await page.click('#removeCrop');
  assert(await page.evaluate(()=>panels[1].crop===null&&panels[3].crop===null));
  assert.deepEqual(await page.evaluate(()=>[panels[0],panels[2]].map(p=>JSON.stringify(p.crop))),firstColumnBefore);
  await page.click('#editCrop');await page.locator('#cropLock').uncheck();
  await page.waitForFunction(()=>cropDraft.free);
  async function edgeDrag(sx,sy,dx,dy){
    const point=await page.evaluate(({sx,sy})=>{
      const b=document.getElementById('cropCanvas').getBoundingClientRect(),v=cropView;
      const f=Math.min(b.width/1000,b.height/600);
      return{x:b.left+(b.width-1000*f)/2+(v.x+(v.r.x+v.r.w*(sx+1)/2)*v.scale)*f,
       y:b.top+(b.height-600*f)/2+(v.y+(v.r.y+v.r.h*(sy+1)/2)*v.scale)*f};
    },{sx,sy});
    await page.mouse.move(point.x,point.y);await page.mouse.down();
    await page.mouse.move(point.x+dx,point.y+dy,{steps:10});await page.mouse.up();
    await page.waitForFunction(()=>cropFrame===0);
  }
  const initial=await page.evaluate(()=>({...cropView.r}));
  await edgeDrag(1,0,-45,0);
  const narrower=await page.evaluate(()=>({...cropView.r}));
  assert(narrower.w<initial.w);assert(Math.abs(narrower.h-initial.h)<.001);
  await edgeDrag(1,0,25,0);
  const wider=await page.evaluate(()=>({...cropView.r}));assert(wider.w>narrower.w);
  await edgeDrag(0,1,0,-40);
  const shorter=await page.evaluate(()=>({...cropView.r}));
  assert(shorter.h<wider.h);assert(Math.abs(shorter.w-wider.w)<.001);
  await edgeDrag(0,1,0,20);
  assert(await page.evaluate(h=>cropView.r.h>h,shorter.h));
  await page.click('#applyCrop');await page.click('#editCrop');
  assert(await page.evaluate(()=>cropDraft.free));
  await page.click('#closeCrop');
  // A fresh crop must leave room to expand downward immediately.
  await page.evaluate(()=>{panels[0].crop=null;selected=panels[0].id});
  await page.click('#editCrop');
  const fresh=await page.evaluate(()=>({...cropView.r}));
  assert(fresh.y+fresh.h<560);
  await edgeDrag(0,1,0,18);
  const expanded=await page.evaluate(()=>({...cropView.r}));
  assert(expanded.h>fresh.h);assert(Math.abs(expanded.y-fresh.y)<.001);
  assert(Math.abs(expanded.w-fresh.w)<.001);
  await edgeDrag(0,1,0,160);
  assert(await page.evaluate(()=>Math.abs(cropView.r.y+cropView.r.h-560)<.01));
  assert((await page.locator('#cropBoundary').textContent()).includes('下端に達しています'));
  await edgeDrag(0,1,0,-25);
  const shrunk=await page.evaluate(()=>cropView.r.h);
  await edgeDrag(0,1,0,12);
  assert(await page.evaluate(h=>cropView.r.h>h,shrunk));
  await page.click('#closeCrop');
  assert.deepEqual(errors,[]);
  console.log('PASS: independent horizontal/vertical shrink and expand, persistence, fixed ratio resize, row scope, crop controls, 3x5 grid; no runtime errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
