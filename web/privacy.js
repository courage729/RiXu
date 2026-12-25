// A top-layer, opaque dialog also covers already open task and archive dialogs.
const shieldKey='rixu.covered';
let stopCover;
function privacyMode(on){
 const curtain=$('#curtain');
 if(curtain.open===on)return;
 if(!demoMode)try{if(on)localStorage.setItem(shieldKey,'1');else localStorage.removeItem(shieldKey)}catch{}
 document.documentElement.classList.toggle('covered',on);
 window.rixu?.covered(on);
 document.dispatchEvent(new Event('rixu-cover'));
 if(on){
  hideTip();$('#feedback').hidden=true;
  curtain.dataset.style=prefs.cover;curtain.showModal();
  stopCover=drawCover($('canvas',curtain),prefs.cover)
 }else{
  stopCover?.();curtain.close()
 }
}
function initPrivacy(){
 const curtain=$('#curtain'),btn=$('#privacy');
 btn.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M9.8 5.3Q17 4 22 12q-1 2.4-3.5 4.4M6 6.7Q3 8.5 2 12q5 9 14.6 5.8M9.7 9.7a3.25 3.25 0 0 0 4.6 4.6"/></svg>';
 btn.onclick=()=>privacyMode(true);
 const exit=$('button',curtain);exit.innerHTML=ico('X',19);exit.onclick=()=>privacyMode(false);
 curtain.oncancel=e=>{e.preventDefault();privacyMode(false)};
 window.rixu?.onPrivacy(()=>privacyMode(!curtain.open));
 if(demoMode)return;
 window.addEventListener('storage',e=>{if(e.key===shieldKey)privacyMode(e.newValue==='1')});
 try{if(localStorage.getItem(shieldKey)==='1')privacyMode(true)}catch{}
}
function drawCover(canvas,kind){
 const ctx=canvas.getContext('2d'),snow=kind==='snow',random=Math.random;
 const sprites=Array.from({length:snow?4:6},(_,i)=>{
  const c=document.createElement('canvas'),size=snow?64:360;
  c.width=c.height=size;
  const p=c.getContext('2d');p.scale(size/2,size/2);p.translate(1,1);
  if(snow){
   p.fillStyle='#fffefa';p.strokeStyle='#fffefa';p.lineWidth=.075;p.lineCap='round';
   if(i<2){p.beginPath();p.arc(0,0,.74,0,Math.PI*2);p.fill()}
   else for(let k=0;k<6;k++){
    p.rotate(Math.PI/3);p.beginPath();p.moveTo(0,0);p.lineTo(0,-.91);
    p.moveTo(-.18,-.65);p.lineTo(0,-.46);p.lineTo(.18,-.65);p.stroke()
   }
  }else{
   const rim=['#ffb782','#fff8de','#83bdf9','#e0d7ff','#ffc6c2','#ffc175'][i];
   const g=p.createRadialGradient(-.15,-.24,.05,0,0,.96);
   g.addColorStop(0,'#fffdf315');g.addColorStop(.53,rim+'27');g.addColorStop(.94,rim+'99');g.addColorStop(1,'#ffffffa1');
   p.beginPath();p.arc(0,0,.96,0,Math.PI*2);p.fillStyle=g;p.fill();
   p.lineWidth=.012;p.strokeStyle='#ffffffbd';p.stroke();
   p.lineCap='round';p.strokeStyle='#ffffffde';p.lineWidth=.045;
   p.beginPath();p.arc(0,0,.79,3.68,4.43);p.stroke();
   p.lineWidth=.021;p.beginPath();p.arc(0,0,.83,.6,1.9);p.stroke()
  }
  return c
 });
 let W,H,points=[],raf=0,last=0,age=0;
 function resize(){
  W=innerWidth;H=innerHeight;
  const scale=Math.min(1.5,devicePixelRatio);
  canvas.width=W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);
  const count=snow?Math.min(340,Math.ceil(W*H/4900)):Math.min(44,Math.ceil(W*H/40000));
  points=Array.from({length:count},()=>{
   const z=random(),r=snow?1.3+Math.pow(z,4)*10:8+z*z*78;
   return {x:random()*W,y:random()*H,r,v:(snow?1:-1)*(13+z*29),alpha:.32+z*.64,phase:random()*6.28,img:sprites[Math.floor(random()*(snow&&r<5?2:sprites.length))]}
  });
  paint()
 }
 function paint(){
  ctx.clearRect(0,0,W,H);
  for(const b of points){
   const x=b.x+Math.sin(age*.43+b.phase)*26,h=H+2*b.r;
   const y=((b.y+age*b.v+b.r)%h+h)%h-b.r;
   ctx.save();ctx.translate(x,y);if(snow)ctx.rotate(age*.43+b.phase);
   ctx.globalAlpha=b.alpha;ctx.drawImage(b.img,-b.r,-b.r,b.r*2,b.r*2);ctx.restore()
  }
 }
 function frame(t){
  if(t-last>=40){age+=Math.min(.12,(t-last)/1000);last=t;paint()}
  if(!quiet())raf=requestAnimationFrame(frame)
 }
 resize();addEventListener('resize',resize);
 if(!quiet())raf=requestAnimationFrame(frame);
 return ()=>{cancelAnimationFrame(raf);removeEventListener('resize',resize);canvas.width=canvas.height=1}
}
