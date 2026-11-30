'use strict';
const fontNames=new Set(['Arial','Times New Roman','Yu Gothic','Meiryo','MS Gothic','MS Mincho','Segoe UI',...(window.WINDOWS_FONTS||[])]);
function refreshFontChoices(){const list=$('windowsFonts');list.replaceChildren();for(const name of [...fontNames].sort((a,b)=>a.localeCompare(b,'ja'))){const option=document.createElement('option');option.value=name;list.append(option)}$('fontCount').textContent=`${fontNames.size}種類のフォント。名前を入力して絞り込み・直接指定できます。`}
refreshFontChoices();
$('refreshFonts').onclick=async()=>{if(!window.queryLocalFonts){toast('フォントの追加後は「起動.bat」から開き直すと一覧が更新されます。');return}try{const fonts=await window.queryLocalFonts();for(const f of fonts)if(f.family)fontNames.add(f.family);refreshFontChoices();toast('フォント一覧を更新しました。')}catch(e){toast('取得できませんでした。「起動.bat」から開き直して一覧を更新できます。')}};
