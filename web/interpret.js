// Local rules only. Match an explicit time phrase at the start or end, never a number in the middle.
function interpret(raw,now=new Date()){
 const source=raw.trim(),plain={title:source,due:'',time:'',priority:0};
 let title=source,priority=0;
 const flag=/^(紧急|重要)(?:[，,：:、\s]+|$)|(?:^|\s)(!{1,2}|！{1,2}|重要|紧急)$/.exec(title);
 if(flag){
  const f=flag[1]||flag[2];
  priority=f==='紧急'||/^[!！]{2}$/.test(f)?2:1;
  title=(title.slice(0,flag.index)+title.slice(flag.index+flag[0].length)).trim();
 }
 const days='今天|明天|后天|大后天|今早|今晚|明早|明晚|(?:本|这|下下|下)?(?:周|星期)[一二三四五六日天]|[0-9一二两三四五六七八九十]{1,2}天后|(?:\\d{4}年)?\\d{1,2}月\\d{1,2}[日号]|\\d{4}[-/]\\d{1,2}[-/]\\d{1,2}';
 const clocks='(?:凌晨|早上|上午|中午|下午|傍晚|晚上)?\\s*(?:\\d{1,2}[:：]\\d{2}|[0-9零一二两三四五六七八九十]{1,3}[点时](?:半|一刻|三刻|[0-9零一二三四五六七八九十]{1,3}分?)?钟?)';
 const expr='(?:('+days+')(?:\\s*('+clocks+'))?|('+clocks+'))';
 const m=new RegExp('^'+expr+'(?![0-9:：]|数|间|候|名|位|心|评|赞)').exec(title)||
         new RegExp('(?:^|[，,\\s])'+expr+'$').exec(title);
 if(!m)return title?{...plain,title,priority}:plain;
 let rest=(title.slice(0,m.index)+title.slice(m.index+m[0].length)).replace(/^[\s，,、:：]+|[\s，,]+$/g,'');
 if(!m.index&&(m[2]||m[3]))rest=rest.replace(/^前(?=提交|完成|发给|交付|发送|上报|核对|回复|整理|确认|处理)/,'');
 if(!rest)return plain;
 function num(s){
  if(/^\d+$/.test(s))return Number(s);
  s=s.replace('两','二');
  if(!/^(?:[一二三四五六七八九]?十[一二三四五六七八九]?|零?[零一二三四五六七八九])$/.test(s))return NaN;
  const [a,b]=s.split('十').map(p=>p?'零一二三四五六七八九'.indexOf(p.at(-1)):0);
  return b==null?a:(a||1)*10+b
 }
 const day=m[1]||'',clock=(m[2]||m[3]||'').trim();
 const d=new Date(now);d.setHours(12,0,0,0);
 let diff=0,time='';
 if(day.includes('月')||day.includes('/')||day.includes('-')){
  const parts=day.match(/\d+/g).map(Number),[mon,dom]=parts.slice(-2);
  const year=parts.length===3?parts[0]:now.getFullYear()+Number(mon<now.getMonth()+1||mon===now.getMonth()+1&&dom<now.getDate());
  d.setFullYear(year,mon-1,dom);
  if(year<1000||year>9999||d.getMonth()!==mon-1||d.getDate()!==dom)return plain;
 }else{
  if(day.includes('周')||day.includes('星期')){
   const n='一二三四五六日'.indexOf(day.at(-1).replace('天','日'));
   diff=n-((now.getDay()+6)%7);
   if(day.startsWith('下'))diff+=day.startsWith('下下')?14:7;
   else if(diff<0&&!/^[这本]/.test(day))diff+=7;
  }else if(day.endsWith('天后'))diff=num(day.slice(0,-2));
  else if(day==='大后天')diff=3;
  else if(day==='后天')diff=2;
  else if(day.startsWith('明'))diff=1;
  if(!Number.isInteger(diff))return plain;
  d.setDate(d.getDate()+diff)
 }
 if(clock){
  const t=clock.match(/^(凌晨|早上|上午|中午|下午|傍晚|晚上)?\s*(.+?)[:：点时](.*)$/);
  if(!t)return plain;
  const part=t[1]||(day.endsWith('晚')?'晚上':day.endsWith('早')?'早上':'');
  let h=num(t[2]),min=t[3]&&t[3]!=='钟'?({'半':30,'一刻':15,'三刻':45}[t[3]]??num(t[3].replace(/分$/,''))):0;
  if(!(h>=0&&h<=23&&min>=0&&min<=59)||part&&h>12&&part!=='下午'&&part!=='晚上')return plain;
  if((['下午','晚上','傍晚'].includes(part)||part==='中午'&&h<6)&&h<12)h+=12;
  if(part==='凌晨'&&h===12)h=0;
  time=pad(h)+':'+pad(min)
 }else if(day.endsWith('晚')||day.endsWith('早'))return plain;
 return {title:rest,priority,due:dateISO(d),time}
}
function shortWhen(due,time){
 return due?[due===shifted(0)?'今天':due===shifted(1)?'明天':dateText(due),time].filter(Boolean).join(' '):''
}
