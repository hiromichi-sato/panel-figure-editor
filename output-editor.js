'use strict';
let outputPreview=null,outputSelection=null,outputStart=null,outputFrame=0;
function outputPoint(e){const c=$('outputCanvas'),b=c.getBoundingClientRect(),f=Math.min(b.width/c.width,b.height/c.height);return{x:number((e.clientX-b.left-(b.width-c.width*f)/2)/(c.width*f),0,1,0),y:number((e.clientY-b.top-(b.height-c.height*f)/2)/(c.height*f),0,1,0)}}
function paintOutput(){const c=$('outputCanvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(outputPreview,0,0);if(outputSelection){const r=outputSelection;ctx.fillStyle=r.mode==='crop'?'#197b6755':'#ed555577';ctx.fillRect(r.x*c.width,r.y*c.height,r.w*c.width,r.h*c.height);ctx.strokeStyle=r.mode==='crop'?'#197b67':'#dc4141';ctx.lineWidth=2;ctx.strokeRect(r.x*c.width,r.y*c.height,r.w*c.width,r.h*c.height)}$('applyOutput').disabled=!outputSelection;$('undoOutput').disabled=!outputEdits.length;$('resetOutput').disabled=!outputEdits.length;$('outputInfo').textContent=`仕上げ操作 ${outputEdits.length} 回`+(outputSelection?` ／ ${outputSelection.mode==='crop'?'残す範囲':'削除する帯'}を選択中`:' ／ ドラッグして範囲を選択')}
function refreshOutput(){outputSelection=null;outputStart=null;outputPreview=document.createElement('canvas');const s=settings(),l=layout(s);draw(outputPreview,s,l,true);$('outputCanvas').width=outputPreview.width;$('outputCanvas').height=outputPreview.height;paintOutput()}
$('editOutput').onclick=()=>{try{if(!panels.length){toast('先に画像を追加してください。');return}refreshOutput();$('outputDialog').showModal()}catch(e){toast(e.message)}};
$('closeOutput').onclick=()=>$('outputDialog').close();
$('outputMode').onchange=()=>{outputSelection=null;paintOutput()};
$('outputCanvas').onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();outputStart=outputPoint(e);$('outputCanvas').setPointerCapture(e.pointerId);outputSelection=null};
$('outputCanvas').onpointermove=e=>{if(!outputStart)return;const p=outputPoint(e),mode=$('outputMode').value;let x=Math.min(p.x,outputStart.x),y=Math.min(p.y,outputStart.y),w=Math.abs(p.x-outputStart.x),h=Math.abs(p.y-outputStart.y);if(mode==='vertical'){y=0;h=1}else if(mode==='horizontal'){x=0;w=1}outputSelection=w>.002&&h>.002&&!(mode==='vertical'&&w>=.999)&&!(mode==='horizontal'&&h>=.999)?{mode,x,y,w,h}:null;if(!outputFrame)outputFrame=requestAnimationFrame(()=>{outputFrame=0;paintOutput()})};
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('outputCanvas').addEventListener(event,()=>outputStart=null);
$('applyOutput').onclick=()=>{if(!outputSelection)return;if(outputEdits.length>=100){toast('仕上げ操作は100回までです。');return}outputEdits.push({...outputSelection});refreshOutput();schedule()};
$('undoOutput').onclick=()=>{outputEdits.pop();refreshOutput();schedule()};
$('resetOutput').onclick=()=>{outputEdits=[];refreshOutput();schedule()};
$('outputDialog').addEventListener('close',()=>{cancelAnimationFrame(outputFrame);outputFrame=0;outputStart=null;outputPreview=null});
