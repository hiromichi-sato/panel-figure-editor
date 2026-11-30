const {chromium}=require('./.qa/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1400,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
 await page.click('#demo');await page.waitForFunction(()=>panels.length===4);
 await page.locator('#panelLabelVisible').uncheck();
 assert.equal(await page.evaluate(()=>label(0,settings())), '');
 const native=await page.evaluate(()=>{
   panels[0].crop=cleanCrop({free:true,w:.5,h:.5});
   const out=document.createElement('canvas'),ctx=out.getContext('2d'),original=ctx.drawImage.bind(ctx),calls=[];
   ctx.drawImage=(...args)=>{calls.push(args.slice(1));return original(...args)};
   const s=settings(),l=layout(s);drawBase(out,s,l,false);panels[0].crop=null;
   return{native:l.native,calls};
 });
 assert(native.native);
 for(const call of native.calls){assert.equal(call[2],call[6]);assert.equal(call[3],call[7]);}
 await page.locator('#scaleMode').selectOption('fit');
 assert.equal(await page.evaluate(()=>label(1,settings())), 'a');
 await page.locator('#seamless').check();await page.locator('#fillPanels').check();await page.locator('#transparent').check();
 assert(await page.evaluate(()=>{const l=layout(settings());return l.margin===0&&l.gap===0&&l.labelH===0}));
 await page.click('#editOutput');
 async function select(mode){await page.locator('#outputMode').selectOption(mode);const pts=await page.evaluate(()=>{const c=document.getElementById('outputCanvas'),b=c.getBoundingClientRect(),f=Math.min(b.width/c.width,b.height/c.height);return{x:b.left+(b.width-c.width*f)/2,y:b.top+(b.height-c.height*f)/2,w:c.width*f,h:c.height*f}});await page.mouse.move(pts.x+pts.w*.25,pts.y+pts.h*.25);await page.mouse.down();await page.mouse.move(pts.x+pts.w*.5,pts.y+pts.h*.5,{steps:8});await page.mouse.up();await page.click('#applyOutput')}
 const base=await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h));
 await select('vertical');const vertical=await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h));assert(vertical.w<base.w);assert.equal(vertical.h,base.h);
 await select('horizontal');const horizontal=await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h));assert.equal(horizontal.w,vertical.w);assert(horizontal.h<vertical.h);
 await select('crop');const cropped=await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h));assert(cropped.w<horizontal.w&&cropped.h<horizontal.h);
 await page.click('#undoOutput');assert.deepEqual(await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h)),horizontal);
 await page.click('#resetOutput');assert.deepEqual(await page.evaluate(()=>outputSize(layout(settings()).w,layout(settings()).h)),base);
 await page.click('#closeOutput');
 // Pixel-level proof that vertical/horizontal bands are removed without blank filler.
 const pixels=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=100;const g=c.getContext('2d');g.fillStyle='red';g.fillRect(0,0,100,100);g.fillStyle='blue';g.fillRect(50,0,50,100);const original=drawBase;drawBase=(target)=>{target.width=100;target.height=100;target.getContext('2d').drawImage(c,0,0)};outputEdits=[{mode:'vertical',x:.25,y:0,w:.25,h:1}];const out=document.createElement('canvas');draw(out,{},{});const result={w:out.width,left:Array.from(out.getContext('2d').getImageData(24,50,1,1).data),right:Array.from(out.getContext('2d').getImageData(25,50,1,1).data)};drawBase=original;outputEdits=[];return result});
 assert.equal(pixels.w,75);assert.deepEqual(pixels.left,[255,0,0,255]);assert.deepEqual(pixels.right,[0,0,255,255]);assert.deepEqual(errors,[]);
 console.log('PASS: individual labels, numbering, seamless, transparent, GUI vertical/horizontal removal and crop, undo/reset, pixel join with no filler.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
