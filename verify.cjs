// Headless checks for layout, automatic labels, and PNG resolution metadata.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const elements = new Map();
const defaults = {width:'180',dpi:'300',columns:'2',ratio:'1.333333',margin:'4',gap:'3',labelStyle:'lower',position:'above',fontSize:'10',font:'Arial',textColor:'#172b33',background:'#ffffff'};
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    value: defaults[id] || '', type:id==='labels'?'checkbox':'text', checked:true,
    classList:{add(){},remove(){}}, addEventListener(){}, replaceChildren(){}, append(){},
    getContext(){return {}}, querySelector(){return null},
  });
  return elements.get(id);
}
const sandbox = {document:{getElementById:element},console,Blob,Uint8Array,DataView,setTimeout,clearTimeout,requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('app.js','utf8'),sandbox);
async function run(){
  assert.equal(vm.runInContext('letters(0)',sandbox),'a');
  assert.equal(vm.runInContext('letters(25)',sandbox),'z');
  assert.equal(vm.runInContext('letters(26)',sandbox),'aa');
  assert.equal(vm.runInContext('letters(701)',sandbox),'zz');
  assert.equal(vm.runInContext('label(1,{labelStyle:"paren"})',sandbox),'(b)');
  const l=vm.runInContext('layout(settings())',sandbox);
  assert.equal(l.w,2126);
  assert.equal(l.cols,2);
  const grid=vm.runInContext('layout({...settings(),columns:3,rows:5})',sandbox);
  assert.equal(grid.cols,3);
  assert.equal(grid.rows,5);
  vm.runInContext('panels=Array.from({length:16},()=>({}))',sandbox);
  assert.throws(()=>vm.runInContext('layout({...settings(),columns:3,rows:5})',sandbox),/枠数/);
  vm.runInContext('panels=[]',sandbox);
  for(const dimensions of [[1200,800],[800,1200],[1000,1000]]){
    for(const ratio of [1,4/3,16/9,.75]){
      for(const zoom of [1,2,8]){
        sandbox.cropTest={width:dimensions[0],height:dimensions[1]};
        sandbox.ratioTest=ratio;sandbox.zoomTest=zoom;
        const r=vm.runInContext('cropRect(cropTest,ratioTest,{x:1,y:0,zoom:zoomTest})',sandbox);
        assert(Math.abs(r.w/r.h-ratio)<1e-8);
        assert(r.x>=0&&r.y>=0&&r.x+r.w<=dimensions[0]+1e-8&&r.y+r.h<=dimensions[1]+1e-8);
      }
    }
  }
  assert(l.h>700);
  assert.throws(()=>vm.runInContext('layout({...settings(),width:20,margin:40})',sandbox));
  assert(vm.runInContext('layout({...settings(),width:500,dpi:600,columns:1,ratio:0.5}).h',sandbox)>20000);
  assert.equal(vm.runInContext('crc32(new Uint8Array([49,50,51,52,53,54,55,56,57]))',sandbox),0xcbf43926);
  const png = await vm.runInContext('pngDpi(new Blob([new Uint8Array(40)]),300)',sandbox);
  const bytes=new Uint8Array(await png.arrayBuffer());
  assert.equal(new TextDecoder().decode(bytes.subarray(37,41)),'pHYs');
  assert.equal(new DataView(bytes.buffer).getUint32(41),11811);
  assert.equal(bytes[49],1);
  console.log('Passed: labels, dimensions, 3x5 grid, overflow, shared crop ratios/bounds/zoom, invalid layouts, output limits, CRC-32, PNG DPI metadata.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
