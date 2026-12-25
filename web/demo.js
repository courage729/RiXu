// In-memory replacement for files.js and capture.js in the standalone preview.
const demoMode=true;
let failed=false,changed=0,stored=0,rev='example';
function save(){changed++;stored=changed;editorStatus()}
function initFiles(){
 state=examples();
 const button=$('#files');
 $('main').inert=$('footer').inert=button.disabled=false;
 button.textContent='示例';
 button.title='演示模式 · 刷新还原';
 button.setAttribute('aria-label','演示说明');
 button.onclick=()=>panel(0,'日序 · 示例看板',
  '<div class="storageIntro"><strong>这是一场虚构的周末摄影展。</strong>'+
  '<p>单击「为摄影展选出十二张照片」，勾掉一个分项。试试拖动卡片，或者双击卡片完成它，看看底部的色块如何变化。</p>'+
  '<p>也可以点每栏底部的 ＋，输入「明天下午三点去看展」并回车。</p>'+
  '<p>所有改动只在当前页面生效。刷新页面即可恢复示例。需要长期保存时，请按照 README 启动本地版。</p></div>',
  '<button class="light" data-do="md">导出当前 Markdown</button><button class="action" data-do="close">继续体验</button>','filesBox');
 render()
}
boot()
