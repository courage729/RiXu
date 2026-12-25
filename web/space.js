let month=0;
function initAtlas(){
 atlas.addEventListener('cancel',e=>{e.preventDefault();closeAtlas()});
 atlas.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.date){openArchive(b.dataset.date);return}
  switch(b.id){
   case'closeAtlas':closeAtlas();break;
   case'minusMonth':month--;drawMonth();break;
   case'plusMonth':month++;drawMonth();break;
   case'thisMonth':month=0;drawMonth();break;
  }
 };
 atlas.onkeydown=e=>{
  if(dlg.open||!atlas.open)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();month=Math.min(0,month+(e.key==='ArrowLeft'?-1:1));drawMonth()
  }
 }
}
function closeAtlas(){atlas.close();atlas.replaceChildren()}
function refreshAtlas(){if(atlas.open)drawMonth()}
function openAtlas(){
 hideTip();month=0;atlas.className='calendar';
 const heatControls='<button id="minusMonth" class="tool" aria-label="上月">'+ico('ChevronLeft',17)+'</button><button class="tool" id="thisMonth">本月</button><button class="tool" id="plusMonth" aria-label="下月">'+ico('ChevronRight',17)+'</button>';
 atlas.innerHTML='<div class="atlasHead"><h2 id="atlasTitle">'+'完成热力图'+'</h2><div class="atlasTools">'+heatControls+'<button id="closeAtlas" class="tool" aria-label="收起视图">'+ico('X',20)+'</button></div></div>';
  atlas.insertAdjacentHTML('beforeend','<div id="monthChart"></div>');atlas.showModal();drawMonth();return
}
function drawMonth(){
 const base=new Date(today+'T12:00:00');base.setDate(1);base.setMonth(base.getMonth()+month);
 const y=base.getFullYear(),m=base.getMonth(),days=new Date(y,m+1,0).getDate(),blanks=(base.getDay()+6)%7,groups=grouped();
 $('#plusMonth').disabled=month===0;
 const levels=['#efece3','#d9e6ff','#96bbff','#537ff6','#2852dc','#173da9'];
 let html='<div class="headingDays">'+'一二三四五六日'.split('').map(d=>'<span>'+d+'</span>').join('')+'</div><div class="daysGrid">'+'<i></i>'.repeat(blanks);
 let sum=0;
 for(let j=1;j<=days;j++){
   const date=dateISO(new Date(y,m,j)),nums=groups.get(date)||[0,0,0],val=nums.reduce((s,q)=>s+q,0);
   sum+=val;
   const tag=date+' 完成 '+val+' 项';
   html+='<button class="dayTile '+(date===today?'current':'')+'" style="background:'+(date>today?'#f8f5ed':levels[Math.min(5,val)])+';color:'+(val>=3?'white':val?'#152856':'#7e7770')+'" aria-label="'+tag+'" title="'+tag+'" data-date="'+date+'" '+(!val?'disabled':'')+'><span>'+j+'</span>'+(val?'<b>'+val+'</b>':'')+'</button>'
 }
 $('#monthChart').innerHTML='<div class="monthTitle"><strong>'+y+' 年 '+(m+1)+' 月</strong><span>完成 '+sum+' 项</span></div>'+html+'</div><div class="heatKey">每日完成 '+levels.map((css,k)=>'<i style="background:'+css+'"></i>'+(k===5?'5+':k)).join('')+'</div>'
}
