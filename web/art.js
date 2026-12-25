const hue=['#f38c16','#2c5ae8','#ef4536'],quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const strip=$('#strip'),atlas=$('#atlas');
function hideTip(){$('#hover').hidden=true}
function tooltip(button,a,b){
 function show(){
  const note=$('#hover');note.innerHTML=esc(a)+'<small>'+esc(b)+'</small>';note.hidden=false;
  const rect=button.getBoundingClientRect();
  note.style.left=Math.max(8,Math.min(innerWidth-note.offsetWidth-8,rect.left+rect.width/2-note.offsetWidth/2))+'px';
  note.style.top=Math.max(8,rect.top-note.offsetHeight-10)+'px'
 }
 button.onpointerenter=show;button.onfocus=show;button.onpointerleave=button.onblur=hideTip
}
function grouped(){
 const data=new Map();
 for(let t of state.archive){
  const day=t.finished.slice(0,10);
  if(!data.has(day))data.set(day,[0,0,0]);
  data.get(day)[t.lane]++
 }
 return data
}
function scaleFor(n,c){
 const base=['#ff9015','#275cec','#f43c2e'][c];
 const opacity=[0,.54,.82,.97,1][Math.min(n,4)];
 return n>3?['#bd5a08','#163bb3','#a91d13'][c]:n?'color-mix(in srgb,'+base+' '+(100*opacity)+'%,#fffaec)':'#eae4d8'
}
function celebrate(origin,c,b){
 if(quiet())return;
 const canvas=$('#sparks'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const ratio=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;
 canvas.width=W*ratio;canvas.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
 const R=b?.getBoundingClientRect(),end=R?{x:R.left+R.width/2,y:R.top+R.height/2}:{x:W/2,y:H-40};
 const r=Math.random,bits=Array.from({length:44},(_,k)=>{
 const a=(k+r()*.75)*Math.PI*2/44,mag=52+r()*92;
 return {a,x:Math.cos(a)*mag,y:Math.sin(a)*mag,size:1.6+r()*2.3,hue:[...hue,'#fffdf0','#ffcd46','#fff8e7'][k%6],delay:r()*.085}});
 const start=performance.now();const id=canvas.dataset.token=newId();
 function frame(time){
   if(canvas.dataset.token!==id)return;
   const t=(time-start)/1000;ctx.clearRect(0,0,W,H);
   if(t>=1.05)return;
   for(const p of bits){
    const f=(t-p.delay)/.8;if(f<0||f>1)continue;
    const dist=1-Math.pow(1-f,3);
    ctx.save();ctx.globalAlpha=Math.min(1,(1-f)*1.65);
    ctx.translate(origin.x+p.x*dist,origin.y+p.y*dist+80*f*f-24*f);ctx.rotate(p.a+f*1.7);
    ctx.fillStyle=p.hue;ctx.beginPath();ctx.moveTo(-p.size*(3.5-2.8*f),0);ctx.lineTo(0,0);ctx.lineWidth=1.9;ctx.strokeStyle=p.hue;ctx.stroke();ctx.restore()
   }
   let u=Math.min(1,Math.max(0,(t-.10)/.65));
   if(u>0&&u<1){
    u=u*u*(3-2*u);ctx.save();ctx.translate(origin.x+(end.x-origin.x)*u,origin.y+(end.y-origin.y)*u-4*u*(1-u)*95);ctx.rotate(6*u);
    ctx.fillStyle=hue[c];ctx.strokeStyle='#fff8df';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(0,0,4.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.restore()
   }
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function initStrip(){
 $('#enlarge').onclick=openAtlas;
 initAtlas()
}
function paintStrip(entered){
 hideTip();
 const total=state.archive.length;
 $('#doneTotal').innerHTML=ico('CircleCheckBig',18)+' 已完成 <b>'+total+'</b>';
 $('#doneTotal').setAttribute('aria-label','已完成 '+total+' 项');
 const days=grouped(),latest=state.archive.at(-1),n=innerWidth<470?14:innerWidth<740?21:28;
 const scale=window.innerWidth<470?8:window.innerWidth<740?9:Math.min(18,Math.max(10,Math.floor((parseFloat(getComputedStyle($('footer')).height)-26)/3)),Math.floor(innerWidth*.016));
 strip.style.setProperty('--sq',scale+'px');
 $('#enlarge').innerHTML='<span>近 '+n+' 天</span>'+ico('Expand',15);
 const fragment=document.createDocumentFragment();
 let hit;
 for(let k=0;k<n;k++){
  const date=shifted(k-n+1),counts=days.get(date)||[0,0,0],total=counts.reduce((a,b)=>a+b);
  const btn=document.createElement('button');btn.type='button';
  btn.className='dayHeat';btn.dataset.day=date;
  btn.setAttribute('aria-label',date+' 已完成 '+total+' 项');
  btn.innerHTML=counts.map((value,c)=>'<i '+(value?'data-lit':'')+' style="background:'+scaleFor(value,c)+'"></i>').join('');
  btn.onclick=()=>{hideTip();openArchive(date)};
  tooltip(btn,(date===today?'今天 · ':'')+date+'　完成 '+total+' 项',counts.map((v,c)=>lanes[c]+' '+v).join('　'));
  fragment.append(btn);
  if(entered&&entered===latest?.id&&date===today)hit=btn.children[latest.lane]
 }
 strip.replaceChildren(fragment);
 return hit
}
