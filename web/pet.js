// A small tabby drawn in a 160 × 100 frame. Movement is local to the right-hand step.
let paintPet;
function initKitten(){
 const el=$('#kitten'),pen='#352838',milk='#fffaf0';
 let fur,ginger;
 const cat=()=>prefs.pet==='cat',rabbit=()=>prefs.pet==='bunny';
 const wrap=(attrs,body)=>'<g '+attrs+'>'+body+'</g>';
 const shift=(x,y,body,follow='')=>wrap('transform="translate('+x+' '+y+') '+follow+'"',body);
 const line=(path,fill='none',stroke=pen,w=2.6)=>'<path d="'+path+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
 const flat=(d,c)=>line(d,c,'none');
 const dot=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>';
 const striped=(x,y)=>!cat()?'':shift(x,y,flat('M0 0q0 12 5 13q3-1 3-13Z',ginger));
 const paw=line('M-8 0C-9-9 7-11 8-1Q8 3 5 3H-4Q-8 3-8 0Z',milk)+line('M-2 0V2','none','#b3785c',1.4);
 const pair=(x,body)=>shift(-x,0,body)+shift(x,0,body,'scale(-1 1)');
 const eyeOpen=dot(0,3.4,3.2,4.6,pen)+dot(-.9,1.7,1.15,1.35,'white');
 const phones=line('M-32 2C-34-38 33-40 32 2','none',pen,8)+line('M-32 2C-34-38 33-40 32 2','none','#4282ff',3.2);
 const muff=line('M-4-8Q-11-7-11 2Q-10 12-4 13H0V-8Z','#2c50cc')+
    line('M-5-8C-6-13 4-13 5-8L5 10C5 16-5 16-5 11Z','#508afa')+line('M-1-7V-2','none','#bbebff',2.2);
 function head(mood){
   const listen=mood==='music',walk=mood==='walk',nap=mood==='sleep';
   const tilt=walk?5:0;
   const shape=line('M-28-8Q-30-29-25-28Q-21-29-12-18Q-1-21 12-18Q23-30 26-28Q29-26 28-8Q40 22 0 22Q-40 22-28-8Z',fur);
   const patch=flat('M-28 5Q-16 12-8 0Q0-13 8 0Q16 11 28 5C26 25-25 26-28 5Z',milk);
   const ears=pair(0,flat('M-24-23Q-26-21-24-11L-17-16Z','#fb8261'));
   const stripes=flat('M-4-18Q0 0 4-18M-13-16Q-8-3-7-17M7-17Q8-3 13-16',ginger);
   const cheeks=pair(18,dot(0,9,4.5,2.4,'#ff9c89'));
   const eye=walk?wrap('class="blinks"',eyeOpen):line(nap?'M-4 4Q0 8 4 4':'M-4 3Q0 8 4 3','none',pen,2.7);
   const face=shift(tilt,0,cheeks+pair(11,eye)+flat('M-2.6 6.3Q0 5.1 2.6 6.3Q2.6 8.2 0 9.5Q-2.6 8.2-2.6 6.3',pen)+line('M0 9q-2 5-5 2m5-2q2 5 5 2','none',pen,1.8));
   const whiskers=pair(0,line('M-24 6L-34 4M-24 10L-33 12','none',pen,1.6));
   if(!cat()){
    const floppy=line('M-19-15Q-37-21-40 0Q-43 19-32 18Q-23 19-21 2Z','#a25532');
    const bunny=shift(0,0,line('M-6-12Q-11-47-22-39Q-30-30-17-10Z',fur)+flat('M-10-14Q-13-37-20-35Q-24-30-15-14Z','#ffb7ad'),nap?'translate(-5 -2) rotate(-38 -8 -15)':'translate(0 1)');
    const base=line('M-27-3Q-26-20 0-20Q26-20 27-3Q36 23 0 23Q-36 23-27-3Z',fur);
    const mask=flat('M-27 9Q-21 4-14 4Q-6 5-5-6Q0-17 5-6Q5 4 14 4Q23 4 27 9Q20 22 0 22Q-20 22-27 9Z',milk);
    const lips=nap?'':shift(tilt,0,flat('M-2 12Q0 20 3 12Z','#ef857e'));
    const headpiece=rabbit()?pair(0,bunny):'';
    const ears=rabbit()?'':pair(0,floppy);
    return (listen?phones:'')+base+headpiece+(rabbit()?'':mask)+ears+face+
      (rabbit()?shift(tilt,0,dot(0,7,2.7,1.8,'#ee8988')):lips+shift(tilt,0,dot(0,6,4.6,3.3,pen)))+
      (listen?pair(30,muff):'')
   }
   return (listen?phones:'')+shape+ears+patch+stripes+face+(listen?pair(30,muff):whiskers)
 }
 const tail=(path,tip)=>rabbit()?line('M-8 1a9 9 0 1 0 18 0a9 9 0 1 0-18 0',milk):line(path,'none',pen,15)+line(path,'none',fur,10)+line(tip,'none',milk,9.8);
 const note=flat('M0 0v-15l14-3v14q2 6-5 7q-6 0-4-5q1-3 6-3v-8l-8 2v10q1 6-5 7q-6 0-5-5q1-3 7-3z','currentColor');
 const z=flat('M-6-6H6V-3L0 4H6V7H-6V4L1-3H-6Z',pen);
 function music(){
  const body=line('M-18 7Q-27 15-25 24L-25 30Q-30 39-22 42Q-7 45 0 42Q12 45 22 42Q30 39 25 30Q25 15 18 7Z',fur)+
    flat('M-10 8Q-17 20-13 40H13Q17 21 10 8Z',milk)+line('M-12 26l2 14M12 26l-2 14M0 34v6','none',pen,1.9)+pair(8,shift(0,40,paw));
  return shift(75,49,
   wrap('class="sway"',rabbit()?shift(30,30,tail()):tail('M20 37Q48 44 51 22Q52 14 47 15','M51 22Q52 14 47 15')+line('M38 39L34 31M46 35L40 28','none',ginger,3.7))+
   body+wrap('class="bop"',shift(0,rabbit()?-3:-8,head('music'),rabbit()?'scale(.96 .93)':'')))+
   shift(19,48,wrap('class="tune" color="#ec4832"',note),'rotate(-14) scale(.87)')+
   shift(137,45,wrap('class="tune second" color="#295bec"',note),'rotate(16) scale(.8)')
 }
 function asleep(){
  const back=line('M-26-3C-28-53 29-69 49-39C65-13 49-2 21-3Z',fur)+
    flat('M10-49Q11-38 17-37Q21-39 18-50ZM23-50Q26-40 31-39Q34-42 31-48Z',ginger);
  const curl=rabbit()?shift(52,-19,tail()):tail('M47-21Q56 3 1-8','M10-7L1-8')+line('M25-11v8M34-12l2 7','none',ginger,4);
  return shift(78,95,wrap('class="breathing"',back)+wrap('class="nap"',shift(-21,-28,head('sleep'),'rotate(7) scale(.96 .94)'))+curl+shift(-30,-5,paw)+shift(-13,-5,paw))+
   shift(91,36,wrap('class="zzz"',z),'scale(.59) rotate(11)')+shift(111,24,wrap('class="zzz big"',z),'scale(.8) rotate(-11)')
 }
 function walk(){
  const leg=i=>wrap('data-leg="'+i+'"',line('M0 0V12','none',pen,15)+line('M0 0V12','none',i<2?(rabbit()?'#eedad4':'#bc703e'):fur,10)+line('M0 11V13','none',i<2?'#f2e1c3':milk,10));
  const spine=line('M-32-19Q-35-41-10-42H15Q38-48 34-27Q35-14 17-12H-16Q-31-12-32-19Z',fur)+
   flat('M-20-20Q0-27 28-26Q32-14 12-13H-13Z',milk)+striped(-21,-40)+striped(-9,-40)+striped(3,-40);
  return shift(80,94,wrap('id="stride"',leg(0)+leg(1)+
   shift(-25,-28,wrap('id="wave"',rabbit()?shift(-14,-6,tail()):tail('M0 0Q-24-2-23-26Q-21-40-33-37','M-24-34Q-27-39-33-37')+line('M-28-24l10 1M-26-14l9-3','none',ginger,4)))+
   spine+leg(2)+leg(3)+wrap('id="look"',head('walk'))))
 }
 const scenes=[['music','听歌',music,15],['walk','散步',walk,0],['sleep','睡觉',asleep,25],['walk','散步',walk,0]];
 let timer=0,pos=.69,direction=-1,index=-1,duration=0,elapsed=0,last=0,raf=0,from=pos,to=pos,legs=[],stride,look,wave;
 let range=Math.max(0,el.parentNode.clientWidth-el.offsetWidth);
 const room=new ResizeObserver(()=>{range=Math.max(0,el.parentNode.clientWidth-el.offsetWidth);position(pos)});
 room.observe(el.parentNode);
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 function position(p){
   pos=p;el.style.transform='translateX('+(p*range)+'px)'
 }
 function step(s){
   if(!stride)return;
   const a=s*2*Math.PI,dy=1.25*Math.cos(2*a);
   stride.setAttribute('transform','scale('+direction+' 1)');
   const spots=[-19,22,-25,16];
   for(let i=0;i<4;i++){
    const phase=a+[Math.PI,.45,0,Math.PI+.45][i];
    const rise=Math.max(0,Math.sin(phase)),angle=30*Math.cos(phase);
    legs[i].setAttribute('transform','translate('+spots[i]+' '+(-20-4.7*rise)+') rotate('+angle+')')
   }
   wave.setAttribute('transform','rotate('+(7*Math.sin(a*.5))+')');
   look.setAttribute('transform','translate(29 '+(-48+dy)+') rotate('+(2*Math.sin(a))+') scale(.93 .92)')
 }
 function next(){
  index=(index+1)%scenes.length;
  const [kind,label,make,seconds]=scenes[index];
  elapsed=0;from=pos;duration=seconds;
  if(kind==='walk'){
    direction=pos>=.5?-1:1;to=direction>0?.83:.13;
    duration=Math.max(4.8,Math.abs(to-pos)*range/23)
  }
  el.title=choices.pet[1][prefs.pet]+'在'+label+'，点击切换动作';el.setAttribute('aria-label',el.title);el.dataset.pose=kind;
  el.innerHTML='<svg aria-hidden="true" viewBox="0 0 160 100" stroke-linejoin="round" stroke-linecap="round">'+dot(80,93,kind==='music'?40:52,4,'#55341b23')+make()+'</svg>';
  position(pos);
  stride=$('#stride',el);legs=$$('[data-leg]',el);wave=$('#wave',el);look=$('#look',el);
  step(.06)
 }
 function run(t){
  if(document.hidden||reduced.matches)return;
  if(!last)last=t;
  const delta=(t-last)/1000;
  if(delta>=.032){
   last=t;
   if(!dlg.open&&!atlas.open&&!drag){
    elapsed+=Math.min(.12,delta);
    if(elapsed>=duration){position(to);change();return}
    position(from+(to-from)*elapsed/duration);step(elapsed*1.12)
   }
  }
  raf=requestAnimationFrame(run)
 }
 function change(){next();sync()}
 function sync(){
  cancelAnimationFrame(raf);clearTimeout(timer);last=0;
  if(reduced.matches||document.hidden||el.hidden||document.documentElement.classList.contains('covered'))return;
  if(stride)raf=requestAnimationFrame(run);
  else timer=setTimeout(change,duration*1000)
 }
 el.onclick=change;document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 document.addEventListener('rixu-cover',sync);
 paintPet=()=>{
  el.hidden=prefs.pet==='none';
  if(el.hidden){sync();return}
  fur=cat()?'#ffad4c':rabbit()?milk:'#e8aa67';
  ginger=cat()?'#dc6223':fur;
  index=-1;to=pos;change()
 };
 paintPet()
}
