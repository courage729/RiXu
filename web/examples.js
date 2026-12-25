// Fictional fixtures. Only explicit selection writes any of these to a real board.
function examples(){
 function task(lane,title,notes='',options={}){
  const {steps=[],done=0,priority=0,offset=null,time=''}=options;
  return {
   id:newId(),lane,title,notes,priority,time,
   due:offset===null?'':shifted(offset),
   created:shifted(-4),changed:shifted(-1),
   subs:steps.map((name,i)=>({name,done:i<done}))
  }
 }
 const tasks=[
  task(0,'把四季的颜色做成一套明信片','同一个街角，每个季节留一张。背面写下当天听见的声音。'),
  task(0,'去旧车站采风','先去看看清晨第一班车进站时的光。'),
  task(0,'收集雨声','试试屋檐、树叶和石阶三个位置。'),
  task(0,'画一张城市散步地图','只标出适合停下来坐一会儿的地方。'),
  task(0,'试试蓝晒','用蕨叶和玻璃杯做第一次实验。'),
  task(0,'阳台种薄荷','留一个靠窗的位置。'),
  task(0,'给一年后的自己写封信','把最近喜欢的三件小事装进信封。'),
  task(1,'为摄影展选出十二张照片','展览主题是「沿途」。按早晨、午后、黄昏分成三组，每组四张。',
       {steps:['从底片中初选三十张','按光线分成三组','打印小样并排比较','确认十二张作品的顺序'],done:2,priority:2,offset:1,time:'15:00'}),
  task(1,'排版第一期城市小报','封面使用桥边的照片，内页留出手绘地图的位置。',{steps:['定下封面','校对图注','导出印刷文件'],done:1}),
  task(1,'整理周末骑行路线','沿河出发，尽量走树荫多的路。',{offset:3}),
  task(1,'剪一段海边的声音','开头保留海浪拍上礁石的声音。'),
  task(1,'装订旅行手记','用米色纸做封面，把车票夹在最后一页。'),
  task(2,'确认周末布展时间','和场地方确认钥匙领取时间，预留半小时调试灯光。',
       {steps:['确认可用展墙尺寸','约好进场时间','发送布展清单'],done:1,priority:2,offset:0}),
  task(2,'回复印刷店的打样方案','两种纸张各试一张，比较暗部层次。',{offset:1,time:'11:30'}),
  task(2,'寄出首批邀请函','把交通路线和开幕时间印在背面。',{steps:['整理收件清单','写好信封','投递到邮局'],done:2})
 ];
 return {tasks,archive:exampleHistory(task)}
}

function exampleHistory(task){
 // Days ago, lane and title. Generate dates relative to the day of the preview.
 const history=[
  [27,0,'给散步计划起名字'],[27,1,'清理相机存储卡'],[26,1,'试拍巷口的早餐摊'],
  [25,2,'预约暗房'],[25,1,'扫描第一卷底片'],[25,1,'备份扫描文件'],
  [23,0,'收集几种落日的橙色'],[22,2,'确认展厅档期'],[22,1,'记录展厅尺寸'],
  [21,0,'试做一枚橡皮章'],[21,0,'收集旧地图'],[20,1,'完成河岸速写'],
  [20,1,'制作照片索引'],[20,2,'收到相纸样品'],[18,0,'拍下窗台上的光影'],
  [17,1,'画出展厅平面图'],[17,2,'敲定摄影展主题'],[16,1,'整理春天的照片'],
  [15,2,'借到两盏射灯'],[15,2,'确认运输方式'],[14,0,'记录晚风里的声音'],
  [13,0,'试着用铅笔写图注'],[13,1,'整理装订工具'],[13,2,'预订画框'],
  [11,1,'画好小报刊头'],[11,1,'整理街角采访录音'],[11,1,'选定正文字体'],
  [10,2,'确定开幕日期'],[9,0,'挑选信封颜色'],[9,1,'剪辑第一段环境音'],
  [8,2,'确定邀请函尺寸'],[8,1,'完成邀请函初稿'],[6,0,'收集三张树叶拓印'],
  [6,0,'试做纸胶带拼贴'],[6,1,'给样张编号'],[5,2,'借到备用投影仪'],
  [4,1,'画出观展路线'],[4,2,'核对展架数量'],[4,2,'确定照片冲印价格'],
  [3,1,'制作开幕海报'],[3,0,'为展览选一首开场曲'],[2,1,'校对展览前言'],
  [2,1,'拍摄工作台花絮'],[2,2,'约好志愿者'],[1,0,'挑选留言本'],
  [1,1,'录好开场白'],[1,1,'给图册加上页码'],[0,2,'确认展览入口指引']
 ];
 return history.map(([ago,lane,title],i)=>{
  const t=task(lane,title);
  const day=shifted(-ago);
  const hour=ago===0?'00:00':pad(9+i%10)+':'+pad((i*13)%60);
  return {...t,created:shifted(-ago-2),changed:day,finished:day+'T'+hour,oldIndex:0,prev:[]}
 }).sort((a,b)=>a.finished.localeCompare(b.finished))
}
