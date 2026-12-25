(()=>{
'use strict';
const IB=(()=>{const sources={"core/board":function(module,load){
'use strict';
function strokeOn(s,k,ink,line){
 if(s.cells[k]===ink)return false;
 const index=s.order.indexOf(k);
 line.push([k,s.cells[k],ink,index]);s.cells[k]=ink;
 if(index>=0)s.order.splice(index,1);
 if(ink>=0)s.order.push(k);
 return true
}
function settleLine(s,line){
 if(!line.length)return;
 s.past.push(line);if(s.past.length>225)s.past.shift()
}
function undoPaper(s){
 if(!s.past.length)return;
 const line=s.past.pop();
 for(let i=line.length-1;i>=0;i--){
  const [k,old,ink,at]=line[i],j=s.order.indexOf(k);
  s.cells[k]=old;if(j>=0)s.order.splice(j,1);
  if(old>=0)s.order.splice(at<0?s.order.length:at,0,k)
 }
}
const counts8=t=>t.map.reduce((s,v)=>s+(v>=0),0);
const zone8=(t,k)=>Math.floor(k*3/(t.n*t.n));
const work8=(t)=>({cells:t.map.map(()=>-1),order:[],past:[],ink:0,zone:Math.max(0,zone8(t,t.map.findIndex(v=>v>=0))),assist:false});
function stat8(t,s){
 const left=t.pal.map(()=>0),toDo=[],errors=[],total=[0,0,0],valid=[true,true,true];let ok=0;
 for(let k=0;k<t.map.length;k++){
  const a=t.map[k],v=s.cells[k],z=zone8(t,k);
  if(a>=0)total[z]++;
  if(a===v){ok+=a>=0;continue}
  valid[z]=false;
  if(a>=0)left[a]++;
  (v<0?toDo:errors).push(k)
 }
 return {left,toDo,errors,total,valid,ok,done:!toDo.length&&!errors.length}
}
function pick8(t,s,method,index,ink,line){
 if(index<0||index>=t.map.length||ink< -1||ink>=t.pal.length)return false;
 if(method==='trace'&&(ink<0||t.map[index]!==ink))return false;
 return strokeOn(s,index,ink,line)
}
function sheetFrom8(t,raw,mode){
 let s=work8(t);
 const ix=k=>Number.isInteger(k)&&k>=0&&k<t.map.length;
 const val=v=>Number.isInteger(v)&&v>=-1&&v<t.pal.length;
 if(!raw||!Array.isArray(raw.cells)||raw.cells.length!==t.map.length||!raw.cells.every((v,i)=>val(v)&&(mode==='bare'||v===-1||t.map[i]===v)))return s;
 s.cells=raw.cells.slice();
 const order=new Set(Array.isArray(raw.order)?raw.order.filter(i=>ix(i)&&s.cells[i]>=0):[]);
 s.cells.forEach((v,i)=>{if(v>=0)order.add(i)});
 s.order=[...order];
 if([0,1,2].includes(raw.zone))s.zone=raw.zone;
 if(val(raw.ink)&&raw.ink>=0)s.ink=raw.ink;
 s.assist=!!raw.assist;
 if(Array.isArray(raw.past)){
  const copy=s.cells.slice();
  for(const line of raw.past.slice(-225).reverse()){
   if(!Array.isArray(line)||!line.length||line.length>t.n*t.n)break;
   const visited=new Set();
   if(!line.every(op=>{
    if(!Array.isArray(op)||op.length!==4)return false;
    const [i,old,v,pos]=op;
    if(visited.has(i)||!ix(i)||!val(old)||!val(v)||copy[i]!==v||!(pos===-1||ix(pos)))return false;
    if(mode==='trace'&&old!==-1&&t.map[i]!==old)return false;
    visited.add(i);return true
   }))break;
   for(const [i,old] of line)copy[i]=old;
   s.past.unshift(line)
  }
 }
 return s
}

module.exports = { strokeOn,settleLine,undoPaper,counts8,zone8,work8,stat8,pick8,sheetFrom8 };

},
"core/input":function(module,load){
'use strict';
// Convert an absolute hit to a grid index. Keep the far edge outside to
// prevent a finger leaving the board from wrapping onto the next line.
function hit(x,y,n,view=[0,0,n]){
 const [left,top,cells]=view;
 if(![x,y].every(Number.isFinite)||x<left||x>=left+cells||y<top||y>=top+cells)return -1;
 return Math.floor(y)*n+Math.floor(x);
}
function trace(from,to,n,view){
 const [x,y]=from,dx=to[0]-x,dy=to[1]-y;
 const count=Math.max(1,Math.min(300,Math.ceil(Math.hypot(dx,dy)*3)));
 const seen=new Set();
 for(let i=1;i<=count;i++){
  const k=hit(x+dx*i/count,y+dy*i/count,n,view);
  if(k>=0)seen.add(k);
 }
 return [...seen];
}
module.exports={hit,trace};

},
"core/protocol":function(module,load){
'use strict';
function beadProtocol(){
 const prefix='island-beads.';
 const core=['cat','melon','whale','flower','beacon','island','peach','cloud','staff'];
 const charts=Array.from({length:12},(_,i)=>'isle'+i).concat(Array.from({length:7},(_,i)=>'post9-'+i));
 const fields=['v2','studio.v1','paper.8','mystery.v1','blocks.v1','restore.v1','tide.v1','calendar.9'];
 const member=(x,list,def)=>list.includes(x)?x:def;
 const range=(x,min,max,def=0)=>Number.isSafeInteger(x)&&x>=min&&x<=max?x:def;
 const mode=x=>member(x,['paint','blank','flow','restore','blocks'],'paint');
 const list=(x,n)=>Array.isArray(x)?x.slice(0,n):[];
 const nums=(x,n,max=999)=>list(x,n).map(v=>range(v,-1,max,-1));
 function board(v){
  return {cells:nums(v?.cells,441,12),order:nums(v?.order,441,440),ink:range(v?.ink,0,11),zone:range(v?.zone,0,2),assist:v?.assist===true};
 }
 function pack(o){
  const data={},main=o?.v2||{},studio=o?.['studio.v1']||{},album=o?.['paper.8']||{},logic=o?.['mystery.v1']||{};
  const drawings={},boards={},save={};
  let completed=0;
  for(const key of core){
   const d=main.drawings?.[key];
   if(d){
    const seen=new Set();
    const strokes=list(d.strokes,225).map(s=>nums(s,225,224).filter(i=>i>=0&&!seen.has(i)&&seen.add(i))).filter(s=>s.length);
    drawings[key]={won:d.won===true,tone:range(d.tone,0,3),theme:range(d.theme,0,2),strokes};
    if(drawings[key].won)completed++
   }
   if(studio.boards?.[key])boards[key]=board(studio.boards[key])
  }
  data.v2={current:member(main.current,core,'cat'),drawings,journey:main.journey!==false,skin:range(main.skin,0,3),titleId:range(main.titleId,-1,12,-1),trailOn:main.trailOn!==false};
  data['studio.v1']={mode:mode(studio.mode),boards};
  for(const key of charts){
   const v=album.save?.[key];if(!v)continue;
   save[key]={method:member(v.method,['trace','bare'],'trace'),medal:range(v.medal,0,3),stamp:range(v.stamp,-1,2,-1),trace:board(v.trace),bare:board(v.bare)};
   if(key.startsWith('isle')&&save[key].medal)completed++
  }
  data['paper.8']={current:member(album.current,charts,null),chapter:range(album.chapter,0,2),save};
  data['mystery.v1']={at:range(logic.at,0,11),games:list(logic.games,12).map(g=>({marks:typeof g?.marks==='string'&&/^[012]{1,400}$/.test(g.marks)?g.marks:'',best:range(g?.best,0,3),miss:g?.miss===true,help:g?.help===true}))};
  for(const sub of ['blocks.v1','restore.v1','tide.v1']){
   const v=o?.[sub]||{},out={};
   for(const key of core){
    const b=v.boards?.[key];if(!b)continue;
    out[key]=sub==='tide.v1'?{idx:range(b.idx,0,5),path:nums(b.path,4096,40),moves:range(b.moves,0,10000000),used:b.used===true,best:range(b.best,0,3),record:range(b.record,0,10000000)}:
       sub==='restore.v1'?{slots:nums(b.slots,225),order:nums(b.order,225),won:b.won===true,solved:b.solved===true}:
       {loc:nums(b.loc,50),won:b.won===true};
   }
   data[sub]={mode:mode(v.mode),boards:out}
  }
  const calendar=o?.['calendar.9']||{};
  const dates=[...new Set(list(calendar.dates,730).filter(d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d))].sort();
  data['calendar.9']={dates};
  return {data,completed,marks:dates.length}
 }
 return {pack,fields,prefix,charts}
}

module.exports = { beadProtocol };

},
"core/calendar":function(module,load){
'use strict';
// Calendar arithmetic uses explicit UTC offsets, independent of device timezone.
const day = 86400000, offset = 8*3600000, revision='1';
const today = (ms=Date.now())=>Math.floor((ms+offset)/day);
const encode = d=>new Date(d*day).toISOString().slice(0,10).replace(/-/g,'');
const date = d=>encode(d).slice(4,6)+' 月 '+encode(d).slice(6)+' 日';
function decode(key,now=today()){
  if(typeof key!=='string'||!/^20\d{6}$/.test(key))return null;
  const n=Date.UTC(+key.slice(0,4),+key.slice(4,6),1)/day;
  const d=Date.UTC(+key.slice(0,4),+key.slice(4,6)-1,+key.slice(6))/day;
  if(d>=n||!Number.isInteger(d)||encode(d)!==key||d>now||d<=now-31)return null;
  return d;
}
function ticket(d,slot){
  if(!Number.isInteger(d)||![0,1,2].includes(slot))throw Error('题号无效');
  const key=encode(d),part=slot+1;
  return {code:key+'-'+part,query:'tide='+key+'&round='+part+'&deck='+revision};
}
// Old 8-digit codes still point to the set. New codes also include the slot.
function invitation(value,round,deck,now=today()){
  if(deck!=null&&String(deck)!==revision)return {error:'题库版本不同，请与好友使用同一版本。'};
  const m=/^(20\d{6})(?:[- ]?([123]))?$/.exec(String(value||'').trim());
  const d=m&&decode(m[1],now);
  if(d==null)return {error:'题码无效或已过期，请核对最近 31 天的日期。'};
  if(round!=null&&(!/^[123]$/.test(String(round))||m[2]&&m[2]!==String(round)))return {error:'题号应为 1、2 或 3。'};
  const r=m[2]||round;
  return {d,slot:r==null?undefined:Number(r)-1};
}
module.exports={day,offset,today,encode,decode,date,revision,ticket,invitation};

},
"core/rounds":function(module,load){
'use strict';
const fresh = art=>({art,marks:'0'.repeat(art.n**2),past:[],brush:'1',help:false,miss:false,best:0,finished:false});
function select(p,slot){
  if([0,1,2].includes(slot))return slot;
  const last=p?.last??0,items=p?.items||[];
  if(!items[last]?.finished)return last;
  const n=items.findIndex(it=>!it?.best);
  return n<0?last:n;
}
function summary(p){
  const items=p?.items||[];
  return {solved:items.filter(it=>it?.best).length,
    stars:items.reduce((n,it)=>n+(it?.best||0),0),
    pending:items.some(it=>it&&!it.finished&&/[12]/.test(it.marks))};
}
function snapshot(g,started=false){
  const {marks,brush,help,miss,best,finished}=g;
  return {marks,brush,help,miss,best,finished,started:started||g.past.length>0||best>0,past:g.past.slice(-24)};
}
function complete(g){
  if(g.finished)return false;
  g.best=Math.max(g.best,3-Number(g.help)-Number(g.miss));g.finished=true;g.past=[];
  return true;
}
module.exports={fresh,select,summary,snapshot,complete};

},
"core/random":function(module,load){
'use strict';
function mix(seed,i,j=0){
 let x=(seed^Math.imul(i|0,0x9e3779b1)^Math.imul(j|0,0x51ed2705)^Math.floor(i/4294967296))>>>0;
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return (x^(x>>>16))>>>0
}

module.exports = { mix };

},
"core/route":function(module,load){
'use strict';
const {mix}=load("core/random");
const palette={D:'#173c54',C:'#fff2cf',W:'#fffefa',Y:'#ffcf48',O:'#ff982e',o:'#e96c24',R:'#ff6049',r:'#d94147',P:'#ff93ab',p:'#ff5884',B:'#2ba6dc',b:'#22619d',A:'#91e4ee',G:'#65c447',g:'#16876a',M:'#46d8b5',V:'#8c77de',v:'#cab5fb',N:'#ab5a36',n:'#dd9054'};
    const art={
      cat:['.....WWWWW.....','....WWBWBWW....','.O..bbbbbbb..O.','.OO..DDDDD..OO.','.OPOOOOOOOOOPO.','.OOoOOoOoOOoOO.','.OOOOOOoOOOOOO.','OOODDOOOOODDOOO','oOODDOWWWODDOOo','OPPOOWWDWWOOPPO','OOOOWWDWDWWOOOO','.OOWWWWWWWWWOO.','...BBWWWWWBB...','..WBBWBRBWBBW..','..WWBBBRBBBWW..','..WWWWRRRWWWW..'],
      tower:['.......R.......','......RRR......','.....RRRRR.....','....rrrrrrr....','.....DYYYD.....','.....DYWYD.....','....DDDDDDD....','.....WWWWC.....','.....RRRRr.....','.....RRRRr.....','....WWWDWWC....','....WWWWWWC....','....RRRRRRr....','...RRRRRRRrr...','...WWWDDDWWC...','...WWWDDDWWC...','..bbbbbbbbbbb..'],
      boat:['.......RRRR...','.......NR.....','......WNY.....','.....WWNYY....','....WWWNYYY...','...WWWWNYYYY..','..WWWWWNYYYYY.','.CCCCCCNYYYYY.','.......N......','RRDRRRRRDRRRDR','CRRRDRRRRRDRRC','.GCCCCCCCCCCG.','..ggGGGGGGgg..','....gggggg....'],
      palm:['.........GGG..','...GGG..GGGGG.','..GGGGGGGG..G.','.GG..GGgGGGG..','....GgnNgggGGG','..GGgNNN.Gg.GG','..Gg..nN..gg.G','.Gg...Nn...g..','.g....nN......','......Nn......','.....nN.......','.....Nn.......','....nN........','....Nn......G.','..GGNn.G..GG..','.GGGNnGGGgg...'],
      moon:['....YYY........','..YYYY.........','.YYYY.....Y....','.YYY.....YYY...','YYYY......Y....','YYYY...........','YYYD...........','YYYY......Y..YY','.YYYO....YYY.YY','.YYYYYO...YYYY.','..YYYYYYYYYYYY.','...OYYYYYYYYY..','.....OOOOOO....'],
      blossom:['....PP...PP....','...PWWP.PWWP...','...PWWPWPWWP...','.PPPPWWWWWPPPP.','PWWWWYYOYYWWWWP','PWWWWYOYOYWWWWP','.PPPPYYOYYPPPP.','...PPWWWWWPP...','...PWWPPPWWP...','....PP.g.PP....','..GG...g...GG..','..GGGG.g.GGGG..','...ggGGgGGgg...','.....ggggg.....','.......g.......'],
      balloon:['....RRRRR....','..RRYWWWYRR..','.RRYWWWWWYRR.','.RRYWWWWWYRR.','RRYYBBABBYYRR','RRYYBBBBBYYRR','RRYYWWWWWYYRR','.RRYWWWWWYRR.','.RRYWWWWWYRR.','..RRYYWYYRR..','...RRYWYRR...','....rrrrr....','....N...N....','....nnnnn....','....NNNNN....','.....NNN.....'],
      ice:['....WWW....','..WWWWW....','..WMWMMWW..','.MMMMMMMMW.','..MMMMMMW..','.WWRWWWWWW.','WWRWWWYWWPW','PPPPPPPPPPP','.pPpPpPpPp.','.nYnYnYnYn.','..YnYnYnY..','..nYnYnYn..','...YnYnY...','...nYnYn...','....YnY....','.....n.....'],
      rocket:['......R......','.....RRR.....','....RRRRR....','...WWWWWWW...','...WWbbbWW...','...WbAABbW...','...WbABBbW...','...WWbbbWW...','..RWWWWWWWR..','.RRWWWDWWWRR.','.RRWWWDWWWRR.','RRRbbbbbbbRRR','RR..OOOOO..RR','R...OYYYO...R','.....OYO.....','......O......'],
      whale:['....A.A..........','...A.A.A.........','.....A...........','...BBBBB.........','.BBBBBBBBB....B.B','BBBBBBBBBBB...BBB','BBDDBBBBBBBB...B.','BBDDBBBBBBBBBBBB.','BBPPBBBBbBBbBBB..','WWWCCCCBBBBBBB...','.WWWWWWWWWWW.....','...AAAAAAA.......'],
      turtle:['........GGG...','...ggggGGGGG..','..gMGGMgGGDG..','.gGMggGMgPPG..','gGggYYggGg....','gGgYYYYgGgGG..','gGggYYggGgGGG.','.gGMggGMg..G..','..gMGGMg......','.GGggggGG.....','GGG....GG.....'],
      jelly:['....vvv....','..vWWvvvV..','.vWWvvvvvV.','.vvvPPvvvvV','vvvvvvvvvvV','vvDvvvvvDvV','vPPvvvvvPPV','VVVVVVVVVVV','.v.P.v.P.v.','.v..Pv.P..v','v..P.v..P.v','.v.P..v.P..','...P.v.....'],
      crab:['RR.R.......R.RR','RRRR..W.W..RRRR','.RR..WD.DW..RR.','..RRRRRRRRRRR..','...RRRRRRRRR...','.RRRPRRRRRPRRR.','R..RRRRDRRRR..R','..RRrRRRRRrRR..','.R..rrrrrrr..R.','...RR.....RR...'],
      shell:['....PP.PP....','..PPWWPWWPP..','.PWWPWPWPWWP.','PWPWPWPWPWPWP','PWPWPWPWPWPWP','PWPWPWWWpWPWP','.PWPWWWWWpWP.','..PpWWWWCpP..','...pWWWCWp...','..PPPCCCpPP..','.pPPPPPPPPPp.','...ppppppp...'],
      bunny:['..WW.....WW..','.WPPW...WPPW.','.WPPW...WPPW.','.WPPW...WPPW.','..WWWWWWWWW..','.WWWWWWWWWWW.','WWWDWWWWWDWWW','WWWPWWDWWPWWW','.WWWWWWWWWWW.','..CCWWWWWWW..','...RRYRRRR...','..WWWRCWWWW..','..WWWWWWWWW..']
    };
    const guides={
      cat:['橘猫船长','橘子港',['tower','boat']],
      whale:['海湾鲸鱼','鲸歌湾',['balloon','moon','palm','rocket']],
      crab:['浪花小蟹','潮汐滩',['ice','blossom','palm','boat']],
      jelly:['泡泡水母','夜光湾',['moon','rocket','balloon','tower']],
      turtle:['珊瑚海龟','椰风屿',['palm','blossom','boat','tower']],
      shell:['珍珠贝','珠光礁',['tower','ice','moon','blossom']],
      bunny:['软糖小兔','蜜糖岛',['ice','balloon','blossom','rocket']]
    };
    const places={
      tower:['灯塔守望','照亮夜海','灯塔亮了，光里游来了谁？',['jelly','turtle','shell','whale']],
      boat:['西瓜小船','驶向外海','小船扬帆了，谁来带路？',['whale','crab','turtle','jelly']],
      palm:['落日棕榈','留片树荫','谁在树荫下等潮水？',['turtle','crab','bunny','shell']],
      moon:['晚安月牙','等月亮升起','月光落进海里，照到了谁？',['whale','shell','jelly','turtle']],
      blossom:['花间来信','种下海岛花','谁捎来了一封花信？',['bunny','shell','turtle','crab']],
      balloon:['云上热气球','飞往云端','从云上看，谁在向你招手？',['crab','whale','turtle','bunny']],
      ice:['薄荷甜筒','开家冰店','冰店开张，第一位客人是谁？',['bunny','crab','turtle','shell']],
      rocket:['星际火箭','点亮星空','火箭划过夜空，谁在追光？',['jelly','whale','bunny','shell']]
    };
    
// Four postal portraits. A dot is an empty position. The grid is the source of truth.
Object.assign(palette,{H:'#532f35',T:'#2db7ac',t:'#126871',F:'#ffcab8',X:'#ffafc0',K:'#303352',L:'#9588c5',Q:'#ffdc9a',U:'#65cde8'});
Object.assign(guides,{
  cappy:['橘泡水豚','橘汤岛',['ice','boat','palm','blossom']],
  panda:['潜水熊猫','蓝洞湾',['boat','tower','balloon','palm']],
  post:['桃鳃邮差','珊瑚邮港',['blossom','balloon','ice','moon']],
  star:['星汐领航员','星潮岬',['moon','rocket','tower','boat']]
});
const cast=['cappy','panda','post','star'];
const letters=[
  ['橘泡','大海也会退潮，今天就慢慢来。','橘汤岛的温泉管理员'],
  ['阿潜','浪底下藏着一条会发光的小路！','蓝洞湾的探险队长'],
  ['桃鳃','这封信从一座还没有名字的岛寄来。','珊瑚邮港的送信员'],
  ['星汐','我听见下一座岛的电台了。要一起去吗？','星潮岬的领航员']
];
const rows=s=>s.trim().split(/\s+/);
art.cappy=rows(`
........GGG....
......OOOg.....
..HH.OYOOO.HH..
.HNHnnOOOnnHNH.
.HnnnnnnnnnnnH.
.nnnnnnnnnnnnn.
.nHHHnnnnnHHHn.
nnnnnnNNNNNnnnn
nnnnnNHNNNHNnnn
nnnnnNNNNNNNnnn
.nnnnNNNNNNNnn.
.TTnnNNNnNNNnT.
TtTTTTnnnnTTTt.
.TnnTTTYTTTnnn.
..nnnntTtnnnn..
`);
art.panda=rows(`
..KKK.......KKK.YY
.KKKKK.WWWWKKKKKYQ
.KKKWtttttttWKKKYY
.KKttUWWtUWWttKKYY
..KtUWUUtUWUUtK.YY
..WtttttttttttW.TT
.WWWWWWWWWWWWWWWYY
.WWKKKWWWWKKKWWWYY
.WKKWKKWWKKWKKWTTT
WWKKKKWKKWKKKKWTt.
WWKKKWWWWWWKKKWW..
.WWWWWKKKKWWWWW...
..WWWWWRRWWWWW....
.KKROWWWWWWORKK...
KKKROWOKKOWORKKK..
KKKOROOKKOOROKKK..
.KKKKKKYYKKKKKK...
..ORROOKKOORRO....
`);
art.post=rows(`
...pp........pp...
..pPPp......pPPp..
...pPXpXXXXpXPp...
pp..pXXXXXXXXp..pp
pPppXXWWXXXXXXppPp
.pPXWXXXXXXXXXXPp.
..pXXXHXXXXHXXXp..
ppXXXXHXXXXHXXXXpp
pPpXPPXHHHHXPPXpPp
.pppXXXXXXXXXXppp.
....pXXXXXXXXp....
.....XTTXXTtX.....
....XWWWWWWWWX....
...XXWCRWWRCWXX...
...XXWWCRRCWWXX...
..ppXWWWWCWWWXp...
.pXptTTTTtXXXp....
..ptTTYTTtXXp.....
`);
art.star=rows(`
........KKKKK........
......KKKKKKKTT......
....KKKLLKKKKKKTT....
...KKLLKKKKKKKKKKt...
..KKLKKKKKKKKYKKKt...
..KLKKKKKKKKYYYKKKt..
.KKKKKKKKKFFKYKKKKT..
.KKKKKKKKFFFFFKKKKTT.
.KKKKKFKFFKKKFFKKtTTt
KKKKKKKFWWKYWFFKtTQTT
KKLKKYWFFFKYFFFtTQYQT
.KLKFYWFFFFFFFFKtTQTT
.KKKFFFPFFFFPFFKKtTTt
.LKKFFFFKRRFFFKKKKKK.
.KKKKFFFFRFFFKKKKKK..
..LKKKKFFFFFKKKKKL...
....KLKFFFFFKKKKL....
....tTWWFFFWTTt......
...tTTTWWFWWTTTt.....
..tTTTTTRRRTTTTTt....
..TTTTTRRQRRtTTTT....
`);
const minis={
 tower:rows(`....R.... ...RRR... ..RRRRR.. ...DYD... ..DDDDD.. ...WWW... ...RRR... ..WWDWW.. .bbbbbB..`),
 boat:rows(`....RR... ...WN.... ..WWHY... .WWWHYY.. CCCCHYYY. ....H.... RRRRRRRRR .GGGGGGG. ..ggggg..`),
 palm:rows(`..GG.GGG. .GGGGGGGG G..gng..G ..ggngg.. .G.nN.GG. ...Nn.... ...nN.... ..nN..... .YYYYYY..`),
 moon:rows(`..YYY.... .YYY..... YYY...Y.. YY...YYY. YD....Y.. YY.....Y. .YY...YY. ..YYYYY.. ...OOO...`),
 blossom:rows(`..PP.PP.. .PWWPWWP. .PWWWWWP. PPWYYYWPP PWWYOYWWP .PPYYYPP. ..PWWWP.. G..PPP..G .GGgggGG.`),
 balloon:rows(`...RRR... ..RYWYR.. .RYYWYYR. .RRRRRRR. .BBABABB. ..BBABB.. ...NbN... ...NNN... ...nnn...`),
 ice:rows(`...WWW... ..WMMMW.. .WMMMWMW. ..WWWWW.. .RRPRRPR. ..RRRRR.. ..nYnYn.. ...nYn... ....n....`),
 rocket:rows(`....R.... ...RRR... ...WWW... ..WbAbW.. ..WbbbW.. .RRWWWRR. .R.DDD.R. ...OYO... ....Y....`),
 whale:rows(`..A.A.... ...A..... ..BBB.... .BBBBB..B BDBBBB.BB BPBBBBBB. .WWWWBb.. ..WWW....`),
 turtle:rows(`......GG. ..gggGgDG .gGGMgGGG GgMGMgG.. .gGGMg... ggggggg.. .G..GG... .G..G....`),
 jelly:rows(`...vvv... ..vWWvv.. .vWvvvvV. .vDvvvDV. .vPPvPPV. .VVVVVVV. .v.P.v.V. ..v.P.v.. ...P...V.`),
 crab:rows(`RR.....RR RRR...RRR .R.RRR.R. ..RRRRR.. RRDRRRDRR .RRRDRRR. R.RRRRR.R .R.R.R.R.`),
 shell:rows(`..PP.PP.. .PWWPWWP. PWPWPWPWP PWPWPWPWP PWPWPWPWP .PWPWPWP. ..PWWWP.. ...ppp...`),
 bunny:rows(`.WW...WW. .WPW.WPW. .WPW.WPW. .WWWWWWW. WWWWWWWWW WWDWWWDWW WWPWDWPWW .WWWWWWW. ..RRYRR..`),
 cat:rows(`...WWW... ..WWBWW.. .ObbbbbO. .OOOOOOO. OODOOODOO OOPWWWPOO .WWWNWWW. ..BBRBB..`)
};

// Stable v1 rules. A saved voyage stores choices + the seed, never a bitmap.
const tinyPlaces=Object.keys(places);
const animals=Object.keys(guides).filter(k=>!cast.includes(k));
Object.assign(places,{
  butterfly:['海风蝶','追随翅膀','是谁在追海风蝶？',['bunny','crab','cat','jelly']],
  castle:['流沙城堡','堆座小城','谁在城门边探头？',['turtle','shell','bunny','crab']],
  kite:['晴空风筝','让风带路','谁接住了风筝线？',['whale','cat','jelly','turtle']],
  bloom:['潮汐花','等一朵花开','谁收到了这朵花？',['shell','bunny','crab','cat']]
});
const freeform=['butterfly','castle','kite','bloom'];
const allKeys=[...Object.keys(places),...Object.keys(guides)];
function generated(k,n,seed){
 let t=0;
 const rand=m=>mix(seed,n,t++)%m;
 const draw=(w,h)=>Array.from({length:h},()=>Array(w).fill('.'));
 const picks=[['V','v','Y','b'],['p','P','W','r'],['g','M','Y','D'],['b','A','W','V'],['o','Y','W','r'],['V','P','C','D']];
 const [a,b,c,d]=picks[rand(picks.length)];
 let mat=draw(15,15);
 const put=(x,y,ch)=>{if(mat[y]&&x>=0&&x<mat[y].length)mat[y][x]=ch};
 const pair=(x,y,ch)=>{put(7+x,y,ch);put(7-x,y,ch)};
 if(k==='butterfly'){
   const tip=rand(3),bottom=rand(2),stripes=rand(3);
   for(let j=0;j<11;j++){
     let span=[6,7,7,7,6,4,5,6,6,5,3][j];
     if(j<2||j>=7)span-=rand(2);
     const start=[5,4,3,2,1,1,1,1,2,2,3][j];
     for(let x=start;x<=span;x++){
       const eye=Math.abs(x-5)+Math.abs(j-3),tail=Math.abs(x-4)+Math.abs(j-8);
       let h=x===span||x===start||!j||j===10?d:(j+x+stripes)%4<2?a:b;
       if(eye<=1&&x!==span)h=eye?c:a;
       if(tail===0||bottom&&tail===1&&x<span)h=c;
       pair(x,j+1,h)
     }
   }
   for(let y=4;y<13;y++)put(7,y,y===4?'D':y%2?'N':'Y');
   pair(1,3,'D');pair(2,2,tip?d:'D');pair(1,5,d);pair(1,7,d);
   if(tip===2){pair(4,12,a);pair(5,13,d)}
 }else if(k==='castle'){
   const top=2+rand(3),side=top+2+rand(3),flag=rand(2),gate=1+rand(2),stripe=rand(3);
   for(let y=top;y<=13;y++)for(let x=0;x<=6;x++){
     const t=x<=2?top:side;
     if(y<t||(y===t&&x%2))continue;
     const ch=y===t||y===t+1?b:y===t+2?a:(x===2||x===6?'n':(x+y+stripe)%5===1?'Y':'Q');
     pair(x,y,ch)
   }
   for(let y=top-3;y<top;y++)put(7,y,'N');
   for(let x=1;x<=3;x++)put(7+(flag?x:-x),top-2,a);
   put(7+(flag?1:-1),top-1,b);
   for(let y=10;y<=13;y++)for(let x=0;x<=gate;x++)if(y>10||x<gate)pair(x,y,'N');
   pair(4,side+3,'D');pair(4,side+4,'D');put(7,top+3,'D');
   for(let x=1;x<14;x++)put(x,14,x%3?'n':'Y')
 }else if(k==='kite'){
   const w=4+rand(3),h=8+rand(3),style=rand(4),corner=rand(2);
   for(let y=0;y<=h;y++){
     const high=3+corner,l=Math.round(w*(y<high?y/high:(h-y)/(h-high)));
     for(let x=-l;x<=l;x++){
       const u=[Math.abs(x)+y,Math.max(Math.abs(x),Math.abs(y-high)),Math.abs(x-y),x+y][style];
       put(x+7,y,Math.abs(x)===l?d:x===0||y===high?c:Math.abs(u)%4<2?a:b)
     }
   }
   let x=7;
   for(let y=h+1;y<15;y++){x+=rand(3)-1;put(x,y,'N');if(y%2===0){put(x-1,y,a);put(x+1,y,b)}}
 }else{
   const petals=4+rand(4),phase=rand(16)*Math.PI/8,center=1.1+rand(4)*.31;
   for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){
     const r=Math.hypot(x,y),edge=5.45+1.55*Math.cos(phase+Math.atan2(y,x)*petals);
     if(r<=edge)put(x+7,y+7,r<center?c:r<center+1?d:r>edge-.92?a:r<edge*.72?b:c);
   }
   put(7,7,'Y')
 }
 return mat.filter(row=>row.some(x=>x!=='.')).map(row=>row.join(''))
}
function pattern(k,num,seed){
 const order=allKeys.indexOf(k);
 const s=mix(seed,num,order+21);
 const small=tinyPlaces.includes(k)||(animals.includes(k)&&num>0&&num%4!==0);
 let g=freeform.includes(k)?generated(k,num,s).slice():(small?minis[k]:art[k]).slice();
 const tones={...palette};
 if(num>1&&!cast.includes(k)&&!freeform.includes(k)){
   if(s%2===1)g=g.map(r=>[...r].reverse().join(''));
   const swaps=[{}, {R:'#e5558e',r:'#943457',B:'#26a6a3',b:'#285691',G:'#4cc894',P:'#bb9de7',Y:'#ffb437'},
     {R:'#9471e5',r:'#6545a8',B:'#738be8',b:'#3b559e',M:'#9ce8c1',G:'#7cb94e',P:'#fca981',Y:'#ffd872'},
     {R:'#f1803f',r:'#c7483a',P:'#e178bb',v:'#92ddf5',V:'#4996c9',Y:'#fbb352',B:'#55cbbb',g:'#417693'}];
   Object.assign(tones,swaps[(s>>>1)%swaps.length])
 }
 g.tones=tones;return g
}
function grid(k,num,seed){
 const g=pattern(k,num,seed),w=Math.max(...g.map(x=>x.length)),n=Math.ceil(Math.max(g.length,w)/3)*3;
 const map=Array(n*n).fill(-1),keys=[...new Set(g.join('').replace(/\./g,''))],pal=keys.map(c=>g.tones[c]);
 g.forEach((row,y)=>[...row].forEach((v,x)=>{map[(y+Math.floor((n-g.length)/2))*n+x+Math.floor((n-row.length)/2)]=keys.indexOf(v)}));
 if(n>21||pal.length>10||!pal.length||pal.includes(undefined))throw Error('图纸规格异常 '+k);
 return {n,pal,map,name:(places[k]||guides[k])[0],parts:['上部','中部','下部'],key:k}
}
function choose(s){
 const {i,seed,guide,place,recent}=s;
 const pick=(pool,priority,field,salt)=>{
   const last=recent.map(r=>r[field]);
   const allowed=pool.filter(k=>k!==guide);
   const list=allowed.filter(k=>!last.includes(k));
   const possible=list.length?list:allowed.filter(k=>k!==last[last.length-1]);
   const top=possible.filter(k=>priority.includes(k));
   const options=top.length?top:possible;
   return options[mix(seed,i,allKeys.indexOf(place||guide)+salt)%options.length]
 };
 if(s.friend)return [];
 if(!place){
   if(i===1)return ['tower','boat'];
   return [pick(tinyPlaces,guides[guide][2],'place',91),pick(freeform,[],'place',51)]
 }
 // Keep a short alternative. A different landmark can bring a different visitor.
 if(Array.isArray(s.visitors)&&s.visitors.length===2&&animals.includes(s.visitors[0])&&cast.includes(s.visitors[1]))return s.visitors.slice();
 const guest=pick(animals,places[place][3],'friend',70);
 const rare=i===1?(place==='tower'?'cappy':'panda'):pick(cast,cast.filter(k=>!s.cards[k]),'friend',230);
 return [guest,rare]
}
function islandName(s){
 return (s.i<=1?'':['','晨雾','落霞','星月','南风','薄荷','晴空','微光'][mix(s.seed,s.i,80)%8])+guides[s.guide][1]
}
function advance(s){
 if(!s.friend||!s.place||!guides[s.friend])return false;
 const old={i:s.i,guide:s.guide,place:s.place,friend:s.friend,badges:s.badges};
 s.recent=s.recent.concat(old).slice(-3);
 s.i++;s.visitors=null;s.guide=s.friend;s.friend=s.place=null;s.badges=[];s.drafts={};return true
}
function errand(item){
 const {i,badges,friend,place}=item;
 if(i===1)return null;
 const tasks=[
  ['浪花','用白板拼好任意一幅',badges.some(v=>v>=2),'#176584'],
  ['花语','选择右侧的花样图',freeform.includes(place),'#943b64'],
  ['星光','白板不使用辅助拼好一幅',badges.includes(3),'#554199'],
  ['来信','邀请一位邮局伙伴',cast.includes(friend),'#b54e2f'],
  ['晴风','用跟图填豆拼好两幅',badges.length===2&&badges.every(v=>v===1),'#097966'],
  ['双帆','用白板拼好两幅',badges.length===2&&badges.every(v=>v>=2),'#8e4b24']
 ];
 const [title,request,done,ink]=tasks[(i-2)%tasks.length];
 return {title:title+'章',request,done,ink}
}

module.exports = { palette,art,guides,places,cast,letters,rows,minis,tinyPlaces,animals,freeform,allKeys,generated,pattern,grid,choose,islandName,advance,errand };

},
"core/mosaic":function(module,load){
'use strict';
const {photoLabels8}=load("core/colors");
const {counts8}=load("core/board");
const quadrants8=['左上','右上','左下','右下'];
const regionNames = ['左上','中上','右上','左中','中心','右中','左下','中下','右下'];
function partition11(spec) {
 const {art,id,version}=spec,side=27,span=art.n/side;
 if(!Number.isInteger(span)||span<1||span>3||art.map.length!==art.n**2 ||
    !art.map.every(i=>Number.isInteger(i)&&i>=-1&&i<art.pal.length)||
    !art.pal.every(v=>/^#[a-f\d]{6}$/i.test(v)))throw Error('Invalid master '+id);
 const list=Array.from({length:span**2},(_,zone)=>{
  const x0=zone%span*side,y0=Math.floor(zone/span)*side;
  const globalIndex=Array.from({length:side*side},(_,j)=>(y0+Math.floor(j/side))*art.n+x0+j%side);
  const raw=globalIndex.map(i=>art.map[i]);
  const inks=Array.from(new Set(raw.filter(i=>i>=0))).sort((a,b)=>a-b);
  if(!inks.length)return null;
  if(inks.length>10)throw Error('Use no more than ten colors in region '+zone);
  const pal=inks.map(i=>art.pal[i]),map=raw.map(v=>inks.indexOf(v));
  const label=span===1?'整图':(span===3?regionNames:quadrants8)[zone];
  return {voyage:true,mosaic:true,photo:!!spec.photo,simple:span===1,key:id,id:'mosaic-'+id+'-'+version+'-'+zone,post:false,
   masterName:art.name,segmentCount:span**2,name:span===1?'轻松拼 · 27×27':spec.short+' · '+label,n:side,pal,map,globalIndex,inks,segment:zone,
   labels:inks.map((v,j)=>art.colorNames?.[v]||photoLabels8(pal)[j]),parts:['上部','中部','下部']};
 });
 const tiles=list.filter(Boolean);
 if(!tiles.length)throw Error('Empty master');
 return {...spec,list,span,tiles,total:counts8(art),disk:'sail.1.mosaic.'+id+'.'+version+'.'};
}

module.exports = { partition11,regionNames,quadrants8 };

},
"core/colors":function(module,load){
'use strict';
const dyes8={
 R:['珊瑚','#ff6560'],r:['莓红','#c7394e'],P:['桃粉','#ff8ca3'],p:['樱粉','#ffc5cf'],
 O:['蜜橘','#ff953e'],Y:['金黄','#ffc638'],y:['杏黄','#ffe594'],C:['奶白','#fff0cc'],W:['珍白','#fffdf1'],
 G:['叶绿','#4db964'],g:['松绿','#147969'],M:['薄荷','#53d7b2'],m:['浅青','#a2f0d8'],
 B:['湖蓝','#2caad8'],b:['海蓝','#3671bc'],A:['冰蓝','#94e4fc'],D:['藏蓝','#233751'],
 V:['紫藤','#865fc9'],v:['香芋','#bd9af0'],L:['浅紫','#e2d0ff'],N:['栗棕','#8c492e'],n:['焦糖','#c87b40'],H:['可可','#563144']
};
const close8=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function percept8(rgb){
 const [r,g,b]=rgb.map(v=>v<=10.31475?v/3294.6:((v/255+.055)/1.055)**2.4);
 const a=Math.cbrt(.41222147*r+.53633254*g+.05144599*b),
       d=Math.cbrt(.21190350*r+.68069955*g+.10739696*b),
       e=Math.cbrt(.08830246*r+.28171884*g+.62997870*b);
 return [(.210454*a+.793618*d-.004072*e)*100,(1.977998*a-2.428592*d+.450594*e)*123,(.025904*a+.782772*d-.808676*e)*123]
}
function dist8(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2}
function nearest8(a,set){
 let k=0,best=Infinity;
 for(let i=0;i<set.length;i++){const d=dist8(a,set[i]);if(d<best){best=d;k=i}}
 return k
}
const hex8=rgb=>'#'+rgb.map(v=>close8(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const asRgb8=hex=>[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16));
function photoLabels8(pal){
 const inks=Object.values(dyes8).concat([['雾灰','#afaeab'],['岩灰','#646266'],['墨黑','#161923'],['青灰','#7793a0'],['杏色','#ffd1aa'],['紫红','#bd4279'],['草黄','#abb437']]);
 const past=[],set=inks.map(a=>percept8(asRgb8(a[1])));
 return pal.map(h=>{
  const base=inks[nearest8(percept8(asRgb8(h)),set)][0],count=past.filter(b=>b===base).length;
  past.push(base);return base+(count?String.fromCharCode(64+count):'')
 })
}
function neighbors8(k,n){
 const a=[];
 if(k%n)a.push(k-1);if(k%n<n-1)a.push(k+1);if(k>=n)a.push(k-n);if(k<n*(n-1))a.push(k+n);
 return a
}
function crop8(w,h,zoom,x,y){
 const side=Math.min(w,h)/zoom;
 return [close8(w*x-side/2,0,w-side),close8(h*y-side/2,0,h-side),side]
}
function sample8(rgba,n,k,mask,boost){
 // A 5x5 sample footprint per bead limits noise and respects transparent edges.
 const z=5,colors=[],lab=[],use=[];
 for(let i=0;i<n*n;i++){
  let sum=[0,0,0],alpha=0;
  for(let y=0;y<z;y++)for(let x=0;x<z;x++){
   const ptr=((Math.floor(i/n)*z+y)*n*z+(i%n)*z+x)*4,a=rgba[ptr+3]/255;
   for(let t=0;t<3;t++)sum[t]+=rgba[ptr+t]*a;
   alpha+=a
  }
  const rgb=sum.map(v=>v/Math.max(alpha,.001)),m=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  const col=boost?rgb.map(v=>close8((v-m)*1.34+(m-128)*1.17+128,0,255)):rgb;
  colors.push(col);lab.push(percept8(col));use.push(alpha>=z*z*.42)
 }
 if(mask){
  // A single flat background connected to the border. Do not remove matching holes inside a motif.
  const rim=lab.map((_,i)=>i).filter(i=>use[i]&&(i<n||i>=n*(n-1)||i%n===0||i%n===n-1));
  if(rim.length>=n){
   let mode=rim[0],best=0;
   for(const a of rim){
    const near=rim.filter(i=>dist8(lab[i],lab[a])<42).length;
    if(near>best){best=near;mode=a}
   }
   const q=rim.slice();
   for(let t=0;t<q.length;t++){
    const i=q[t];
    if(use[i]&&dist8(lab[i],lab[mode])<=105){
     use[i]=false;q.push(...neighbors8(i,n))
    }
   }
  }
 }
 const ids=lab.map((_,i)=>i).filter(i=>use[i]);
 if(!ids.length)return null;
 let center=[ids.reduce((a,b)=>lab[a][0]<lab[b][0]?a:b)].map(i=>lab[i]);
 while(center.length<k){
  let far=0,idx=-1;
  for(const i of ids){
   const d=dist8(lab[i],center[nearest8(lab[i],center)]);
   if(d>far){far=d;idx=i}
  }
  if(idx<0||far<13)break;
  center.push(lab[idx])
 }
 for(let t=0;t<14;t++){
  const sum=center.map(()=>[0,0,0,0]);
  for(const i of ids){
   const j=nearest8(lab[i],center),s=sum[j];
   for(let a=0;a<3;a++)s[a]+=colors[i][a];
   s[3]++
  }
  center=sum.filter(s=>s[3]).map(s=>percept8(s.slice(0,3).map(v=>v/s[3])))
 }
 const groups=center.map(()=>[]);
 for(const i of ids)groups[nearest8(lab[i],center)].push(i);
 const map=lab.map(()=>-1),pal=[];
 for(const group of groups.filter(g=>g.length).sort((a,b)=>b.length-a.length)){
  const color=hex8([0,1,2].map(c=>group.reduce((sum,i)=>sum+colors[i][c],0)/group.length));
  const j=pal.indexOf(color)<0?pal.push(color)-1:pal.indexOf(color);
  for(const i of group)map[i]=j
 }
 return {n,pal,map,labels:photoLabels8(pal),parts:['上部','中部','下部']}
}

module.exports = { dyes8,close8,percept8,dist8,nearest8,hex8,asRgb8,photoLabels8,neighbors8,crop8,sample8 };

},
"core/riddles":function(module,load){
'use strict';
const {mix}=load("core/random");
const lCache=new Map();
function possibilities(n,clue){
 const key=n+':'+clue.join();
 if(lCache.has(key))return lCache.get(key);
 const list=[];
 for(let mask=0;mask<(1<<n);mask++){
   const bits=mask.toString(2).padStart(n,'0'),runs=bits.match(/1+/g);
   if((runs?runs.map(s=>s.length).join():'0')===clue.join())list.push(bits.replace(/0/g,'2'))
 }
 lCache.set(key,list);return list
}
function lMatch(line,marks){
 return line.opts.filter(p=>line.cells.every((i,k)=>marks[i]==='0'||marks[i]===p[k]))
}
function lAnalysis(lines,marks){
 const temp=marks.split('');let move=null;
 // Propagate compulsory positions first, so a contradiction never produces a misleading hint.
 for(let round=0;round<=marks.length;round++){
   let progress=false;
   for(const line of lines){
     const opts=lMatch(line,temp);
     if(!opts.length)return {fail:line,round};
     line.cells.forEach((i,k)=>{
       if(temp[i]!=='0'||!opts.every(o=>o[k]===opts[0][k]))return;
       const v=opts[0][k];temp[i]=v;progress=true;
       if(!move)move={line,i,k,v,count:opts.length};
     })
   }
   if(!progress)return {move,solution:temp.join('')};
 }
}
function lSolved(lines,marks){const a=marks.replace(/0/g,'2');return lines.every(l=>l.opts.includes(l.cells.map(i=>a[i]).join('')))}
const riddleInk={
 R:'#f86862',O:'#f59834',Y:'#ffce59',W:'#fffaea',P:'#ffabb1',T:'#23b5ae',
 B:'#42a0d1',D:'#204565',G:'#66b967',L:'#9b7bda',A:'#ab633e',M:'#80d9d7'
};
const riddleCards=[
 ['珊瑚心','.R.R./RPPRR/RRRRR/.RRR./..R..'],
 ['日落帆船','...R../..YR../.YYRW./YYYRWW/.AAAA./..DD..'],
 ['青柠树','..G.../.GGG../GGLGG./GGGGG./..A.../.AAA..'],
 ['潮汐钻石','..YY../.YWYY./YYOOYY/.YOOY./..YY../..Y...'],
 ['小丑鱼','...OO../.OOOWO./OODOWOO/.OOOWOO/...OO../..O....'],
 ['星光蘑菇','..RRR../.RRWRR./RWRRRWR/RRRRRRR/..YWY../..YWY../..YYY..'],
 ['橘猫船长','.O...O./.OO.OO./.OOOOO./.ODODO./.WWRWW./..OOO../...Y...'],
 ['浪花','...BBB./..BMMBB/.BMMMM./.MM..M./BBB..../BMMMMMB/MMMBBB.'],
 ['风筝','...Y.../..YRR../.YYYRR./..BBR../...B.../..L..../...P...'],
 ['海上灯塔','....R.../...RRR../..RRRRR./...WYW../...DRD../...WWW../..RRRRR./.DDDDDDD'],
 ['月牙湾','...YYY../..YYY.../.YYY..../.YYY..../.YYY...Y/..YYYYYY/...YYYY./....YY..'],
 ['椰子树','..GG.GG./.GGGGGGG/GG.GGG.G/G..AA..G/....A.../....A.../...AA.../..YYYYY.'],
 ['小水母','...LL.../..LLLL../.LPLPLL./.LDLLDL./LLLLLLLL/.L.L..L./.P..P.P./..P.P..P'],
 ['企鹅来信','...DD.../..DDDD../..DWWD../.DWOOWD./.DWWWWD./DDWWWWDD/..WWWW../.OO..OO.'],
 ['桃子汽水','...GG.../....G.../.PPP.PP./PRPPPPPR/PRPPPPPR/.PPPPPR./..RRRR../...RR...'],
 ['海港小屋','....R.../...RRR../..RRRRR./.RRRRRRR/..WWWWW./..WWDDW./..WYDDW./..WWDDW.'],
 ['雨后彩虹','...RR.../..ROOR../.ROYYOR./ROYGGYOR/OYG..GYO/YG....GY/G......G/........'],
 ['启航船锚','....Y..../...Y.Y.../....D..../..DDDDD../....D..../D...D...D/DD..D..DD/.DDDDDDD./...DDD...'],
 ['捕梦蝴蝶','L......L./LL.DD.LL./LPLDDLLL./.LLDDLL../..LYYL.../.LLDDLL../LTLDDLTL./LL.DD.LL./...DD....'],
 ['招潮蟹','RR.....RR/R.R...R.R/RRR...RRR/.RD...DR./..RRRRR../.RRORORR./RRRRRRRRR/.R.R.R.R./R.R...R.R'],
 ['北极鲸','......BB./....BBBBB/B..BBBWDB/BBBBBBBBB/.BBWWWWB./..WWWWW../....B..../...BB..../.........'],
 ['花园小伞','....P..../..PPPPR../.PRPPRRR./PPPPPRRRR/P.P.P.P.R/....D..../....D..../..D.D..../...D.....'],
 ['灯笼鱼','....YYY../...Y..Y../..B...Y../.BBBDD.BB/BBBBWWBBB/BBWDDBB.B/.BBBBB.../...BB..../....B....'],
 ['红瓦城堡','R...R...R/RR.RRR.RR/DD.DDD.DD/WWWWWWWWW/WDDWWWDDW/WWWWWWWWW/WWWDDDWWW/WWWDDDWWW/DDD...DDD'],
 ['水晶雪花','....T..../.T..T..T./..T.T.T../...MWM.../TTTWWWTTT/...MWM.../..T.T.T../.T..T..T./....T....'],
 ['晴天向日葵','...YY..../..YYYY.../.YYOOYY../.YOOOOY../..YYYY.../...GG..G./.GGGGGG../...GG..../...GG....'],
 ['海螺小屋','...PPP.../..PPRPP../.PPRRRPP./.PRPWWRP./.PRPRWRP./.PPRRRP../..PPPPP../...POOOO./..OOYYYYY'],
 ['樱桃冰沙','.....R.../....R..../...PPP.../..PWWPP../.PPPPPPP./.YYYYYYY./..OOOOO../...AAA.../....A....']
].map(([name,pattern])=>({name,rows:pattern.split('/')}));
const riddleDifficulty=i=>i===1?5:i<=3?6:i<=6?7:i<=10?8:i<=15?9:[8,9,9,10,8,10,9,10][(i-16)%8];
function riddleLines(art){
 const n=art.n,mask=art.dots;
 return Array.from({length:2*n},(_,j)=>{
  const cells=Array.from({length:n},(_,k)=>j<n?j*n+k:k*n+j-n);
  const groups=cells.map(i=>mask[i]==='.'?'0':'1').join('').match(/1+/g);
  const nums=groups?groups.map(a=>a.length):[0];
  return {nums,id:j,name:'第 '+(j%n+1)+(j<n?' 行':' 列'),opts:possibilities(n,nums),cells}
 })
}
function riddleProof(art){
 const result=lAnalysis(riddleLines(art),'0'.repeat(art.n**2));
 return result.solution===art.dots.replace(/[^.]/g,'1').replace(/\./g,'2')
}
const riddleKey=art=>art.dots.replace(/[^.]/g,'1');
function riddleSignature(art){
 const rows=riddleKey(art).match(new RegExp('.{'+art.n+'}','g'));
 const mirror=rows.map(line=>[...line].reverse().join(''));
 return [rows.join(''),mirror.join(''),rows.reverse().join(''),mirror.reverse().join('')].sort()[0]
}
function riddleRng(seed,i){
 let v=mix(seed,i,8391)>>>0;
 return n=>{v=(v+0x6D2B79F5)>>>0;let a=v;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)%n}
}
function riddleCardArt(t,n,r,plain){
 let rows=t.rows.slice(),width=rows[0].length;
 if(!plain&&r(2))rows=rows.map(a=>[...a].reverse().join(''));
 while(width<n){
  const ix=r(width);
  rows=rows.map(a=>a.slice(0,ix)+a[ix]+a.slice(ix));width++
 }
 while(rows.length<n){const iy=r(rows.length);rows.splice(iy,0,rows[iy])}
 if(!plain){
  // Sparkles, foam, or a companion star in the negative space.
  const accents=1+r(3);
  for(let j=0;j<accents;j++){
   const x=r(n),y=r(n);
   if(rows[y][x]==='.'&&[rows[y]?.[x-1],rows[y]?.[x+1],rows[y-1]?.[x],rows[y+1]?.[x]].filter(k=>k&&k!=='.').length<2)
    rows[y]=rows[y].slice(0,x)+'YWMT'[r(4)]+rows[y].slice(x+1)
  }
 }
 return {n,dots:rows.join(''),name:t.name}
}
// Symmetry, shell ridges, wings and changing island profiles supply new masks
// even after the illustrated motif deck has been seen.
function riddlePattern(n,r,family){
 const schemes=['TPYDG','LPMYD','BMTWY','ROYWG','DTPMW','GPYRO'];
 const tones=schemes[r(schemes.length)],dots=Array(n*n).fill('.');
 const set=(x,y,v)=>{if(x>=0&&x<n&&y>=0&&y<n)dots[y*n+x]=tones[v%5]};
 const c=(n-1)/2,sign=r(2),half=Math.ceil(n/2);
 let name;
 if(family===0){
  name=['彩贝','扇贝','珍珠贝'][r(3)];
  for(let x=0;x<half;x++){
   const top=Math.max(0,Math.round(Math.abs(c-x)*.8)-r(3)),bottom=n-1-Math.floor((c-x)*.7)-r(2);
   for(let y=top;y<=bottom;y++){const b=y===bottom?3:((x+y)%4===0?2:x%2);set(x,y,b);set(n-1-x,y,b)}
  }
 }else if(family===1){
  name=['花窗','星芒','海盐结晶'][r(3)];
  for(let y=0;y<half;y++)for(let x=0;x<half;x++){
   const d=Math.hypot(x-c,y-c);
   if(d>c+.7||d>1&&r(100)<(d>c-1?45:24))continue;
   for(const u of [x,n-1-x])for(const v of [y,n-1-y])set(u,v,Math.floor(d)%4);
  }
 }else if(family===2){
  name=['小海蛾','流光蝶','斑点蝶'][r(3)];
  for(let y=0;y<n;y++){
   const edge=y===0||y===n-1||Math.abs(y-c)<.6;
   const from=edge?Math.max(0,half-2-r(2)):r(2);
   for(let x=from;x<half;x++){
    if(x<half-1&&r(9)===0)continue;
    const b=x===half-1?3:y%2===x%2?0:1;
    set(x,y,b);set(n-1-x,y,b)
   }
  }
 }else if(family===3){
  name=['珊瑚林','海底花园','潮间带'][r(3)];
  for(let x=1;x<n-1;x+=2){
   const y0=r(half);
   for(let y=y0;y<n-1;y++){
    set(x,y,y<y0+2?0:1);
    if(r(3)===0)set(x+(r(2)?1:-1),y,2)
   }
  }
  for(let x=0;x<n;x++)set(x,n-1,3)
 }else{
  name=['夕照群山','雨后小岛','晨光山岬'][r(3)];
  const peak=1+r(n-2);
  for(let x=0;x<n;x++){
   const y0=Math.min(n-2,1+r(3)+Math.floor(Math.abs(x-peak)*.63));
   for(let y=y0;y<n;y++)set(x,y,y===n-1?0:(y===y0&&y<4?2:4))
  }
  set(sign?n-2:1,0,2)
 }
 return {n,dots:dots.join(''),name}
}
function riddleGenerate(seed,level,history=[],randomDeck=false){
 const r=riddleRng(seed,level),n=riddleDifficulty(level);
 const excluded=new Set(history.map(riddleSignature)),prev=new Set(history.slice(-4).map(a=>a.name));
 const choices=riddleCards.filter(t=>t.rows.length<=n&&t.rows[0].length<=n&&t.rows.length>=Math.max(5,n-3));
 const curated=!randomDeck&&level<=riddleCards.length?riddleCards[level-1]:null;
 let best=null,bestScore=-Infinity;
 for(let j=0;j<42;j++){
  const intro=j===0&&curated&&curated.rows.length<=n&&curated.rows[0].length<=n;
  const candidate=intro?riddleCardArt(curated,n,r,true):level<5||r(10)<6?riddleCardArt(choices[r(choices.length)],n,r,false):riddlePattern(n,r,r(5));
  if(candidate.dots.length!==n*n||excluded.has(riddleSignature(candidate))||prev.has(candidate.name))continue;
  const lines=riddleLines(candidate);
  if(lines.some(l=>l.nums.length>4)||!riddleProof(candidate))continue;
  if(intro||level<=5)return candidate;
  const many=lines.filter(l=>l.nums.length>1).length,free=lines.filter(l=>l.opts.length===1).length;
  const count=candidate.dots.replace(/\./g,'').length;
  const score=2*many-2*free-Math.abs(count/(n*n)-.51)*12;
  if(score>bestScore){bestScore=score;best=candidate}
  if(score>=n*.9||j>=9&&best)break
 }
 if(best)return best;
 // Monotone staircases have a forced full line at each elimination step.
 // The number of non-rectangular candidates exceeds the same-size history possible at every stage.
 const start=r(1<<(n-1));
 for(let k=0;k<(1<<(n-1));k++){
  const v=(k+start)%(1<<(n-1)),rows=[];let len=n;
  for(let y=0;y<n;y++){
   if(y&&v&(1<<(y-1)))len--;
   rows.push('TBGY'[y%4].repeat(len)+'.'.repeat(n-len))
  }
  if(len===n)continue;
  const a={n,dots:rows.join(''),name:'潮汐阶梯'};
  if(!excluded.has(riddleSignature(a))&&riddleProof(a))return a
 }
 throw Error('No valid puzzle')
}

// The challenge has its own journal. Browsing a route, a classic mystery or a
// large chart must never advance (or reset) this independent sequence.
// Shared deck 1. Only the Beijing calendar day affects the draw. Never use account state.
function dailySet41(d){
 // Anchor even dates. When sampling odd dates, exclude the silhouettes on both sides.
 if(!(d%2))return makeDeck41(d);
 const neighbours=makeDeck41(d-1).concat(makeDeck41(d+1)).map(t=>t.art);
 return makeDeck41(d,neighbours)
}
function makeDeck41(d,neighbours=[]){
 const seed=mix(0x571abc70,d,41),choose=riddleRng(seed,203),history=[];
 return [[8,9,10],[13,14,15,17,18,22],[19,21,23,27]].map((pool,i)=>{
  const level=pool[choose(pool.length)],excluded=neighbours.filter(a=>a.n===8+i);
  let art=null,score=-Infinity;
  for(let k=0;k<10;k++){
   const a=riddleGenerate(mix(seed,i,k),level,[...excluded.map(a=>({...a,name:""})),...history],true);
   if(history.some(b=>b.name===a.name||riddleSignature(b)===riddleSignature(a))||!riddleProof(a))continue;
   const lines=riddleLines(a),splits=lines.filter(l=>l.nums.length>1).length;
   // Favour intersections of multi-run clues over large filled rectangles.
   const forced=lines.filter(l=>l.opts.length===1).length,value=2*splits-forced;
   if(value>score){art=a;score=value}
   if(splits>=4+i&&forced<=3)break
  }
  if(!art)throw Error('未生成有效谜画');
  history.push(art);
  return {level,art}
 })
}
function validTide41(x){
 if(x===undefined)return true;
 if(!x||x.v!==1||!x.days||typeof x.days!=='object'||Array.isArray(x.days)||Object.keys(x.days).length>31)return false;
 return Object.entries(x.days).every(([code,p])=>/^20\d{6}$/.test(code)&&p&&[0,1,2].includes(p.last)&&Array.isArray(p.items)&&p.items.length===3&&p.items.every((item,j)=>{
  if(item===null)return true;
  const isGrid=t=>typeof t==='string'&&t.length===(j+8)**2&&/^[012]+$/.test(t);
  return !!item&&(item.started===undefined||typeof item.started==='boolean')&&isGrid(item.marks)&&Array.isArray(item.past)&&item.past.length<=24&&item.past.every(isGrid)&&['1','2'].includes(item.brush)&&
   ['help','miss','finished'].every(k=>typeof item[k]==='boolean')&&[0,1,2,3].includes(item.best)&&(!item.finished||item.best>0)
 }))
}

module.exports = { possibilities,lMatch,lAnalysis,lSolved,riddleInk,riddleCards,riddleDifficulty,riddleLines,riddleProof,riddleKey,riddleSignature,riddleRng,riddleCardArt,riddlePattern,riddleGenerate,dailySet41,makeDeck41,validTide41 };

},
"platform/browser":function(module,load){
'use strict';
// Access storage lazily so denied storage cannot stop boot. Reads/writes may throw.
const storage=()=>window.localStorage;
function publicUrl(query){
  if(!/^https?:$/.test(location.protocol)||/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname))return '';
  return location.origin+location.pathname+'?'+query;
}
const shareAvailable=()=>typeof navigator.share==='function';
const canShare=data=>!!navigator.canShare?.(data);
const share=data=>navigator.share(data);
const copy=text=>navigator.clipboard.writeText(text);
function lifecycle(pause,resume){
  const flip=()=>document.hidden?pause():resume();
  document.addEventListener('visibilitychange',flip);
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',resume);
  return ()=>{document.removeEventListener('visibilitychange',flip);window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',resume)};
}
module.exports={storage,publicUrl,shareAvailable,canShare,share,copy,lifecycle};

}},cache={};
function load(id){ if(!cache[id]){const mod=cache[id]={exports:{}};sources[id](mod,load)}return cache[id].exports}
return {board:load("core/board"),input:load("core/input"),protocol:load("core/protocol"),calendar:load("core/calendar"),rounds:load("core/rounds"),random:load("core/random"),route:load("core/route"),mosaic:load("core/mosaic"),colors:load("core/colors"),riddles:load("core/riddles"),browser:load("platform/browser")}})();
let studioBridge=null;

// profile
const { beadProtocol } = IB.protocol;
const { strokeOn,settleLine,undoPaper,counts8,zone8,work8,stat8,pick8,sheetFrom8 } = IB.board;
const { possibilities,lMatch,lAnalysis,lSolved,riddleInk,riddleCards,riddleDifficulty,riddleLines,riddleProof,riddleKey,riddleSignature,riddleRng,riddleCardArt,riddlePattern,riddleGenerate,dailySet41,makeDeck41,validTide41 } = IB.riddles;
const I9=/*PLAYER_BOOT*/null||{hosted:false,authenticated:false,profile:null};
const sync9=beadProtocol();
const pending20=new Map();
const vault9=(()=>{
 let p=I9.profile;
 const mem=new Map(),disk=(()=>{try{const disk=IB.browser.storage();const mark=document.getElementById('harbor')?.hasAttribute?.('data-launch')?'ib.infinite.v1.':'';return {getItem:k=>disk.getItem(mark+k),setItem:(k,v)=>disk.setItem(mark+k,v),removeItem:k=>disk.removeItem(mark+k)}}catch{return null}})();
 const root='island-beads.member.9.',guest='island-beads.visitor.9',choice='island-beads.active.9';
 const rawRead=k=>{try{return disk?.getItem(k)??mem.get(k)??null}catch{return mem.get(k)??null}};
 const object=s=>{try{const x=JSON.parse(s);return x&&typeof x==='object'?x:null}catch{return null}};
 const write=(k,value)=>{if(!disk)throw Error('没有可用的本地存储。请在普通浏览窗口打开。');disk.setItem(k,value)};
 const localID=()=>p?root+p.player:null;
 const readRecord=()=>p?object(rawRead(localID())):null;
 const initial=readRecord();
 const member=!!(p&&rawRead(choice)===p.player&&initial?.files);
 let state=member?initial:null,freeze=false;
 function getItem(k){
  if(!member)return pending20.get(k)?.value??rawRead(k);
  return state.files[k]??null
 }
 function setItem(k,value){
  if(freeze)return;
  if(member){
    if(state.files[k]===value)return;
    const live=readRecord();
    if(!live||live.serial!==state.serial)throw Error('请刷新后同步本机进度');
    const next={...state,serial:state.serial+1,files:{...state.files,[k]:value}};
    write(localID(),JSON.stringify(next));state=next;
  }else{
    // Keep the latest failed write and the last value known to be on disk.
    // A retry may never overwrite an update by a different tab.
    const prev=pending20.get(k);
    let base=prev?.base;
    try{
     const old=disk?.getItem(k)??null;
     if(prev&&old!==base)throw Error('进度已从其他页面更新');
     base=old;
     write(k,value);mem.set(k,value);
     if(pending20.delete(k))document.dispatchEvent(new Event('ib20dirty'))
    }catch(error){
     pending20.set(k,{base,value});
     document.dispatchEvent(new Event('ib20dirty'));throw error
    }

  }
 }
 function exportState(){
  const x={};for(const f of sync9.fields)x[f]=object(getItem(sync9.prefix+f));
  return sync9.pack(x)
 }
 function toFiles(data,old={}){
  const packed=sync9.pack(data).data;
  // Keep account-local pictures, drafts and audio separate when cloud data is restored.
  const take=f=>object(old[sync9.prefix+f]);
  for(const f of ['studio.v1','paper.8','v2']){
    const last=take(f);if(!last)continue;
    if(f==='v2')packed[f].sound=last.sound!==false;
    if(f==='studio.v1'){packed[f].drafts=last.drafts;packed[f].draftId=last.draftId}
    if(f==='paper.8'){
     const photos=Array.isArray(last.photos)?last.photos.slice(0,16):[];
     packed[f].photos=photos;
     for(const t of photos)if(/^pic[a-z0-9]{2,40}$/.test(t?.id)&&last.save?.[t.id])packed[f].save[t.id]=last.save[t.id]
    }
  }
  return Object.fromEntries(sync9.fields.map(k=>[sync9.prefix+k,JSON.stringify(packed[k])]))
 }
 function switchTo(id){
  if(id)write(choice,id);else disk?.removeItem(choice);
  freeze=true;location.replace(location.pathname+'?me=1')
 }
 function install(profile,data,protect=true){
  p=profile;
  const active=readRecord();
  const next={base:p.revision,files:toFiles(data,active?.files),serial:(active?.serial||0)+1};
  if(protect&&active){
    const raw=Object.fromEntries(sync9.fields.map(f=>[f,object(active.files?.[sync9.prefix+f])]));
    next.undo=sync9.pack(raw).data
  }
  write(localID(),JSON.stringify(next));switchTo(p.player)
 }
 function restoreUndo(){
  if(!member||!state.undo||!current())throw Error('恢复记录已变化，请刷新。');
  const next={base:state.base,files:toFiles(state.undo,state.files),serial:state.serial+1};
  write(localID(),JSON.stringify(next));switchTo(p.player)
 }
 function current(){return !member||readRecord()?.serial===state.serial}
 function apply(profile){
   if(member){
    if(!current())throw Error('本机另一页面已修改进度，请刷新。');
    const next={...state,base:profile.revision,serial:state.serial+1};
    write(localID(),JSON.stringify(next));state=next
   }
   p=profile;I9.profile=profile
 }
 function canSave(){
   if(!disk)return false;
   try{write('island-beads.write-test9','ok');disk.removeItem('island-beads.write-test9');return true}catch{return false}
 }
 function forget(){freeze=true;disk?.removeItem(localID());switchTo(null)}
 return {getItem,setItem,exportState,install,apply,switchTo,forget,canSave,current,restoreUndo,member, disk20:k=>{try{return disk?.getItem(k)??null}catch{return null}},retry20(){for(const [k,m] of [...pending20]){try{setItem(k,m.value)}catch{}}return !pending20.size},
   writePhotos14(text){
    if(member||freeze)throw Error('Guest storage only');
    const k='sail.1.photo81.v1';write(k,text);mem.set(k,text)
   },
   eraseRegion14(k){
    if(member||freeze||!/^sail[.]1[.]mosaic[.]p81[a-z0-9]{3,36}[.]1[.][0-8]$/.test(k))throw Error('Not a local photo region');
    disk?.removeItem(k);mem.delete(k);pending20.delete(k)
   },
   get undo(){return !!state?.undo},get profile(){return p},get local(){return readRecord()},
   get revision(){return member?state.base:p?.revision},
   get guest(){return object(rawRead(guest))||{nickname:'海岛旅人',avatar:0}},
   saveGuest(v){write(guest,JSON.stringify(v))}}
})();


// classic

function builtinCount8(){
 const total=document.getElementById('total');
 total.textContent=(pages.filter(v=>v.won).length+Number(total.dataset.wins||0))+'/'+(patterns.length+Number(total.dataset.extra||12));
}
// Each digit is a playable socket. A–D are matching starter beads.
// Other letters are fixed details. Coordinates stay stable across colour themes.
const detail={X:'#31425c',w:'#fffdf4',p:'#ff91a2',s:'#ed723c',t:'#237287',n:'#c47746',b:'#3173ce',g:'#268666',y:'#ff9b21',m:'#bd454c'};
const designs=[
 ['橘猫船长','带上好奇心，向海风出发。','ffab35 ff786f 39b9dc fff5d9',[
 '...AA......AA..',
 '...ABA....ABA..',
 '...A22AAAA22A..',
 '...A1AssAss1A..',
 '..AA111s111AAA.',
 '..AAA111111AAA.',
 '..AAXXAAAAXXAA.',
 '..AAXXADDAXXAA.',
 '..A22DDXXDD22A.',
 '...ADDXDDX44D..',
 '....DD4444DD...',
 '....CC3333CC...',
 '...AAACCC3CAA..',
 '...ADD44433DA..',
 '....DD....DD...'
 ]],
 ['西瓜小船','夏天的小事，留一瓣给你。','fa6660 ffc043 40c999 fff3d2',[
 '.......X......',
 '......BXB.....',
 '.....22X22....',
 '....22BX22B...',
 '...222BX2222..',
 '..BBBBBXBBBBB.',
 '.......X......',
 'D444444444444D',
 'C1A11111111A1C',
 'C4AXA1A1A1XA4C',
 '.C4A11XX11A4C.',
 '.g34A1111A43g.',
 '..g33444433g..',
 '...gg3333gg...',
 '.....gggg.....'
 ]],
 ['海湾鲸鱼','轻轻呼吸，等下一朵浪花。','45bbed 42cebb f98794 fff9de',[
 '.....B...B.....',
 '....B22.22B....',
 '......BBB......',
 '...AAAAAAA.....',
 '..A1111111A....',
 '.A111111111A...',
 '.A111111111A.AA',
 'A11XX111111AA11',
 'A11XX11111111A.',
 'A33AAAAA11111AA',
 'D4444441AA1111A',
 '.D44444A1144D..',
 '..DDD44444DD...',
 '..22BBBBBBB22..',
 '.B22B.222.B22B.'
 ]],
 ['花间来信','把今天的阳光寄给远方。','fff8df ffbf24 55c79c ff8099',[
 '.....AAAAA.....',
 '....A11111A....',
 '..AA1111111AA..',
 '.A111BBBBB111A.',
 'A111B22222B111A',
 'A111BX222XB111A',
 'A111BDD2DDB111A',
 '.A111B222B111A.',
 '..A111BBB111A..',
 '...AAA111AAA...',
 '......ACA..CC..',
 '..CCC..C..33C..',
 '..C333.C.33C...',
 '...CC33C3CC....',
 '......CCC......'
 ].map((r,i)=>i===6?r.replaceAll('D','4'):r)],
 ['灯塔守望','天快黑时，总有光等你。','ff6b56 ffd04e 2fc6c5 fff8e1',[
 '.......A.......',
 '......111......',
 '..B..11111..B..',
 '...bX22222Xb...',
 '..B.X22y22X.B..',
 '....XXXXXXX....',
 '.....D444D.....',
 '.....A111A.....',
 '....A11111A....',
 '....D44b44D....',
 '....D44444D....',
 '...A111X111A...',
 '..nnnnXXXnnnn..',
 '.CC333333333CC.',
 'C333C..CCC.333C'
 ]],
 ['落日棕榈','再小的岛，也装得下日落。','ff9665 ffdb46 45c595 53bce1',[
 '..CC..CCC......',
 '.333CC333C.....',
 'C..C33C..3C....',
 '..33Cn33C......',
 '.C3C.n.C3..AA..',
 '..C..n..C.A11A.',
 '.....n...A1111A',
 '....nn...A1111A',
 '..BBB22BBBBAAA.',
 '.B222222222B...',
 'B22222222222BB.',
 'D4444DD4444444D',
 '.DD44D.4444DD..',
 '...4D..DD44..DD',
 '..DD.....DD....'
 ]]
];
// Three original scrolls. The numbered sockets are the playable part of each design.
designs.push(
 ['瑶池仙桃','云深处，捧回一颗春天。','fe8395 ffc16a 47bc88 fff2ce',[
 '..........CCC..',
 '..CCC...C333C..',
 '..C333.C333C...',
 '...C333nCC.....',
 '.....CCn.AA....',
 '....AAA1A11A...',
 '...A11111111A..',
 '..A11D4111111A.',
 '.A114411111111A',
 '.A11A111111111A',
 '.A222221112222A',
 '..B2222222222B.',
 '...B24444442B..',
 '....BD4444DB...',
 '......BDDB.....'
 ]],
 ['七彩祥云','一朵云，载你去看更远的天。','fd9266 ffd556 31bfce fff2d8',[
 '......AAA......',
 '....A11111A....',
 '...A12BBB21A...',
 '..A12D444D21A..',
 '..A2D4CCC4D2A..',
 '.AA2D4C33C42AA.',
 'A11B4D3D33D411A',
 'A1D444DD44D44DA',
 'B2D3C4444D33C4B',
 'B24C3333C333D2B',
 '.B24DCCCCC44BB.',
 '..B22222222B...',
 '...AA11AAA..C..',
 '..C..AA...33C..',
 '...CC33333CC...'
 ]],
 ['如意金箍棒','山海万里，一路随心。','e14c3b f8bf32 31c9bc fff1c0',[
 '...........BB..',
 '..D.......B42B.',
 '.D4D.....B2242B',
 '..D.....A1222B.',
 '.......B2A12B..',
 '......A1A2B1...',
 '.....A11AA...D.',
 '....A111A...D4D',
 '...A111A.....D.',
 '..B2A1A..C33C..',
 '.B22B2..C3333C.',
 'B4422B.C33D333C',
 '.B22B..C344C33C',
 '..BB....C333CC.',
 '......CC333C...'
 ]]
);

const patterns=designs.map(([name,quote,palette,rows],i)=>{
 const width=Math.max(...rows.map(r=>r.length)),n=Math.max(width,rows.length),map=[];
 rows.forEach((r,y)=>[...r].forEach((key,x)=>{
   if(key==='.')return;
   const k=(y+Math.floor((n-rows.length)/2))*n+x+Math.floor((n-width)/2);
   const slot=/[1-4]/.test(key),tone=slot?Number(key)-1:'ABCD'.indexOf(key);
   if(tone<0&&!detail[key])throw Error(key);
   map.push({k,x:k%n,y:Math.floor(k/n),key,slot,tone});
 }));
 const slots=map.filter(v=>v.slot);
 if(![0,1,2,3].every(j=>slots.some(s=>s.tone===j)))throw Error(name);
 return {name,quote,n,map,slots,byId:new Map(map.map(v=>[v.k,v])),colors:palette.split(' ').map(h=>'#'+h)};
});

// Original coastal illustration, drawn in logical pixels at the current viewport.
function seascape(c,w,h,post=false){
 const sky=h*(post?.48:.458), unit=Math.min(h/830,w/1170), edge=Math.max(.48,unit);
 const grad=(from,to,...colors)=>{
   const g=c.createLinearGradient(0,from,0,to);
   colors.forEach((hex,i)=>g.addColorStop(i/(colors.length-1),hex));return g;
 };
 let seed=53;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function at(x,y,r,fn,a=0){c.save();c.translate(x,y);c.scale(r,r);c.rotate(a);fn();c.restore()}
 function box(f,x,y,b,d){c.fillStyle=f;c.fillRect(x,y,b,d)}
 function oval(f,x,y,a,b=a){c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()}
 function path(f,d,b=0){const p=new Path2D(d);if(b){c.lineCap='round';c.lineJoin='round';c.strokeStyle=f;c.lineWidth=b;c.stroke(p)}else{c.fillStyle=f;c.fill(p)}}
 function spark(x,y,s){at(x,y,s,()=>path('#fffde8','M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10'))}
 function cloud(){
   path('#fffdf1d4','M-152 0 Q-145 -20 -112 -18 Q-103 -54 -62 -45 C-54 -113 50 -116 58 -52 Q103 -67 113 -26 Q155 -29 160 -6 Q94 1 -152 0');
   oval('#ffffffad',-60,9,61,3);oval('#fffdf3b3',-143,9,12,2);
 }
 function gull(){path('#447991','M-13 -5 Q-6 -7 0 2 Q7 -7 14 -4',2.9)}
 function palm(){
   path('#986742','M-11 3 Q7 -78 -3 -152 L4 -152 Q21 -82 11 2');
   path('#d88b4e','M-3 3 Q13 -85 0 -150 L5 -150 Q18 -78 12 3');
   for(let j=0;j<8;j++)path('#986742','M'+(2+3*Math.sin(j/3))+' '+(-12-j*17)+' l6 -3',2);
   for(let i=0;i<6;i++)at(0,-145,[.95,1,.8,1,.82,.7][i],()=>{
     path(['#117e79','#158d81','#1aa68a','#15776e','#279970','#42bd83'][i],'M0 0 Q38 -43 104 0 Q82 -3 70 3 L68 -5 L64 5 Q48 5 31 10 L32 0 L25 10 Q9 10 0 0');
     path('#8ed979aa','M0 0 Q43 -23 104 0 Q50 -32 15 -17 Q0 -12 0 0');
   },[-.34,.4,1.05,2,2.77,3.52][i]);
   oval('#976442',0,-139,7,8);oval('#c77c42',10,-143,6,7);
 }
 function lighthouse(){
   path('#fffcde','M-34 0 L-19 -132 L19 -132 L34 0Z');
   path('#fc6953','M-23 -99 L23 -99 L27 -66 L-27 -66Z M-30 -34 L30 -34 L34 -1 L-34 -1Z');
   path('#ae746442','M6 -132 H19 L34 0 L9 0Z');
   path('#31546a','M-26 -130 H26 V-137 H-26Z M-18 -136 V-164 H18 V-136Z M-6 -60 h12 v15 h-12Z M-9 0v-18a9 9 0 0 1 18 0V0Z');
   box('#ffd05b',-13,-159,26,18);box('#fff3b7',-9,-159,9,18);box('#35566c',3,-161,3,22);
   path('#31546a','M-27 -166 H27 M0 -180 V-199 M-24 -136 V-147 H24 V-136',3);
   path('#ff654b','M-25 -167 L-8 -185 H8 L25 -167Z M0 -199 Q13 -204 24 -193 Q12 -194 0 -189Z');
   path('#395366','M-33 -137 H33 M-30 -137 V-149 H30 V-137',2);
 }
 function island(){
   oval('#009ea477',8,2,198,15);oval('#fffbd0',3,-5,184,10);
   path('#eaad63','M-175 -7 Q-106 -52 -55 -40 Q12 -74 64 -35 Q100 -50 178 -6Z');
   path('#6ec472','M-165 -13 Q-142 -25 -126 -30 Q-115 -53 -86 -49 Q-59 -75 -20 -62 Q44 -76 69 -47 Q95 -50 143 -14Z');
   at(-77,-42,.76,palm,-.2);
   at(15,-51,1.02,lighthouse);
   at(77,-28,.9,()=>{
     box('#fff5d7',-28,-29,57,30);box('#efbc79',-28,-29,18,30);
     path('#e86448','M-38 -24 L-18 -48 H16 L37 -24Z');box('#316680',-3,-19,13,19);box('#438598',16,-19,7,9);
   });
   for(let j=0;j<36;j++){
     let x=rand()*277-139;oval(['#157f72','#37b679','#77d86c','#219c72'][j%4],x,-20-rand()*14,rand()*12+8,10+rand()*8);
   }
   path('#ffdc90','M-173 -7 Q-117 -30 -73 -15 Q-13 -31 56 -18 Q120 -27 174 -7 Q0 -1 -173 -7');
   oval('#fffbdad9',-34,13,104,2);oval('#fffbdad9',95,10,44,2);
 }
 function boat(){
   oval('#25a4ad73',8,5,76,8);oval('#fffad9',-8,7,66,2);
   path('#345573','M-54 -16 H64 L45 0 H-35Z M0 -16 V-125 H4 V-16Z');
   path('#fff6ce','M-65 -23 H66 L57 -13 H-52Z M9 -110 L57 -31 H9Z');
   path('#ff7356','M-5 -124 L-61 -32 H-5Z M4 -126 L36 -117 L4 -109Z');
   path('#ffdb76','M-27 -88 L-5 -88 V-66 H-40Z');path('#f3bc70','M9 -110 L23 -32 H9Z');
 }
 c.save();box(grad(0,sky,'#71d2ed','#9ee7f4','#fff8d9'),0,0,w,sky+1);
 const tall=!post&&h/w>1.88&&h>740;
 const sunX=w*(post?.77:.846),sunY=tall?sky*.325:sky*.5,sunR=Math.min(w*.079,h*.076);
 for(let j=3;j>0;j--)oval(['','#ffdf7b','#fff3ac82','#fffcde47'][j],sunX,sunY,sunR*(.75+.25*j));
 at(w*.06,sky*.51,edge*1.45,cloud);at(w*.205,sky*.57,edge*.8,cloud);at(w*.933,sky*.68,edge*1.45,cloud);at(w*.72,sky*.3,edge*.67,cloud);
 at(w*.3,sky*.94,edge*1.6,cloud);at(w*.68,sky*.93,edge*1.25,cloud);
 for(const [x,y,s,a] of [[.15,.29,.96,-.18],[.185,.33,.68,.12],[.89,.3,.73,.16],[.754,.58,.9,-.08],[.72,.64,.58,-.17]])at(x*w,y*sky,Math.max(.55,edge)*s,gull,a);
 if(tall){
   const boardY=document.querySelector('.board').getBoundingClientRect().top+window.scrollY;
   const size=Math.min(.48,(boardY-71)/253);
   if(size>.16)at(w*.25,boardY+5,size,island);
 }
 for(const [x,y,s] of [[0,0,1],[.24,4,.84],[.74,2,.7],[1,0,1.3]])at(x*w,sky+y,edge*s,()=>{
   path('#9cdadd','M-159 1 Q-117 -9 -85 -40 Q-70 -47 -49 -39 C9 -105 39 -14 108 -18 L172 1Z');
   path('#79c9cc','M-130 1 Q-75 -34 -55 -20 Q-27 -46 0 -29 Q41 -3 120 1Z');
 });
 box(grad(sky,h,'#4ac5d4','#52dcd9','#8be8d4','#b1f4da'),0,sky,w,h-sky);
 for(let k=0;k<125;k++){
   const t=rand(),x=(k%4===0?sunX+(rand()-.5)*w*.18:rand()*w),y=sky+(h-sky)*t*.77;
   oval(k%5===0?'#149ca92b':k%4===0?'#fffac985':'#effffd75',x,y,rand()*w*(.01+t*.02)+2,1+t*2);
 }
 let sz=w/h<.8?Math.min(w/915,h/1200):unit;
 at(w*(post?.03:.109),sky+h*.074,sz*1.14,island);at(w*.886,sky+h*.146,sz*.97,boat,.036);
 at(w*.778,sky+h*.041,sz*.52,boat,-.07);
 for(let i=0;i<24;i++)spark(rand()*w,sky+rand()*(h-sky)*.66,rand()*.65+.33);
 const sand=h*.811;
 function beach(off,color){
   c.beginPath();c.moveTo(-5,sand+off);
   for(let x=-5;x<=w+5;x+=2)c.lineTo(x,sand+off+h*(.051*Math.sin(x*Math.PI/w)+.008*Math.sin(24*x/w)+.004*Math.sin(59*x/w)));
   c.lineTo(w+5,h+2);c.lineTo(-5,h+2);c.fillStyle=color;c.fill();
 }
 beach(-17,'#e9fff4a0');beach(-8,'#fffbe7');beach(0,grad(sand,h,'#feeac3','#ffdf9f'));
 for(let i=0;i<Math.round(w/9);i++){
   const j=rand();oval(j<.65?'#f0b87e8f':'#fff8d3',rand()*w,h*(.9+.095*rand()),j*3+.8,j*1.2+.8);
 }
 at(w*.81,h*.924,edge*1.3,()=>{
   path('#ee9d66','M-20 5 L-33 -14 L-9 -10 L9 -34 L14 -9 L36 -3 L14 10 L14 35 L-5 15 L-29 24Z');
   path('#ff8755','M-18 2 Q-46 -25 -14 -16 Q-5 -11 3 -30 Q11 -50 14 -14 Q14 -9 29 -10 Q49 -9 19 3 Q13 7 16 21 Q20 40 2 18 Q-4 10 -21 16 Q-40 25 -18 2');
   for(let i=0;i<5;i++)at(0,0,1,()=>{oval('#ffce8c',0,-11,2.4);oval('#ffce8c',0,-18,1.6)},.24+i*1.257);
 },.22);
 at(w*.173,h*.935,edge,()=>{
   path('#fbab87','M-8 19 Q-40 2 -25 -11 Q-20 -23 -12 -21 Q-3 -33 5 -25 Q19 -29 22 -16 Q42 -5 8 19Z');
   for(let j=-2;j<=2;j++)path('#ffe4b9','M0 17 L'+(j*10)+' '+(-21+3*Math.abs(j)),3);
   oval('#fff1bf',0,18,10,4);
 },-.52);
 function frond(){
   for(let i=0;i<5;i++)at(0,0,[1.15,.82,1,.93,.68][i],()=>{
     path(['#108884','#42bf81','#178e72','#60cb82','#32a47e'][i],'M0 14 Q-49 -61 6 -149 Q28 -116 29 -93 L18 -88 L31 -83 Q32 -51 0 14');
     path('#a7de79ae','M0 12 Q8 -57 6 -145 Q6 -40 -5 2');
   },i*.383-.31)
 }
 at(0,h+19,edge*1.18,frond);c.save();c.translate(w,h+28);c.scale(-1,1);at(0,0,edge*1.04,frond);c.restore();
 c.restore();
}

const $=s=>document.querySelector(s), icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const sea=$('#sea'),grid=$('#grid'),ctx=grid.getContext('2d'),dialog=$('#dialog'),body=$('#body');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),key='island-beads.v1';
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const two=n=>String(n).padStart(2,'0');
function sizeCanvas(canvas,w,h){
 const d=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 const c=canvas.getContext('2d');c.scale(d,d);return c;
}
function resize(){
 const w=sea.clientWidth,h=sea.clientHeight;seascape(sizeCanvas(sea,w,h),w,h);
}
function paintScene(){try{resize()}catch{sea.hidden=true}}
window.addEventListener('resize',paintScene);paintScene();
let warning;
function msg(text,ms=2300){
 clearTimeout(warning);
 const n=$('#note');n.hidden=false;n.textContent=text;
 warning=setTimeout(()=>n.hidden=true,ms);
}
// Save the drawing in strokes. The album keeps a separate finished edition.
// Stable identifiers keep the drawing independent from the route order.
const ids=['cat','melon','whale','flower','beacon','island','peach','cloud','staff'];
const route=[0,4,5,1,3,2], gates=[2,4,6];
const ranks=['见习豆匠','海风学徒','寻宝行者','水晶巧匠','踏云行者','星河绘师','海岛宗师'];
const materials=['经典豆','珍珠豆','水晶豆','星辰豆'], unlocks=[0,1,3,5];
const bonuses=['仙桃','祥云','金箍棒'];
const prizes=['','珍珠豆','瑶池仙桃图卡','水晶豆','七彩祥云图卡','星辰豆','如意金箍棒图卡'];
// The puzzle data contains line clues only. Every solution follows from their intersections.
const mysteries=[["珊瑚钻",[[3],[5],[5],[3],[1],[2],[4],[5],[4],[2]]],["山峰",[[1],[3],[5],[1],[1],[1],[2],[5],[2],[1]]],["红心",[[1,1],[5],[5],[3],[1],[2],[4],[4],[4],[2]]],["海星",[[1],[1],[5],[3],[1,1],[1],[3],[4],[3],[1]]],["花朵",[[2],[1,2,1],[6],[4],[1],[2],[2],[2,1],[6],[4],[2],[2]]],["椰树",[[2,2],[7],[3],[1,1,1],[1],[1],[7],[1,1],[2,1,1],[3,2],[4,1],[3,1],[2,1,1],[1,1]]],["锚",[[1],[1,1],[1],[5],[1,1,1],[2,1,2],[5],[2],[1,2],[1,1,1],[1,5],[1,1,1],[1,2],[2]]],["风车",[[2],[2,2],[5],[1],[5],[2,2],[2],[2],[2,2],[3,1],[3],[1,3],[2,2],[2]]],["海马",[[4],[2,3],[8],[3],[3],[5],[4,2],[2,1],[3,1],[1],[1,2],[2,4],[9],[1,5,1],[4,1],[3,1],[2,3],[1]]],["海鸟",[[2],[4],[2,2],[1,2],[2,3],[8],[6],[2],[4],[3],[3],[2,1],[5],[8],[7,1],[2,2],[2,1],[1]]],["小鲸鱼",[[1],[1,1],[1],[4,1],[1,4],[2,4],[7],[3],[2],[3],[1,1,2],[1,2,2],[1,5],[4],[3],[2,1]]],["海豚",[[2],[4],[5],[2,5],[6,1],[2,2],[1],[2],[2],[4],[3,2],[2,1],[2,1],[6],[6],[3],[2],[2]]]];
const mysteryKey='island-beads.mystery.v1';
let lr={},logicDisk=true;
try{lr=JSON.parse(vault9.getItem(mysteryKey)||'{}')||{}}catch{logicDisk=false}
const lSave=mysteries.map(([name,c],id)=>{
 const d=lr.games?.[id],len=c.length*c.length/4;
 const safe=s=>typeof s==='string'&&s.length===len&&/^[012]+$/.test(s);
 return {marks:safe(d?.marks)?d.marks:'0'.repeat(len),best:[1,2,3].includes(d?.best)?d.best:0,help:!!d?.help,miss:!!d?.miss,
 past:Array.isArray(d?.past)?d.past.filter(safe).slice(-90):[]}
});
let logicAt=Number.isInteger(lr.at)&&lSave[lr.at]?lr.at:0;
const logicWins=()=>lSave.filter(x=>x.best).length;
function lWrite(){try{vault9.setItem(mysteryKey,JSON.stringify({at:logicAt,games:lSave}))}catch{logicDisk=false}}
const lPalette=['','#ff9135','#23a8c1'];
function lImage(v){return sprite(lPalette[v],skin).toDataURL()}
function lMenu(){
 show('海岛谜画','<div class="logic"><p>已解开 '+logicWins()+' / 12　·　★ '+lSave.reduce((a,g)=>a+g.best,0)+' / 36</p><div class="levelset"></div><p>任意选关，解开 6 题得「海岛侦探」<br>解开 12 题得「推理大师」</p><div class="actions"><button class="dialogbtn" id="lExit">返回海岛</button><button id="lNext" class="cta">继续第 '+(logicAt+1)+' 题</button></div></div>');
 mysteries.forEach(([name,c],i)=>{
  const g=lSave[i],n=c.length/2,b=document.createElement('button');
  b.className=(g.best?'done ':'')+(logicAt===i?'here':'');b.dataset.level=i;
  b.innerHTML='<b>'+two(i+1)+'</b><small>'+n+' × '+n+'　'+(i<4?'入门':i<8?'进阶':'高手')+'</small><i>'+(g.best?'★'.repeat(g.best)+'☆'.repeat(3-g.best):/[12]/.test(g.marks)?'继续':'开始')+'</i>';
  b.onclick=()=>openLogic(i);$('.levelset').append(b)
 });
 $('#lExit').onclick=closeDialog;$('#lNext').onclick=()=>openLogic(logicAt)
}
function lRules(){
 let a='<img alt="橙豆" src="'+lImage(1)+'">',b='<img alt="蓝豆" src="'+lImage(2)+'">';
 show('读懂行列线索','<div class="logic"><div class="explain"><p>左边从左往右看，上边从上往下看。数字代表连续橙豆的颗数。只有橙豆计入线索。</p><div class="rule"><b>3　</b><i></i>'+a.repeat(3)+'<i></i></div><p>「3」表示恰好一段 3 颗。5 格放 3 颗，不论从哪格开始，中间格必有一颗。</p><div class="rule"><b>2 1　</b>'+a.repeat(2)+b+a+'<i></i></div><p>「2 1」表示先连放 2 颗，再放 1 颗，两段之间至少隔一格。「0」表示整行或整列都没有橙豆。</p><p>蓝豆用来标记排除格，可不放。再次点同色豆即可擦除。青色线索表示橙豆段数和长度相符，红色表示这条线已经无法满足。</p><p>所有行列都符合时自动补蓝。过关得 1 星，不使用提示再得 1 星，全程没出现红色线索再得 1 星。</p></div><div class="actions"><button class="cta" id="lGo">继续解谜</button></div></div>');
 $('#lGo').onclick=()=>openLogic(logicAt)
}
function lLines(id){
 const c=mysteries[id][1],n=c.length/2;
 return c.map((nums,j)=>({nums,id:j,name:'第 '+(j%n+1)+(j<n?' 行':' 列'),opts:possibilities(n,nums),
 cells:Array.from({length:n},(_,k)=>j<n?j*n+k:k*n+j-n)}))
}
function lWin(id){
 const g=lSave[id],n=mysteries[id][1].length/2,stars=3-Number(g.help)-Number(g.miss),fresh=!g.best;
 g.best=Math.max(stars,g.best);lWrite();
 const wins=logicWins(),unlocked=fresh&&(wins===6||wins===12)?wins===6?8:9:0;
 const next=lSave.findIndex(x=>!x.best);
 show('谜画揭晓 · '+mysteries[id][0],'<div class="logic"><div class="ranking">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><canvas class="finishArt" width="720" height="720"></canvas><div class="win">第 '+(id+1)+' 题解开了！</div><p>'+(g.help?'使用过提示':'独立解出')+'　·　'+(g.miss?'出现过冲突':'全程无冲突')+'　·　最佳 '+g.best+' 星</p>'+(unlocked?'<button class="award">获得「'+titles[unlocked]+'」 · 佩戴</button>':'')+'<div class="actions"><button class="dialogbtn" id="lPick">选关 '+wins+'/12</button><button class="cta" id="lContinue">'+(next<0?'查看称号':'下一道谜题')+'</button></div><button class="textbtn" id="lRedo">再挑战一次</button></div>');
 const c=$('.finishArt').getContext('2d'),s=684/n;
 for(let j=0;j<n*n;j++)bead(c,18+(j%n+.5)*s,18+(Math.floor(j/n)+.5)*s,s,g.marks[j]==='1'?'#ff9235':'#95e1eb');
 $('#lPick').onclick=lMenu;$('#lRedo').onclick=()=>lClear(id);
 $('#lContinue').onclick=()=>next<0?bag('titles'):openLogic(lSave.findIndex((x,j)=>j>id&&!x.best)<0?next:lSave.findIndex((x,j)=>j>id&&!x.best));
 if(unlocked)$('.award').onclick=()=>{titleId=unlocked;save();syncDock();$('.award').textContent='已佩戴「'+titles[unlocked]+'」';$('.award').disabled=true};
 [0,2,3,4].forEach((v,j)=>ring(v,.1*j,true))
}
function lClear(id){const g=lSave[id];g.marks='0'.repeat(g.marks.length);g.past=[];g.miss=g.help=false;openLogic(id)}
function openLogic(id){
 logicAt=id;lWrite();
 const g=lSave[id],lines=lLines(id),n=lines.length/2;
 if(lSolved(lines,g.marks))return lWin(id);
 const images=['',lImage(1),lImage(2)];
 const side=Math.max(1.08,Math.max(...lines.map(l=>l.nums.length))*.52+.25);
 const scale=side+'fr repeat('+n+',minmax(0,1fr))';
 show('海岛谜画 · '+two(id+1),'<div class="logic playLogic"><div class="mHead"><button id="lPick">选关 '+(id+1)+'/12</button><span class="lCount"></span><button id="lRule">玩法 ？</button></div><div class="puzzle" style="--extent:'+(n+side)+';grid-template-columns:'+scale+';grid-template-rows:'+scale+'"><div class="corner">橙豆</div></div><div role="status" id="lSay"></div><div class="mBtns"><button data-brush="1" aria-pressed="true"><img alt="" src="'+images[1]+'">放橙豆</button><button data-brush="2" aria-pressed="false"><img alt="" src="'+images[2]+'">标记排除</button></div><div class="mActions"><button id="lUndo">'+icon('back')+'撤销</button><button id="lReset">重开</button><button id="lHint">'+icon('bulb')+'推理提示</button></div></div>');
 const mat=$('.puzzle'),say=$('#lSay'),holes=[],goal=lines.slice(0,n).reduce((v,l)=>v+l.nums.reduce((a,b)=>a+b,0),0);
 let brush='1',drag=null,last=-1;
 function label(l){
   const el=document.createElement('div');el.className='clue'+(l.id>=n?' col':'');
   el.innerHTML=l.nums.map(v=>'<span>'+v+'</span>').join('');el.setAttribute('aria-label',l.name+' 橙豆 '+l.nums.join('，'));
   mat.append(el);l.el=el
 }
 lines.slice(n).forEach(label);
 for(let i=0;i<n*n;i++){
   if(i%n===0)label(lines[i/n]);
   const b=document.createElement('button');b.className='hole';b.dataset.index=i;mat.append(b);holes.push(b);
   b.onclick=e=>{if(e.detail===0&&!e.pointerType&&!drag){begin(i);finish()}};
 }
 function inform(s,cls=''){say.className=cls;say.textContent=s}
 function render(){
   let bad=null,met=0;
   holes.forEach((b,i)=>{
      const v=g.marks[i];b.classList.remove('glint');
      if(b.dataset.v===v)return;
      b.dataset.v=v;b.innerHTML=v==='0'?'':'<img alt="" src="'+images[v]+'">';
      b.setAttribute('aria-label',(Math.floor(i/n)+1)+' 行 '+(i%n+1)+' 列 '+['空格','橙豆','排除'][v])
   });
   lines.forEach(l=>{
     const ok=lMatch(l,g.marks),fit=ok.includes(l.cells.map(i=>g.marks[i]==='1'?'1':'2').join(''));
     if(!ok.length)bad??=l;
     if(fit)met++;
     l.el.classList.toggle('met',fit);l.el.classList.toggle('bad',!ok.length);l.el.classList.remove('lamp')
   });
   const count=g.marks.split('1').length-1;
   $('.lCount').innerHTML='橙豆 <b>'+count+' / '+goal+'</b>';
   $('#lUndo').disabled=!g.past.length;$('#lReset').disabled=!g.past.length&&!g.help&&!g.miss&&!/[12]/.test(g.marks);
   if(bad){inform(bad.name+' 与线索「'+bad.nums.join(' ')+'」冲突。点同色豆擦除，或撤销。','warn')}
   else if(!logicDisk)inform('当前无法保存，离开前请完成本题。','warn');
   else if(id===0&&!count)inform('先看左边的 5。这一行共 5 格，试着按住横滑，放满 5 颗橙豆。');
   else if(id===0&&count<9)inform('左边看行，上面看列。数字 3 表示连续 3 颗橙豆，两端位置要结合另一方向判断。');
   else if(brush==='2')inform('蓝豆只做排除标记。轻点已标记的蓝豆可擦除，不必填满所有空格。');
   else if(!count&&id>1)inform('同一行或列有多个数字时，按顺序放橙豆，每两段之间至少空一格。');
   else inform('已满足 '+met+' / '+(2*n)+' 条线索。青色表示当前排列相符，全部相符自动补蓝。');
   return bad
 }
 function begin(i){
   drag={before:g.marks,v:g.marks[i]===brush?'0':brush,seen:new Set()};last=-1;place(i)
 }
 function place(i){
   if(!drag||i<0||i>=n*n||drag.seen.has(i))return;
   drag.seen.add(i);last=i;
   if(drag.v==='0'&&g.marks[i]!==brush)return;
   g.marks=g.marks.slice(0,i)+drag.v+g.marks.slice(i+1);render()
 }
 function finish(){
   if(!drag)return;
   const old=drag.before;drag=null;last=-1;
   if(old===g.marks)return;
   g.past.push(old);if(g.past.length>90)g.past.shift();
   if(render())g.miss=true;
   lWrite();ring(brush==='1'?0:2);
   if(lSolved(lines,g.marks))lWin(id)
 }
 mat.onpointerdown=e=>{
   const b=e.target.closest('.hole');if(!b||drag||!e.isPrimary||e.button!==0)return;
   e.preventDefault();mat.setPointerCapture(e.pointerId);begin(+b.dataset.index);drag.pid=e.pointerId
 };
 function slide(e){
   if(!drag||drag.pid!==e.pointerId)return;
   const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.hole');if(!b)return;
   const target=+b.dataset.index;
   const dx=target%n-last%n,dy=Math.floor(target/n)-Math.floor(last/n);
   if(!dx||!dy){const step=Math.sign(dx)||n*Math.sign(dy),from=last;
      for(let j=1;j<=Math.abs(dx||dy);j++)place(from+j*step)
   }else place(target)
 }
 mat.onpointermove=slide;
 mat.onpointerup=e=>{if(drag?.pid===e.pointerId){slide(e);finish()}};
 mat.onlostpointercapture=mat.onpointercancel=e=>{if(drag?.pid===e.pointerId)finish()};
 mat.oncontextmenu=e=>e.preventDefault();
 document.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>{
   finish();if(!b.isConnected)return;
   brush=b.dataset.brush;document.querySelectorAll('[data-brush]').forEach(a=>a.setAttribute('aria-pressed',a===b));render()
 });
 $('#lPick').onclick=lMenu;$('#lRule').onclick=lRules;
 $('#lUndo').onclick=()=>{if(!drag&&g.past.length){g.marks=g.past.pop();render();lWrite();ring(0)}};
 $('#lReset').onclick=()=>{
   show('重新挑战本题？','<div class="logic"><p>清空这道题的落豆和提示记录，保留历史最佳星数和称号。</p><div class="actions"><button id="lNo" class="dialogbtn">继续拼</button><button id="lYes" class="cta">重开本题</button></div></div>');
   $('#lNo').onclick=()=>openLogic(id);$('#lYes').onclick=()=>lClear(id)
 };
 $('#lHint').onclick=()=>{
   if(drag)return;
   render();const {fail,move}=lAnalysis(lines,g.marks);
   if(fail){inform('按目前的摆法继续推，'+fail.name+' 会出现矛盾。试试撤销最近几步。','warn');return}
   if(!move)return;
   g.help=true;$('#lReset').disabled=false;lWrite();
   const {line,i,k,v,count}=move;
   line.el.classList.add('lamp');holes[i].classList.add('glint');
   inform(line.name+'「'+line.nums.join(' ')+'」有 '+count+' 种摆法，'+(line.id<n?'从左':'从上')+'第 '+(k+1)+' 格'+(v==='1'?'都要放橙豆。':'一定要留空，可标蓝。'),'tip')
 };
 render()
}

// Adjacent operations in each pair are inverses. A state is the set of tile ids in reading order.
const layouts=[[3,4],[3,7],[4,7],[4,6],[3,5],[3,6],[4,7],[4,8],[4,8]];
const ordered=n=>'ABCDEFGHIJKLMNOP'.slice(0,n*n);
function lineMap(n,m){
 const line=(m>>1)%n,vertical=m>=n*2,dir=(m&1)?1:-1;
 return Array.from({length:n*n},(_,k)=>{
  const x=k%n,y=Math.floor(k/n);
  return vertical?x===line?((y-dir+n)%n)*n+x:k:y===line?y*n+(x-dir+n)%n:k
 })
}
const flowMaps={};
for(const n of [3,4])flowMaps[n]=Array.from({length:4*n},(_,m)=>lineMap(n,m));
function shiftLine(s,n,m){
 const map=flowMaps[n][m];let out='';
 for(let j=0;j<map.length;j++)out+=s[map[j]];
 return out
}
const toGoal=new Map();
function backTable(n){
 if(toGoal.has(n))return toGoal.get(n);
 const goal=ordered(n),back=new Map([[goal,[]]]);
 let wave=[goal];
 for(let depth=1;depth<=4;depth++){
  let next=[];
  for(const state of wave){
   const tail=back.get(state);
   for(let m=0;m<4*n;m++){
    if(m===tail[0])continue;
    const child=shiftLine(state,n,m);
    if(back.has(child))continue;
    back.set(child,[m^1,...tail]);next.push(child)
   }
  }
  wave=next
 }
 toGoal.set(n,back);return back
}
// Breadth first on both sides gives a shortest route for any position up to eight moves away.
function guideRoute(n,start){
 const back=backTable(n);
 if(back.has(start))return back.get(start);
 const seen=new Set([start]);let frontier=[[start,[]]];
 for(let depth=1;depth<=4;depth++){
  const next=[];
  for(const [key,path] of frontier){
   for(let m=0;m<n*4;m++){
    if(path.length&&m===(path[path.length-1]^1))continue;
    const child=shiftLine(key,n,m);
    if(seen.has(child))continue;
    if(back.has(child))return [...path,m,...back.get(child)];
    if(depth<4){seen.add(child);next.push([child,[...path,m]])}
   }
  }
  frontier=next
 }
 return null
}

const tideDecks=[["EIBDHAGCF","DCGHBFAEI","DCAEFIGHB","GHCDBAFEI","DECIGFHAB","BIFGEDAHC"],["GDBHFEAIC","IAEDFHBCG","EIFGDHCBA","IDHFCGBEA","BAGIDCFEH","GEHFDBAIC"],["DGACBFKHEJOLINPM","EGCLFMPIOAJKDBNH","BODAHCFGEIJKNLPM","AJODEBLHFGPINKCM","BOAMFGDEPJHLCINK","AECHJKFGPMLIDBNO"],["HFCDNEKGJMLIABOP","ABPMGCDFIJHEOKLN","AHFDGOEKJMLIPBNC","DAFCEIGHMJKLOPBN","PFNCHDJBEMGLIAKO","CDAMHFJGNKLEIBOP"],["GFAHDBIEC","EHAFCIGDB","BAHFDEGCI","FHIGBCDEA","HCIBADEFG","IFABHDEGC"],["GECFHIADB","AGHEIFCDB","CFHIDBEAG","FAGBCIDEH","AFDGICEHB","BIGCDEHAF"],["IFNCMAGHPEKLDBJO","EBCPFGDIJHLMNOKA","FBHDKGILNMOJECPA","AFGHLJNKIEOPDMBC","NOHABCJEFGIPMKLD","IBFLDMKPGAJOENCH"],["EGFHNAPKMJCLBODI","MNCPBHDJEGLIFKOA","AJPDEKCHGINOMBFL","ACLNEBKDIFMHOJGP","GDEFKHIPJNLAMCOB","LBOGPEACJFDIMNKH"],["BFPEIJGHNDKLACOM","PEBODLFCNIGHMAJK","AFGDCHENIKOLMJBP","IDMLHFCGAEJOPNKB","EFLDJKOHCGPIBMNA","NCDBEOPAFJKIMGHL"]];
const tideKey='island-beads.tide.v1';
let tideDisk=true,tideData={};
try{tideData=JSON.parse(vault9.getItem(tideKey))||{}}catch{tideDisk=false}
function starsFor(s){
 if(s.used)return 1;
 return s.moves<=s.par?3:s.moves<=s.par*2?2:1
}
function readTide(i,a){
 const [n,par]=layouts[i],idx=Number.isInteger(a?.idx)&&tideDecks[i][a.idx]?a.idx:0,start=tideDecks[i][idx];
 const s={n,par,idx,start,key:start,path:[],moves:0,used:false,won:false,best:0,record:0};
 if(!a)return s;
 if(Number.isInteger(a.best)&&a.best>=1&&a.best<=3){s.best=a.best;s.won=true}
 if(Number.isSafeInteger(a.record)&&a.record>=par)s.record=a.record;
 if(!Array.isArray(a.path)||a.path.length>100000||!a.path.every(m=>Number.isInteger(m)&&m>=0&&m<n*4))return s;
 s.path=a.path.slice();
 s.key=s.path.reduce((key,m)=>shiftLine(key,n,m),start);
 s.moves=Number.isSafeInteger(a.moves)&&a.moves>=s.path.length?a.moves:s.path.length;
 s.used=a.used===true;
 if(s.key===ordered(n))finishTide(s);
 return s
}
function finishTide(s){
 s.won=true;s.best=Math.max(s.best,starsFor(s));
 if(!s.used&&(!s.record||s.moves<s.record))s.record=s.moves
}
const tides=ids.map((id,i)=>readTide(i,tideData.boards?.[id]));
function countGold(){return tides.filter(s=>s.best===3).length}
function saveTide(){
 try{
  const boards=Object.fromEntries(tides.map(({idx,path,moves,used,best,record},i)=>[ids[i],{idx,path,moves,used,best,record}]));
  vault9.setItem(tideKey,JSON.stringify({mode:flowMode?'flow':restoreMode?'restore':inlay?'blocks':'paint',boards}))
 }catch{if(tideDisk)msg('当前浏览器暂时无法保存进度');tideDisk=false}
}
function atGoal(s){return s.key===ordered(s.n)}
function playTurn(s,m,back=false){
 if(atGoal(s))return false;
 if(back){if(!s.path.length)return false;m=s.path.pop()^1}
 else{
  if(!Number.isInteger(m)||m<0||m>=4*s.n)return false;
  s.path.push(m);s.moves++
 }
 s.key=shiftLine(s.key,s.n,m);
 if(atGoal(s))finishTide(s);
 return true
}
function resetTide(i,change){
 const s=tides[i],idx=(s.idx+(change?1:0))%tideDecks[i].length;
 tides[i]=readTide(i,{idx,best:s.best,record:s.record,path:[]})
}

// A design includes every bead, including the formerly fixed details.
// Papers use palette indices, -1 for an empty peg. Old guided strokes keep their original keys.
const deskKey='island-beads.studio.v1';
const deskNames=['蜜橘 珊瑚 湖蓝 奶白','西瓜 金黄 薄荷 象牙','天蓝 碧绿 桃粉 月白','奶白 金黄 翠绿 樱粉','珊瑚 金黄 青绿 米白','晚霞 柠黄 翠绿 海蓝','桃粉 杏橙 青绿 奶白','珊瑚 金黄 湖蓝 象牙','朱红 琥珀 碧绿 奶白'];
const deskSections=['猫耳 笑脸 围巾','船帆 船舷 瓜皮','水花 鲸身 浪花','花冠 花心 绿叶','塔灯 塔身 海岸','椰叶 夕阳 沙滩','桃叶 桃肉 桃底','云顶 云纹 云尾','棒头 棒身 筋斗云'].map(x=>x.split(' '));
const accents={X:'藏蓝',s:'橙红',b:'宝蓝',n:'栗棕',y:'琥珀',g:'松绿'};
const freePalette=['#ff746b','#ffa831','#ffda55','#52c8a0','#43bcea','#7971cf','#ff96b8','#b67047','#27745e','#293958','#9ca8bc','#fff6dc'];
const freeNames='珊瑚 蜜橘 柠黄 薄荷 天蓝 紫藤 樱粉 栗棕 松绿 藏蓝 雾灰 奶白'.split(' ');
const draftsNames=['画板一','画板二','画板三'];
const deskSpec=patterns.map((a,i)=>{
 const extra=[...new Set(a.map.filter(v=>v.tone<0).map(v=>v.key))];
 const colors=[...a.colors,...extra.map(k=>detail[k])], labels=[...deskNames[i].split(' '),...extra.map(k=>accents[k])];
 const goal=Array(a.n*a.n).fill(-1);
 for(const v of a.map)goal[v.k]=v.tone>=0?v.tone:4+extra.indexOf(v.key);
 return {colors,labels,goal}
});
const studioKind=(str)=>['paint','blank','creative'].includes(str);
let deskDisk=true,deskData={};
try{deskData=JSON.parse(vault9.getItem(deskKey))||{}}catch{deskDisk=false}
const pegCount=225;
function newPaper(){
 return {cells:Array(pegCount).fill(-1),past:[],order:[],ink:0,zone:0}
}
function paperFrom(a,limit){
 const paper=newPaper();
 const val=v=>Number.isInteger(v)&&v>=-1&&v<limit;
 const idx=v=>Number.isInteger(v)&&v>=0&&v<pegCount;
 if(!Array.isArray(a?.cells)||a.cells.length!==pegCount||!a.cells.every(val))return paper;
 paper.cells=a.cells.slice();
 paper.ink=val(a.ink)&&a.ink>=0?a.ink:0;
 paper.zone=[0,1,2].includes(a.zone)?a.zone:0;
 const order=new Set(Array.isArray(a.order)?a.order.filter(k=>idx(k)&&a.cells[k]>=0):[]);
 a.cells.forEach((v,k)=>{if(v>=0)order.add(k)});
 paper.order=Array.from(order);
 if(Array.isArray(a.past)){
  const snap=paper.cells.slice();
  for(const line of a.past.slice(-225).reverse()){
   if(!Array.isArray(line)||line.length>225||!line.length||!line.every(op=>Array.isArray(op)&&op.length===4&&idx(op[0])&&val(op[1])&&val(op[2])&&(op[3]===-1||idx(op[3]))&&snap[op[0]]===op[2]))break;
   for(const [k,from] of line)snap[k]=from;
   paper.past.unshift(line)
  }
 }
 return paper
}
const sheets=ids.map((key,i)=>paperFrom(deskData.boards?.[key],deskSpec[i].colors.length));
const drafts=draftsNames.map((_,i)=>paperFrom(deskData.drafts?.[i],freePalette.length));
let draftId=[0,1,2].includes(deskData.draftId)?deskData.draftId:0;
let deskWay='paint';
const isBlank=()=>!inlay&&deskWay==='blank',isFree=()=>!inlay&&deskWay==='creative';
function currentKind(){return flowMode?'flow':restoreMode?'restore':inlay?'blocks':deskWay}
function saveDesk(){
 if(!deskDisk)return;
 try{
  const boards=Object.fromEntries(ids.map((id,i)=>[id,sheets[i]]));
  vault9.setItem(deskKey,JSON.stringify({mode:currentKind(),boards,drafts,draftId}))
 }catch{deskDisk=false;msg('当前浏览器无法保存画板，请及时导出作品',4400)}
}
function sheetStatus(i,s=sheets[i]){
 const goal=deskSpec[i].goal,wrong=[],miss=[],okZone=[true,true,true];let right=0;
 for(let k=0;k<goal.length;k++){
  if(goal[k]===s.cells[k]){if(goal[k]>=0)right++;continue}
  okZone[Math.floor(k/75)]=false;
  if(s.cells[k]<0)miss.push(k);else wrong.push(k);
 }
 return {wrong,miss,right,okZone,done:!miss.length&&!wrong.length}
}
function restartDesk(i){
 if(isBlank())sheets[i]=newPaper();
 else if(isFree())drafts[draftId]=newPaper();
 else{pages[i].strokes=[];pages[i].tone=0}
 saveDesk();load(i);closeDialog()
}

const vkey='island-beads.v2';
function rank(){return route.filter(i=>pages[i].won).length}
function treasure(){return pages.slice(6).filter(a=>a.won).length}
function acquired(i){return i<6||rank()>=gates[i-6]}
function reachable(i){return i>=6?acquired(i):route.slice(0,route.indexOf(i)).every(j=>pages[j].won)}
function goal(){return route.find(i=>!pages[i].won)}
function unlockedSkin(i){return Number.isInteger(i)&&rank()>=unlocks[i]}
function ownedTitle(i){return Number.isInteger(i)&&i>=0&&(i<=rank()||i===7&&treasure()===3||i===8&&logicWins()>=6||i===9&&logicWins()===12||i>=10&&i<=12&&countGold()>=(i-9)*3)}
const titles=[...ranks,'西游藏家','海岛侦探','推理大师','逐浪巧手','潮汐领航员','星海棋圣'];
function currentTitle(){return titleId===-1?ranks[rank()]:titles[titleId]}
function pickNext(i){
 {
   const order=journey?[...route,6,7,8]:ids.map((_,k)=>k),at=order.indexOf(i);
   const nxt=order.slice(at+1).concat(order.slice(0,at)).find(z=>acquired(z)&&(!journey||reachable(z))&&!packed(z));
   if(nxt!==undefined)return nxt;
 }
 if(journey)return goal()??[6,7,8].find(j=>acquired(j)&&!pages[j].won);
 const options=i<6?[0,1,2,3,4,5]:[6,7,8],start=options.indexOf(i);
 return options.slice(start+1).concat(options.slice(0,start)).find(j=>!pages[j].won&&acquired(j))??goal()??[6,7,8].find(j=>acquired(j)&&!pages[j].won)
}

let mem={},persist=true,migrate=false;
try{
 const recent=JSON.parse(vault9.getItem(vkey)||'null');
 if(recent?.drawings)mem=recent;
 else{mem=JSON.parse(vault9.getItem(key)||'{}')||{};migrate=Array.isArray(mem.pages)}
}catch{persist=false}
const fresh=()=>({strokes:[],theme:0,won:false,tone:0});
const pages=patterns.map((p,i)=>{
 const d=mem.drawings?.[ids[i]]??mem.pages?.[i],a=fresh(),used=new Set();
 if(!d||!Array.isArray(d.strokes))return a;
 for(const line of d.strokes){
   if(!Array.isArray(line))continue;
   const seq=line.filter(k=>{if(!p.byId.get(k)?.slot||used.has(k))return false;used.add(k);return true});
   if(seq.length)a.strokes.push(seq);
 }
 a.won=d.won===true||used.size===p.slots.length;
 a.theme=[0,1,2].includes(d.theme)?d.theme:0;
 a.tone=[0,1,2,3].includes(d.tone)?d.tone:0;return a;
});
let level=mem.current?Math.max(0,ids.indexOf(mem.current)):(Number.isInteger(mem.level)&&mem.level>=0&&mem.level<6?mem.level:0),sound=mem.sound!==false;
let skin=unlockedSkin(mem.skin)?mem.skin:0, titleId=ownedTitle(mem.titleId)?mem.titleId:-1;
let journey=mem.journey??!migrate, reward=null,trailOn=mem.trailOn!==false;
if(!acquired(level)||journey&&!reachable(level))level=goal()??0;

let p,d,placed,selected=0,remaining=[],gesture=null,keyboard=-1,ending=0;
let anim=0,bounce=new Map(),synth;
function save(){
 if(!persist)return;
 try{vault9.setItem(vkey,JSON.stringify({current:ids[level],sound,drawings:Object.fromEntries(ids.map((id,i)=>[id,pages[i]])),journey,skin,titleId,trailOn}))}
 catch{persist=false;msg('无法存档，离开前请保存作品。',6000)}
}
function soundIcon(){
 $('#music').innerHTML=icon(sound?'loud':'silent');
 $('#music').setAttribute('aria-pressed',sound);
 $('#music').setAttribute('aria-label',sound?'关闭声音':'打开声音');
}
function ring(i,delay=0,win=false){
 if(!sound||document.hidden)return;
 try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   synth??=new AC();if(synth.state==='suspended')synth.resume().catch(()=>{});
   const a=synth,t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();
   const hz=[523.25,659.26,784,880,1046.5][i];
   o.type='sine';o.frequency.setValueAtTime(hz*1.22,t);o.frequency.exponentialRampToValueAtTime(hz,t+.032);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(win?.105:.074,t+.008);
   g.gain.exponentialRampToValueAtTime(.0001,t+(win?.58:.145));
   o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.65);
 }catch{}
}
$('#music').onclick=()=>{sound=!sound;soundIcon();save();if(sound)ring(1);else if(synth)synth.suspend().catch(()=>{})};
soundIcon();
function shade(hex,s){
 const raw=parseInt(hex.slice(1),16);
 return 'rgb('+[16,8,0].map(k=>{const a=raw>>k&255;return Math.round(a+((s>0?255:0)-a)*Math.abs(s))}).join(',')+')';
}
function circle(c,x,y,r,f,stroke=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 if(!stroke){c.fillStyle=f;c.fill()}else{c.strokeStyle=f;c.lineWidth=stroke;c.stroke()}
}
const sprites=new Map();
let finish20=null;
function sprite(hex,kind=finish20??skin){
 const cacheKey=hex+'-'+kind;
 if(sprites.has(cacheKey))return sprites.get(cacheKey);
 const a=document.createElement('canvas');a.width=160;a.height=160;
 const c=a.getContext('2d'),disc=(x,y,r,f)=>circle(c,x,y,r,f);
 function grad(start,end,...stops){let g=c.createLinearGradient(60,start,98,end);stops.forEach(([s,f])=>g.addColorStop(s,f));return g}
 c.shadowColor='#66411f59';c.shadowOffsetY=4;c.shadowBlur=5;
 disc(80,83,71,shade(hex,-.44));c.shadowColor='transparent';
 disc(80,81,71,grad(53,157,[0,shade(hex,-.08)],[.67,shade(hex,-.2)],[1,shade(hex,-.36)]));
 disc(80,73,71,grad(0,143,[0,shade(hex,.42)],[.3,hex],[.9,shade(hex,-.03)],[1,shade(hex,-.14)]));
 circle(c,80,73,68,'#ffffff38',2.2);
 c.beginPath();c.arc(80,75,61,3.88,4.99);c.lineWidth=6;c.strokeStyle='#ffffff82';c.lineCap='round';c.stroke();
 disc(32,39,4.5,'#ffffff82');
 disc(80,74,30,grad(45,102,[0,shade(hex,-.15)],[1,shade(hex,.48)]));
 disc(80,73,26.5,grad(48,104,[0,shade(hex,-.63)],[.53,shade(hex,-.38)],[1,shade(hex,-.19)]));
 disc(80,69,19,shade(hex,-.55));
 if(kind===1){
   const glint=c.createLinearGradient(32,9,125,144);
   ['#ffb8f698','#fffcef90','#f2e3ff30','#9beaf9ae','#f7e1fc66'].forEach((k,i)=>glint.addColorStop(i/4,k));
   circle(c,80,74,49,glint,42);
   circle(c,80,73,66,'#ffeefa99',4);
   const pearl=c.createRadialGradient(48,36,1,48,36,30);
   pearl.addColorStop(0,'#fff');pearl.addColorStop(1,'#fff0');disc(48,36,29,pearl);
   disc(53,32,9,'#fff');disc(39,48,4,'white');
 }else if(kind===2){
   const point=(j,r)=>[80+Math.cos(j*Math.PI/6)*r,73+Math.sin(j*Math.PI/6)*r];
   for(let j=0;j<12;j++){
     const u=point(j,71),v=point(j+1,71),w=point(j+.5,30),z=point(j+1.5,30);
     c.beginPath();c.moveTo(...u);c.lineTo(...v);c.lineTo(...w);c.closePath();
     c.fillStyle=['#08447048','#fff9','#d5ffff69','#fff3'][j%4];c.fill();
     c.beginPath();c.moveTo(...v);c.lineTo(...w);c.lineTo(...z);c.closePath();
     c.fillStyle=['#ffffffcc','#195eaa48','#fff6','#5e217843'][j%4];c.fill();
   }
   sparkle(c,47,34,18,'#fff');
 }else if(kind===3){
   circle(c,80,73,54,'#46209760',31);
   circle(c,80,73,68,'#ffde89',5);
   circle(c,80,73,29,'#ffedbb',4);
   for(const [x,y,r] of [[45,38,20],[115,101,13],[109,28,8],[35,93,6],[81,122,8]])sparkle(c,x,y,r,'#fffbd9');
 }

 if(kind>=4){
 c.save();c.translate(80,73);
 if(kind===4){
   const g=c.createRadialGradient(0,0,24,0,0,72);
   for(const [n,v] of [[0,'#dcfffacd'],[.25,hex],[.65,shade(hex,-.2)],[.9,'#bafffa'],[1,hex]])g.addColorStop(n,v);
   circle(c,0,0,49,g,41);circle(c,0,0,23,'#71ffe2',5)
 }else if(kind===5){
   const g=c.createLinearGradient(-56,-52,56,55);
   [hex,'#fff',shade(hex,-.4),hex,'#fff',shade(hex,-.56),hex,'#fff',hex].forEach((v,i)=>g.addColorStop(i/8,v));
   circle(c,0,0,49,g,41);circle(c,0,0,31,'#fff9',3)
 }else if(kind===6){
   const g=c.createConicGradient(-1.7,0,0);
   ['#fe757b','#ffba44','#ffee71','#64f6af','#86e4ff','#be98ff','#fe757b'].forEach((v,i)=>g.addColorStop(i/6,v));
   circle(c,0,0,60,g,15);circle(c,0,0,35,'#fffffff0',3);sparkle(c,-39,-30,17,'white')
 }else{
   circle(c,0,0,62,'#fffbbb9c',7);
   for(const [x,y,r] of [[-34,-36,21],[24,44,13],[38,-26,10]])sparkle(c,x,y,r,'#ffffef')
 }
 c.restore()
}

 if(sprites.size>98)sprites.delete(sprites.keys().next().value);sprites.set(cacheKey,a);return a;
}
function bead(c,x,y,sz,hex,kind=finish20??skin){c.drawImage(sprite(hex,kind),x-sz/2,y-sz/2,sz,sz)}
const tones=(obj,theme)=>[obj.colors,['#ff8287','#ffc754','#31b8a5','#fff5df'],['#9d9bfa','#f89bcc','#5fcbef','#fff7df']][theme];
function artwork(c,obj,x,y,size,theme=0){
 const s=size/obj.n,colors=tones(obj,theme);
 for(const v of obj.map)bead(c,x+(v.x+.5)*s,y+(v.y+.5)*s,s*1.065,v.tone>=0?colors[v.tone]:detail[v.key]);
}
// Blank and creative boards share the same direct manipulation tools. The guided
// board keeps the previous colour-matching mechanics, without text on the pegs.
let paperNow=null,deskColors=[],deskLabels=[],eraser=false,underlay=false,zoomPart=-1,wrongPegs=new Set(),suggestPeg=-1,spotColor=false;
const currentSheet=()=>isFree()?drafts[draftId]:isBlank()?sheets[level]:null;
const deskDone=()=>isFree()?false:isBlank()?sheetStatus(level).done:placed.size===p.slots.length;
const deskEmpty=()=>paperNow?!paperNow.order.length:!placed.size;
const zoomAreas=['左上','右上','左下','右下'];
function viewBox(){
 return zoomPart<0?[0,0,15]:[(zoomPart%2)*6,Math.floor(zoomPart/2)*6,9]
}
function pinToView(k){
 if(zoomPart<0||k<0)return;
 const [l,t,n]=viewBox(),x=k%15,y=Math.floor(k/15);
 if(x<l||x>=l+n||y<t||y>=t+n)zoomPart=(x>=8?1:0)+(y>=8?2:0)
}
function peg(c,x,y,u){
 circle(c,x,y+.05*u,u*.19,'#acb5b5');
 circle(c,x,y,u*.18,'#e6ebea');
 circle(c,x-.025*u,y-.035*u,u*.123,'#ffffff')
}
// A vacant guided socket has no palette input. Its open center shows the board.
function emptySocket(c,x,y,u,locate=false,star=false){
 circle(c,x,y+u*.022,u*.39,'#ffffff',u*.075);
 circle(c,x,y-u*.012,u*.39,locate?'#343434':'#888888',u*(locate?.086:.048));
 if(locate)circle(c,x,y,u*.244,'#343434',u*.045);
 circle(c,x,y+u*.037,u*.12,'#aaaaaa');
 circle(c,x,y,u*.115,'#ffffff');
 if(star){
  circle(c,x+u*.264,y-u*.27,u*.166,'#363636');
  sparkle(c,x+u*.264,y-u*.27,u*.13,'#ffffff')
 }
}
function padLines(c,s,l,t,n){
 c.save();c.lineWidth=s*.044;c.strokeStyle='#93babb91';c.setLineDash([s*.18,s*.18]);
 for(const v of [5,10]){
  c.beginPath();c.moveTo((v-l)*s,0);c.lineTo((v-l)*s,n*s);
  c.moveTo(0,(v-t)*s);c.lineTo(n*s,(v-t)*s);c.stroke()
 }
 c.restore()
}
function draw(now=performance.now()){
 if(inlay){renderZone();return}
 const c=ctx,[l,t,n]=viewBox(),s=grid.width/n;
 c.clearRect(0,0,grid.width,grid.height);
 if(paperNow)padLines(c,s,l,t,n);
 const star=!paperNow&&skin===3&&trailOn&&!deskDone()?p.slots.find(v=>v.tone===selected&&!placed.has(v.k))?.k:-1;
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   const k=(row+t)*15+l+col,v=p.byId.get(k),x=(col+.5)*s,y=(row+.5)*s;
   let actual=null;
   if(paperNow){
    const ink=paperNow.cells[k];
    if(ink>=0)actual=deskColors[ink];
    else if(underlay&&isBlank()&&v&&Math.floor(k/75)===paperNow.zone){
     const i=deskSpec[level].goal[k];
     circle(c,x,y,s*.412,shade(deskColors[i],.50));
     circle(c,x,y,s*.39,i===selected&&!eraser?'#06796b':shade(deskColors[i],-.27),i===selected&&!eraser?s*.064:s*.034);
     peg(c,x,y,s*.74)
    }else peg(c,x,y,s)
   }else if(!v)peg(c,x,y,s*.69);
   else if(!v.slot||placed.has(k))actual=tintOf(v);
   else emptySocket(c,x,y,s,spotColor&&v.tone===selected,k===star);
   if(actual){
    let scale=1;
    if(bounce.has(k)){
     const f=(now-bounce.get(k))/205;
     if(f>=1||reduce.matches)bounce.delete(k);
     else scale=f<.38?.68+1.25*f:1.15-(f-.38)*.24
    }
    bead(c,x,y,s*1.065*scale,actual)
   }
   if(wrongPegs.has(k)){
    circle(c,x,y,s*.447,'#fff',s*.13);circle(c,x,y,s*.447,'#cb3333',s*.078);
    const a=x+s*.28,b=y-s*.28;
    circle(c,a,b,s*.19,'#bd2c31');
    c.strokeStyle='white';c.lineWidth=.056*s;c.beginPath();
    for(const sign of [-1,1]){c.moveTo(a-.09*s,b+sign*.09*s);c.lineTo(a+.09*s,b-sign*.09*s)}c.stroke()
   }
   if(k===suggestPeg){
    circle(c,x,y,s*.442,'#fff',s*.14);circle(c,x,y,s*.432,'#de8a0b',s*.084);
    sparkle(c,x,y,s*.24,'#da8000')
   }
   if(keyboard===k)circle(c,x,y,s*.45,paperNow?'#224da4':'#202020',s*.07)
 }
 for(const [k,start] of bounce)if(now-start>220)bounce.delete(k);
 if(bounce.size&&!anim)anim=requestAnimationFrame(t=>{anim=0;draw(t)})
}
function deskRef(cv,part=-1,onlyColor=false){
 const c=cv.getContext('2d'),w=cv.width,u=w/15;
 c.clearRect(0,0,w,w);
 if(part>=0){
  c.fillStyle='#daf5e8';c.fillRect(0,part*w/3,w,w/3);
  c.fillStyle='#9bd9cc';c.fillRect(0,part*w/3,w,2);c.fillRect(0,(part+1)*w/3-2,w,2)
 }
 if(w>300)padLines(c,u,0,0,15);
 for(let k=0;k<225;k++){
  const x=(k%15+.5)*u,y=(Math.floor(k/15)+.5)*u;
  const v=p.byId.get(k),i=isFree()?paperNow.cells[k]:deskSpec[level].goal[k];
  if(i<0){if(w>300)peg(c,x,y,u*.7);continue}
  c.globalAlpha=part>=0&&Math.floor(k/75)!==part?.20:onlyColor&&i!==selected?.16:1;
  bead(c,x,y,u*1.06,isFree()?deskColors[i]:tintOf(v))
 }
 c.globalAlpha=1
}
function deskMessage(txt='',state=''){
 const box=$('#deskInfo');
 const desc=deskDone()?'拼好啦，点画面看明信片':eraser?'滑动擦除，再点一种颜色继续拼':isFree()?deskLabels[selected]+' · 随心落豆，点出图保存':isBlank()?deskLabels[selected]+' · '+(underlay?'按浅色图纸落豆，也可关掉叠图':'看左上角图纸，或点叠图对齐'):deskLabels[selected]+' · '+(spotColor?'双圈标出落豆位置，再点找色关闭':'对照左上图纸，点按或滑过空圈');
 box.className=state;box.innerHTML=icon(state==='tip'?'bulb':deskDone()?'done':'touch')+'<span></span>';box.lastElementChild.textContent=txt||desc
}
function resetMarks(){wrongPegs.clear();suggestPeg=-1;spotColor=false;keyboard=-1}
function chooseColor(i,play=true){
 if(gesture||deskDone()||!deskColors[i]||(!paperNow&&!remaining[i]))return;
 if(i!==selected)spotColor=false;
 selected=i;eraser=false;keyboard=-1;suggestPeg=-1;
 if(paperNow)paperNow.ink=i;else d.tone=i;
 deskControls();if(paperNow)saveDesk();else save();draw();if(play)ring(i%5)
}
function deskPalette(){
 const root=$('#colors');root.replaceChildren();root.style.setProperty('--cols',isFree()?6:deskColors.length);
 deskColors.forEach((col,i)=>{
  const b=document.createElement('button');b.className='tint';b.innerHTML='<canvas width="144" height="144"></canvas><span></span>'+icon('done');
  b.querySelector('span').textContent=deskLabels[i];b.title=deskLabels[i];b.onclick=()=>chooseColor(i);
  bead(b.firstChild.getContext('2d'),72,72,144,col);root.append(b)
 })
}
function paintTabs(){
 const root=$('#phaseTabs');root.replaceChildren();root.hidden=!paperNow;
 root.setAttribute('aria-label',isFree()?'选择独立画板':'选择图纸部位');
 if(paperNow)(isFree()?draftsNames:deskSections[level]).forEach((name,j)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{
   if(gesture)return;
   if(isFree()){draftId=j;saveDesk();load(level);return}
   paperNow.zone=j;resetMarks();if(zoomPart>=0)zoomPart=-1;
   saveDesk();deskControls();draw();deskMessage(name+' · '+(j===0?'上方':j===1?'中间':'下方')+'五行，点叠图查看位置')
  };
  root.append(b)
 });
 $('#lensNav').replaceChildren();
 zoomAreas.forEach((name,j)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{if(gesture)return;keyboard=-1;zoomPart=j;deskControls();draw()};
  $('#lensNav').append(b)
 })
}
function deskControls(){
 const free=isFree(),blank=isBlank(),review=blank?sheetStatus(level):null;
 const count=free?paperNow.order.length:blank?review.right:placed.size;
 const total=free?225:blank?p.map.length:p.slots.length;
 const done=deskDone();
 $('#meter i').style.width=100*count/total+'%';
 $('#meter').setAttribute('aria-valuenow',count);$('#meter').setAttribute('aria-valuemax',total);
 $('#score').innerHTML=free?count+' 颗':(blank?'<span class="aligned">对齐 </span>':'')+count+'<small> / '+total+'</small>';
 $('#score').title=blank?'已对齐的拼豆数':'已放拼豆数';
 builtinCount8();
 $('#undo').disabled=(paperNow?!paperNow.past.length:!d.strokes.length)||done;
 $('#erase').hidden=!paperNow;$('#erase').disabled=done;$('#erase').setAttribute('aria-pressed',eraser);
 $('#paperLayer').hidden=!blank;$('#paperLayer').disabled=done;$('#paperLayer').setAttribute('aria-pressed',underlay);
 $('#zoomDesk').setAttribute('aria-pressed',zoomPart>=0);
 $('#zoomDesk').lastChild.nodeValue=zoomPart>=0?'全图':'放大';
 $('#lensNav').hidden=zoomPart<0;
 [...$('#lensNav').children].forEach((b,j)=>b.setAttribute('aria-pressed',zoomPart===j));
 $('#hint').innerHTML=done?icon('album')+'看图':free?icon('album')+'出图':blank?icon('done')+'检查':icon('bulb')+'找色';
 $('#hint').disabled=free&&!count;
 if(!paperNow)$('#hint').setAttribute('aria-pressed',spotColor);else $('#hint').removeAttribute('aria-pressed');
 [...$('#colors').children].forEach((b,i)=>{
  const used=!paperNow&&remaining[i]===0;
  b.disabled=done||used;
  b.setAttribute('aria-pressed',!eraser&&i===selected&&!done);
  b.setAttribute('aria-label',deskLabels[i]+(paperNow?'':'，还剩 '+remaining[i]+' 颗'));
  b.lastElementChild.style.display=used?'':'none'
 });
 [...$('#phaseTabs').children].forEach((b,j)=>{
  b.setAttribute('aria-pressed',free?draftId===j:paperNow.zone===j);
  b.classList.toggle('ready',free?!!drafts[j].order.length:review.okZone[j])
 });
 deskRef($('#peek canvas'),blank&&!done?paperNow.zone:-1);
 deskMessage()
}
function recount(){
 remaining=p.colors.map((_,i)=>p.slots.filter(v=>v.tone===i&&!placed.has(v.k)).length)
}
function load(i){
 if(!acquired(i)||journey&&!reachable(i))return;
 studioBridge?.classic();
 reward=null;clearTimeout(ending);gesture=null;bounce.clear();resetMarks();zoomPart=-1;eraser=underlay=false;
 level=i;p=patterns[i];d=pages[i];placed=new Set(d.strokes.flat());recount();
 paperNow=currentSheet();
 builtinCount8();
 if(!inlay){
  const paper=$('#beadDesk');paper.classList.toggle('blankSheet',isBlank());paper.classList.toggle('openSheet',isFree());
  document.querySelectorAll('[data-way]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.way===deskWay));
  deskColors=isFree()?freePalette:isBlank()?deskSpec[i].colors:p.colors;
  deskLabels=isFree()?freeNames:deskSpec[i].labels;
  selected=paperNow?paperNow.ink:remaining[d.tone]?d.tone:Math.max(0,remaining.findIndex(n=>n>0));
  $('#name').textContent=isFree()?'我的拼豆':p.name;
  $('#peek').setAttribute('aria-label',isFree()?'预览并保存作品':'查看完整图纸');
  deskPalette();paintTabs();deskControls()
 }
 syncDock();save();saveDesk();enterBoard();draw();
}
document.querySelectorAll('[data-way]').forEach(b=>b.onclick=()=>{if(!gesture&&deskWay!==b.dataset.way)switchPlay(b.dataset.way)});
$('#erase').onclick=()=>{
 if(gesture||!paperNow||deskDone())return;
 eraser=!eraser;deskControls();draw()
};
$('#zoomDesk').onclick=()=>{
 if(gesture)return;
 if(zoomPart>=0)zoomPart=-1;
 else{
  const focus=suggestPeg>=0?suggestPeg:[...wrongPegs][0]??keyboard;
  zoomPart=0;
  if(focus>=0)pinToView(focus);else if(isBlank()&&paperNow.zone===2)zoomPart=2
 }
 deskControls();draw()
};
$('#paperLayer').onclick=()=>{
 if(gesture||!isBlank()||deskDone())return;
 underlay=!underlay;deskControls();draw()
};
$('#undo').onclick=()=>{
 if(gesture||deskDone())return;
 if(paperNow){
  if(!paperNow.past.length)return;
  const k=paperNow.past.at(-1)[0][0];undoPaper(paperNow);pinToView(k);
  if(isBlank())paperNow.zone=Math.floor(k/75);
  saveDesk()
 }else{
  const line=d.strokes.pop();if(!line)return;
  for(const k of line){placed.delete(k);bounce.delete(k)}
  selected=p.byId.get(line[0]).tone;d.tone=selected;pinToView(line[0]);recount();save()
 }
 resetMarks();deskControls();draw();ring(0)
};
$('#hint').onclick=()=>{
 if(gesture)return;
 if(isFree())return presentDraft();
 if(deskDone())return postcard(level);
 if(!paperNow){
  spotColor=!spotColor;deskControls();
  if(spotColor){
   pinToView(p.slots.find(v=>v.tone===selected&&!placed.has(v.k))?.k??-1);
   deskControls()
  }
  draw();return
 }
 const a=sheetStatus(level);
 wrongPegs=new Set(a.wrong);suggestPeg=-1;
 if(a.wrong.length){
  const at=a.wrong[0];paperNow.zone=Math.floor(at/75);pinToView(at);
  deskControls();deskMessage('有 '+a.wrong.length+' 处需调整，可换色或擦除','problem')
 }else{
  const at=a.miss.find(k=>Math.floor(k/75)===paperNow.zone)??a.miss[0];if(at==null)return;
  suggestPeg=at;paperNow.zone=Math.floor(at/75);pinToView(at);
  deskControls();deskMessage('金圈处可以放'+deskLabels[deskSpec[level].goal[at]]+'豆','tip')
 }
 saveDesk();draw()
};
function addAt(k){
 if(!gesture||k<0||k>=225||gesture.visited.has(k))return;
 gesture.visited.add(k);
 if(paperNow){
  if(!strokeOn(paperNow,k,gesture.color,gesture.line))return;
  wrongPegs.delete(k);if(k===suggestPeg)suggestPeg=-1
 }else{
  const v=p.byId.get(k);
  if(!v?.slot||placed.has(k))return;
  if(v.tone!==gesture.color){gesture.missed=true;return}
  gesture.line.push(k);placed.add(k);remaining[v.tone]--
 }
 if(gesture.color>=0&&!reduce.matches)bounce.set(k,performance.now());else bounce.delete(k);
 if(gesture.line.length===1||performance.now()-gesture.tick>65){ring(Math.max(0,gesture.color)%5);gesture.tick=performance.now()}
}
function beginStroke(id,xy){
 keyboard=-1;
 gesture={id,xy,line:[],color:eraser?-1:selected,visited:new Set(),tick:0,was:isBlank()?sheetStatus(level).okZone:null}
}
function endStroke(){
 if(!gesture)return;
 const g=gesture;gesture=null;
 if(!g.line.length){
  if(g.missed)deskMessage('颜色没对上，点左上图纸核对','tip');
  return
 }
 let note='';
 if(paperNow){
  settleLine(paperNow,g.line);
  if(isFree())studioBridge?.free(draftId);else studioBridge?.desk(level,deskWay);
  if(isBlank()){
   const now=sheetStatus(level),idx=paperNow.zone;
   if(!now.right && paperNow.order.length)note='豆子已放好，点检查核对位置和颜色';
   if(now.okZone[idx]&&!g.was[idx]){
    const next=now.okZone.findIndex(v=>!v);
    if(next>=0){
     note=deskSections[level][idx]+'拼好了，接着拼'+deskSections[level][next];
     paperNow.zone=next;zoomPart=-1;ring(4,.11)
    }
   }
  }
  saveDesk()
 }else{
  d.strokes.push(g.line);studioBridge?.desk(level,deskWay);
  if(!remaining[selected]){
   const next=remaining.findIndex(v=>v>0);
   if(next>=0){spotColor=false;selected=next;d.tone=next;note='换到'+deskLabels[next]+'色，继续填豆';ring(4,.09)}
  }
 }
 const won=deskDone();
 if(won){
  eraser=underlay=false;zoomPart=-1;resetMarks();
  if(!d.won){d.won=true;reward={index:level,stage:rank(),secret:level>=6,master:level>=6&&treasure()===3}}
 }
 save();deskControls();syncDock();draw();if(note)deskMessage(note);
 if(won){
  [0,1,2,4].forEach((v,j)=>ring(v,.08+.105*j,true));celebrate();
  clearTimeout(ending);const i=level;
  ending=setTimeout(()=>{if(!dialog.open&&!inlay&&level===i&&deskDone())postcard(i)},reduce.matches?110:780)
 }else if(isBlank()&&sheetStatus(level).right===p.map.length)deskMessage('还有多余的豆，点检查找一找','problem')
}
function localPoint(e){
 const r=grid.getBoundingClientRect(),[l,t,n]=viewBox();
 return [l+(e.clientX-r.left)*n/r.width,t+(e.clientY-r.top)*n/r.height]
}
function hitPoint(x,y){
 const [l,t,n]=viewBox();
 if(x<l||y<t||x>=l+n||y>=t+n)return;
 addAt(Math.floor(y)*15+Math.floor(x))
}
function continueStroke(e){
 if(!gesture||e.pointerId!==gesture.id)return;
 const [x,y]=localPoint(e),[a,b]=gesture.xy;
 const steps=clamp(Math.ceil(Math.hypot(x-a,y-b)*3),1,200);
 const count=gesture.line.length;
 for(let i=1;i<=steps;i++)hitPoint(a+(x-a)*i/steps,b+(y-b)*i/steps);
 gesture.xy=[x,y];if(count!==gesture.line.length)draw()
}
grid.onpointerdown=e=>{
 if(inlay||gesture||!e.isPrimary||e.button!==0)return;
 e.preventDefault();if(deskDone()){postcard(level);return}
 grid.setPointerCapture(e.pointerId);beginStroke(e.pointerId,localPoint(e));hitPoint(...gesture.xy);draw()
};
grid.onpointermove=continueStroke;
grid.onpointerup=e=>{if(gesture?.id===e.pointerId){continueStroke(e);endStroke()}};
grid.onpointercancel=grid.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)endStroke()};
grid.oncontextmenu=e=>e.preventDefault();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){endStroke();save();saveDesk();if(synth)synth.suspend().catch(()=>{})}
});
window.addEventListener('pagehide',()=>{endStroke();save();saveDesk()});
grid.onkeydown=e=>{
 if(gesture||inlay||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.key;
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','z','Z','e','E'].includes(k)&&!(/^[1-9]$/.test(k)))return;
 e.preventDefault();
 if(deskDone()){if(k==='Enter'||k===' ')postcard(level);return}
 if(+k>0)return chooseColor(+k-1);
 if(k.toLowerCase()==='z')return $('#undo').click();
 if(k.toLowerCase()==='e')return $('#erase').click();
 const [l,t]=viewBox();let at=keyboard<0?t*15+l:keyboard;
 if(k.startsWith('Arrow')){
  let x=at%15,y=Math.floor(at/15);
  if(k==='ArrowRight')x++;if(k==='ArrowLeft')x--;if(k==='ArrowUp')y--;if(k==='ArrowDown')y++;
  at=clamp(x,0,14)+15*clamp(y,0,14);keyboard=at;pinToView(at);deskControls()
 }else{
  beginStroke(-1,[0,0]);addAt(at);endStroke();keyboard=at
 }
 draw()
};

$('#peek').onclick=()=>{
 if(gesture)return;
 if(isFree())return presentDraft();
 let part=isBlank()?paperNow.zone:-1,color=false;
 show(p.name+' · 图纸','<canvas width="900" height="900" id="deskRef" aria-label="点击图纸查看颜色"></canvas><p id="deskTooltip">点图纸上的豆子，可以查看颜色并选色。</p><div class="actions">'+(isBlank()?'<button class="dialogbtn" id="refZone"></button>':'')+'<button class="dialogbtn" id="refColor">只看选色</button><button class="cta" id="refBack">继续拼</button></div>');
 function render(){
  deskRef($('#deskRef'),part,color);
  if(isBlank())$('#refZone').textContent=part<0?'看本步':'看全图';
  $('#refColor').textContent=color?'全部颜色':'只看选色'
 }
 if(isBlank())$('#refZone').onclick=()=>{part=part<0?paperNow.zone:-1;render()};
 $('#refColor').onclick=()=>{color=!color;$('#deskTooltip').textContent=color?'当前选色 · '+deskLabels[selected]:'点图纸上的豆子，可以查看颜色并选色。';render()};
 $('#deskRef').onclick=e=>{
  const b=e.currentTarget.getBoundingClientRect(),x=Math.floor(15*(e.clientX-b.left)/b.width),y=Math.floor(15*(e.clientY-b.top)/b.height);
  if(x<0||y<0||x>=15||y>=15)return;
  const k=x+15*y,v=p.byId.get(k),tone=deskSpec[level].goal[k];
  if(!v){$('#deskTooltip').textContent='这里留白';return}
  const canChoose=!deskDone()&&(isBlank()||v.slot&&remaining[tone]);
  if(canChoose){chooseColor(tone);render()}
  $('#deskTooltip').textContent=deskSpec[level].labels[tone]+(canChoose?' · 已选中':!v.slot&&!isBlank()?' · 已预置':' · 已完成')
 };
 $('#refBack').onclick=closeDialog;render()
};
function restartAsk(){
 if(deskEmpty()||deskDone()&&!isBlank()){if(isFree()&&deskEmpty())return closeDialog();return restartDesk(level)}
 show(isFree()?'清空当前画板？':'重新拼这张图？','<p>将清空'+(isFree()?draftsNames[draftId]+'的内容':'当前玩法下这张图的进度和落豆记录')+'。其它画板、其它玩法和已获得的奖励会保留。</p><div class="actions"><button id="cancelDesk" class="dialogbtn">取消</button><button id="yesDesk" class="cta">'+(isFree()?'确定清空':'重新开始')+'</button></div>');
 $('#cancelDesk').onclick=closeDialog;$('#yesDesk').onclick=()=>restartDesk(level)
}
function helpDesk(){
 const title=isFree()?'自由创作':isBlank()?'白板起拼':'跟图填豆';
 const copy=isFree()?'<p>三块画板各自保存。选色后点按或滑动，想换色可以直接覆盖。点「出图」可预览作品、回看过程或保存图片。</p><p>自由创作不评对错，不计入闯关奖励。点图册选图会进入白板起拼，画稿保留。</p>':isBlank()?'<p>从空板开始，按上、中、下三段拼完整幅图。点部位切换参考范围，不限制落豆顺序。点左上角小图可放大图纸、选色。</p><p>「叠图」可以临时显示当前部位的浅色底图。放错可直接换色覆盖或用橡皮擦掉。点「检查」标出错位，若没有错位则给一个空缺提示。</p><p>拼全图案且没有多余的豆时，自动得到明信片。跟图和白板各自保存，首通奖励共享。</p>':'<p>空圈是需要填豆的位置。对照左上角的图纸选色，点按或滑过空圈。点图纸可放大、取色。点「找色」用双圈标出当前颜色的位置，换色后提示关闭。</p><p>想亲手放下每颗豆，可切到「白板起拼」。要自己设计图案，选「自由创作」。</p>';
 show(title,'<div class="explain">'+copy+'<p>点「放大」切到局部，按下方方位切换。「撤销」按整笔退回。方向键定位，空格落豆，Z 撤销。</p><p>进度保存在此浏览器。岛屿拼豆 · 无限航线 v5.0</p></div><div class="actions"><button id="again" class="dialogbtn">'+(isFree()?'清空画板':'重拼本图')+'</button><button id="ok" class="cta">继续拼</button></div>');
 $('#ok').onclick=closeDialog;$('#again').onclick=restartAsk
}
function designPrint(state,colors,size){
 const cv=document.createElement('canvas');cv.width=cv.height=size;
 const c=cv.getContext('2d'),u=size/16;
 c.fillStyle='#fffdf6';c.fillRect(0,0,size,size);
 for(const k of state.order)bead(c,(1+k%15)*u,(1+Math.floor(k/15))*u,u*1.064,colors[state.cells[k]]);
 return cv.toDataURL('image/png')
}
// Direct, focusable download links also support the browser's native Save Link action.
// Keep the original image visible for mobile long-press even if file downloads are restricted.
function offerPrint(link,img,name){
 const src=img.src;
 if(link.href?.startsWith('blob:'))URL.revokeObjectURL(link.href);
 link.download=name;
 try{
  const raw=atob(src.slice(src.indexOf(',')+1));
  const bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0));
  link.href=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
  const url=link.href;
  const release=()=>{
   if(link.isConnected&&dialog.open)return;
   watch.disconnect();dialog.removeEventListener('close',release);
   setTimeout(()=>URL.revokeObjectURL(url),15000)
  };
  const watch=new MutationObserver(release);
  watch.observe(body,{childList:true});dialog.addEventListener('close',release)
 }catch{link.href=src}
 link.onclick=()=>{
  const note=img.parentElement.querySelector('#tip')||img.nextElementSibling;
  if(note?.tagName==='P')note.textContent='如未下载，请长按或右键图片保存。'
 }
}
function presentDraft(){
 if(!isFree())return;
 if(deskEmpty()){deskMessage('先放几颗豆，再预览自己的作品');return}
 show('我的拼豆 · '+draftsNames[draftId],'<img id="gift" alt="我拼出的图案"><p>作品按原配色导出，可长按图片保存。</p><div class="actions"><button id="continueArt" class="dialogbtn">继续创作</button><a class="cta" id="saveDraft">'+icon('download')+'保存图片</a></div><button id="playBack">回看落豆</button>');
 $('#gift').src=designPrint(paperNow,deskColors,1200);
 offerPrint($('#saveDraft'),$('#gift'),'岛屿拼豆-'+draftsNames[draftId]+'.png');
 $('#continueArt').onclick=closeDialog;
 $('#playBack').onclick=()=>watchBuild(paperNow,deskColors,presentDraft)
}
function watchBuild(state,colors,back){
 show('从第一颗豆开始','<canvas id="rewatch" width="900" height="900" aria-label="按成品落豆顺序回放"></canvas><p id="watchCount"></p><div class="actions"><button class="dialogbtn" id="watchAgain">重新播放</button><button class="cta" id="watchEnd">返回作品</button></div>');
 const cv=$('#rewatch'),c=cv.getContext('2d'),keys=state.order.slice(),u=900/15;
 let epoch=0,frame=0;
 function run(){
  cancelAnimationFrame(frame);epoch=performance.now();
  let placedNow=0;
  c.clearRect(0,0,900,900);
  for(let k=0;k<225;k++)peg(c,(k%15+.5)*u,(Math.floor(k/15)+.5)*u,u*.68);
  function tick(now){
   if(!cv.isConnected||!dialog.open)return;
   const goal=Math.min(keys.length,Math.floor(Math.max(0,now-epoch)/Math.min(145,4800/keys.length))+1);
   while(placedNow<goal){
    let k=keys[placedNow++];bead(c,(k%15+.5)*u,(Math.floor(k/15)+.5)*u,u*1.06,colors[state.cells[k]])
   }
   $('#watchCount').textContent=placedNow+' / '+keys.length+' 颗 · 按成品落豆顺序';
   if(placedNow<keys.length)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 $('#watchAgain').onclick=run;$('#watchEnd').onclick=()=>{cancelAnimationFrame(frame);back()};run()
}
function addPrintActions(i){
 if(inlay||isFree()||!finishedArt(i))return;
 const sheet=isBlank()?sheets[i]:{order:[...p.map.filter(v=>!v.slot).map(v=>v.k),...pages[i].strokes.flat()],cells:deskSpec[i].goal};
 const links=document.createElement('div');
 links.innerHTML='<button id="plainPrint">保存纯图</button>'+(isBlank()?'<button id="playBack">回看落豆</button>':'');
 $('#tip').after(links);
 $('#plainPrint').onclick=()=>{
  const colors=[...tones(p,pages[i].theme),...deskSpec[i].colors.slice(4)];
  const src=designPrint(sheet,colors,1200);
  show(p.name+' · 纯图','<img id="gift" alt="无文字的拼豆作品"><p>也可以长按图片保存</p><div class="actions"><button class="dialogbtn" id="toPost">返回作品</button><a id="saveClean" class="cta">保存纯图</a></div>');
  $('#gift').src=src;
  offerPrint($('#saveClean'),$('#gift'),'岛屿拼豆-'+p.name+'-纯图.png');$('#toPost').onclick=()=>postcard(i)
 };
 if(isBlank())$('#playBack').onclick=()=>watchBuild(sheet,deskSpec[i].colors,()=>postcard(i))
}

function celebrate(){
 if(reduce.matches)return;
 const cvs=$('#fx'),w=cvs.clientWidth,h=cvs.clientHeight,c=sizeCanvas(cvs,w,h);
 const flecks=Array.from({length:68},(_,i)=>[w*.5,h*.53,Math.random()*w*.9-w*.45,Math.random()*-h*.72,Math.random()*8,i%4]);
 const start=performance.now();
 function frame(t){
   const progress=(t-start)/860;c.clearRect(0,0,w,h);if(progress>1)return;
   c.globalAlpha=Math.min(1,(1-progress)*3);
   for(const [x,y,vx,vy,r,i] of flecks){
     c.save();c.translate(x+vx*progress,y+vy*progress+.56*h*progress**2);c.rotate(r+progress*6);
     c.fillStyle=['#ff7379','#fff7c9','#ffbb34','#1ebfaa'][i];c.fillRect(-4,-5,8,12);c.restore();
   }requestAnimationFrame(frame);
 }requestAnimationFrame(frame);
}
function show(title,contents){
 if(gesture)endStroke();clearTimeout(ending);
 body.innerHTML='<h3 id="ttl">'+title+'</h3>'+contents;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;document.dispatchEvent(new Event('ib20modal'));
}
function closeDialog(){dialog.close()}
$('#close').onclick=closeDialog;
dialog.addEventListener('click',e=>{
 const r=dialog.getBoundingClientRect();
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeDialog();
});
// The illustrated front of each scroll is drawn at the export resolution.
function relic(cv,j){
 const c=cv.getContext('2d'),pal=[['#5a2448','#cc565b','#ffb978','#ffdf94','#983653'],['#113962','#107d92','#52c6ad','#ffdf9b','#174774'],['#23134f','#583381','#db7087','#ffdf9c','#321646']][j];
 c.save();c.scale(cv.width/600,cv.height/850);
 const gold=pal[3],pale='#fff1c4',ink=pal[0];
 function path(fill,d,width=0){const p=new Path2D(d);if(width){c.lineWidth=width;c.strokeStyle=fill;c.stroke(p)}else{c.fillStyle=fill;c.fill(p)}}
 function grad(y,h,...ss){const g=c.createLinearGradient(0,y,0,y+h);ss.forEach((s,i)=>g.addColorStop(i/(ss.length-1),s));return g}
 function rect(x,y,w,h,r,col,l=0){c.beginPath();c.roundRect(x,y,w,h,r);if(l){c.strokeStyle=col;c.lineWidth=l;c.stroke()}else{c.fillStyle=col;c.fill()}}
 function at(x,y,s,r,f){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore()}
 function text(t,x,y,size,f){c.textAlign='center';c.font='900 '+size+'px "Songti SC","Noto Serif CJK SC",serif';c.fillStyle=f;c.fillText(t,x,y)}
 function mist(){
    let m='M-107 31 Q-128 12 -100 5 Q-97 -23 -67 -16 C-40 -68 40 -54 36 -9 Q73 -31 89 -2 Q121 12 145 -12 Q137 32 80 29 L-107 31';
    path(grad(-49,88,pale,gold,'#f5ac60'),m);path(ink,m,2.8);
    path('#ae5e47','M-107 17H39q26 -1 21 -18 q-4 -10 -15 -5 M-67 1q12 -17 30 -2q-20 -40 20 -40q32 -1 30 25q-4 17 -21 13q-15 -5 -4 -15q6 -3 9 2M65 16q46 6 64 -10',2.6)
 }
 rect(0,0,600,850,0,ink);rect(12,12,576,826,30,grad(10,790,pal[0],pal[1],pal[2],pal[0]));
 c.save();c.beginPath();c.roundRect(25,25,550,800,22);c.clip();
 for(let k=0;k<44;k++)at(300,353,1,k*Math.PI/22,()=>path('#fff7b510','M0 0 L-18 -505H18Z'));
 for(let k=0;k<46;k++)sparkle(c,40+(k*133)%523,44+(k*53)%484,k%4+2,pale);
 circle(c,300,348,208,grad(142,419,pale,gold,pal[2]));
 for(const r of [219,225,250])circle(c,300,348,r,gold,r===225?2:1);
 for(let k=0;k<32;k++)at(300,348,1,k*Math.PI/16,()=>sparkle(c,0,-238,k%4?4:10,gold));
 for(let k=0;k<4;k++){
    const base=457+k*57;
    let m='M0 730';
    for(let x=-30;x<660;x+=15){
      const y=base-100*Math.pow(Math.cos((x+39*k)/113),4)-23*Math.sin(x/19+k)*Math.sin(x/49+1.3*k);
      m+=' L'+x+' '+y;
    }
    m+='L650 810H0Z';path([pal[2],pal[1],pal[4],ink][k],m);path(gold,m,1.6)
 }
 at(48,290,.72,-.08,mist);at(522,214,.66,.05,mist);
 at(112,530,.96,.02,mist);at(460,554,.96,-.05,mist);
 if(j===0)at(298,345,1,0,()=>{
   const leaf=()=>{const m='M0 0 Q70 -101 171 -72 Q138 14 0 0';path(grad(-85,90,'#84c968','#036861'),m);path('#205452',m,5);path('#ffde82','M10 -6Q96 -57 157 -68M71 -38l10 -22M100 -48l34 7',3)};
   at(-17,89,1,.54,leaf);at(0,100,1.08,-2.02,leaf);at(4,69,.88,-.3,leaf);
   const fruit='M-9 113 C-143 106 -166 -5 -85 -58 Q-20 -96 -6 -159 Q17 -112 89 -63 C164 -14 118 114 -9 113';
   path(grad(-152,265,'#e43c43','#ff7673','#ffd49b','#fff4ba'),fruit);path('#a0433a',fruit,6);
   path('#dc5347','M-6 -151 C-16 -47 -86 -12 -30 70 Q-66 -9 -2 -85 Q18 -111 -6 -151');
   path('#fff2c4','M45 -60 Q84 -39 84 -8',13);
   circle(c,86,15,5,pale);
   for(let k=0;k<3;k++)at([-142,150,93][k],[-83,66,-134][k],.85,0,()=>{for(let l=0;l<5;l++)at(0,0,1,l*1.257,()=>circle(c,0,-14,11,'#f3818b'));circle(c,0,0,7,'#ffec9a')});
 });
 if(j===1)at(300,340,1,-.12,()=>{
   for(let i=0;i<4;i++){
     c.beginPath();c.arc(4,16,143-i*18,Math.PI*1.04,Math.PI*1.93);
     c.strokeStyle=['#e06c59','#fcb34d','#67c7a0','#3296b5'][i];c.lineWidth=17;c.stroke()
   }
   path('#177980','M-123 29 Q36 27 -17 111 Q-56 169 -148 112 Q-33 143 -63 25Z');
   at(-15,40,1.48,-.05,mist);at(70,85,.88,.04,mist);
   for(let i=0;i<6;i++)sparkle(c,[14,70,83,-146,-84,30][i],[-31,-70,138,-109,131,-165][i],i%2?16:24,ink)
 });
 if(j===2)at(300,345,1,.59,()=>{
    path('#ca3837','M-11 -140 C-66 -159 -91 -51 -162 -109 C-99 6 -74 -112 -8 -113Z');
    path('#d83e35','M2 -124 Q72 -136 99 -61 Q53 -93 0 -80Z');
    rect(-22,-218,44,436,10,'#612d32');rect(-17,-210,34,420,9,'#d6412c');rect(-10,-204,7,408,4,'#ff9064');
    for(const sign of [0,Math.PI])at(0,0,1,sign,()=>{
       rect(-29,-219,58,98,11,grad(-219,98,pale,'#eda32a',gold,'#cc7b19'),5);
       rect(-27,-217,54,94,10,'#f7b633');rect(-20,-215,11,89,4,pale);
       for(const y of [-209,-191,-153,-133,-109,-101])rect(-28,y,56,5,2,'#8d4c21');
       path('#995123','M-25 -183H25L0 -159L-25 -183M-25 -159L0 -183L25 -159',3)
    });
    sparkle(c,-23,-211,40,'#fff');sparkle(c,30,120,30,pale);
 });
 for(let k=0;k<7;k++)path('#f2c37352','M0 '+(594+k*10)+'q135 -83 300 0t300 0',1.7);
 c.restore();
 for(const n of [13,23,30])rect(n,n,600-n*2,850-n*2,25,gold,n===23?5:1.6);
 for(let k=0;k<4;k++)at(k%2?551:49,k<2?49:801,1,.785,()=>{rect(-14,-14,28,28,2,ink);rect(-14,-14,28,28,2,gold,2);sparkle(c,0,0,14,gold)});
 rect(170,47,260,56,26,ink);rect(170,47,260,56,26,gold,2);
 text('西 游 奇 遇   ·   '+['壹','贰','叁'][j],300,85,27,gold);
 rect(97,620,406,150,25,ink);rect(97,620,406,150,25,gold,2);
 text([...patterns[6+j].name].join(' '),300,693,54,pale);text(['花果山间寻仙桃','乘风踏遍九重天','定海一棒破千浪'][j],300,742,28,gold);
 text('岛 屿 拼 豆    ✦    '+two(j+1)+' / 03',300,802,19,pale);c.restore()
}

function sparkle(c,x,y,r,col){
 c.save();c.fillStyle=col;c.translate(x,y);c.scale(r,r);
 c.fill(new Path2D('M0 -1Q.12 -.1 .86 0Q.1 .14 0 1Q-.12 .1 -.86 0Q-.1 -.1 0 -1'));c.restore()
}
function syncDock(){
 const vals=[['travel','map',journey?'闯关':'自由'],['badge','medal','Lv.'+rank()+' '+currentTitle()],['bag','pack','背包']];
 vals.forEach(([id,img,txt])=>{const el=$('#'+id);if(el.textContent!==txt)el.innerHTML=icon(img)+txt});
 $('#travel').setAttribute('aria-label','地图与模式 · '+(journey?'闯关':'自由'));
 $('#badge').setAttribute('aria-label','成就 · '+currentTitle()+' · 等级 '+rank());
 $('#bag').setAttribute('aria-label','背包 · '+materials[skin]);
}
function start(i,mode){
 if(!acquired(i)||mode&&!reachable(i))return;
 if(isFree())deskWay='blank';journey=mode;load(i);closeDialog();
}
function launch(i,mode){
 if(!acquired(i)||mode&&!reachable(i))return;
 if(isFree())deskWay='blank';if(finishedArt(i)){journey=mode;load(i);postcard(i)}
 else start(i,mode)
}
$('#mystery').onclick=()=>openLogic(logicAt);
$('#travel').onclick=mapPanel;
$('#badge').onclick=()=>bag('titles');
$('#bag').onclick=()=>bag('skins');
function mini(canvas,i){
 const c=canvas.getContext('2d');artwork(c,patterns[i],8,8,174,pages[i].won?pages[i].theme:0);
}
function mapPanel(){
 show('海岛航线','<div class="switch"><button id="trip" aria-pressed="true">闯关路线</button><button id="free">自由选图</button></div><p>'+(isFree()?'选图进入白板起拼，自由画稿会保留':modeName()+' · 各玩法独立存档，首通奖励共享')+'</p><div class="road"></div><button class="booklink" id="secret">西游秘境 · '+treasure()+' / 3</button>');
 $('#free').onclick=openGallery;
 $('#trip').onclick=()=>{const next=route.find(i=>!packed(i)&&reachable(i));if(next!==undefined)start(next,true);else bag('cards')};
 $('#secret').onclick=()=>bag('cards');
 route.forEach((i,j)=>{
   const a=pages[i],obj=patterns[i],n=progressArt(i),pass=finishedArt(i),ok=reachable(i)||a.won;
   const el=document.createElement('button');el.className='stop'+(pass?' cleared':ok?' lit':'');
   el.disabled=!ok;
   el.innerHTML='<span class="step">'+(pass?'✓':two(j+1))+'</span><canvas width="190" height="190"></canvas><span>'+obj.name+'<small>'+progressLabel(i)+(!pass&&n?flowMode?' · 走了 '+n+' 步':' · 已拼 '+n:'')+'</small></span><b>'+(pass?'已完成':ok?n?'继续':'出发':'待解锁')+'</b>';
   mini(el.querySelector('canvas'),i);
   el.onclick=()=>launch(i,reachable(i));
   $('.road').append(el)
 });
}
function bag(tab='skins'){
 show('我的背包','<div class="profile"><div class="crest">'+icon('medal')+'</div><div><strong>Lv.'+rank()+'　'+currentTitle()+'</strong><div class="dots">'+route.map((_,i)=>'<i class="'+(i<rank()?'sun':'')+'"></i>').join('')+'</div><small>'+(rank()===6?'海岛六图已集齐 · 秘境 '+treasure()+'/3':'再完成一张新海岛图，获得'+prizes[rank()+1])+'</small></div></div><div class="switch" id="tabs"><button data-t="skins">拼豆</button><button data-t="titles">称号</button><button data-t="cards">西游图鉴</button></div><div id="items"></div>');
 const list=$('#items');
 function render(t){
   document.querySelectorAll('#tabs button').forEach(b=>{b.setAttribute('aria-pressed',t===b.dataset.t);b.onclick=()=>render(b.dataset.t)});
   list.replaceChildren();list.className=t;
   if(t==='skins'){
     const desc=['海岛原色，柔和磨砂','虹彩光晕，温润如贝','通透切面，折射光泽','跟图时指引下一个空位'];
     materials.forEach((label,i)=>{
       const b=document.createElement('button'),ok=unlockedSkin(i);
       b.className='pick';b.disabled=!ok;b.setAttribute('aria-pressed',skin===i);
       b.innerHTML='<canvas width="160" height="160"></canvas><strong>'+label+'</strong><small>'+desc[i]+'</small><em>'+(!ok?'Lv.'+unlocks[i]+' 解锁':skin===i?'使用中':'换上')+'</em>';
       bead(b.querySelector('canvas').getContext('2d'),80,80,160,['#ffb148','#f593ad','#35c9d1','#9172ec'][i],i);
       b.onclick=()=>{equip(i);render('skins')};list.append(b)
     });
     if(skin===3){let toggle=document.createElement('button');toggle.className='booklink spanall';toggle.textContent='星芒引路 · '+(trailOn?'已开启':'已关闭');toggle.onclick=()=>{trailOn=!trailOn;save();draw();render('skins')};list.append(toggle)}
     list.insertAdjacentHTML('beforeend','<p class="spanall">拼豆外观也会用于白板、自由画板和导出的作品。</p>')
   }else if(t==='titles'){
     for(let i=-1;i<titles.length;i++){
       const ok=i===-1||ownedTitle(i),b=document.createElement('button');b.disabled=!ok;
       b.className='titleLine';b.setAttribute('aria-pressed',titleId===i);
       b.innerHTML='<span>'+(i===-1?'自动':i>=10?'移行':i>=8?'挑战':i===7?'珍藏':'Lv.'+i)+'</span><strong>'+(i===-1?'跟随等级':titles[i])+'</strong><em>'+(ok?titleId===i?'佩戴中':'佩戴':i>=10?(i-9)*3+' 幅三星':i>=8?'解开 '+(i===8?6:12)+' 道谜题':i===7?'拼完三张秘境':'海岛首通 '+i+' 张')+'</em>';
       b.onclick=()=>{titleId=i;save();ring(2);syncDock();render('titles')};list.append(b)
     }
     list.insertAdjacentHTML('beforeend','<p>当前称号会盖在导出的明信片上。</p>')
   }else{
     for(let j=0;j<3;j++){
       const i=j+6,b=document.createElement('button'),ok=acquired(i);
       b.className='albumArt'+(ok?'':' sealed');b.disabled=!ok;
       b.innerHTML='<canvas width="600" height="850"></canvas><strong>'+patterns[i].name+'</strong><small>'+(!ok?'Lv.'+gates[j]+' 解锁':pages[i].won?'已集齐':'打开图卡')+'</small>';
       relic(b.querySelector('canvas'),j);b.onclick=()=>viewRelic(j);
       list.append(b)
     }
     list.insertAdjacentHTML('beforeend','<p class="spanall">海岛达到 2、4、6 级各得一张图卡。<br>拼完三张秘境图，获得「西游藏家」。</p>')
   }
   if(goal()!==undefined)list.insertAdjacentHTML('beforeend','<button id="advance" class="booklink spanall">继续闯关 · '+patterns[goal()].name+'</button>');
   if($('#advance'))$('#advance').onclick=()=>start(goal(),true)
 }
 render(tab)
}
function equip(i){
 if(!unlockedSkin(i))return;
 skin=i;ring(2);save();draw();syncDock();if(inlay)renderRack();
 if(!inlay){deskPalette();deskControls();draw()}
}
function viewRelic(j){
 const i=j+6;if(!acquired(i))return;
 const a=pages[i],n=progressArt(i);
 show('西游 · '+patterns[i].name,'<img id="collector" alt="'+patterns[i].name+'收藏卡"><div class="actions"><button id="printArt" class="dialogbtn">保存图卡</button><button class="cta" id="playArt">'+(finishedArt(i)?'查看作品':n?'继续拼图':'进入秘境')+'</button></div><button class="textbtn" id="backArt">回到图鉴</button>');
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1530;relic(cv,j);$('#collector').src=cv.toDataURL();
 $('#printArt').onclick=()=>{const a=document.createElement('a');a.href=$('#collector').src;a.download='西游图鉴-'+bonuses[j]+'.png';body.append(a);a.click();a.remove();$('#printArt').textContent='也可长按保存'};
 $('#playArt').onclick=()=>launch(i,journey);$('#backArt').onclick=()=>bag('cards');
 const dual=document.createElement('button');dual.className='booklink';dual.dataset.west13=['peach','cloud','staff'][j];dual.textContent='拼新版 · 27×27 和 81×81';$('#backArt').before(dual)
}
function showPrize(r,update){
 const bar=document.createElement('button');bar.className='prize';bar.id='prize';
 let title='',sub='',action='',activate,paint;
 if(r.secret){
   title=r.master?'称号 · 西游藏家':'秘境收藏 '+treasure()+' / 3';
   sub=r.master?'已集齐三张西游作品':'已点亮「'+patterns[r.index].name+'」';
   action=r.master?'佩戴':'图鉴';
   activate=()=>{if(r.master){titleId=7;syncDock();save();update();bar.querySelector('em').textContent='佩戴中';bar.disabled=true}else bag('cards')};
 }else{
   const st=r.stage;
   title='Lv.'+st+' · '+ranks[st];sub='获得 '+prizes[st];
   if(st%2){const k=(st+1)/2;action='换上';activate=()=>{equip(k);update();bar.querySelector('em').textContent='已换上';bar.disabled=true};paint=cv=>bead(cv.getContext('2d'),80,80,160,['','#ee99b2','#4ad4d9','#9172ec'][k],k)}
   else{const j=st/2-1;action='查看';activate=()=>viewRelic(j);paint=cv=>{cv.height=227;relic(cv,j)}}
 }
 bar.innerHTML=(paint?'<canvas width="160" height="160"></canvas>':icon('medal'))+'<span>'+title+'<small>'+sub+'</small></span><em>'+action+'</em>';
 bar.onclick=activate;
 if(paint)paint(bar.querySelector('canvas'));
 $('#post').before(bar);
}

function openGallery(){
 show('自由拼豆','<p>'+(isFree()?'选图进入白板起拼，自由画稿会保留':'海岛六图任意选，首通同样升级')+'</p><div class="shelf"></div><p>'+(persist&&deskDisk?'拼图进度和收藏保存在当前浏览器。':'此浏览器不支持存档，记得保存图片。')+'</p>');
 patterns.slice(0,6).forEach((obj,i)=>{
   const b=document.createElement('button'),a=pages[i],num=progressArt(i);
   b.className=i===level?'current':'';
   b.innerHTML='<canvas width="240" height="240"></canvas>'+obj.name+'<small>'+(finishedArt(i)?'查看明信片':num?flowMode?'继续 · 已走 '+num+' 步':'继续 '+num+'/'+sizeArt(i):progressLabel(i))+'</small>';
   const c=b.querySelector('canvas').getContext('2d');
   artwork(c,obj,8,8,224,finishedArt(i)?a.theme:0);
   b.onclick=()=>launch(i,false);
   $('.shelf').append(b);
 });
 const book=document.createElement('button');book.className='booklink';book.textContent='西游图鉴 · 已解锁 '+gates.filter(v=>v<=rank()).length+'/3';book.onclick=()=>bag('cards');body.append(book);
 const west=document.createElement('button');west.className='booklink';west.dataset.west13='all';west.textContent='西游新绘 · 27×27 和 81×81';body.append(west);
 const replaying=pages.map((a,i)=>a.won&&acquired(i)&&!finishedArt(i)?i:-1).filter(i=>i!==-1);
 replaying.forEach(i=>{
    const b=document.createElement('button');b.className='textbtn';b.textContent='查看已收藏的「'+patterns[i].name+'」';
    b.onclick=()=>{if(isFree())deskWay='blank';journey=false;load(i);postcard(i)};body.appendChild(b);
 });
}
$('#open').onclick=openGallery;
function replay(i){
 if(flowMode){resetTide(i,false);saveTide();load(i);closeDialog();return}if(restoreMode){restartScene(i);return}if(inlay){resetZone(i);load(i);closeDialog();return}
 if(isBlank())restartAsk();else restartDesk(i);
}
$('#help').onclick=()=>{
 if(flowMode)return flowHelp();if(restoreMode)return sceneHelp();if(inlay)return tileHelp();
 helpDesk()
};
function makeCard(i){
 const card=document.createElement('canvas');card.width=1080;card.height=1160;
 const c=card.getContext('2d'),obj=patterns[i],a=pages[i];
 c.fillStyle='#fffaf0';c.fillRect(0,0,1080,1160);
 c.save();c.translate(32,32);c.beginPath();c.roundRect(0,0,1016,880,32);c.clip();
 seascape(c,1016,880,true);
 c.save();c.translate(508,435);c.rotate(-.055);
 c.fillStyle='#fff9e9';c.shadowColor='#1869794a';c.shadowBlur=24;c.shadowOffsetY=20;
 c.beginPath();c.roundRect(-320,-320,640,640,94);c.fill();c.shadowColor='transparent';
 c.strokeStyle='#f2c787';c.lineWidth=4;c.setLineDash([10,11]);c.beginPath();c.roundRect(-302,-302,604,604,80);c.stroke();
 artwork(c,obj,-277,-277,554,a.theme);c.restore();c.restore();
 c.fillStyle='#204866';c.font='900 60px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText(obj.name,62,1016);
 c.font='500 37px "PingFang SC","Microsoft YaHei",sans-serif';c.fillStyle='#437483';c.fillText(obj.quote,62,1090);
 c.save();c.translate(906,1029);c.rotate(.14);c.strokeStyle='#dc664b';c.lineWidth=4;
 circle(c,0,0,94,'#dc664b',4);circle(c,0,0,84,'#dc664b',2);
 c.fillStyle='#dc664b';c.textAlign='center';c.font='900 27px sans-serif';c.fillText(currentTitle(),0,-20,136);
 c.font='900 56px Arial';c.fillText(i>=6?'秘'+(i-5):two(journey?route.indexOf(i)+1:i+1),0,40);c.restore();return card.toDataURL('image/png');
}
// The optional workshop registers a closure from its own scope.
let mountPostcardFrame=null;
function postcard(i){
 const a=pages[i],obj=patterns[i];
 const canNext=pickNext(i);
 show(obj.name+' · 已收藏','<img id="post" alt="完成的'+obj.name+'明信片"><div class="pair" role="group" aria-label="明信片配色"><button>晴空</button><button>蜜桃</button><button>暮紫</button></div><div class="actions"><a class="dialogbtn" id="save">'+icon('download')+'保存图片</a><button class="cta" id="more">'+(canNext===undefined?'查看成就':canNext>=6?'西游秘境':journey?'下一关':'下一张')+'</button></div><p id="tip">也可以长按图片保存</p><button class="textbtn" id="replay">'+(finishedArt(i)?'重拼这张':'继续拼图')+'</button>');
 // Bind navigation before generating images or attaching optional controls.
 $('#replay').onclick=()=>{if(finishedArt(i))replay(i);else{load(i);closeDialog()}};
 $('#more').onclick=()=>{if(canNext===undefined)bag('titles');else start(canNext,journey)};
 const update=()=>{
   $('#post').src=makeCard(i);
   offerPrint($('#save'),$('#post'),'岛屿拼豆-'+obj.name+'-'+(a.theme+1)+'.png');
   document.querySelectorAll('.pair button').forEach((b,j)=>{b.setAttribute('aria-pressed',j===a.theme);b.onclick=()=>{a.theme=j;save();update()}});
 };
 update();

 addPrintActions(i);
 if(reward?.index===i){const r=reward;reward=null;showPrize(r,update)}
 if(flowMode&&atGoal(tides[i])){
   const s=tides[i];
   const bonus=s.newTitle?'<br>解锁称号「'+s.newTitle+'」 · 背包可佩戴':'';
   delete s.newTitle;
   $('#post').insertAdjacentHTML('afterend','<div class="runStats"><span class="starText">'+starLine(starsFor(s))+'</span>本局 '+s.moves+' 步 · 最短 '+s.par+' 步<br>'+(s.used?'本局使用了提示':'无提示最佳 '+s.record+' 步')+' · 三星作品 '+countGold()+'/9'+bonus+'</div>');
 }
 try{mountPostcardFrame?.(i)}
 catch(err){console.warn('相框工坊暂时不可用',err)}
}
// Coordinates in each crop are local. The original artwork supplies the material of each bead.
const areas={"0": {"x": 6, "y": 10, "n": 4, "label": "双色围巾", "parts": [[0, 1, 4], [12, 13, 14], [2, 3, 5, 6, 7], [11, 15]]}, "4": {"x": 5, "y": 7, "n": 5, "label": "条纹塔身", "parts": [[13, 18, 19, 23, 24], [3, 8, 9, 14], [5, 10, 11, 15], [16, 17, 20, 21], [1, 2, 6, 7]]}, "5": {"x": 9, "y": 6, "n": 5, "label": "落日与沙滩", "parts": [[22, 23, 24], [3, 4, 8, 9, 14], [12, 13, 17], [15, 16, 20, 21], [1, 2, 6, 7, 11]]}, "1": {"x": 5, "y": 8, "n": 5, "label": "西瓜船身", "parts": [[15, 16, 20], [13, 14, 17, 18], [0, 1, 5, 10], [2, 3, 4, 7, 9], [19, 21, 22, 23, 24]]}, "3": {"x": 5, "y": 4, "n": 5, "label": "金色花心", "parts": [[3, 4, 8, 13, 18], [10, 11, 15, 16, 20], [14, 19, 24], [0, 1, 2], [6, 7, 12, 17, 22]]}, "2": {"x": 5, "y": 7, "n": 6, "label": "鲸鱼的肚皮", "parts": [[0, 1, 2, 6, 7, 8], [10, 15, 16, 17, 23], [3, 4, 5, 9, 11], [18, 19, 20, 24, 25], [27, 30, 31, 32, 33], [28, 29, 34, 35]]}, "6": {"x": 5, "y": 8, "n": 6, "label": "仙桃心愿", "parts": [[10, 15, 16, 17, 22], [2, 3, 4, 5, 11], [1, 6, 7, 13, 19], [14, 20, 21, 26, 27, 32, 33], [23, 28, 29, 34], [12, 18, 24, 25, 31]]}, "7": {"x": 4, "y": 4, "n": 6, "label": "云海旋涡", "parts": [[26, 27, 32, 33, 34], [8, 13, 14, 20], [0, 1, 6, 7, 12], [23, 29, 35], [5, 10, 11, 16, 17, 22], [18, 19, 24, 25, 30, 31]]}, "8": {"x": 8, "y": 9, "n": 6, "label": "筋斗云尾", "parts": [[24, 25, 30, 31, 32], [26, 27, 33], [6, 12, 18, 19, 20], [3, 4, 9, 10, 11, 15], [16, 17, 22, 23, 29], [1, 2, 7, 8, 13]]}},blocksKey='island-beads.blocks.v1';
let stash={},blocksDisk=true;
try{stash=JSON.parse(vault9.getItem(blocksKey)||'{}')||{}}catch{blocksDisk=false}
let flowMode=false,restoreMode=false,inlay=true;
const modeName=()=>isFree()?'自由创作':isBlank()?'白板起拼':flowMode?'移行拼图':restoreMode?'看图复原':inlay?'旧版拼块':'跟图填豆';
const elField=$('#pCanvas'),rack=$('#pRack'),paper=elField.getContext('2d');
function rectFor(t,a){
 const n=t.n;
 return a.map(k=>({dx:k%n-a[0]%n,dy:Math.floor(k/n)-Math.floor(a[0]/n),k}))
}
function validAt(t,loc,j,k){
 if(!Number.isInteger(k)||k<0||k>=t.n*t.n)return false;
 const occ=new Set();
 loc.forEach((a,i)=>{if(i!==j&&a!==-1)for(const s of t.form[i])occ.add(a+s.dy*t.n+s.dx)});
 return t.form[j].every(s=>{let x=k%t.n+s.dx,b=k+s.dx+s.dy*t.n;return x>=0&&x<t.n&&t.holes.has(b)&&!occ.has(b)})
}
function initBlocks(){
 return ids.map((id,i)=>{
   const t=areas[i],n=t.n;
   t.form=t.parts.map(a=>rectFor(t,a));t.holes=new Set(t.parts.flat());
   t.art=Array.from({length:n*n},(_,k)=>patterns[i].byId.get((t.y+Math.floor(k/n))*15+t.x+k%n));
   t.spots=t.form.map((_,j)=>t.art.map((v,k)=>k).filter(k=>validAt(t,[],j,k)));
   const old=stash.boards?.[id];
   const ok=arr=>Array.isArray(arr)&&arr.length===t.form.length&&arr.every((v,j)=>v===-1||validAt(t,arr,j,v));
   t.loc=ok(old?.loc)?old.loc:Array(t.parts.length).fill(-1);
   t.history=Array.isArray(old?.history)?old.history.filter(ok).slice(-60):[];
   t.won=old?.won===true||!t.loc.includes(-1);
   if(t.won)pages[i].won=true;
   return t
 })
}
const packs=initBlocks();
function packed(i){if(!inlay)return finishedArt(i);return flowMode?tides[i].won:restoreMode?scenes[i].won:packs[i].won}
function sizeArt(i){if(isBlank()||isFree())return patterns[i].map.length;return flowMode?tides[i].par:restoreMode?scenes[i].spots.length:inlay?packs[i].form.length:patterns[i].slots.length}
function progressArt(i){if(isBlank()||isFree())return sheetStatus(i).right;return flowMode?tides[i].moves:restoreMode?scenes[i].slots.filter(x=>x>=0).length:inlay?packs[i].loc.filter(a=>a>=0).length:pages[i].strokes.flat().length}
function finishedArt(i){if(isBlank()||isFree())return sheetStatus(i).done;return flowMode?atGoal(tides[i]):restoreMode?scenes[i].solved:progressArt(i)===sizeArt(i)}
function progressLabel(i){if(flowMode)return (tides[i].best?'★'.repeat(tides[i].best)+' · ':'')+tides[i].n+'×'+tides[i].n+' · '+tides[i].par+' 步';return sizeArt(i)+(inlay?' 块':' 颗')}
function saveBlocks(){
 if(flowMode||restoreMode)return;
 try{vault9.setItem(blocksKey,JSON.stringify({mode:inlay?'blocks':'paint',boards:Object.fromEntries(packs.map((a,i)=>[ids[i],{loc:a.loc,history:a.history,won:a.won}]))}))}
 catch{if(blocksDisk)msg('拼块暂时无法存档，请先保存完成的明信片');blocksDisk=false}
}
let activePack,chosen=-1,held=null,pointerCell=-1,suggestion=null,overCell=-1,fly=null,clearTip=0,winTimer=0,zoneReveal=false;
function resetZone(i){
 const t=packs[i];t.loc=t.parts.map(()=>-1);t.history=[];saveBlocks()
}
$('#toPaint').onclick=$('#toBlock').onclick=chooseMode;
function enterBoard(){
 cancelFlow();
 $('.station').classList.toggle('flowing',flowMode);
 $('#flow').hidden=!flowMode;
 releaseDrag();clearTimeout(sceneTimer);
 $('.station').classList.toggle('restoring',restoreMode);
 $('#restore').hidden=!restoreMode;
 stopHolding();clearTimeout(winTimer);clearTimeout(clearTip);
 $('.station').classList.toggle('tiles',inlay);
 puffId=-1;activePack=packs[level];chosen=pointerCell=overCell=-1;suggestion=null;
 if(flowMode)return enterFlow();if(restoreMode)return enterScene();
 if(!inlay)return;
 zoneReveal=finishedArt(level);
 $('#areaName').textContent=p.name;$('#areaTitle').textContent=(level>=6?'秘境 '+(level-5):two(journey?route.indexOf(level)+1:level+1))+' · '+activePack.label;
 refreshPuzzle()
}
function tintOf(v){return v.tone>=0?p.colors[v.tone]:detail[v.key]}
function miniPack(cv,zoom=false){
 const c=cv.getContext('2d'),s=cv.width;c.clearRect(0,0,s,s);
 artwork(c,p,s*.036,s*.036,s*.928);
 if(zoom){
   const t=activePack,z=s*.928/15;
   c.lineJoin='round';c.lineWidth=s*.015;c.strokeStyle='#fff';c.strokeRect(s*.036+z*t.x,s*.036+z*t.y,z*t.n,z*t.n);
   c.lineWidth=s*.008;c.strokeStyle='#d54c28';c.strokeRect(s*.036+z*t.x,s*.036+z*t.y,z*t.n,z*t.n);
 }
}
function showMini(){
 show(p.name+' · '+activePack.label,'<canvas id="artZoom" width="720" height="720"></canvas><p>红框里的图案就是本关拼板。<br>拼块方向固定，颜色会随拼块一起移动。</p><div class="actions"><button class="cta" id="backTiles">继续拼块</button></div>');
 miniPack($('#artZoom'),true);$('#backTiles').onclick=closeDialog
}
$('#zoomPiece').onclick=showMini;
$('#pMeter').onclick=showMini;
function tileHelp(){
 show('海岛拼块','<div class="explain"><p>每关放大作品的一小块。把下方的拼块放进空槽，拼满后就能看到完整明信片。点左上角小图查看局部位置。</p><p>按住拼块拖上去，或点选后再点空槽。带白色小圆点的那颗豆会对准你点的格子。方向固定，不需要旋转。</p><p>带小锁的豆子不能动。其他拼块点一下可取回，也能直接拖动。走不通时，点「提示」看看该挪哪一块。</p><p>点「换玩法」可切换拼豆和解谜玩法，进度分开保存，首通只发一次奖励。「挑战」内另有 12 道推理谜画。</p><p>键盘可用数字键选块，方向键定位，空格放下，Z 撤销。进度保存在此浏览器。</p><p>岛屿拼豆 · 无限航线 v5.0</p></div><div class="actions"><button id="pReset" class="dialogbtn">重拼本关</button><button id="pOk" class="cta">继续</button></div>');
 $('#pOk').onclick=closeDialog;
 $('#pReset').onclick=()=>{
   if(!progressArt(level)||finishedArt(level))return replay(level);
   show('重拼本关？','<p>只清空本关拼块，跟图进度和已获得的奖励都会保留。</p><div class="actions"><button id="noReset" class="dialogbtn">取消</button><button id="yesReset" class="cta">确定重拼</button></div>');
   $('#noReset').onclick=closeDialog;$('#yesReset').onclick=()=>replay(level)
 }
}
function packText(txt='',style=''){
 const a=$('#pSay'),done=finishedArt(level);
 a.className=style;
 const sentence=txt||(done?'拼好啦！点这里看明信片':chosen>=0?'点一个空槽，对齐白点落下':'拖入拼块 · 点已放的块取回');
 a.innerHTML=icon(done?'done':style==='tip'?'bulb':'touch')+'<span>'+sentence+'</span>';
}
function paintDot(c,x,y,r,fill,stroke=null,lw=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
 if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
function stamp(c,x,y,u){paintDot(c,x,y,u*.168,'#07766f','#fff',u*.024);paintDot(c,x,y,u*.105,'#fff')}
function spanOf(j){
 const a=activePack.form[j],x=a.map(v=>v.dx),y=a.map(v=>v.dy);
 return {left:Math.min(...x),w:Math.max(...x)-Math.min(...x)+1,h:Math.max(...y)+1}
}
function paintPart(c,j,x,y,u,mark=false,edge='#29737f'){
 const t=activePack,f=t.form[j];
 c.save();c.lineCap='round';
 for(const v of f)for(const b of f){
   if((v.dx===b.dx&&b.dy===v.dy+1)||(v.dy===b.dy&&b.dx===v.dx+1)){
    c.lineWidth=.69*u;c.strokeStyle=edge;c.beginPath();c.moveTo(x+v.dx*u,y+v.dy*u);c.lineTo(x+b.dx*u,y+b.dy*u);c.stroke()
   }
 }
 for(const v of f){
   const X=x+v.dx*u,Y=y+v.dy*u;
   paintDot(c,X,Y,u*.496,edge);
   bead(c,X,Y,u*.996,tintOf(t.art[v.k]));
 }
 if(mark)stamp(c,x,y,u);c.restore()
}
function renderRack(){
 if(flowMode)return;if(restoreMode)return sceneRack();
 if(!inlay)return;
 rack.replaceChildren();
 if(finishedArt(level)){
   rack.innerHTML='<button class="dialogbtn" id="againTiles">再拼一次</button><button class="cta" id="viewArt">看明信片</button>';
   $('#againTiles').onclick=()=>replay(level);$('#viewArt').onclick=()=>postcard(level);return
 }
 activePack.parts.forEach((a,j)=>{
   const b=document.createElement('button');b.className='bit';b.dataset.j=j;
   const v=spanOf(j),sz=280,u=(sz-18)/Math.max(v.w,v.h,2.25);
   b.setAttribute('aria-label','拼块 '+(j+1)+'，'+a.length+' 颗，宽 '+v.w+' 格，高 '+v.h+' 格');
   const cv=document.createElement('canvas');cv.width=cv.height=sz;b.append(cv);
   paintPart(cv.getContext('2d'),j,(sz-u*(v.w-1))/2-v.left*u,(sz-u*(v.h-1))/2,u,true);
   b.disabled=activePack.loc[j]!==-1;
   if(b.disabled)b.insertAdjacentHTML('beforeend',icon('done'));
   b.setAttribute('aria-pressed',chosen===j);
   b.onpointerdown=e=>pressPack(e,j);
   b.onclick=e=>{if(!e.detail&&!e.pointerType)pickPiece(j)};
   b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickPiece(j);elField.focus({preventScroll:true})}};
   rack.append(b)
 })
}
const unitFor=t=>826/t.n;
function pointOf(k,t=activePack){let u=unitFor(t);return [37+(k%t.n+.5)*u,37+(Math.floor(k/t.n)+.5)*u]}
function whoAt(k){
 const t=activePack;
 return t.loc.findIndex((o,j)=>o!==-1&&t.form[j].some(a=>o+a.dx+a.dy*t.n===k))
}
let puffStart=0,puffId=-1,stampFrame=0;
function renderZone(){
 if(flowMode)return drawFlow();if(restoreMode)return drawScene();
 if(!inlay||!activePack)return;
 const t=activePack,n=t.n,c=paper,u=unitFor(t);
 c.clearRect(0,0,900,900);
 if(zoneReveal){
   artwork(c,p,35,35,830,d.theme);return
 }
 const value=held?.drag?held.j:chosen,over=held?.drag?held.anchor:overCell;
 const ok=value>=0&&over>=0&&validAt(t,t.loc,value,over);
 const light=suggestion?.cells??[];
 for(let k=0;k<n*n;k++){
   const [x,y]=pointOf(k);
   if(!t.art[k]){paintDot(c,x,y,u*.09,'#fffae9','#d6b483',3);continue}
   if(!t.holes.has(k)){
     bead(c,x,y,u*1.035,tintOf(t.art[k]));
     const r=u*.111;c.save();c.translate(x+.29*u,y+.28*u);
     paintDot(c,0,0,r*1.18,'#21566be6','#fff9e9',u*.014);
     c.strokeStyle='#fff';c.lineWidth=r*.15;c.beginPath();c.arc(0,-r*.17,r*.36,Math.PI,0);c.stroke();
     c.fillStyle='#ffefaf';c.fillRect(-r*.52,-r*.15,r*1.04,r*.77);c.restore();continue
   }
   const mark=light.includes(k);
   const g=c.createLinearGradient(x,y-u*.45,x,y+u*.48);
   g.addColorStop(0,'#ad8350');g.addColorStop(.16,'#d9b888');g.addColorStop(.72,'#ffe8bc');g.addColorStop(1,'#fff8dd');
   paintDot(c,x,y+u*.025,u*.454,'#fff8df');paintDot(c,x,y,u*.455,g,mark?'#008a88':'#ddbd89',mark?u*.06:u*.012);
   paintDot(c,x,y+u*.022,u*.385,mark?'#bff6e1':'#ffefd0');
   paintDot(c,x,y+.058*u,u*.117,'#bb9161');
   paintDot(c,x,y+.01*u,u*.109,'#fffcf2','#d9b583',u*.015);
 }
 t.loc.forEach((o,j)=>{
   if(o<0||held?.drag&&held.j===j)return;
   const [x,y]=pointOf(o);
   const palette=['#1d9990','#d77833','#496bbb','#9963bd','#c14f6f','#458b5b'];
   const edge=suggestion?.remove===j?'#e95021':palette[j];
   const f=Math.min(1,(performance.now()-puffStart)/240);
   c.save();
   if(j===puffId&&f<1&&!reduce.matches){
     const m=spanOf(j),cx=x+(m.left+(m.w-1)/2)*u,cy=y+(m.h-1)*u/2;
     const k=1-.14*(1-f)*Math.cos(f*7);
     c.translate(cx,cy);c.scale(k,k);c.translate(-cx,-cy);
     if(!stampFrame)stampFrame=requestAnimationFrame(()=>{stampFrame=0;renderZone()})
   }
   for(const a of t.form[j]){
     const X=x+a.dx*u,Y=y+a.dy*u;
     c.beginPath();c.fillStyle=edge;c.roundRect(X-.47*u,Y-.47*u,.94*u,.94*u,.32*u);c.fill();
     for(const b of t.form[j])if((a.dx===b.dx&&a.dy+1===b.dy)||(a.dy===b.dy&&a.dx+1===b.dx)){
       c.beginPath();c.lineCap='round';c.lineWidth=.935*u;c.strokeStyle=edge;c.moveTo(X,Y);c.lineTo(x+b.dx*u,y+b.dy*u);c.stroke()
     }
   }
   paintPart(c,j,x,y,u,false,edge);c.restore();
   if(suggestion?.remove===j)for(const v of t.form[j])circle(c,x+v.dx*u,y+v.dy*u,u*.434,'#d44321',.051*u)
 });
 if(ok){
   c.save();c.globalAlpha=.72;paintPart(c,value,...pointOf(over),u,true,'#008269');c.restore();
 }else if(over>=0&&value>=0)circle(c,...pointOf(over),u*.38,'#db6041',u*.045);
 if(pointerCell>=0)circle(c,...pointOf(pointerCell),u*.426,'#0a6385',u*.035);
 if(suggestion?.start!=null)stamp(c,...pointOf(suggestion.start),u);
}
function refreshPuzzle(txt='',style=''){
 if(!inlay)return;
 const t=activePack,total=t.parts.length,count=progressArt(level);
 $('#pMeter').innerHTML=t.parts.map((_,i)=>'<i class="'+(i<count?'full':'')+'"></i>').join('')+'<span>'+count+' / '+total+' 块</span>';
 $('#pMeter').setAttribute('aria-label','已放 '+count+' 块，共 '+total+' 块，查看全图');
 $('#pUndo').disabled=!t.history.length||count===total;
 $('#pHint').disabled=count===total;
 builtinCount8();
 miniPack($('#zoomPiece canvas'));packText(txt,style);renderRack();renderZone();syncDock()
}
function unsay(){clearTimeout(clearTip);suggestion=null;overCell=pointerCell=-1}
function pickPiece(j){
 if(held||activePack.loc[j]!==-1)return;
 unsay();chosen=chosen===j?-1:j;ring(j%4);
 refreshPuzzle()
}
function flashProblem(text){
 clearTimeout(clearTip);packText(text,'warn');
 clearTip=setTimeout(()=>{if(inlay)packText()},2700)
}
function changePack(j,to){
 const t=activePack;
 if(t.loc[j]===to||finishedArt(level))return;
 if(to!==-1&&!validAt(t,t.loc,j,to)){flashProblem('这里放不下，换个位置试试');return}
 unsay();t.history.push(t.loc.slice());if(t.history.length>60)t.history.shift();
 t.loc[j]=to;chosen=to===-1?j:-1;puffId=to===-1?-1:j;puffStart=performance.now();ring(j%4);
 const done=finishedArt(level);
 if(done){
   t.won=true;
   if(!d.won){d.won=true;reward={index:level,stage:rank(),secret:level>=6,master:level>=6&&treasure()===3}}
   save();
 }
 saveBlocks();refreshPuzzle();
 if(done){
   const idx=level;
   [0,1,2,4].forEach((v,j)=>ring(v,.09+.11*j,true));celebrate();
   clearTimeout(winTimer);
   if(reduce.matches){zoneReveal=true;renderZone()}
   winTimer=setTimeout(()=>{
     if(!inlay||idx!==level)return;
     zoneReveal=true;renderZone();
     if(!reduce.matches&&elField.animate)elField.animate([{transform:'scale(.65)',opacity:.35},{transform:'scale(1.03)',opacity:1},{transform:'scale(1)'}],{duration:460});
     winTimer=setTimeout(()=>{if(!dialog.open&&inlay&&level===idx&&finishedArt(idx))postcard(idx)},reduce.matches?0:900)
   },reduce.matches?90:600)
 }else if(chosen<0&&t.loc.some((a,h)=>a===-1&&!t.spots[h].some(k=>validAt(t,t.loc,h,k)))){
   packText('有拼块放不下了，点已放的块取回','warn')
 }
}
function undoBlock(){
 if(held||finishedArt(level)||!activePack.history.length)return;
 unsay();activePack.loc=activePack.history.pop();chosen=-1;saveBlocks();refreshPuzzle();ring(1)
}
$('#pUndo').onclick=undoBlock;
$('#pHint').onclick=()=>{
 if(held||finishedArt(level))return;
 const t=activePack;
 unsay();
 const j=t.loc.findIndex((k,j)=>k!==-1&&k!==t.parts[j][0]);
 if(j>=0){
   suggestion={remove:j};chosen=-1;refreshPuzzle('红圈这块占了别人的位置，点它取回','tip');return
 }
 const h=chosen>=0?chosen:t.loc.map((a,i)=>i).filter(i=>t.loc[i]===-1).sort((a,b)=>t.spots[a].filter(k=>validAt(t,t.loc,a,k)).length-t.spots[b].filter(k=>validAt(t,t.loc,b,k)).length)[0];
 chosen=h;suggestion={cells:t.parts[h],start:t.parts[h][0]};refreshPuzzle('试试薄荷色区域，白点对齐白点','tip')
};
$('#pSay').onclick=()=>finishedArt(level)?postcard(level):tileHelp();
function inField(e){
 const box=elField.getBoundingClientRect(),n=activePack.n;
 const x=(e.clientX-box.left)*900/box.width,y=(e.clientY-box.top)*900/box.height;
 if(x<0||x>=900||y<0||y>=900)return -1;
 const index=v=>Math.max(0,Math.min(n-1,Math.floor((v-37)/unitFor(activePack))));
 return index(x)+n*index(y)
}
function pressPack(e,j){
 if(!inlay||held||!e.isPrimary||e.button!==0)return;
 e.preventDefault();
 const fromRack=j!==-1,k=fromRack?-1:inField(e);
 if(finishedArt(level)){postcard(level);return}
 if(!fromRack)j=whoAt(k);
 if(j<0&&chosen<0){flashProblem('先从下方选一块，或直接拖过来');return}
 const el=e.currentTarget;el.setPointerCapture(e.pointerId);
 const item=j>=0?j:chosen,grab=fromRack?0:j>=0?k-activePack.loc[j]:0,n=activePack.n;
 let dx=fromRack||j<0?0:k%n-activePack.loc[j]%n;
 let dy=(grab-dx)/n;
 if(fromRack){
  const m=spanOf(item);dx=m.left+(m.w-1)/2;dy=(m.h-1)/2;
 }
 held={el,pid:e.pointerId,j:item,fromRack,existing:!fromRack&&j>=0,x:e.clientX,y:e.clientY,k,drag:false,anchor:-1,dx,dy};
}
function movePack(e){
 if(!held||e.pointerId!==held.pid)return;
 const h=held;
 if(!h.drag&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<7)return;
 if(!h.drag){
   unsay();h.drag=true;chosen=h.j;
   const cv=document.createElement('canvas');cv.id='flyBlock';cv.width=cv.height=900;
   const m=spanOf(h.j),a=900/Math.max(m.w,m.h);
   paintPart(cv.getContext('2d'),h.j,(-m.left+.5)*a,.5*a,a,true);
   fly=cv;document.body.append(cv);packText('对齐空槽后松手，滑出棋盘取消');
 }
 const t=activePack,n=t.n,box=elField.getBoundingClientRect(),u=unitFor(t)*box.width/900,margin=37*box.width/900,m=spanOf(h.j);
 let x=(e.clientX-box.left-margin)/u-.5-h.dx,y=(e.clientY-box.top-margin)/u-.5-h.dy;
 const span=Math.max(m.w,m.h)*u;
 fly.style.width=span+'px';fly.style.height=span+'px';
 fly.style.transform='translate('+(box.left+margin+(x+m.left)*u)+'px,'+(box.top+margin+y*u)+'px)';
 let best=-1,dist=.82;
 if(inField(e)!==-1){
   for(const a of t.spots[h.j]){
     const d=Math.hypot(a%n-x,Math.floor(a/n)-y);
     if(d<dist&&validAt(t,t.loc,h.j,a)){best=a;dist=d}
   }
 }
 h.anchor=best;
 fly.style.opacity=best===-1?'.84':'0';
 renderZone()
}
function stopHolding(){
 const h=held;held=null;
 if(h?.el.hasPointerCapture(h.pid))h.el.releasePointerCapture(h.pid);
 if(fly)fly.remove();fly=null;overCell=-1
}
function endPack(e){
 if(!held||held.pid!==e.pointerId)return;
 const h=held;if(e.type==='pointerup')movePack(e);
 stopHolding();
 if(e.type!=='pointerup'){chosen=-1;refreshPuzzle();return}
 if(h.drag){
   if(h.anchor>=0&&activePack.loc[h.j]!==h.anchor)return changePack(h.j,h.anchor);
   chosen=h.fromRack?h.j:-1;refreshPuzzle();
   if(h.anchor<0&&inField(e)!==-1)flashProblem('没有对齐，试试点选后再点空槽');
 }else if(h.fromRack)pickPiece(h.j);
 else if(h.existing)changePack(h.j,-1);
 else if(h.k>=0)changePack(h.j,h.k)
}
elField.onpointerdown=e=>pressPack(e,-1);
elField.onpointermove=e=>{
 if(held||e.pointerType==='touch'||chosen<0)return;
 overCell=inField(e);renderZone()
};
elField.onpointerleave=()=>{if(!held){overCell=-1;renderZone()}};
for(const root of [elField,rack]){
 root.addEventListener('pointermove',movePack);
 for(const k of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(k,endPack);
 root.oncontextmenu=e=>e.preventDefault()
}
window.addEventListener('blur',()=>{if(held){stopHolding();chosen=-1;refreshPuzzle()}});
elField.onkeydown=e=>{
 if(held||dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key,t=activePack,n=t.n;
 if(![' ','Enter','z','Z','Escape','ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(k)&&!(/^[1-6]$/.test(k)))return;
 e.preventDefault();
 if(finishedArt(level)){if(k===' '||k==='Enter')postcard(level);return}
 if(k.toLowerCase()==='z')return undoBlock();
 if(k==='Escape'){chosen=-1;unsay();refreshPuzzle();return}
 if(+k>0){pickPiece(+k-1);pointerCell=0}
 if(k.startsWith('Arrow')){
    if(pointerCell<0)pointerCell=0;
    else pointerCell=clamp(pointerCell+({ArrowLeft:-1,ArrowRight:1,ArrowDown:n,ArrowUp:-n})[k],0,n*n-1)
 }
 if((k===' '||k==='Enter')&&pointerCell>=0){
   const j=whoAt(pointerCell);
   if(j>=0)return changePack(j,-1);
   if(chosen>=0)return changePack(chosen,pointerCell)
 }
 overCell=pointerCell;renderZone()
};

// Each cut is extracted from the same bead coordinates used to print the card.
// All cuts in a scene have the same dimensions, orientation and snapping rules.
const cuts=[
 ['耳尖与围巾',[[3,1,'左耳内侧的粉色和右耳对称'],[7,11,'围巾的两行蓝色横着相连']]],
 ['风帆与瓜籽',[[6,3,'黑色桅杆从船帆中间穿过'],[2,8,'左边的黑瓜籽在红色果肉下面'],[6,10,'两粒瓜籽下面是红色果肉'],[9,11,'从红色果肉过渡到白色瓜皮']]],
 ['鲸背与浪花',[[5,4,'蓝色鲸背没有其他花纹'],[3,7,'四颗深色豆拼成鲸鱼的眼睛'],[10,10,'蓝色鲸背下方有两颗白豆'],[1,9,'粉色脸颊下是白肚皮'],[5,10,'白肚皮中间没有花纹'],[9,12,'白色肚皮下面有绿色海浪']]],
 ['花蕊与绿叶',[[5,4,'左眼的上方是金黄的花心'],[9,5,'右眼下有一颗白色豆'],[6,8,'花心的金色下面是白色'],[3,11,'左边叶片是连续的绿色'],[4,7,'花心左下角只有一颗金豆']]],
 ['灯火与海岸',[[5,3,'灯室的黄光照亮两行'],[7,7,'塔身上半段都是红色'],[6,11,'黑色塔门一直通到地基']]],
 ['树梢到浅滩',[[4,2,'叶子下方露出棕色树干'],[11,6,'太阳中间是暖橙色'],[6,9,'小岛上是一片金黄'],[3,11,'海浪是蓝色的']]],
 ['粉桃与叶脉',[[3,1,'桃叶从左上方伸出'],[9,5,'果蒂旁的桃子是粉色'],[4,7,'左边高光向左下方延伸'],[9,9,'右侧从粉色过渡到橙色'],[6,11,'桃底的橙色下面是白色']]],
 ['彩虹与云纹',[[5,2,'外圈的金色下面是白色'],[9,4,'蓝绿色内圈外有白边'],[2,6,'左边的红色贴着白云'],[6,6,'蓝绿色的云心围着白色'],[9,9,'云底的蓝绿色下面是白色'],[4,10,'左下方的金边上有两种颜色']]],
 ['金箍与流云',[[10,2,'棒顶四颗都是金色'],[8,4,'两颗红豆和两颗金豆斜着交错'],[5,7,'棒身中段全是红色'],[2,10,'下方的金箍有一颗白色高光'],[9,10,'云头的蓝绿中藏有白色豆'],[11,12,'云尾的四颗豆都是蓝绿']]]
];
// State for the new mode. Never reuse old geometry coordinates for picture cuts.
const sceneKey='island-beads.restore.v1';
let sceneDisk=true,previous={};
try{previous=JSON.parse(vault9.getItem(sceneKey))||{}}catch{sceneDisk=false}
function shuffled(n){
 const a=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function fits(s,arr,full=false){
 return Array.isArray(arr)&&arr.length===s.spots.length&&arr.every((v,j)=>
  (!full&&v===-1)||(Number.isInteger(v)&&v>=0&&v<arr.length&&arr.indexOf(v)===j))
}
function matchesSpot(s,j,id){
 if(id<0)return false;
 return s.spots[j].colors.every((v,k)=>s.spots[id].colors[k]===v)
}
function restored(s){return s.slots.every((id,j)=>matchesSpot(s,j,id))}
function makeScene(i,old){
 const ref=patterns[i], [label,rows]=cuts[i],cut=new Set();
 const spots=rows.map(([x,y,clue])=>{
  const colors=[0,1,ref.n,ref.n+1].map(d=>{
   const k=x+y*ref.n+d,v=ref.byId.get(k);
   if(!v||cut.has(k)||x+1>=ref.n)throw Error('Bad cut in '+ref.name);
   cut.add(k);return v.tone<0?detail[v.key]:ref.colors[v.tone]
  });
  return {x,y,colors,clue}
 });
 const s={label,spots,cut};
 s.order=fits(s,old?.order,true)?old.order:shuffled(spots.length);
 s.slots=fits(s,old?.slots)?old.slots:spots.map(()=>-1);
 s.history=Array.isArray(old?.history)?old.history.filter(a=>fits(s,a)).slice(-48):[];
 s.solved=old?.solved===true&&restored(s);
 s.won=old?.won===true||s.solved;
 return s
}
const scenes=ids.map((id,i)=>makeScene(i,previous.boards?.[id]));
scenes.forEach((s,i)=>{if(s.won)pages[i].won=true});
tides.forEach((s,i)=>{if(s.won)pages[i].won=true});
sheets.forEach((s,i)=>{if(sheetStatus(i).done)pages[i].won=true});
const forced=['#flow','#restore','#blocks','#paint','#blank','#creative'].includes(location.hash)?location.hash.slice(1):null;
const recalled=deskData.mode||tideData.mode;
const initialMode=forced||(['flow','restore','blocks','paint','blank','creative'].includes(recalled)?recalled:'blank');
deskWay=studioKind(initialMode)?initialMode:'paint';
flowMode=initialMode==='flow';
if(flowMode&&!tideData.mode&&!deskData.mode){level=0;journey=true}
restoreMode=initialMode==='restore';inlay=!studioKind(initialMode);
if(restoreMode&&!previous.mode&&!deskData.mode){level=0;journey=true}
function saveScenes(){
 try{
  const boards=Object.fromEntries(scenes.map(({slots,order,history,won,solved},i)=>[ids[i],{slots,order,history,won,solved}]));
  vault9.setItem(sceneKey,JSON.stringify({mode:restoreMode?'restore':inlay?'blocks':'paint',boards}))
 }catch{if(sceneDisk)msg('此浏览器暂时无法保存进度');sceneDisk=false}
}
function chooseMode(){
 let modes=[['paint','跟图填豆','对照图纸选色，把空圈填满。'],['blank','白板起拼','看分步图纸，从空板开始拼满整幅图。'],['creative','自由创作','在空白画板自由选色，保存自己的作品。'],['flow','移行拼图','滑动整行或整列，挑战最少步数。'],['restore','看图复原','观察图案，用同形拼块补齐画面。'],['blocks','经典拼块 · 无限','用新图案不断挑战，解开一幅再拼下一幅。'],['oldblocks','旧版拼块','回到原来的固定关卡和存档。']];
 show('切换玩法','<div class="playModes">'+modes.map(([id,name,tip])=>'<button data-mode="'+id+'" aria-pressed="'+(name===modeName())+'"><strong>'+name+(name===modeName()?' · 当前':'')+'</strong><small>'+tip+'</small></button>').join('')+'</div><p>无限拼块独立计星。旧版玩法分别保存进度，共享首通奖励。</p>');
 body.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mode==='blocks')document.getElementById('v-blocks').click();else switchPlay(b.dataset.mode==='oldblocks'?'blocks':b.dataset.mode)})
}
function switchPlay(mode){
 if(gesture)endStroke();stopHolding();releaseDrag();closeDialog();
 flowMode=mode==='flow';restoreMode=mode==='restore';inlay=!studioKind(mode);if(!inlay)deskWay=mode;
 if(location.hash&&mode!==location.hash.slice(1))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 if(restoreMode)saveScenes();if(flowMode)saveTide();if(inlay&&!restoreMode&&!flowMode)saveBlocks();load(level)
}
$('#switchPlay').onclick=chooseMode;
const artBoard=$('#artBoard'),holesBox=$('#sockets'),rRack=$('#rRack'),u=54,origin=(900-15*u)/2;
let scene,tile=-1,focusGap=-1,highlight=-1,mistakes=[],sceneTimer=0,dragCut=null;
function clearFocus(){tile=focusGap=highlight=-1;mistakes=[]}
function enterScene(){
 scene=scenes[level];clearFocus();
 $('#stageNo').textContent=level>=6?'秘'+(level-5):two(journey?route.indexOf(level)+1:level+1);
 $('#rName').textContent=p.name;$('#rSubtitle').textContent='看图复原 · '+scene.label;
 artBoard.setAttribute('aria-label',p.name+'，'+scene.label);
 saveScenes();updateScene()
}
function restartScene(i){
 const s=scenes[i];s.solved=false;s.history=[];s.slots.fill(-1);s.order=shuffled(s.slots.length);
 saveScenes();load(i);closeDialog()
}
function sceneHelp(){
 show('看图复原','<div class="explain"><p>每块都能放进任意缺口。观察相邻的颜色、条纹和对称关系，让图案自然接上。</p><p>点下方拼块，再点缺口。也可以拖动。点两块已放好的拼块就能交换，连点同一块可取回。</p><p>点放大镜看局部，点提示读一条图案线索。放满后点「检查画面」，拼错的地方会保留，随时可以改。</p><p>键盘可用数字键选块、Tab 选位置、回车放置、Z 撤销。进度保存在当前浏览器。</p><p>岛屿拼豆 · 无限航线 v5.0</p></div><div class="actions"><button class="dialogbtn" id="resetPic">重拼本关</button><button class="cta" id="goPic">继续拼</button></div>');
 $('#goPic').onclick=closeDialog;$('#resetPic').onclick=()=>{
  if(!progressArt(level)||scene.solved)return restartScene(level);
  show('重拼这幅图？','<p>只清空这幅图的复原进度，其他玩法和已有奖励会保留。</p><div class="actions"><button id="stayPic" class="dialogbtn">取消</button><button id="redoPic" class="cta">确定重拼</button></div>');
  $('#stayPic').onclick=closeDialog;$('#redoPic').onclick=()=>restartScene(level)
 }
}
function roundBox(c,x,y,w,h,r,fill,edge,width=3){
 c.beginPath();c.roundRect(x,y,w,h,r);
 if(fill){c.fillStyle=fill;c.fill()}if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function drawCut(c,id,x,y,step){
 scene.spots[id].colors.forEach((color,k)=>bead(c,x+(k%2+.5)*step,y+(Math.floor(k/2)+.5)*step,step*1.065,color))
}
function drawScene(){
 if(!scene||!restoreMode)return;
 const c=artBoard.getContext('2d');
 c.clearRect(0,0,900,900);
 if(scene.solved){artwork(c,p,origin,origin,15*u,d.theme);return}
 for(let y=0;y<15;y++)for(let x=0;x<15;x++){
  const k=x+15*y,X=origin+(x+.5)*u,Y=origin+(y+.5)*u;
  const v=p.byId.get(k);
  if(!v){paintDot(c,X,Y+2,5,'#fffbdf');paintDot(c,X,Y,4,'#ddb98388')}
  else if(!scene.cut.has(k))bead(c,X,Y,u*1.065,tintOf(v))
 }
 scene.spots.forEach(({x,y},j)=>{
  let X=origin+x*u,Y=origin+y*u,id=scene.slots[j],empty=id<0;
  let color=j===focusGap?'#007db3':highlight===j?'#da7500':mistakes.includes(j)?'#db3c25':empty?'#00877c':'#297d8190';
  const emph=j===focusGap||highlight===j||mistakes.includes(j);
  c.save();
  roundBox(c,X-3,Y-3,2*u+6,2*u+6,23,empty?'#c5ede2':'#fff8df','#fffdf4',8);
  if(empty){
   for(let k=0;k<4;k++){
    let cx=X+(k%2+.5)*u,cy=Y+(Math.floor(k/2)+.5)*u;
    paintDot(c,cx,cy,21,'#92c9c2');paintDot(c,cx,cy+3,19,'#e6f9ef');
    paintDot(c,cx,cy,6.5,'#72b3ac');paintDot(c,cx,cy-2,5,'#fffef2')
   }
  }else drawCut(c,id,X,Y,u);
  if(empty&&!emph)c.setLineDash([14,8]);
  roundBox(c,X-2,Y-2,2*u+4,2*u+4,22,null,color,emph?9:empty?5:3);
  if(emph){
   c.setLineDash([]);paintDot(c,X+2*u,Y,19,color,'#fff',3);
   c.fillStyle='#fff';c.font='bold 29px sans-serif';c.textAlign='center';c.fillText(j===focusGap?'↔':mistakes.includes(j)?'!':'?',X+2*u,Y+10)
  }
  c.restore()
 })
}
function sayScene(txt,style=''){
 const r=$('#rSay');r.className=style;
 const full=!scene.slots.includes(-1);
 r.innerHTML=icon(style==='tip'?'bulb':scene.solved?'done':'touch')+'<span></span>';
 r.lastChild.textContent=txt||(scene.solved?'复原成功，已收进图册':tile>=0?'点缺口放入，也可替换已放的块':focusGap>=0?'点另一处交换，再点原处取回':full?'点两块可交换，拼好后检查画面':level===0?'看耳朵和围巾，选一块放进缺口':'看相邻的颜色，补回缺失的图案')
}
function updateScene(txt,style){
 const n=scene.slots.length,count=progressArt(level);
 $('#rUndo').disabled=!scene.history.length||scene.solved;
 $('#rHint').disabled=scene.solved;$('#zoomScene').hidden=scene.solved;
 builtinCount8();
 $('#rMeter').innerHTML=scene.slots.map((v,i)=>'<i class="'+(i<count?'set':'')+'"></i>').join('')+'<span>'+count+' / '+n+' 块</span>';
 holesBox.replaceChildren();
 if(!scene.solved)scene.spots.forEach(({x,y},j)=>{
  const b=document.createElement('button');b.className='socket';b.dataset.spot=j;
  const pc=v=>v/9+'%';
  Object.assign(b.style,{left:pc(origin+x*u-3),top:pc(origin+y*u-3),width:pc(2*u+6),height:pc(2*u+6)});
  b.setAttribute('aria-label','第'+(y+1)+'行第'+(x+1)+'列，'+(scene.slots[j]<0?'空缺口':'已放拼块')+(mistakes.includes(j)?'，需要调整':''));
  b.setAttribute('aria-pressed',focusGap===j);
  bindCut(b,scene.slots[j],j,()=>touchGap(j));holesBox.append(b)
 });
 drawScene();sceneRack();sayScene(txt,style);syncDock()
}
function sceneRack(){
 rRack.replaceChildren();
 if(scene.solved){
  rRack.innerHTML='<button class="dialogbtn" id="retryPic">再拼一次</button><button class="cta" id="cardPic">看明信片</button>';
  $('#retryPic').onclick=()=>restartScene(level);$('#cardPic').onclick=()=>postcard(level);return
 }
 if(!scene.slots.includes(-1)){
  rRack.innerHTML='<button id="submitScene" class="cta">'+icon('done')+'检查画面</button>';
  $('#submitScene').onclick=judge;return
 }
 scene.order.forEach((id,m)=>{
  const b=document.createElement('button');b.className='tileChoice';b.dataset.piece=id;
  const cv=document.createElement('canvas');cv.width=cv.height=256;drawCut(cv.getContext('2d'),id,9,9,119);b.append(cv);
  b.disabled=scene.slots.includes(id);b.setAttribute('aria-pressed',tile===id);
  b.setAttribute('aria-label','托盘第 '+(m+1)+' 块'+(b.disabled?'，已放入':''));
  if(b.disabled)b.insertAdjacentHTML('beforeend',icon('done'));
  else bindCut(b,id,-1,()=>selectCut(id));rRack.append(b)
 })
}
function selectCut(id){
 if(scene.solved||scene.slots.includes(id))return;
 tile=tile===id?-1:id;focusGap=-1;ring(1);updateScene()
}
function act(id,j){
 const s=scene;
 if(s.solved||j<0||j>=s.slots.length||id<0||id>=s.slots.length||s.slots[j]===id)return;
 const prev=s.slots.indexOf(id),next=s.slots.slice();
 if(prev!==-1)next[prev]=next[j];next[j]=id;commitScene(next,j)
}
function commitScene(next,j){
 scene.history.push(scene.slots.slice());if(scene.history.length>48)scene.history.shift();
 const remainingMarks=mistakes.filter(i=>scene.slots[i]===next[i]);
 scene.slots=next;clearFocus();mistakes=remainingMarks;saveScenes();ring(2);updateScene();
 const b=holesBox.children[j];if(b&&!reduce.matches)b.animate?.([{background:'#fffbdf99',transform:'scale(1.16)'},{background:'transparent',transform:'scale(1)'}],{duration:210})
}
function touchGap(j){
 if(scene.solved)return;
 if(tile>=0)return act(tile,j);
 if(focusGap===j){let next=scene.slots.slice();next[j]=-1;return commitScene(next,j)}
 if(focusGap>=0)return act(scene.slots[focusGap],j);
 if(scene.slots[j]>=0){focusGap=j;highlight=-1;ring(0);updateScene()}
 else sayScene('先选下方的拼块，再点这里')
}
function undoScene(){
 if(scene.solved||!scene.history.length||dragCut)return;
 scene.slots=scene.history.pop();clearFocus();saveScenes();updateScene();ring(0)
}
$('#rUndo').onclick=undoScene;
$('#rHint').onclick=()=>{
 const j=scene.slots.findIndex((id,j)=>!matchesSpot(scene,j,id));
 if(j<0)return sayScene('拼满了，点「检查画面」确认吧');
 clearFocus();highlight=j;updateScene(scene.spots[j].clue,'tip')
};
function judge(){
 if(scene.solved||scene.slots.includes(-1))return;
 clearFocus();mistakes=scene.slots.map((id,j)=>matchesSpot(scene,j,id)?-1:j).filter(j=>j>=0);
 if(mistakes.length){ring(0);return updateScene(mistakes.length+' 处没接上，点两块红框交换','warn')}
 scene.solved=scene.won=true;
 if(!d.won){d.won=true;reward={index:level,stage:rank(),secret:level>=6,master:level>=6&&treasure()===3}}
 saveScenes();save();updateScene();[0,1,2,4].forEach((v,j)=>ring(v,.11*j,true));celebrate();
 const i=level;
 if(!reduce.matches)artBoard.animate?.([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],{duration:480});
 sceneTimer=setTimeout(()=>{if(!dialog.open&&restoreMode&&level===i&&scene.solved)postcard(i)},reduce.matches?90:990)
}
// One gesture commits at most once. Touch and mouse share capture and cancellation.
function bindCut(b,id,from,click){
 b.onclick=e=>{
  if(e.detail===0&&!e.pointerType){
   click();if(from<0)holesBox.querySelector('.socket')?.focus({preventScroll:true});
   else (holesBox.children[from]||$('#submitScene'))?.focus({preventScroll:true})
  }
 };
 b.oncontextmenu=e=>e.preventDefault();
 b.onpointerdown=e=>{
  if(dragCut||!e.isPrimary||e.button!==0)return;
  e.preventDefault();b.setPointerCapture(e.pointerId);
  dragCut={b,pid:e.pointerId,x:e.clientX,y:e.clientY,id,from,to:-1,click}
 };
 b.onpointermove=dragMove;
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
  const g=dragCut;if(!g||g.pid!==e.pointerId)return;
  if(e.type==='pointerup')dragMove(e);
  releaseDrag();
  if(e.type!=='pointerup')return;
  if(!g.moved)g.click();
  else if(g.to>=0&&g.id>=0)act(g.id,g.to);
  else if(g.id>=0)sayScene('未放下，试试先点拼块再点缺口')
 }
}
function dragMove(e){
 const g=dragCut;if(!g||e.pointerId!==g.pid)return;
 if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;
 g.moved=true;if(g.id<0)return;
 const r=artBoard.getBoundingClientRect(),scale=r.width/900,w=Math.max(50,2*u*scale);
 if(!g.fly){
  const a=document.createElement('canvas');a.width=a.height=256;
  a.id='rFly';a.style.width=w+'px';drawCut(a.getContext('2d'),g.id,8,8,120);document.body.append(a);g.fly=a
 }
 g.fly.style.transform='translate('+(e.clientX-w/2)+'px,'+(e.clientY-w*.76)+'px)';
 let nearest=-1,min=1.65*u;
 scene.spots.forEach(({x,y},j)=>{
  const dist=Math.hypot((e.clientX-r.left)/scale-origin-(x+1)*u,(e.clientY-r.top)/scale-origin-(y+1)*u);
  if(dist<min){nearest=j;min=dist}
 });
 g.to=nearest;
 Array.from(holesBox.children).forEach((b,i)=>b.classList.toggle('target',i===nearest))
}
function releaseDrag(){
 const g=dragCut;if(!g)return;dragCut=null;g.fly?.remove();
 if(g.b.hasPointerCapture(g.pid))g.b.releasePointerCapture(g.pid);
 holesBox.querySelector('.target')?.classList.remove('target')
}
window.addEventListener('blur',releaseDrag);
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains('show8')||!restoreMode||scene.solved||dialog.open||e.ctrlKey||e.metaKey||e.altKey||dragCut)return;
 if(e.key.toLowerCase()==='z')undoScene();
 else if(e.key==='Escape'){clearFocus();updateScene()}
 else if(/^[1-6]$/.test(e.key)&&scene.order[+e.key-1]!=null){
  selectCut(scene.order[+e.key-1]);holesBox.firstChild?.focus({preventScroll:true})
 }
});
$('#zoomScene').onclick=()=>{
 let at=focusGap>=0?focusGap:highlight>=0?highlight:Math.max(0,scene.slots.indexOf(-1));
 show('局部放大','<canvas width="640" height="640" id="lens"></canvas><div class="lensNav"><button id="earlier">上一处</button><span id="localNo"></span><button id="later">下一处</button></div><div class="actions"><button class="dialogbtn" id="returnBoard">返回</button><button class="cta" id="thisHole"></button></div>');
 function point(diff){
  const n=scene.slots.length;at=(at+n+diff)%n;
  const {x,y}=scene.spots[at],c=$('#lens').getContext('2d');
  const left=origin+(x-2)*u,top=origin+(y-2)*u;
  c.clearRect(0,0,640,640);c.drawImage(artBoard,left,top,6*u,6*u,0,0,640,640);
  roundBox(c,207,207,226,226,42,null,'#134e77',6);
  $('#localNo').textContent=(at+1)+' / '+n;
  $('#thisHole').textContent=tile>=0?'放在这里':focusGap>=0?(focusGap===at?'取回这块':'移到这里'):scene.slots[at]>=0?'选中这块':'定位缺口'
 }
 $('#earlier').onclick=()=>point(-1);$('#later').onclick=()=>point(1);point(0);
 $('#returnBoard').onclick=closeDialog;
 $('#thisHole').onclick=()=>{
  closeDialog();
  if(tile>=0||focusGap>=0||scene.slots[at]>=0)return touchGap(at);
  highlight=at;updateScene('这里是放大的缺口，选一块试试')
 }
};
artBoard.onclick=()=>{if(scene.solved)postcard(level)};

// Sky, sea and beach are part of the picture. They distinguish empty corners too.
const fBoard=$('#boardFlow'),fctx=fBoard.getContext('2d'),dirBox=$('#dirs');
let tide,cardLayer=null,moveFrame=0,flowTimer=0,swipe=null,pointMove=-1,cacheSkin=-1;
function paintTarget(){
 const a=document.createElement('canvas');a.width=a.height=960;
 const c=a.getContext('2d');
 const sky=c.createLinearGradient(0,0,170,960);
 ['#79d7f0','#b4f0f4','#ffefc3','#77deda','#36c4c6'].forEach((co,i)=>sky.addColorStop([0,.33,.61,.62,1][i],co));
 c.fillStyle=sky;c.fillRect(0,0,960,960);
 function dot(x,y,r,col){paintDot(c,x,y,r,col)}
 dot(809,111,96,'#fff8c759');dot(809,111,73,'#ffe38e');dot(809,111,61,'#fff1b3');
 function cloud(x,y,z){
  c.save();c.translate(x,y);c.scale(z,z);
  for(const [a,b,r] of [[30,0,29],[65,-19,41],[112,-8,30],[139,4,17]])dot(a,b,r,'#fffdf1');
  roundBox(c,0,-4,162,35,17,'#fffdf1');c.restore()
 }
 cloud(38,122,1.03);cloud(723,186,.78);cloud(420,55,.55);
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(-5,960);
  for(let x=-5;x<=970;x+=3)c.lineTo(x,573+i*93+Math.sin(x/71+i*1.5)*15+Math.cos(x/127)*17);
  c.lineTo(970,960);c.closePath();c.fillStyle=['#79d5da','#45c2d0','#93e3d4','#ffe6b5'][i];c.fill()
 }
 for(let i=0;i<34;i++){
  const x=(i*379+13)%960,y=620+(i*53)%201;
  roundBox(c,x,y,18+i%5*6,5,2,'#ffffff91')
 }
 for(let i=0;i<19;i++)dot(24+(i*179)%929,866+(i*31)%85,4+(i%4),'#dfae704f');
 function shell(x,y,r,f){c.save();c.translate(x,y);c.rotate(-.36);c.scale(r,r);for(let j=-2;j<3;j++){c.rotate(j*.33);roundBox(c,-9,-48,18,52,9,f);c.rotate(-j*.33)}c.restore()}
 shell(86,928,1.2,'#ff9779');shell(882,934,.9,'#fbba65');
 const step=960/(tide.n===3?15:16);
 // Keep the bead lattice aligned to the cuts, including the 16th padding row.
 for(let y=0;y<(tide.n===3?15:16);y++)for(let x=0;x<(tide.n===3?15:16);x++){
   const v=(x<15&&y<15)?p.byId.get(y*15+x):null,X=(x+.5)*step,Y=(y+.5)*step;
   if(!v){dot(X,Y+2,5,'#ffffff70');dot(X,Y,4,'#2f818c30')}
   else bead(c,X,Y,step*1.061,tintOf(v))
 }
 cardLayer=a;cacheSkin=skin;
 const small=$('#sample canvas');small.getContext('2d').drawImage(a,0,0,240,240)
}
function drawFlow(transition=null){
 if(!flowMode||!tide)return;
 if(!cardLayer||skin!==cacheSkin)paintTarget();
 const n=tide.n,w=960/n,c=fctx,key=transition?.key??tide.key;
 c.clearRect(0,0,960,960);
 if(!transition&&atGoal(tide)){c.drawImage(cardLayer,0,0);return}
 const m=transition?.m??-1,vertical=m>=n*2,line=(m>>1)%n;
 c.fillStyle='#15566a';c.fillRect(0,0,960,960);
 function piece(i,x,y){
  const id=key.charCodeAt(i)-65;
  c.save();c.beginPath();c.roundRect(x+4,y+4,w-8,w-8,19);c.clip();
  c.drawImage(cardLayer,(id%n)*w,Math.floor(id/n)*w,w,w,x+4,y+4,w-8,w-8);
  roundBox(c,x+5,y+5,w-10,w-10,18,null,'#fffaf28a',5);
  c.restore()
 }
 for(let i=0;i<n*n;i++){
  let x=i%n,y=Math.floor(i/n);
  if(transition&&(vertical?x:y)===line){
   const k=transition.delta;
   for(let wrap of [-n,0,n])piece(i,(x+(vertical?0:k+wrap))*w,(y+(vertical?k+wrap:0))*w)
  }else piece(i,x*w,y*w)
 }
 if(pointMove>=0&&!transition){
  let col=pointMove>=2*n,l=(pointMove>>1)%n;
  roundBox(c,col?l*w+6:6,col?6:l*w+6,col?w-12:948,col?948:w-12,18,'#ffe77628','#ffd03b',12)
 }
}
function cancelFlow(){
 clearTimeout(flowTimer);cancelAnimationFrame(moveFrame);moveFrame=0;pointMove=-1;
 const g=swipe;swipe=null;if(g&&fBoard.hasPointerCapture(g.id))fBoard.releasePointerCapture(g.id)
}
function enterFlow(){
 tide=tides[level];cardLayer=null;
 $('#flowName').textContent=p.name;
 $('#flowSub').textContent=(level>=6?'秘境 '+(level-5):'第 '+two(journey?route.indexOf(level)+1:level+1)+' 关')+' · '+tide.n+'×'+tide.n+' 移行拼图';
 const n=tide.n,step=80/n;
 dirBox.replaceChildren();
 for(let m=0;m<4*n;m++){
  const b=document.createElement('button'),col=m>=2*n,l=(m>>1)%n,side=m&1;
  const cross=10+step*l+'%',along=side?'90%':'0%';
  Object.assign(b.style,{left:col?cross:along,top:col?along:cross,width:col?step+'%':'10%',height:col?'10%':step+'%'});
  b.innerHTML='<svg viewBox="0 0 24 24" style="transform:rotate('+(col?(side?90:-90):(side?0:180))+'deg)"><path d="M8 5l7 7-7 7"/></svg>';
  b.setAttribute('aria-label',describeMove(m));b.dataset.move=m;
  b.onclick=()=>turnFlow(m);dirBox.append(b)
 }
 $('#sample').onclick=seeSample;$('#flowSwitch').onclick=chooseMode;
 saveTide();refreshFlow()
}
function describeMove(m){
 const n=tide.n,col=m>=2*n;
 return '第 '+((m>>1)%n+1)+(col?' 列向':' 行向')+(col?(m&1?'下':'上'):(m&1?'右':'左'))+'移一格'
}
function starLine(k){return '★'.repeat(k)+'<i>'+'☆'.repeat(3-k)+'</i>'}
function flowNote(txt,tip=false){
 const a=$('#flowSay');a.className=tip?'tip':'';
 a.innerHTML=icon(tip?'bulb':atGoal(tide)?'done':'touch')+'<span></span>';a.lastChild.textContent=txt
}
function refreshFlow(render=true){
 const win=atGoal(tide),k=starsFor(tide);
 $('#rewind').disabled=win||!tide.path.length;$('#nudge').disabled=win;
 $('#moves').textContent='已走 '+tide.moves+' 步';
 $('#stars').innerHTML=starLine(k);
 $('#target').textContent=win?'本局 '+k+' 星':tide.used?'已用提示 · 1 星':k===3?tide.par+' 步内 · 不用提示':k===2?tide.par*2+' 步内 · 不用提示':'完成即可得星';
 $('#flowStars').setAttribute('aria-label',$('#target').textContent+'，查看星级规则与纪录');
 $('#newFlow').textContent=win?'看明信片':'换一局';$('#newFlow').onclick=win?()=>postcard(level):()=>requestReset(true);
 $('#resetFlow').onclick=()=>requestReset(false);
 builtinCount8();
 [...dirBox.children].forEach((b,m)=>{b.disabled=win;b.classList.toggle('lit',pointMove===m)});
 flowNote(win?'拼好啦！本局获得 '+k+' 星':!tide.moves?'滑动整行或整列，拼出左上角的图':!tide.path.length?'已回到开局，点重试可清零步数':tide.moves===1?'移出边缘的拼块会从另一侧回来':'点左上角看原图，行列可以循环移动');
 syncDock();if(render)drawFlow()
}
function turnFlow(m,back=false,offset=0){
 if(!flowMode||swipe||dialog.open||atGoal(tide))return;
 if(back&&!tide.path.length)return;
 const goldBefore=countGold(),key=tide.key;if(back)m=tide.path.at(-1)^1;
 if(!playTurn(tide,m,back))return;
 cancelAnimationFrame(moveFrame);pointMove=-1;
 const win=atGoal(tide);
 if(win){
  if(countGold()>goldBefore&&countGold()%3===0)tide.newTitle=titles[9+countGold()/3];
  if(!d.won){d.won=true;reward={index:level,stage:rank(),secret:level>=6,master:level>=6&&treasure()===3}}
  save()
 }
 saveTide();refreshFlow(false);ring(back?0:1+(m%3));
 const begin=performance.now(),dir=m&1?1:-1;
 function tick(now){
  const f=reduce.matches?1:Math.min(1,(now-begin)/175);
  if(f<1){drawFlow({key,m,delta:offset+(dir-offset)*(1-(1-f)**3)});moveFrame=requestAnimationFrame(tick)}
  else{moveFrame=0;drawFlow()}
 }
 tick(begin);
 if(win){
  [0,1,2,4].forEach((v,j)=>ring(v,.11*j,true));celebrate();
  const i=level;flowTimer=setTimeout(()=>{if(!dialog.open&&flowMode&&level===i&&atGoal(tide))postcard(i)},reduce.matches?180:960)
 }
}
function requestReset(change){
 const i=level;
 function apply(){resetTide(i,change);saveTide();closeDialog();load(i)}
 if(atGoal(tide)||!tide.moves)return apply();
 show(change?'换一个开局？':'同一局重新开始？','<p>'+(change?'切换为同等难度的新排列。':'回到本局的起始排列。')+'本局步数和提示记录会清零，历史星级与奖励保留。</p><div class="actions"><button id="noFlow" class="dialogbtn">继续拼</button><button id="yesFlow" class="cta">'+(change?'换一局':'重新开始')+'</button></div>');
 $('#noFlow').onclick=closeDialog;$('#yesFlow').onclick=apply
}
function seeSample(){
 show(p.name+' · 原图','<canvas id="original" width="960" height="960"></canvas><p>观察图案的轮廓和海平线。看原图不扣星。</p><div class="actions"><button class="cta" id="backFlow">继续拼图</button></div>');
 $('#original').getContext('2d').drawImage(cardLayer,0,0);$('#backFlow').onclick=closeDialog
}
function flowHelp(){
 show('移行拼图','<div class="explain"><p>向左或向右滑动一行，向上或向下滑动一列。每次移动一格，越过边缘的拼块会从另一端回来。也可以点棋盘四周的方向键。</p><p>目标是还原左上角的图，点它可放大。先找太阳、海岸和图案轮廓。短暂打乱已拼好的部分，有时能让另一行归位。</p><p>每滑一次记一步。撤销不加步，也不减去已走的步数。点「重试」可用相同开局重新挑战，点「换一局」可切换六种开局。</p><p>点击星星查看得星条件。进度保存在此浏览器。</p><p>岛屿拼豆 · 无限航线 v5.0</p></div><div class="actions"><button class="dialogbtn" id="showScores">星级纪录</button><button class="cta" id="resume">继续</button></div>');
 $('#resume').onclick=closeDialog;$('#showScores').onclick=showScores
}
function showScores(){
 show('移行拼图 · '+countGold()+' / 9 幅三星','<div class="explain"><p>三星需要不用提示，按最短步数完成。本关最短为 '+tide.par+' 步。两星需要不用提示，在 '+tide.par*2+' 步内完成。其余情况完成得一星。</p><p>看原图不扣星。分别集齐 3、6、9 幅三星，可在背包佩戴专属称号。</p></div><div id="flowRecords">'+[...route,6,7,8].map(i=>'<div>'+patterns[i].name+'<br><span class="starText">'+starLine(tides[i].best)+'</span></div>').join('')+'</div><div class="actions"><button class="dialogbtn" id="claimTitles">称号</button><button class="cta" id="goOn">继续拼图</button></div>');
 $('#claimTitles').onclick=()=>bag('titles');$('#goOn').onclick=closeDialog
}
$('#flowStars').onclick=showScores;
$('#rewind').onclick=()=>turnFlow(null,true);
function suggestFlow(){
 const plan=guideRoute(tide.n,tide.key);
 if(!plan){
  flowNote('距离超过 8 步，试着撤销或重试',true);return
 }
 tide.used=true;pointMove=plan[0];saveTide();refreshFlow();flowNote(describeMove(pointMove)+'，点金色方向键',true)
}
$('#nudge').onclick=()=>{
 if(tide.used)return suggestFlow();
 show('要看下一步吗？','<p>提示会指出一步最短走法，本局最多获得一星。看原图不扣星。若还需超过 8 步，系统会建议先撤销，不扣星。</p><div class="actions"><button class="dialogbtn" id="noHint">自己试试</button><button class="cta" id="yesHint">看提示</button></div>');
 $('#noHint').onclick=closeDialog;$('#yesHint').onclick=()=>{closeDialog();suggestFlow()}
};
function swipeDelta(e){
 const g=swipe,x=e.clientX-g.x,y=e.clientY-g.y;
 if(!g.axis&&Math.max(Math.abs(x),Math.abs(y))>6)g.axis=Math.abs(x)>Math.abs(y)?1:2;
 if(!g.axis)return;
 const vert=g.axis===2,v=(vert?y:x)/g.w;
 g.delta=clamp(v,-1,1);g.m=2*(vert?tide.n+g.col:g.row)+(v>0?1:0);
 drawFlow({key:tide.key,m:g.m,delta:g.delta})
}
fBoard.onpointerdown=e=>{
 if(atGoal(tide)||!e.isPrimary||e.button!==0||swipe)return;
 e.preventDefault();cancelAnimationFrame(moveFrame);drawFlow();
 const r=fBoard.getBoundingClientRect(),w=r.width/tide.n;
 const where=v=>clamp(Math.floor(v/w),0,tide.n-1);
 fBoard.setPointerCapture(e.pointerId);
 swipe={id:e.pointerId,x:e.clientX,y:e.clientY,w,col:where(e.clientX-r.left),row:where(e.clientY-r.top),delta:0}
};
fBoard.onpointermove=e=>{if(swipe?.id===e.pointerId)swipeDelta(e)};
fBoard.onlostpointercapture=fBoard.onpointercancel=fBoard.onpointerup=e=>{
 if(swipe?.id!==e.pointerId)return;
 if(e.type==='pointerup')swipeDelta(e);
 const g=swipe;swipe=null;
 if(e.type==='pointerup'&&Math.abs(g.delta)>=.2)return turnFlow(g.m,false,g.delta);
 drawFlow();if(e.type==='pointerup')flowNote('滑动图案，或点四周的方向键')
};
fBoard.oncontextmenu=e=>e.preventDefault();
window.addEventListener('blur',()=>{if(swipe){cancelFlow();drawFlow()}});
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains('show8')||!flowMode||dialog.open||swipe||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key.toLowerCase()==='z')turnFlow(null,true)
});

load(level);
if(migrate&&rank()>0)msg('已继承 '+rank()+' 张海岛作品，称号和奖励已补发到背包',4600);
document.getElementById('launch').remove();
window.addEventListener('hashchange',()=>{if(document.body.classList.contains('show8'))$('#return8').click();if(location.hash==='#blocks'){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}document.getElementById('v-blocks')?.click()}else if(location.hash==='#challenge'){try{history.replaceState(null,'',location.href.split('#')[0])}catch{}document.getElementById('v-challenge')?.click()}else if(['#flow','#blocks','#paint','#restore','#blank','#creative'].includes(location.hash))switchPlay(location.hash.slice(1))});

if(!persist||!blocksDisk||!sceneDisk||!tideDisk||!deskDisk)msg('无法存档，离开前请保存作品。',5800);



;(function(){

// collection
const { dyes8,close8,percept8,dist8,nearest8,hex8,asRgb8,photoLabels8,neighbors8,crop8,sample8 } = IB.colors;
const { partition11,regionNames,quadrants8 } = IB.mosaic;
// Hand-authored stitch charts. A dot leaves a peg open.
const launchChapters=[
 ['潮汐海湾','海湾印章','湾','#07867f','#dcf7eb','蟹钳、贝壳与水母'],
 ['蜜糖小铺','蜜糖印章','甜','#c95c43','#ffebdb','把夏日甜点带回家'],
 ['星光之旅','星光印章','星','#6058b5','#efeaff','从弯月到星河尽头']
];
const rawArt8=[
['浪花小蟹',12,'蟹钳 蟹壳 小脚',`
.R.R....R.R.
ROOR....ROOR
.RR......RR.
..r.R..R.r..
...RRRRRR...
..ROORRRRR..
.rRDRRRRDRr.
R.RRPrrPRR.R
.r.RRRRRR.r.
R.R.rrrr.R.R
..r......r..
`],
['珍珠贝',12,'贝纹 明珠 贝托',`
....PPPP....
..PPpWWpPP..
.PppPppPppP.
PpPpPppPpPpP
PpPppPPppPpP
.PpPvvvvPpP.
..PvAWWAvP..
..vAWWWWAv..
.PpvWWWAAppP
PppPvvvvPppP
.PpPPppPPpP.
..PPPPPPPP..
`],
['泡泡水母',15,'伞顶 笑脸 触须',`
.....vvvvv.....
...vvpppppvv...
..vppWWPPPPpv..
.vppWPPPPPPPPv.
.vpPPPPPPPPPPv.
vppPDPPPPPDPPPv
vPPPDPPDPPDPPPv
vPrrPPPDPPPrrPv
.vvPPvvvvvPPvv.
...vv..v..vv...
..p..v.v.v..p..
.p...v.v.v...p.
..p.v.v...v.p..
...p...v...p...
.......v.......
`],
['珊瑚海龟',15,'龟首 绿甲 尾鳍',`
......ggg......
.....gMMMg.....
....gMmMMMg....
..g.gDMMMDg.g..
.gMg.gMMMg.gMg.
gMmgGgggggGgmMg
gMMgGYGGGYGgMMg
.ggYgGGGGGgYgg.
..gGGgggggGGg..
..gYGgGYGgGYg..
...gGgGGGgGg...
..gMggYYYggMg..
.gMMg.ggg.gMMg.
.gMg...g...gMg.
..g.........g..
`],
['草莓冰棒',15,'冰顶 果肉 木棒',`
.....RRRRR.....
....RppPPPR....
...RpWWPPPRR...
...RpWPPPPPR...
...RpPPPPPRR...
...RPPPRPRPR...
...RPPRRRRPR...
...RPrRRrRPR...
...RRRRRRRRR...
...rRRRRRRRr...
....rrrrrrr....
......yny......
......yny......
......yny......
.......n.......
`],
['樱桃蛋糕',15,'樱桃 奶油 夹心',`
.......g.GG....
......g.gg.....
.....RRR.......
....RpRRr......
....RRRrr......
...WWrrWWW.....
..WppWWppWW....
.WWWWWWWWWWW...
WCCWWCCWWCCWW..
nWWnnWWnnWWnnn.
nYYYYYYYYYYYYn.
nRRRRRRRRRRRRn.
nWWWWWWWWWWWWn.
nYYYYYYYYYYYYn.
.nnnnnnnnnnnn..
`],
['薄荷甜筒',18,'薄荷 草莓 蛋筒',`
.......gggg.......
.....ggMMMMgg.....
....gMmWWMMMHg....
....gmMMMHMMMg....
...gMMHMMMMMMMg...
....gMMMMMMMMg....
.....PPPPPPPP.....
....PpWWPPPPPP....
...PpWPPPPHPPPP...
...PPPHPPPPPPPP...
..PPPPPPHPPPPPPP..
...nPPnPPPPnPPn...
....nnYnnYnYYn....
.....nYYnYYnn.....
......nnYYnn......
.......nnnn.......
........nn........
........nn........
`],
['柠檬苏打',18,'柠檬 冰饮 杯底',`
.............RRR..
............R.....
....YYYY...R......
...YyWyWY.R.......
..YWyyWyYR........
..YWWWYWWY........
.BBBBBBBBBBBBBBB..
..WmWmWmRmmmmWW...
..WmWWWRAAAWAAW...
..WAAARAAAAWAAW...
...WAAWWWWAAAW....
...WBAWAAWABBW....
...WBBAWWABBBW....
...WBWBBBWBBBW....
....WBBBWWWBW.....
....WBBBBBBBW.....
....WAAAAAAAW.....
.....BBBBBBB......
`],
['晚安月牙',15,'星光 月牙 流星',`
.....YYYY......
...YYyyY....W..
..YYyyY....WWW.
.YyyyY......W..
.YyyY..........
YyyyY....P.....
YyDyY...PPP....
YyDyY....P.....
YyPPyY.......Y.
.YyyyY......YY.
.YyyyyYY..YyY..
..YYyyyyyyyY...
...YYyyyyYY....
.....YYYY......
`],
['糖果行星',18,'星辉 星环 星球',`
....W.......Y.....
...WWW.....YYY....
....W..vvvv.Y.....
.....vvLLLLvv.....
....vLLLvvvvvv....
...vLLvvvvvVVVv.YY
...vLvvvVVVVVvYYyY
..vLvvVVVVVvYYyYY.
..vvVVVVVYYYyYYV..
..vVVVYYYyyYYVVv..
..VVYYYyyYYVVVvv..
.YYYyyYYYVVVvvv...
YyyyYYVVVVvvvvv...
YYY.vVVVvvvvvv....
.....vvvVVvvv.....
.......vvvv.......
...W........WW....
.............W....
`],
['星际火箭',18,'舱顶 舷窗 火焰',`
........RR........
.......RrrR.......
......RRRRRR......
......RrrrrR......
.....bWWWWWWb.....
.....bWAAAAWb.....
....bWABBBBAWb....
....bWABWBBAWb....
....bWABBBBAWb....
...RbWWAAAAWWbR...
..RRbWWWWWWWWbRR..
.RRrbWWWWWWWWbrRR.
.RRrbWWWWWWWWbrRR.
.RR..bbbbbbbb..RR.
.R...rRRRRRRr...R.
......OYYYYO......
.......OYYO.......
........OO........
`],
['云上热气球',21,'彩虹 气囊 吊篮',`
........RRRRR........
......RROYYOORR......
.....RROYYYYYORR.....
....RRROYYWYYORRR....
...RRROYYWWYYYORRR...
...RROOYYWYYYYOORR...
..rRROYYYYYYYYYORRr..
..rRROYYYYYYYYYORRr..
..rRROYYYYYYYYYORRr..
..rRROYYYYYYYYYORRr..
...RROOYYYYYYYOORR...
...RRROYYYYYYYORRR...
....RRROOYYYOORRR....
.....RRROOYOORRR.....
......RRRRRRRRR......
.......N.....N.......
...A....N...N....A...
..AWA...NNNNN...AWA..
.AWWWA..nYnYn..AWWWA.
AAAAAAA.nnnnn.AAAAAAA
.........NNN.........
`]
];
function fromChart8([name,n,parts,raw],i){
 const lines=raw.trim().split('\n').map(s=>s.replace(/ /g,''));
 if(lines.length>n||lines.some(row=>row.length>n))throw Error('Chart overflow '+name);
 const keys=[...new Set(lines.join('').replaceAll('.',''))];
 const map=Array(n*n).fill(-1);
 lines.forEach((row,y)=>[...row].forEach((ch,x)=>map[(y+Math.floor((n-lines.length)/2))*n+x+Math.floor((n-row.length)/2)]=keys.indexOf(ch)));
 return {id:'isle'+i,name,n,parts:parts.split(' '),pal:keys.map(k=>dyes8[k][1]),labels:keys.map(k=>dyes8[k][0]),map,chapter:Math.floor(i/4)}
}
const chart8=rawArt8.map(fromChart8);
// Seven 9x9 pocket designs for a short daily visit.
const stamps9=[
 ['晴天雏菊','花瓣 花心 新叶',['...WCW...','.WWWCWWW.','.WCCCCCW.','..CYYYC..','.WCCCCCW.','.WWWCWWW.','...WGW...','..GGGgg..','....g....']],
 ['奶油小鲸','水花 背鳍 浪尖',['...A.A...','....B....','..BBBB...','.BBBBBB.B','BBBDBBBBB','BPPBBBBB.','.WWWWBB..','..WWWW...','..A..AA..']],
 ['一颗草莓','绿叶 果肉 尖尖',['..G..G...','...GGG...','.ggGgGgg.','.RRRRRRR.','.RYRYRYR.','.rRRRRRr.','..rYRYr..','...rRr...','....r....']],
 ['橘子汽水','吸管 橘片 杯底',['.....rR..','....R....','.CCCCCCC.','.YOYWWOY.','..YOYWY..','..OOYYO..','..YOYOO..','...YOY...','...nnn...']],
 ['软糖小兔','长耳 鼻头 蝴蝶结',['..W...W..','.WPW.WPW.','.WPW.WPW.','.WWWWWWW.','WWDWWWDWW','WPWWPWWPW','.WWWWWWW.','..RRYRR..','..r...r..']],
 ['晚风帆船','船旗 白帆 船身',['....rR...','...Wn....','..WWnY...','.WWWnYY..','WWWWnYYY.','....n....','rRRRRRRRr','.nnnnnnn.','..BB.ABB.']],
 ['流星来信','星芒 信封 封口',['....Y....','..YYYYY..','...Y.Y...','CWWWWWWWC','WnWWWWWnW','WWnWRWnWW','WWWRRRWWW','WnWWRWWnW','CCCCCCCCC']]
].map(([name,parts,rows],i)=>{
 const a=fromChart8([name,9,parts,rows.join('\n')],i);
 delete a.chapter;a.id='post9-'+i;a.daily=true;return a
});
const dayKey9='island-beads.calendar.9';
const chinaDay9=(time=Date.now())=>new Date(time+8*3600*1000).toISOString().slice(0,10);
const postToday9=()=>stamps9[(Math.round(Date.parse(chinaDay9())/86400000)+4)%7];
const marked9=(()=>{try{return sync9.pack({'calendar.9':JSON.parse(vault9.getItem(dayKey9))}).data['calendar.9'].dates}catch{return []}})();
const marks9=()=>marked9.length,hasToday9=()=>marked9.includes(chinaDay9());
function claim9(t){
 if(!t.daily||t.id!==postToday9().id||hasToday9())return false;
 marked9.push(chinaDay9());if(marked9.length>730)marked9.shift();
 try{vault9.setItem(dayKey9,JSON.stringify({dates:marked9}))}catch{good8=false}
 badge9();return true
}
function playDaily9(){
 const t=postToday9(),r=rec8(t);
 if(hasToday9()&&r.medal){display8(t,true);return}
 if(r.medal&&stat8(t,r.bare).done&&stat8(t,r.trace).done){
   show('今天再拼一次','<p>这张小图的两种拼法都已完成。重拼会清空选中拼法的落豆记录，保留作品和已有印章。</p><div class="actions">'+action8('redTrace9','重拼跟图')+action8('redBare9','重拼白板','cta')+'</div>');
   at8('redTrace9',()=>resetAsk8(t,'trace'));at8('redBare9',()=>resetAsk8(t,'bare'));return
 }
 offer8(t)
}
function dailyCard9(container){
 const t=postToday9();
 const b=document.createElement('button');b.className='daily9';
 b.innerHTML='<canvas width="198" height="198" aria-hidden="true"></canvas><span><strong>今日一拼 · '+t.name+'</strong><small>'+counts8(t)+' 颗 · '+(hasToday9()?'已盖章，看看作品':'完成可得今日印章')+'</small></span><b>'+(hasToday9()?'回看':'去拼')+'</b>';
 front8(t,null,b.firstChild);b.onclick=playDaily9;container.prepend(b);
}


// Offline palette extraction. Alpha and background masking precede the palette search.
function portable8(t){
 return {format:'island-beads/1',name:t.name,n:t.n,pal:t.pal,map:t.map}
}
function readPhoto8(a){
 if(!a||a.format!=='island-beads/1'||![9,12,15,18,21,27,81].includes(a.n)||!Array.isArray(a.pal)||a.pal.length<1||a.pal.length>10||
   !a.pal.every(h=>typeof h==='string'&&/^#[0-9a-f]{6}$/i.test(h))||!Array.isArray(a.map)||a.map.length!==a.n*a.n||
   !a.map.every(v=>Number.isInteger(v)&&v>=-1&&v<a.pal.length)||!a.map.some(v=>v>=0))return null;
 const name=typeof a.name==='string'?[...a.name.replace(/[<>\x00-\x1f"'/\\&]/g,'').trim()].slice(0,10).join(''):'';
 return {n:a.n,name:name||'我的拼豆',pal:a.pal.slice(),map:a.map.slice(),parts:['上部','中部','下部'],labels:photoLabels8(a.pal)}
}

// The v0.7 game remains an independent home board. Island levels and photo work
// use stable keys and only record chart data, never the input photograph.
const bookKey='island-beads.paper.8';
const byId8=id=>document.getElementById(id);
const at8=(id,fn)=>byId8(id).onclick=fn;
const pair8=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
const str8=(el,txt)=>el.textContent=txt;
const action8=(id,txt,type='dialogbtn')=>'<button class="'+type+'" id="'+id+'">'+txt+'</button>';
const titles8=launchChapters.map(x=>x[0]);
const tabs8=['主题岛','照片','作品墙','原图册'];
const modes8={trace:'跟图填豆',bare:'白板起拼'};
const tone8=(id,num)=>byId8(id).style.setProperty('--cols8',String(num));
const cv8=n=>{const v=document.createElement('canvas');v.width=v.height=n;return v};
const oldHelp=byId8('help').onclick;
let openId='',method='trace',target=null,now8=null,chapter=0,active8=false;
let book8={},good8=true,custom8=[],map8=new Map(),lastPanel=0;
try{book8=JSON.parse(vault9.getItem(bookKey))||{}}catch{good8=false}
if(Array.isArray(book8.photos)){
 for(const row of book8.photos.slice(0,16)){
  const art=readPhoto8(row);
  if(!art||art.n===81||typeof row.id!=='string'||!/^pic[a-z0-9]{2,40}$/.test(row.id)||custom8.some(t=>t.id===row.id))continue;
  art.id=row.id;custom8.push(art)
 }
}
const all8=()=>[...chart8,...custom8,...stamps9];
const get8=id=>chart8.find(t=>t.id===id)||custom8.find(t=>t.id===id)||stamps9.find(t=>t.id===id);
const isPic=t=>t.chapter===undefined;
function rec8(t){
 if(t.voyage)return Voyage10.record(t);
 if(!map8.has(t.id)){
  const x=book8.save?.[t.id];
  const r={trace:sheetFrom8(t,x?.trace,'trace'),bare:sheetFrom8(t,x?.bare,'bare'),method:x?.method==='trace'&&x.trace?.order?.length?'trace':'bare',medal:Math.max(0,Math.min(3,Number(x?.medal)||0)),stamp:Number.isInteger(x?.stamp)?x.stamp:-1};
  map8.set(t.id,r)
 }
 return map8.get(t.id)
}
function persist8(){
 if(active8&&target?.voyage){Voyage10.persist(target);return}
 const save={};
 for(const t of all8()){
  const v=rec8(t);if(v.medal||v.bare.order.length||v.trace.order.length||v.trace.past.length||v.bare.past.length||openId===t.id||v.bare.assist)save[t.id]=v
 }
 try{
  vault9.setItem(bookKey,JSON.stringify({photos:custom8.map(t=>({...portable8(t),id:t.id})),save,current:active8?openId:null,chapter}));
  good8=true
 }catch{good8=false}
 const bar=byId8('cache8');
 if(bar)bar.hidden=good8
}
const achieved8=i=>chart8.slice(4*i,4*i+4).filter(t=>rec8(t).medal).length;
const complete8=t=>rec8(t).medal>0;
function progress8(){
 const total=byId8('total');
 total.dataset.wins=String(chart8.filter(complete8).length);
 total.dataset.extra=String(chart8.length);
 builtinCount8()
}
const medalText8=['未完成','跟图完成','白板完成','无辅助白板'];
function front8(t,s,cv,which=-1,filter=-1,gridLines=false){
 const c=cv.getContext('2d'),n=t.n,u=cv.width/n;
 c.clearRect(0,0,cv.width,cv.height);
 if(which>=0){c.fillStyle='#d2f6eb';c.fillRect(0,which*cv.width/3,cv.width,cv.width/3)}
 if(gridLines)lines8(c,0,0,n,u,n);
 const source=s?s.cells:t.map;
 for(let i=0;i<source.length;i++){
  const v=source[i],x=(i%n+.5)*u,y=(Math.floor(i/n)+.5)*u;
  if(v<0){if(gridLines)peg(c,x,y,u*.7);continue}
  c.globalAlpha=(which>=0&&which!==zone8(t,i)||filter>=0&&filter!==v)?.13:1;
  bead(c,x,y,u*1.056,t.pal[v])
 }
 c.globalAlpha=1
}
function lines8(c,ox,oy,len,u,n){
 c.save();c.strokeStyle='#83afbf94';c.lineWidth=u*.042;c.setLineDash([u*.2,u*.19]);
 for(const p of [n/3,n*2/3]){
  c.beginPath();c.moveTo((p-ox)*u,0);c.lineTo((p-ox)*u,len*u);
  c.moveTo(0,(p-oy)*u);c.lineTo(len*u,(p-oy)*u);c.stroke()
 }
 c.restore()
}
function back8(){
 finish8();clearTimeout(settle8);
 active8=false;openId='';now8=target=null;document.body.classList.remove('show8');byId8('workshop').hidden=true;
 clearTimeout(ending);if(dialog.open)closeDialog();persist8();draw();scrollTo(0,0)
}
function tab8(t){
 const a=rec8(t),n=counts8(t),s=a[a.method],st=stat8(t,s);
 return a.medal?medalText8[a.medal]:s.order.length?'已拼 '+st.ok+' / '+n:n+' 颗 · '+t.pal.length+' 色'
}
function card8(t,container,wall=false){
 const ch=isPic(t)?['','','','#077996','#e0f5f5']:launchChapters[t.chapter];
 const card=document.createElement('button'),r=rec8(t),picture=cv8(252);
 card.className='chart8';card.style.setProperty('--ink8',ch[3]);card.style.setProperty('--sand8',ch[4]);
 card.innerHTML='<span class="mini8"></span><strong></strong><small></small>';
 card.firstChild.append(picture);front8(t,null,picture);
 card.children[1].textContent=t.name;
 card.children[2].textContent=wall?(t.daily?'每日小图':isPic(t)?'照片拼豆':ch[0]):tab8(t);
 if(r.medal){const i=document.createElement('i');i.textContent=r.medal===3?'★':'✓';card.firstChild.append(i)}
 card.onclick=()=>wall?display8(t,true):offer8(t);
 container.append(card)
}
function hub8(tab=0){
 if(active8)finish8();
 lastPanel=tab;
 show('岛屿图册','<div class="hub8"><div class="switch bookTabs8">'+tabs8.map((w,i)=>'<button data-tab8="'+i+'" aria-pressed="'+(i===tab)+'">'+w+'</button>').join('')+'</div><div id="room8"></div></div>');
 const room=byId8('room8');
 body.querySelectorAll('[data-tab8]').forEach(b=>b.onclick=()=>{
  const j=+b.dataset.tab8;
  if(j===3){if(active8)back8();openGallery();return}hub8(j)
 });
 if(tab===0){
  const ch=launchChapters[chapter];
  room.innerHTML='<div class="islands8"></div><div class="quest8"><span></span><b></b></div><div class="chartlist8"></div><p class="foot8">每座岛 4 幅，集齐可解锁专属明信片印章。</p>';
  dailyCard9(room);const islands=room.querySelector('.islands8');
  launchChapters.forEach((a,j)=>{
   const b=document.createElement('button');b.style.setProperty('--ink8',a[3]);b.style.setProperty('--sand8',a[4]);
   b.innerHTML='<canvas width="140" height="140"></canvas>'+a[0];front8(chart8[j*4],null,b.firstChild);
   pair8(b,j===chapter);b.onclick=()=>{chapter=j;hub8(0)};islands.append(b)
  });
  const got=achieved8(chapter);
  room.querySelector('.quest8 span').textContent=got===4?ch[1]+' · 已解锁':ch[1]+' · 收集进度';
  room.querySelector('.quest8 b').textContent=got+' / 4';
  for(const t of chart8.filter(t=>t.chapter===chapter))card8(t,room.querySelector('.chartlist8'))
 }else if(tab===1){
  room.innerHTML='<div class="picentry8">'+action8('newPic8','＋ 照片转图纸','cta')+action8('import8','导入图纸')+'</div><div id="importStatus8" role="status"></div><input type="file" accept=".json,application/json" id="json8" hidden><div class="chartlist8"></div>';
  at8('newPic8',newPhoto8);at8('import8',()=>byId8('json8').click());
  const file=byId8('json8'),status=byId8('importStatus8');
  file.onchange=async()=>{
   const f=file.files?.[0];file.value='';if(!f)return;
   let t=null;
   try{if(f.size<=131072)t=readPhoto8(JSON.parse(await f.text()))}catch{}
   if(!dialog.open||!status.isConnected)return;
   if(!t){status.textContent='请选由岛屿拼豆导出的 JSON 图纸。';return}
   accept8(t);
  };
  if(!Voyage10.photos14.count())room.insertAdjacentHTML('beforeend','<p class="empty8">把宠物、旅行照或手绘变成自己的图纸。<br>可以先用示例试试效果。</p>'+action8('samplePhoto8','先试示例','textbtn'));
  if(!Voyage10.photos14.count())at8('samplePhoto8',()=>cropDialog8(example8()));
  Voyage10.photos14.cards(room);
  for(const t of custom8)card8(t,room.querySelector('.chartlist8'));
  room.insertAdjacentHTML('beforeend','<p class="foot8">'+(good8?'本机图纸 '+Voyage10.photos14.count()+' / 16 · 只保留配色和格子':'当前无法存档，请导出图纸留存')+'</p>')
 }else{
  const gallery=all8().filter(complete8),total14=gallery.length+Voyage10.photos14.countWall();
  room.innerHTML='<div class="stampTray8"></div><p class="foot8">主题、每日和照片成品 '+total14+' 幅 · 原有作品请在「原图册」查看</p><div class="chartlist8"></div>';
  launchChapters.forEach((a,i)=>{
   const mark=document.createElement('div');mark.innerHTML='<b>'+a[2]+'</b><small>'+a[1]+' · '+achieved8(i)+'/4</small>';
   mark.style.color=achieved8(i)===4?a[3]:'#8c8375';room.querySelector('.stampTray8').append(mark)
  });
  Voyage10.photos14.cards(room,true);
  gallery.forEach(t=>card8(t,room.querySelector('.chartlist8'),true));
  if(!total14){room.insertAdjacentHTML('beforeend','<p class="empty8">从一只小蟹开始，给作品墙添上第一幅。</p>'+action8('crab8','去拼小蟹','cta'));at8('crab8',()=>offer8(chart8[0]))}
 }
}
function linkRecipe8(t,link){
 const blob=new Blob([JSON.stringify(portable8(t))],{type:'application/json'}),url=URL.createObjectURL(blob);
 link.download=t.name+'-岛屿图纸.json';link.href=url;
 const watch=new MutationObserver(release);
 function release(){
  if(link.isConnected&&dialog.open)return;
  watch.disconnect();dialog.removeEventListener('close',release);setTimeout(()=>URL.revokeObjectURL(url),12000)
 }
 watch.observe(body,{childList:true});dialog.addEventListener('close',release)
}
function offer8(t){
 if(!isPic(t))chapter=t.chapter;
 const r=rec8(t);
 show('选择拼法','<section class="offer8"><canvas class="artPreview8" width="648" height="648"></canvas><h2 id="title8"></h2><p id="desc8"></p><div class="playPair8"></div><div class="footBtns8">'+action8('list8','选别的图','textbtn')+'<a id="paper8" class="textbtn" download>导出图纸</a>'+(r.medal?action8('done8','看成品','textbtn'):'')+(!t.daily&&isPic(t)?action8('drop8','移除','textbtn'):'')+'</div><small class="shared8">导出 JSON 图纸可在「照片」里导入，不含进度。</small></section>');
 byId8('title8').textContent=t.name;
 byId8('desc8').textContent=(t.daily?'每日小图':isPic(t)?'我的图纸':titles8[t.chapter])+' · '+t.n+' × '+t.n+' · '+counts8(t)+' 颗 · '+t.pal.length+' 色';
 front8(t,null,body.querySelector('canvas'));
 for(const m of ['bare','trace']){
  const b=document.createElement('button'),s=r[m],a=stat8(t,s);
  b.innerHTML='<strong>'+modes8[m]+'</strong><span>'+(m==='trace'?'选对位置与颜色才会落豆':'从空板开始，不用辅助可得金星')+'</span><b>'+(a.done?(t.daily&&!hasToday9()&&postToday9().id===t.id?'重新拼':'已完成'):s.order.length?'继续 '+a.ok+'/'+counts8(t):'开始 ›')+'</b>';
  b.onclick=()=>t.daily&&a.done&&!hasToday9()&&postToday9().id===t.id?resetAsk8(t,m):start8(t,m);
  body.querySelector('.playPair8').append(b)
 }
 at8('list8',()=>hub8(!t.daily&&isPic(t)?1:0));
 if(r.medal)at8('done8',()=>display8(t,true));
 linkRecipe8(t,byId8('paper8'));
 if(!t.daily&&isPic(t)){
  const pair=body.querySelector('.playPair8');
  pair.insertAdjacentHTML('afterend',action8('remake14','重选原图，制作 81×81 分区拼图','textbtn')+pickFile8());
  bindSource8('remake14',()=>81)
 }
 if(!t.daily&&isPic(t))at8('drop8',()=>{
  show('移除这张图纸？','<p id="dropName8"></p><p>两种拼法的进度和作品墙中的成品也会移除。已下载的文件不受影响。</p><div class="actions">'+action8('no8','保留')+action8('yes8','确认移除','cta')+'</div>');
  byId8('dropName8').textContent=t.name;
  at8('no8',()=>offer8(t));
  at8('yes8',()=>{
   if(active8&&t.id===openId)back8();
   custom8=custom8.filter(x=>x!==t);map8.delete(t.id);
   persist8();hub8(1)
  })
 })
}
function accept8(t){
 if(t.n===81){Voyage10.photos14.accept(t);return}
 const other=custom8.find(v=>v.n===t.n&&v.pal.join()===t.pal.join()&&v.map.join()===t.map.join());
 if(other){offer8(other);return}
 if(Voyage10.photos14.count()>=16){
  show('照片图册已满','<p>本机可保留 16 张图纸。先导出需要的图纸，再选择一张移除。</p>'+action8('arrange8','管理图纸','cta'));at8('arrange8',()=>hub8(1));return
 }
 const q=readPhoto8(portable8(t));if(!q)return;
 q.id='pic'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 custom8.unshift(q);persist8();offer8(q);
 if(!good8)byId8('desc8').textContent+=' · 无法存档，请导出图纸'
}

function example8(){
 // An original illustrated, high-contrast subject for trying the converter without an upload.
 const cv=cv8(720),c=cv.getContext('2d');
 c.fillStyle='#70d8ce';c.fillRect(0,0,720,720);
 function shape(color,path){c.fillStyle=color;c.fill(new Path2D(path))}
 function disk(x,y,r,col){circle(c,x,y,r,col)}
 shape('#a34c2a','M101 403 Q26 71 80 44 Q133 26 298 175 L422 175 Q587 26 640 44 Q694 71 619 403Z');
 shape('#ffbab2','M122 282 L114 97 259 199 M598 282 L606 97 461 199');
 shape('#e68638','M170 594 Q360 540 550 594 L605 720H115Z');
 shape('#ff6155','M151 561 Q346 668 574 561 L504 720H182Z');
 shape('#ffb243','M58 422 Q94 291 164 209 Q237 123 360 131 Q483 123 556 209 Q626 291 662 422 L695 434 662 470 Q614 631 360 643 Q106 631 58 470 L25 434Z');
 shape('#fff2ca','M49 421 Q149 427 245 487 Q349 305 475 487 Q563 427 671 421 L707 442 639 478 Q593 628 360 643 Q127 628 81 478 L13 442Z');
 for(const x of [218,502]){disk(x,357,37,'#342541');disk(x-10,346,9,'#fffdec');disk(x,256,26,'#fff1c7')}
 for(const x of [137,583])disk(x,430,35,'#ec7963');
 shape('#352541','M298 439 Q360 407 422 439 Q417 501 360 505 Q303 501 298 439');
 shape('#4e3440','M253 503 Q315 538 350 476 H370 Q405 538 467 503 Q442 586 360 537 Q278 586 253 503');
 disk(360,676,38,'#ffdf5b');
 return cv
}
function pickFile8(){
 return '<input id="source8" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden><p id="failed8" role="status"></p>'
}


// photo
function bindSource8(btn,size=()=>21){
 const f=byId8('source8'),err=byId8('failed8');
 at8(btn,()=>f.click());
 f.onchange=async()=>{
  const file=f.files?.[0];f.value='';
  if(!file)return;
  if(file.size>25*1024*1024){err.textContent='图片超过 25 MB，请换用尺寸小一些的照片。';return}
  if(/svg/i.test(file.type)||/\.svgz?$/i.test(file.name)){err.textContent='请使用相册中的照片或 PNG 图片。';return}
  const src=URL.createObjectURL(file);
  err.textContent='正在本机读取照片…';
  byId8(btn).disabled=true;
  try{
   const image=new Image();
   await new Promise((ok,fail)=>{image.onload=ok;image.onerror=fail;image.src=src});
   if(!f.isConnected||!dialog.open)return;
   const w=image.naturalWidth,h=image.naturalHeight;
   if(!w||!h||w*h>80000000)throw Error('Unsupported image');
   const z=Math.min(1,2048/Math.max(w,h)),cv=cv8(Math.max(1,Math.round(w*z)));
   cv.height=Math.max(1,Math.round(h*z));
   const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,cv.width,cv.height);
   cropDialog8(cv,size())
  }catch{
   if(f.isConnected){err.textContent='此照片无法读取。请换 JPG、PNG 或 WebP，或使用照片截图。';byId8(btn).disabled=false}
  }finally{URL.revokeObjectURL(src)}
 }
}
function newPhoto8(){
 show('照片拼豆','<section class="photo8"><button id="demo8" aria-label="试用小狗示例"><canvas width="300" height="300"></canvas><b>➜</b><canvas width="340" height="340"></canvas></button><h2>把喜欢的照片，一颗颗拼出来</h2><p>拖动照片取景，选择整张拼或分区拼。<br>81×81 分为九区，每区 27×27。</p>'+action8('pick8','从相册选照片','cta')+pickFile8()+'<div class="footBtns8">'+action8('try8','试用小狗示例','textbtn')+action8('photos8','我的图纸','textbtn')+'</div><small>只在本机转换，不上传原图。图纸保留简化图案。</small></section>');
 const art=example8(),arr=body.querySelectorAll('canvas');
 arr[0].getContext('2d').drawImage(art,0,0,300,300);
 const paper=cv8(105),c=paper.getContext('2d');c.drawImage(art,0,0,105,105);
 front8(sample8(c.getImageData(0,0,105,105).data,21,8,true,true),null,arr[1]);
 bindSource8('pick8');at8('demo8',()=>cropDialog8(art));at8('try8',()=>cropDialog8(art));at8('photos8',()=>hub8(1))
}
function cropDialog8(original,size=21){
 let n=size,k=n===81?10:8,manualColors=false,mask=false,boost=true,x=.5,y=.5,z=1,photo=original,out=null,ticket=0,idle=0,drag=null;
 const menu=(vals,sel,type)=>'<div class="chips8">'+vals.map(a=>'<button data-'+type+'="'+a+'" aria-pressed="'+(a===sel)+'">'+a+(type==='size8'?'×'+a:' 色')+'</button>').join('')+'</div>';
 show('制作图纸','<section class="crop8"><div class="compare8"><div><canvas id="raw8" width="480" height="480" aria-label="拖动照片调整位置"></canvas>拖动取景</div><div><canvas id="proof8" width="648" height="648" aria-label="拼豆预览"></canvas><span id="number8"></span></div></div><div class="slide8">'+action8('rotate8','↻ 旋转','textbtn')+'<input type="range" id="range8" aria-label="取景放大" min="100" max="400" step="2" value="100">'+action8('reset8','复位','textbtn')+'</div><div class="pref8"><b>尺寸</b>'+menu([15,21,27,81],n,'size8')+'</div><div class="pref8"><b>色数</b>'+menu([4,6,8,10],k,'max8')+'</div><div class="opts8"><button id="trim8" aria-pressed="false">去底色</button><button id="boost8" aria-pressed="true">增强对比</button>'+action8('change8','换照片','textbtn')+'</div><div class="dots8" id="previewColors8"></div><label class="label8">图纸名<input type="text" autocomplete="off" maxlength="10" id="sourceName8" placeholder="我的拼豆"></label>'+pickFile8()+'<p class="cropNote8" id="cropNote8">尺寸越大细节越多。去底色适合边缘背景单一的照片。</p><div class="actions">'+action8('revise8','修图纸')+action8('build8','收进图册，选拼法','cta')+'</div></section>');
 const raw=byId8('raw8'),proof=byId8('proof8'),slide=byId8('range8'),sample=cv8(5*n);
 const sc=sample.getContext('2d',{willReadFrequently:true});
 function redraw(quick=false){
  cancelAnimationFrame(ticket);ticket=0;clearTimeout(idle);idle=0;
  if(!raw.isConnected)return;
  const [l,t,w]=crop8(photo.width,photo.height,z,x,y),r=raw.getContext('2d');
  r.clearRect(0,0,480,480);r.drawImage(photo,l,t,w,w,0,0,480,480);
  r.strokeStyle='#ffffffae';r.lineWidth=1.8;r.beginPath();
  for(const j of [160,320]){r.moveTo(j,0);r.lineTo(j,480);r.moveTo(0,j);r.lineTo(480,j)}r.stroke();
  if(quick&&n===81){
   str8(byId8('number8'),'正在取色…');
   idle=setTimeout(()=>redraw(),130);return
  }
  const u=5*n;sample.width=sample.height=u;
  sc.imageSmoothingQuality='high';sc.drawImage(photo,l,t,w,w,0,0,u,u);
  out=sample8(sc.getImageData(0,0,u,u).data,n,k,mask,boost);
  const count=out?counts8(out):0;
  const ctx=proof.getContext('2d');ctx.clearRect(0,0,proof.width,proof.height);
  if(out)front8(out,null,proof);
  const big=n===81;
  if(big&&out){
   ctx.save();ctx.beginPath();
   for(const u of [216,432]){ctx.moveTo(u,0);ctx.lineTo(u,648);ctx.moveTo(0,u);ctx.lineTo(648,u)}
   ctx.strokeStyle='#103654bb';ctx.lineWidth=9;ctx.stroke();
   ctx.strokeStyle='#ffffffe8';ctx.lineWidth=5;ctx.stroke();ctx.restore()
  }
  raw.closest('.crop8').classList.toggle('large14',big);
  str8(byId8('build8'),big?'收进图册，选分区':'收进图册，选拼法');
  str8(byId8('number8'),out?count.toLocaleString('en-US')+' 颗 · '+out.pal.length+' 色':'没有可用图案');
  byId8('previewColors8').innerHTML=(out?.pal||[]).map(h=>'<i style="background:'+h+'"></i>').join('');
  byId8('revise8').disabled=byId8('build8').disabled=!count;
  byId8('cropNote8').textContent=!out?(mask?'去底色后没有保留图案，试试关闭它。':'画面全透明，请换张图片。'):out.pal.length===1?'只提取到一种颜色，可放大主体或换照片。':mask?'只清除接触边缘的相近底色。误删时可关掉或点修图纸。':big?'全图统一取色 · 9 个分区，每区 27×27。':'选择 81×81 可分九区拼。背景单一时可试「去底色」。'
 }
 function request(){if(!ticket)ticket=requestAnimationFrame(()=>redraw(true))}
 raw.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const [l,t,w]=crop8(photo.width,photo.height,z,x,y);
  drag={x:l+w/2,y:t+w/2,s:w/raw.getBoundingClientRect().width,a:e.clientX,b:e.clientY};
  raw.setPointerCapture(e.pointerId);e.preventDefault()
 };
 raw.onpointermove=e=>{if(!drag||!e.isPrimary)return;
  x=(drag.x+(drag.a-e.clientX)*drag.s)/photo.width;
  y=(drag.y+(drag.b-e.clientY)*drag.s)/photo.height;
  const [l,t,w]=crop8(photo.width,photo.height,z,x,y);
  x=(l+w/2)/photo.width;y=(t+w/2)/photo.height;request()
 };
 raw.onlostpointercapture=raw.onpointerup=raw.onpointercancel=e=>{if(e.isPrimary&&drag){drag=null;if(ticket||idle)redraw()}};
 slide.onchange=()=>{if(ticket||idle)redraw()};
 slide.oninput=()=>{z=+slide.value/100;request()};
 at8('reset8',()=>{photo=original;x=y=.5;z=1;slide.value=100;redraw()});
 at8('rotate8',()=>{const a=cv8(photo.height);a.height=photo.width;const ctx=a.getContext('2d');ctx.translate(a.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(photo,0,0);photo=a;[x,y]=[1-y,x];redraw()});
 at8('trim8',e=>{mask=!mask;pair8(e.currentTarget,mask);redraw()});
 at8('boost8',e=>{boost=!boost;pair8(e.currentTarget,boost);redraw()});
 for(const tag of ['size8','max8'])for(const b of body.querySelectorAll('[data-'+tag+']'))b.onclick=()=>{
  if(tag==='size8'){
   n=+b.dataset[tag];
   if(!manualColors){
    k=n===81?10:8;
    for(const chip of body.querySelectorAll('[data-max8]'))pair8(chip,+chip.dataset.max8===k)
   }
  }else{k=+b.dataset[tag];manualColors=true}
  for(const a of b.parentElement.children)pair8(a,a===b);redraw()
 };
 function take(){
  if(ticket||idle)redraw();if(!out)return null;
  out.name=byId8('sourceName8').value.trim()||('我的拼豆 '+(Voyage10.photos14.count()+1));return readPhoto8(portable8(out))
 }
 at8('build8',()=>{const t=take();if(t)accept8(t)});
 at8('revise8',()=>{
  const t=take();if(!t)return;
  const area=raw.closest('section');
  refine8(t,()=>{show('制作图纸','');body.append(area);redraw()})
 });
 bindSource8('change8',()=>n);redraw()
}
function refine8(t,back){
 const n=t.n,large=n===81;let side=large?27:n,zoom=-1,picking=false,zoomBtn,ink=0,id=null,last=-1,hist=[],line=[],region=0;
 show('微调图纸','<section class="repair8"><canvas width="864" height="864" id="touch8" aria-label="手动修改图纸"></canvas><div class="chips8" id="brush8"></div><div class="opts8">'+action8('rub8','橡皮')+action8('undoEdit8','撤销')+'<span id="editN8"></span></div><p>选色后涂改，橡皮能去掉不需要的背景。</p><div class="actions">'+action8('backCrop8','放弃微调')+action8('useFix8','收进图册','cta')+'</div></section>');
 const cv=byId8('touch8'),c=cv.getContext('2d'),brush=byId8('brush8');
 const globalAt=i=>large?(Math.floor(region/3)*27+(zoom<0?0:Math.floor(zoom/3)*9)+Math.floor(i/side))*81+region%3*27+(zoom<0?0:zoom%3*9)+i%side:i;
 const wide=()=>{picking=false;zoom=-1;side=27};
 const regionOf=i=>Math.floor(i/(81*27))*3+Math.floor(i%81/27);
 let picker,pad,prev,next,select;
 if(large){
  region=regionOf(t.map.findIndex(v=>v>=0));
  const bar=document.createElement('div');bar.className='editBar14';
  const go=d=>{if(id===null){wide();region=(region+d+9)%9;paint()}};
  prev=button8('‹',()=>go(-1));next=button8('›',()=>go(1));
  prev.setAttribute('aria-label','上一区');next.setAttribute('aria-label','下一区');
  select=button8('',()=>{if(id!==null)return;wide();picker.hidden=!picker.hidden;paint()});select.id='editMap14';
  zoomBtn=button8('放大',()=>{if(id!==null)return;if(zoom>=0||picking)wide();else picking=true;paint()});
  zoomBtn.id='fixZoom20';bar.append(prev,select,next,zoomBtn);cv.before(bar);
  picker=document.createElement('div');picker.className='mParts';picker.id='editRegions14';picker.hidden=true;
  picker.style.setProperty('--parts',3);pad=cv8(810);picker.append(pad);
  const grid=document.createElement('div');grid.className='mButtons';
  for(let i=0;i<9;i++){
   const b=button8('',()=>{wide();region=i;picker.hidden=true;paint()});
   const mark=document.createElement('span');mark.textContent=i+1;b.append(mark);b.dataset.editRegion=i;
   b.setAttribute('aria-label','编辑第 '+(i+1)+' 区');grid.append(b)
  }
  picker.append(grid);cv.before(picker);
  body.querySelector('.repair8 p').textContent='点分区号跳到其他区域，修改会一起保留。'
 }
 t.pal.forEach((h,i)=>{
  const b=document.createElement('button');b.style.background=h;b.title=t.labels[i];b.setAttribute('aria-label',t.labels[i]);b.onclick=()=>{ink=i;paint()};brush.append(b)
 });
 function paint(){
  if(large){
   zoomBtn.disabled=!picker.hidden;zoomBtn.textContent=picking?'取消':zoom>=0?'缩小':'放大';
   body.querySelector('.repair8 p').textContent=picking?'点九宫格中要放大的位置，此次点击不会修改图纸。':zoom>=0?'正在微调第 '+(region+1)+' 区 · 9×9 局部':'点「放大」精修 9×9，点分区号切换分区。';
   const map=Array.from({length:side*side},(_,i)=>t.map[globalAt(i)]);
   cv.hidden=!picker.hidden;prev.disabled=next.disabled=!picker.hidden;
   select.textContent=picker.hidden?'第 '+(region+1)+' / 9 区 · 选区':'返回第 '+(region+1)+' 区';
   if(picker.hidden){front8({map,pal:t.pal,n:side},null,cv,-1,-1,true);
     if(picking){c.fillStyle='#15526a';for(const p of [288,576]){c.fillRect(p-3,0,6,864);c.fillRect(0,p-3,864,6)}}}
   else{
    front8(t,null,pad);
    [...picker.querySelectorAll('button')].forEach((b,i)=>b.classList.toggle('current',i===region))
   }
  }else front8(t,null,cv,-1,-1,true);
  [...brush.children].forEach((b,i)=>pair8(b,i===ink));pair8(byId8('rub8'),ink<0);
  str8(byId8('editN8'),counts8(t)+' 颗');
  byId8('useFix8').disabled=!counts8(t);byId8('undoEdit8').disabled=!hist.length
 }
 function point(e){
  if(id!==e.pointerId)return;
  const b=cv.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*side),y=Math.floor((e.clientY-b.top)/b.height*side);
  if(x<0||y<0||x>=side||y>=side)return;
  const pos=globalAt(y*side+x);
  if(last===pos||t.map[pos]===ink)return;
  last=pos;line.push([pos,t.map[pos]]);t.map[pos]=ink;paint()
 }
 cv.onpointerdown=e=>{if(id!==null||!e.isPrimary)return;
  if(picking){const b=cv.getBoundingClientRect();zoom=Math.min(2,Math.floor((e.clientX-b.left)*3/b.width))+3*Math.min(2,Math.floor((e.clientY-b.top)*3/b.height));picking=false;side=9;paint();return}
  id=e.pointerId;line=[];cv.setPointerCapture(id);point(e)};
 cv.onpointermove=point;cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{
  if(e.pointerId!==id)return;
  if(line.length)hist.push(line);if(hist.length>120)hist.shift();id=null;last=-1;paint()
 };
 at8('rub8',()=>{ink=ink<0?0:-1;paint()});
 at8('undoEdit8',()=>{
  if(id!==null||!hist.length)return;
  const moves=hist.pop();if(large){wide();region=regionOf(moves[0][0]);picker.hidden=true}
  for(const [i,val] of moves.reverse())t.map[i]=val;paint()
 });
 at8('backCrop8',back);
 at8('useFix8',()=>{
  const use=t.pal.map((_,i)=>i).filter(i=>t.map.includes(i));
  t.map=t.map.map(v=>use.indexOf(v));t.pal=use.map(i=>t.pal[i]);accept8(t)
 });
 paint()
}



// table
const board8=byId8('board8'),surface8=board8.getContext('2d');
const button8=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b};
let lens8=-1,under8=false,erase8=false,lit8=false,focus8=-1,settle8=0,pen8=null,errors8=new Set(),gold8=-1,win8=false,remaining8=[],flash8=0;
const bare8=()=>method==='bare';
// The resume cue belongs to this visit, never to a save file or an award.
let resumeCue8=false,awaySince8=null;
function canResume8(){
 return active8&&method==='trace'&&!target.mosaic&&now8.order.length>0
}
function showResume8(){
 const tip=byId8('tip8'),i=now8.ink,n=remaining8[i];
 if(!resumeCue8||!canResume8()||win8||!n||under8)return false;
 const btn=button8('',reference8);
 btn.type='button';btn.className='pickResume8';
 const swatch=document.createElement('span');swatch.setAttribute('aria-hidden','true');
 swatch.style.backgroundColor=target.pal[i];
 const pick=document.createElement('b');pick.textContent='图纸取色';
 const label=target.labels[i]+'还剩 '+n+' 颗';
 btn.setAttribute('aria-label',label+'，打开图纸，点豆换色');
 btn.append(swatch,document.createTextNode(label),pick);
 tip.classList.remove('alert8');tip.replaceChildren(btn);
 return true
}
function returnToDraft8(){
 const since=awaySince8;awaySince8=null;
 if(since===null||Date.now()-since<30000||!canResume8()||win8||pen8||under8||dialog.open)return;
 resumeCue8=true;showResume8()
}
function view8(){
 const n=target.n;
 if(lens8<0)return [0,0,n];
 if(target.mosaic)return [lens8%3*9,Math.floor(lens8/3)*9,9];
 const len=Math.ceil(n*.59),a=n-len;return [lens8%2*a,Math.floor(lens8/2)*a,len]
}
function see8(i){
 if(lens8<0||i<0)return;
 const n=target.n,x=i%n,y=Math.floor(i/n),[l,t,len]=view8();
 if(x<l||x>=l+len||y<t||y>=t+len)lens8=target.mosaic?Math.floor(x/9)+3*Math.floor(y/9):(x<n/2?0:1)+(y<n/2?0:2)
}
function color8(i){
 if(!active8||pen8||win8||!target.pal[i]||!bare8()&&!remaining8[i])return;
 if(i!==now8.ink){lit8=false;resumeCue8=false}
 now8.ink=i;erase8=false;gold8=-1;refresh8();persist8();ring(i%5)
}
function start8(t,m){
 if(active8)finish8();
 if(t.mosaic)m='bare';
 Voyage10?.onBoard(t);
 if(gesture)endStroke();
 clearTimeout(ending);clearTimeout(winTimer);clearTimeout(sceneTimer);clearTimeout(settle8);
 if(dialog.open)closeDialog();
 if(!isPic(t))chapter=t.chapter;
 active8=true;openId=t.id;target=t;method=m;precision5.open(t);lastPanel=isPic(t)?1:0;
 const rec=rec8(t);rec.method=m;now8=rec[m];
 resumeCue8=canResume8();awaySince8=null;
 document.body.classList.add('show8');byId8('workshop').hidden=false;
 if(location.hash)try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 focus8=gold8=lens8=-1;under8=erase8=lit8=false;errors8.clear();if(t.mosaic&&Number.isInteger(now8.lens20)&&now8.lens20>=0&&now8.lens20<=8)lens8=now8.lens20;if(t.voyage)Voyage10.journal20.enter(t,now8);
 const ink=byId8('ink8'),bands=byId8('bands8'),area=byId8('area8');
 ink.replaceChildren();bands.replaceChildren();area.replaceChildren();
 str8(byId8('name8'),target.name);byId8('name8').title=target.name;
 tone8('ink8',target.pal.length>7?Math.ceil(target.pal.length/2):target.pal.length);
 byId8('workshop').classList.toggle('double8',target.pal.length>7);
 byId8('workshop').classList.toggle('bare8',bare8());
 if(t.mosaic){
  const hd=byId8('mHeader');hd.replaceChildren(document.createTextNode(t.masterName));
  const tag=document.createElement('small');tag.textContent=t.simple?'27 × 27 · 白板起拼':'第 '+(t.segment+1)+' / '+t.segmentCount+' 区 · 白板起拼';hd.append(tag)
 }
 target.pal.forEach((h,i)=>{
  const b=button8('',()=>color8(i)),cv=cv8(132),span=document.createElement('span');
  bead(cv.getContext('2d'),66,66,132,h);
  span.textContent=target.labels[i];b.className='tint';b.append(cv,span);ink.append(b)
 });
 target.parts.forEach((text,i)=>bands.append(button8(text,()=>{
  if(pen8||win8)return;
  now8.zone=i;lens8=focus8=gold8=-1;errors8.clear();refresh8(text+' · '+['上部','中部','下部'][i]+'，点提示看孔位');persist8()
 })));
 quadrants8.forEach((label,j)=>area.append(button8(label,()=>{if(!pen8){lens8=j;focus8=-1;refresh8()}})));
 document.querySelectorAll('[data-play8]').forEach(b=>pair8(b,b.dataset.play8===m));
 refresh8();persist8();window.scrollTo(0,0)
}
function boardPaint8(){
 if(!active8)return;
 const t=target,s=now8,n=t.n,[ox,oy,len]=view8(),c=surface8,u=board8.width/len,blank=bare8();
 c.clearRect(0,0,board8.width,board8.height);lines8(c,ox,oy,len,u,n);
 for(let y=0;y<len;y++)for(let x=0;x<len;x++){
  const i=(oy+y)*n+ox+x,aim=t.map[i],v=s.cells[i],xx=(x+.5)*u,yy=(y+.5)*u;
  const ringAt=(r,h,w)=>circle(c,xx,yy,u*r,h,u*w);
  if(v>=0)bead(c,xx,yy,u*1.063,t.pal[v]);
  else if(under8&&aim>=0)emptySocket(c,xx,yy,u,false);
  else peg(c,xx,yy,u);
  if(errors8.has(i)){
   ringAt(.4,'#fff',.15);ringAt(.4,'#e03134',.085);
   c.beginPath();c.strokeStyle='#fff';c.lineWidth=u*.092;
   for(const q of [1,-1]){c.moveTo(xx-.2*u,yy+q*.2*u);c.lineTo(xx+.2*u,yy-q*.2*u)}
   c.stroke()
  }
  if(gold8===i){ringAt(.4,'#f59114',.1);sparkle(c,xx,yy,.25*u,'#f7991a')}
  if(focus8===i)ringAt(.45,blank?'#12438d':'#202020',.07)
 }
}
function caption8(text,danger=false){
 const tip=byId8('tip8');tip.textContent=text;
 tip.classList.toggle('alert8',danger)
}
function refresh8(note=''){
 if(!active8)return;
 const t=target,s=now8,a=stat8(t,s),total=counts8(t),blank=bare8();win8=a.done;remaining8=a.left;
 if(!blank&&!win8&&!a.left[s.ink])s.ink=a.left.findIndex(q=>q>0);
 if(win8)lens8=-1;
 const title=blank&&!t.mosaic&&!s.assist?'★ ':'';
 byId8('count8').title=blank?(s.assist?'本局已用辅助':'未用提示或检查，完成可得金星'):'已填豆';
 str8(byId8('count8'),title+a.ok+' / '+total);
 const track=byId8('track8');track.firstChild.style.width=a.ok/total*100+'%';track.setAttribute('aria-valuenow',a.ok);track.setAttribute('aria-valuemax',total);
 byId8('place5').hidden=win8;byId8('bands8').hidden=!blank||win8||!!t.mosaic||!under8;byId8('area8').hidden=lens8<0||!!t.mosaic;
 byId8('workshop').classList.toggle('withLens8',lens8>=0);
 [...byId8('bands8').children].forEach((b,i)=>{
  pair8(b,i===s.zone);b.classList.toggle('ready',a.valid[i]&&a.total[i]>0);b.disabled=!a.total[i]
 });
 [...byId8('area8').children].forEach((b,i)=>pair8(b,i===lens8));
 byId8('undo8').disabled=win8||!s.past.length;
 byId8('erase8').hidden=!blank||win8;byId8('layer8').hidden=win8;str8(byId8('layer8'),under8?'收起':'提示');
 byId8('zoom8').disabled=win8;
 pair8(byId8('zoom8'),lens8>=0);str8(byId8('zoom8'),lens8>=0?(t.mosaic?'缩小':'全图'):'放大');
 pair8(byId8('erase8'),erase8);pair8(byId8('layer8'),under8);
 const h=byId8('check8');h.textContent=win8?(t.mosaic&&!t.simple?'分区':'看作品'):'检查';
 h.classList.toggle('isDone',win8);h.hidden=!blank&&!win8;h.removeAttribute('aria-pressed');
 [...byId8('ink8').children].forEach((b,i)=>{
  const used=!a.left[i];
  b.disabled=win8||!blank&&used;pair8(b,!win8&&!erase8&&i===s.ink);
  b.classList.toggle('filled8',!blank&&used);b.setAttribute('aria-label',t.labels[i]+'，还缺 '+a.left[i]+' 颗')
 });
 const mini=byId8('sample8').firstChild;
 if(t.mosaic)Voyage10.dotMap11(t,mini);
 else front8(t,s,mini,-1,-1,true);
 const col=t.labels[s.ink],help=win8?(t.mosaic&&!t.simple?'本区完成，点「分区」继续':'完成了！点「看作品」收藏'):erase8?'橡皮已开启，选颜色继续拼':under8?'空圈是待拼位置，点「收起」隐藏':precision5.exact?'移动瞄准，松手放豆':!s.order.length?'按住看图，松开拼豆':blank?'点图纸取色，点提示看孔位':'对照图纸，拼对才能落豆';
 if(win8||!a.ok)resumeCue8=false;
 if(note||!showResume8())caption8(note||(!win8&&!erase8?col+' · ':'')+help);
 boardPaint8()
}
function finish8(){
 if(!pen8||!active8)return;
 const g=pen8;pen8=null;precision5.close();
 if(!g.line.length){if(g.miss)caption8('颜色没对上，点图纸核对一下');return}
 resumeCue8=false;
 const s=now8,t=target,m=method,r=rec8(t);
 settleLine(s,g.line);
 if(g.line.some(([i])=>s.cells[i]>=0))studioBridge?.bead(t);
 if(t.voyage)Voyage10.journal20.stroke(t,s,g.line);
 const a=stat8(t,s),before=r.medal,got=!isPic(t)&&achieved8(t.chapter);
 let note='';
 if(a.done){
  r.medal=Math.max(before,bare8()?(s.assist?2:3):1);progress8();claim9(t);if(t.voyage)Voyage10.win(t,r.medal);
  erase8=under8=lit8=false;errors8.clear();focus8=gold8=-1;
  [0,1,3,4].forEach((i,j)=>ring(i,.085*j,true));celebrate();
  const collected=!isPic(t)&&got<4&&achieved8(t.chapter)===4;
  if(collected)r.stamp=t.chapter;
  settle8=setTimeout(()=>{if(active8&&openId===t.id&&method===m&&!dialog.open&&win8)display8(t,false,collected)},reduce.matches?120:720)
 }else if(bare8()){
  if(!t.mosaic&&a.valid[s.zone]&&!g.before[s.zone]){
   const next=a.valid.indexOf(false);
   if(next>=0){note=t.parts[s.zone]+'拼好啦，接着拼'+t.parts[next];s.zone=next;lens8=-1;ring(3,.05)}
  }
  if(a.ok===counts8(t))note='还有多余的豆，用「检查」找出它们';
  else if(a.ok===0&&a.errors.length)note='点「检查」核对已放的豆'
 }else if(!a.left[s.ink]){
  lit8=false;s.ink=a.left.findIndex(v=>v>0);note='已换到'+t.labels[s.ink]+'，继续填豆';ring(4,.06)
 }
 persist8();refresh8(note)
}
function begin8(id,x,y){
 const s=now8;pen8={id,x,y,color:erase8?-1:s.ink,before:stat8(target,s).valid,seen:new Set(),line:[],tick:-100};focus8=-1
}
function land8(i){
 const g=pen8;if(!g||g.seen.has(i))return;
 g.seen.add(i);
 if(!pick8(target,now8,method,i,g.color,g.line)){
  if(!bare8()&&target.map[i]>=0&&now8.cells[i]<0)g.miss=true;return
 }
 errors8.delete(i);if(gold8===i)gold8=-1;
 if(performance.now()-g.tick>66){ring(Math.max(0,g.color)%5);g.tick=performance.now()}
}
function coords8(e){
 const b=board8.getBoundingClientRect(),[l,t,n]=view8();return [l+(e.clientX-b.left)/b.width*n,t+(e.clientY-b.top)/b.height*n]
}
function stroke8(e){
 if(!pen8||e.pointerId!==pen8.id)return;
 const [x,y]=coords8(e),g=pen8,[l,t,n]=view8(),count=g.line.length;
 if(g.aim){precision5.render([x,y]);return}
 for(const i of IB.input.trace([g.x,g.y],[x,y],target.n,[l,t,n]))land8(i);
 g.x=x;g.y=y;if(count!==g.line.length)boardPaint8()
}
board8.onpointerdown=e=>{
 if(!e.isPrimary){if(pen8?.aim)precision5.cancel();return}
 if(e.button!==0||pen8||!active8||precision5.peeking||dialog.open)return;
 e.preventDefault();if(win8){display8(target);return}
 board8.setPointerCapture(e.pointerId);begin8(e.pointerId,...coords8(e));
 pen8.aim=precision5.exact;stroke8(e)
};
board8.onpointermove=stroke8;
board8.onpointerup=e=>{
 if(e.pointerId!==pen8?.id)return;
 if(pen8.aim){
   const k=precision5.render(coords8(e));
   if(k>=0)land8(k)
 }else stroke8(e);
 finish8()
};
board8.onpointercancel=board8.onlostpointercapture=e=>{if(e.pointerId===pen8?.id)finish8()};
board8.oncontextmenu=e=>e.preventDefault();
board8.onkeydown=e=>{
 if(precision5.peeking||pen8||dialog.open||!active8||e.altKey||e.ctrlKey||e.metaKey)return;
 const key=e.key,n=target.n,[l,t]=view8();
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','z','Z','e','E'].includes(key))return;
 e.preventDefault();
 if(win8){if(key===' '||key==='Enter')display8(target);return}
 if(key.toLowerCase()==='z')return byId8('undo8').click();
 if(key.toLowerCase()==='e'){if(bare8())byId8('erase8').click();return}
 let i=focus8<0?t*n+l:focus8,x=i%n,y=Math.floor(i/n);
 if(key===' '||key==='Enter'){begin8(-1,x,y);land8(i);finish8()}
 else{
  x+=(key==='ArrowRight')-(key==='ArrowLeft');y+=(key==='ArrowDown')-(key==='ArrowUp');
  i=close8(y,0,n-1)*n+close8(x,0,n-1)
 }
 if(!win8){focus8=i;see8(i);refresh8()}
};
at8('undo8',()=>{
 if(pen8||!now8.past.length||win8)return;
 const s=now8,k=s.past.at(-1)[0][0];undoPaper(s);errors8.clear();gold8=focus8=-1;see8(k);
 if(bare8())s.zone=zone8(target,k);else{lit8=false;resumeCue8=false;s.ink=target.map[k]}
 persist8();refresh8();ring(0)
});
at8('check8',()=>{
 if(pen8)return;
 if(win8){display8(target);return}
 const a=stat8(target,now8),s=now8;
 gold8=focus8=-1;
 if(!bare8())return;
 s.assist=true;errors8=new Set(a.errors);persist8();
 if(errors8.size){
  const k=a.errors[0];s.zone=zone8(target,k);see8(k);
  refresh8();caption8('有 '+errors8.size+' 处要调整，可换色或擦掉',true)
 }else refresh8(a.ok?'已放的豆都正确，继续拼吧':'先放几颗豆，再来检查')
});
at8('erase8',()=>{if(!pen8&&bare8()&&!win8){erase8=!erase8;refresh8()}});
at8('layer8',()=>{
 if(pen8||!active8||win8)return;
 under8=!under8;gold8=-1;errors8.clear();if(under8&&bare8())now8.assist=true;persist8();refresh8()
});
at8('zoom8',()=>{
 if(pen8||win8)return;
 if(target.mosaic){Voyage10.zoomRegion11();return}
 if(lens8<0){
  lens8=0;const k=gold8>=0?gold8:[...errors8][0]??focus8;
  if(k>=0)see8(k);else if(bare8()&&now8.zone===2)lens8=2
 }else lens8=-1;
 focus8=-1;refresh8()
});
function reference8(){
 if(target?.mosaic){Voyage10.mosaicReference11(target);return}
 if(pen8||!target)return;
 if(win8){display8(target);return}
 let only=false,z=-1;
 show('参考图纸','<canvas id="look8" width="972" height="972" aria-label="图纸上点豆选色"></canvas><p id="read8">点图中一颗豆即可取色</p><div class="actions">'+(bare8()&&!target.mosaic?action8('all8','看本段'):'')+action8('limit8','只看选色')+action8('ok8','继续拼','cta')+'</div>');
 const cv=byId8('look8'),hint=byId8('read8');
 function paint(){front8(target,null,cv,z,only?now8.ink:-1,true)}
 cv.onclick=e=>{
  const b=cv.getBoundingClientRect(),n=target.n,x=Math.floor((e.clientX-b.left)*n/b.width),y=Math.floor((e.clientY-b.top)*n/b.height);
  if(x<0||y<0||x>=n||y>=n)return;
  const col=target.map[x+y*n];
  if(col<0){hint.textContent='此处留白';return}
  const ok=bare8()||remaining8[col]>0;
  if(ok)color8(col);
  hint.textContent=target.labels[col]+(ok?' · 已选中':' · 已全部填好');paint()
 };
 if(bare8()&&!target.mosaic)at8('all8',e=>{z=z>=0?-1:now8.zone;e.currentTarget.textContent=z<0?'看本段':'看全图';paint()});
 at8('limit8',e=>{only=!only;e.currentTarget.textContent=only?'全部颜色':'只看选色';hint.textContent='正在用'+target.labels[now8.ink];paint()});
 at8('ok8',closeDialog);paint()
}
at8('sample8',()=>target?.mosaic?Voyage10.regionPanel11(target):reference8());at8('info8',reference8);
function resetAsk8(t,m){
 show('重新开始？','<p>仅重置这张图的「'+modes8[m]+'」和本次落豆记录。作品墙、已得印章和其他玩法的进度都会保留。</p><div class="actions">'+action8('keep8','取消')+action8('restart8','重新拼','cta')+'</div>');
 at8('keep8',closeDialog);at8('restart8',()=>{rec8(t)[m]=work8(t);start8(t,m)})
}
function help8(){
 if(target.simple){show('27 × 27 轻松拼','<section class="explain"><p>整幅从白板起拼。点「图纸」查看图案和原画，在图纸上点豆可取色。点「放大」局部拼，点「提示」显示空圈。点「检查」核对已放的豆。</p><p>进度会单独留在本机，随时可以返回图鉴切换到 81×81 版。</p></section><div class="actions"><button id="sOk13" class="cta">继续拼</button></div>');at8('sOk13',closeDialog);return}
 if(target.mosaic){
  show('分区拼图','<section class="explain"><p>每区 27 × 27 格，从白板起拼。点「图纸」查看这一区的图案，点图上的豆子取色。点「提示」只显示无色孔位。点「放大」可选择 9 × 9 的小块。</p><p>选颜色后点按或滑动。放错时直接覆盖、用橡皮擦掉或撤销。点「检查」核对已放的豆。</p><p>点「分区」看总进度并切换。进度保存在当前浏览器，集齐全部分区后自动合图。</p></section><div class="actions">'+action8('ok8','继续拼','cta')+'</div>');
  at8('ok8',closeDialog);return
 }
 show(modes8[method],'<section class="explain">'+(bare8()?'<p>白板上可以自由放豆、换色覆盖或擦除。点「检查」核对已放的豆。</p><p>白板拼完可得银星。不用提示和检查可得金星。</p>':'<p>按图选豆，位置和颜色都对时才会落豆。填完一种颜色会自动换色。</p>')+'<p>点「图纸」查看原图并取色。点「提示」显示无色轮廓，再点「收起」隐藏。两种拼法分开存档。</p><p>每座主题岛拼完四张即可领取明信片印章，不影响原有海岛等级。</p><p>进度保存在此浏览器。最近 225 笔可在本机撤销。导出图纸只保存图案，不包含个人进度。</p></section><div class="actions">'+action8('resetPaper8','重拼本图')+action8('ok8','继续拼','cta')+'</div><a class="textbtn" id="download8" download>导出图纸</a>');
 linkRecipe8(target,byId8('download8'));
 at8('resetPaper8',()=>resetAsk8(target,method));at8('ok8',closeDialog)
}
document.querySelectorAll('[data-play8]').forEach(el=>el.onclick=()=>{
 if(!active8||target?.mosaic||pen8||el.dataset.play8===method||(target?.voyage&&win8))return;
 start8(target,el.dataset.play8)
});
at8('help',()=>active8?help8():oldHelp());
at8('back8',()=>hub8(!target.daily&&isPic(target)?1:0));at8('return8',back8);
at8('world8',()=>hub8(0));at8('take8',newPhoto8);
at8('open',()=>hub8(active8&&!target.daily&&isPic(target)?1:0));
function suspendDraft8(){
 precision5.cancel();
 if(active8)finish8();
 if(canResume8()&&awaySince8===null)awaySince8=Date.now()
}
IB.browser.lifecycle(suspendDraft8,returnToDraft8);

// The finished pixels and the moving press share one model. Only the finished
// art is downloaded. No source photo is ever used as an animation frame.


// precision
// A temporary reference is a separate read-only canvas. The target colours
// are never used to paint a writable board or the magnifying glass.
const precision5=(()=>{
 const el=byId8,hold=el('peek5'),ref=el('ref5'),lens=el('lens5'),aim=el('aim5');
 let exact=false,holding=null;
 const pref=()=> 'ib.ui.place.v5.'+(target.n>=27?'large':'short');
 function choose(value,write=true){
  exact=value;
  pair8(aim,exact);pair8(el('sweep5'),!exact);
  if(write)try{IB.browser.storage().setItem(pref(),exact?'tap':'line')}catch{}
 }
 function release(){
  holding=null;ref.hidden=true;
  hold.classList.remove('holding');hold.textContent='按住看图';
 }
 function beginPeek(id){
  if(!active8||pen8||win8||holding!==null||dialog.open)return;
  holding=id;hold.classList.add('holding');hold.textContent='松开回去';
  const [ox,oy,len]=view8(),c=ref.getContext('2d'),u=ref.width/len;
  c.fillStyle='#fff9ea';c.fillRect(0,0,ref.width,ref.height);
  lines8(c,ox,oy,len,u,target.n);
  for(let j=0;j<len;j++)for(let i=0;i<len;i++){
   const v=target.map[(oy+j)*target.n+ox+i],x=(i+.5)*u,y=(j+.5)*u;
   if(v<0)peg(c,x,y,u);else bead(c,x,y,u*1.063,target.pal[v])
  }
  ref.hidden=false
 }
 hold.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();hold.setPointerCapture(e.pointerId);beginPeek(e.pointerId)
 };
 hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=e=>{if(e.pointerId===holding)release()};
 hold.oncontextmenu=e=>e.preventDefault();
 hold.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)beginPeek('key')}};
 hold.onkeyup=e=>{if(holding==='key')release()};
 hold.onclick=e=>{if(e.detail===0&&holding===null&&!e.pointerType)reference8()};
 hold.onblur=release;
 function set(v){
  if(!active8||pen8||win8)return;
  release();choose(v);
  caption8(v?'移动瞄准，松手放一颗，移出棋盘取消':'按住划过多格，整笔可撤销')
 }
 aim.onclick=()=>set(true);el('sweep5').onclick=()=>set(false);
 function open(t){
  release();lens.hidden=true;
  let mode=null;try{mode=IB.browser.storage().getItem(pref())}catch{}
  choose(mode?mode==='tap':t.n>=27,false)
 }
 function render(pos){
  const [ox,oy,len]=view8(),n=target.n,k=IB.input.hit(pos[0],pos[1],n,[ox,oy,len]);
  if(k<0){lens.hidden=true;return k}
  const b=board8.getBoundingClientRect(),px=k%n-ox+.5,py=Math.floor(k/n)-oy+.5;
  const x=b.left+px*b.width/len,y=b.top+py*b.height/len;
  const edge=116;
  lens.style.left=close8(x-edge/2,4,innerWidth-edge-4)+'px';
  lens.style.top=(y>edge+52?y-edge-34:y+40)+'px';
  const c=lens.getContext('2d'),w=lens.width,a=board8.width/len;
  c.fillStyle='#fffdf1';c.fillRect(0,0,w,w);
  c.drawImage(board8,(px-1.5)*a,(py-1.5)*a,a*3,a*3,0,0,w,w);
  c.strokeStyle='#067c76';c.lineWidth=7;c.strokeRect(w/3,w/3,w/3,w/3);
  if(!erase8){c.globalAlpha=.76;bead(c,w/2,w/2,w*.27,target.pal[now8.ink]);c.globalAlpha=1}
  else{c.font='bold 64px sans-serif';c.textAlign='center';c.fillStyle='#ab4338';c.fillText('×',w/2,w/2+20)}
  lens.hidden=false;return k
 }
 function cancel(){
  release();lens.hidden=true;
  if(pen8?.aim)pen8=null
 }
 window.addEventListener('blur',cancel);
 document.addEventListener('ib20modal',cancel);
 return {open,render,cancel,release,get exact(){return exact},get peeking(){return holding!==null},
  close(){lens.hidden=true}}
})();


// finish
function fused8(c,x,y,u,col,w=1){
 const r=u*(.465+.035*w)+.45*w,corner=u*(.462-.316*w);
 c.fillStyle=col;
 c.beginPath();c.roundRect(x-r,y-r,r*2,r*2,corner);c.fill();
 if(w<1){
  circle(c,x,y,u*(.177-.108*w),shade(col,-.36*(1-w)));
  c.beginPath();c.arc(x,y,u*.344,Math.PI*1.18,Math.PI*1.53);
  c.strokeStyle='rgba(255,255,255,'+(.43*(1-w))+')';c.lineWidth=.056*u;c.stroke()
 }
 circle(c,x,y,u*(.161-.092*w),'#6e433451')
}
function press8(c,x,y,angle,clock){
 c.save();c.translate(x,y);c.rotate(angle);
 const sole=new Path2D('M-91 -93 Q-94 -115 -66 -114 Q67 -109 137 -11 Q145 0 137 11 Q67 109 -66 114 Q-94 115 -91 93Z');
 c.shadowColor='#774f3d6a';c.shadowBlur=24;c.shadowOffsetY=14;
 c.fillStyle='#5e797f';c.fill(sole);c.shadowColor='transparent';c.translate(0,-5);
 c.fillStyle='#e2e9e1';c.fill(sole);c.scale(.92,.93);
 const body=c.createLinearGradient(0,-114,0,114);
 for(const [f,color] of [[0,'#fffef6'],[.12,'#93ede3'],[.55,'#36c0ae'],[.92,'#149594'],[1,'#087581']])body.addColorStop(f,color);
 c.fillStyle=body;c.fill(sole);c.lineWidth=5;c.strokeStyle='#fff8e6';c.stroke(sole);
 for(const sign of [-1,1])for(let i=0;i<4;i++)circle(c,-57+21*i,sign*(76-i*4),5,'#0b7586');
 c.shadowColor='#15476662';c.shadowOffsetY=10;c.shadowBlur=12;
 c.fillStyle='#fff7df';c.beginPath();c.roundRect(-71,-36,148,72,28);c.fill();
 c.shadowColor='transparent';c.fillStyle='#ffd07d';c.beginPath();c.roundRect(-51,-19,93,38,17);c.fill();
 circle(c,96,0,12,'#fef3cf');circle(c,96,0,8,'#f27542');
 for(let j=0;j<4;j++){
  const p=(clock/500+j*.241)%1;
  c.globalAlpha=.85*Math.sin(p*Math.PI);
  sparkle(c,-112-p*91,((j%2)*2-1)*(19+j*9+21*p),7+11*p,'#fcb341')
 }
 c.restore()
}
function iron8(t,cv,finish){
 const c=cv.getContext('2d'),u=1120/t.n,passes=5,start=performance.now();
 const beads=t.map.map((v,i)=>{
  if(v<0)return null;
  const x=40+(i%t.n+.5)*u,y=40+(Math.floor(i/t.n)+.5)*u;
  const band=Math.floor(y/240);
  return {x,y,col:t.pal[v],at:band+((band%2?1200-x:x)+165)/1530}
 }).filter(Boolean);
 let frame=0;
 function tick(now){
  if(!cv.isConnected||!dialog.open)return;
  try{render(now)}catch(err){finish();console.warn('动画不可用，已显示成品',err)}
 }
 function render(now){
  const beat=Math.max(0,(now-start)/630);
  if(beat>=passes+.13){finish();return}
  c.setTransform(cv.width/1200,0,0,cv.height/1200,0,0);
  c.fillStyle='#fffaf0';c.fillRect(0,0,1200,1200);
  for(const d of beads){
   const p=close8((beat-d.at+.03)*7,0,1);
   if(!p)bead(c,d.x,d.y,u*1.056,d.col);
   else fused8(c,d.x,d.y,u,d.col,p*p*(3-2*p))
  }
  if(beat<passes){
   const row=Math.floor(beat),dir=row%2?-1:1,f=beat-row;
   const y=row*240+120+ Math.sin(f*Math.PI*2)*10;
   const x=600+(f-.5)*1530*dir;
   press8(c,x,y,(dir<0?Math.PI:0)+Math.cos(f*Math.PI*2)*.041,now-start)
  }
  frame=requestAnimationFrame(tick)
 }
 tick(start);
 return ()=>cancelAnimationFrame(frame)
}

function gift8(t,style,seal,frame=0){
 const cv=cv8(1200),c=cv.getContext('2d'),paper=style===0,sz=paper?818:1120,x=600-sz/2,y=paper?88:40;
 c.fillStyle='#fffaf0';c.fillRect(0,0,1200,1200);
 if(paper){
  c.save();c.beginPath();c.roundRect(22,22,1156,944,52);c.clip();
  seascape(c,1200,960,true);
  if(t.chapter===1||t.chapter===2){
   c.fillStyle=t.chapter===1?'#ffbc8178':'#4942a293';c.fillRect(0,0,1200,978);
   for(let i=0;i<18;i++)sparkle(c,i%2?64+i*5.3:1139-i*4.9,80+(i*131)%800,10+i%5*2,'#fffccb')
  }
  c.shadowColor='#173c5952';c.shadowOffsetY=12;c.shadowBlur=24;
  c.fillStyle='#fffdf4';c.beginPath();c.roundRect(x-31,y-28,sz+62,sz+56,55);c.fill();c.shadowColor='transparent';
  c.strokeStyle='#eac79d';c.setLineDash([11,9]);c.lineWidth=3;c.beginPath();c.roundRect(x-15,y-12,sz+30,sz+24,40);c.stroke();c.restore()
 }
 const unit=sz/t.n;
 t.map.forEach((v,i)=>{
  if(v<0)return;
  const a=x+i%t.n*unit,b=y+Math.floor(i/t.n)*unit;
  if(style===2){
   fused8(c,a+unit/2,b+unit/2,unit,t.pal[v])
  }else bead(c,a+unit/2,b+unit/2,unit*1.056,t.pal[v])
 });
 if(paper){
  c.textAlign='left';c.fillStyle='#204560';c.font='900 60px sans-serif';c.fillText(t.name,66,1059,829);decorate9(c,frame);
  c.fillStyle='#328689';c.font='bold 35px sans-serif';
  c.fillText('岛屿拼豆   ·   '+(t.original!==undefined?'海岛图册':t.daily?'每日小图':isPic(t)?'我的图纸':titles8[t.chapter])+'   /   '+counts8(t)+' 颗',69,1135,850);
  const stamp=launchChapters[seal];
  c.save();c.translate(1054,1077);c.rotate(-.19);c.fillStyle=c.strokeStyle=stamp?stamp[3]:'#e06748';
  circle(c,0,0,90,c.strokeStyle,6);circle(c,0,0,79,c.strokeStyle,2);
  c.textAlign='center';c.font='900 55px sans-serif';c.fillText(stamp?stamp[2]:'岛',0,9);
  c.font='bold 23px sans-serif';c.fillText(stamp?stamp[1]:'手作留念',0,48);c.restore()
 }
 return cv.toDataURL('image/png')
}
function next8(t){
 if(isPic(t))return null;
 const p=chart8.indexOf(t);
 return chart8.slice(p+1).concat(chart8.slice(0,p)).find(u=>!complete8(u))||null
}
function display8(t,wall=false,got=false){
 if(t.voyage){Voyage10.complete(t);return}
 clearTimeout(settle8);
 const r=rec8(t),m=wall?r.method:method,s=r[m],next=next8(t);
 const finished=stat8(t,s).done;
 const other=m==='bare'?'trace':'bare',canReplay=finished||stat8(t,r[other]).done;
 const again=wall?'返回作品墙':t.daily?'我的海岛':isPic(t)?'我的图纸':next?'下一幅':'去作品墙';
 show('作品收藏','<section class="finished8"><div id="award8"></div><img id="result8" alt="拼好的作品"><canvas id="press8" width="720" height="720" aria-label="熨烫过程" hidden></canvas><div class="chips8" id="lookStyle8"></div><div id="stamp8" class="footBtns8"></div><div class="actions"><a id="saveWork8" class="dialogbtn" download>保存图片</a>'+action8('advance8',again,'cta')+'</div><p id="tip">也可长按图片保存</p><div class="footBtns8">'+(canReplay?action8('replay8','回看落豆','textbtn'):'')+'<a id="recipe8" class="textbtn" download>导出图纸</a>'+action8('redo8',wall?'选拼法':'重新拼','textbtn')+'</div></section>');
 byId8('award8').textContent=got?'集齐四幅 · 获得'+launchChapters[t.chapter][1]:wall?medalText8[r.medal]+' · '+t.name:m==='bare'?(s.assist?'白板完成，每一颗都由你放下':'★ 白板完成 · 全程未用叠图或检查'):'跟图完成 · '+counts8(t)+' 颗';
 if(t.daily&&t.id===postToday9().id&&hasToday9())byId8('award8').textContent+=' · 今日已盖章';
 const sealRow=byId8('stamp8'),styles=byId8('lookStyle8');
 const avail=[-1,...[0,1,2].filter(i=>achieved8(i)===4)];
 let style=0,seal=avail.includes(r.stamp)?r.stamp:-1;
 const picture=byId8('result8'),movie=byId8('press8'),tip8=byId8('tip');
 let stop=null;
 function finishFilm(){
  if(stop)stop();
  stop=null;movie.hidden=true;picture.hidden=false;
  tip8.textContent=style===2?(reduce.matches?'长按图片也可保存':'再点「熨烫效果」重播，长按图片可保存'):'也可长按图片保存'
 }
 movie.onclick=finishFilm;
 function paint(){
  finishFilm();
  picture.src=gift8(t,style,seal);
  offerPrint(byId8('saveWork8'),picture,t.name+'-'+['明信片','纯图','熨烫效果'][style]+'.png');
  [...styles.children].forEach((b,i)=>pair8(b,i===style));
  [...sealRow.children].forEach((b,i)=>pair8(b,avail[i]===seal));
  sealRow.hidden=style!==0||avail.length===1;
  if(style===2&&!reduce.matches){
   picture.hidden=true;movie.hidden=false;tip8.textContent='正在熨烫 · 轻点画面可跳过';
   try{stop=iron8(t,movie,finishFilm)}catch(err){finishFilm();console.warn('已切换成品预览',err)}
  }
 }
 ['明信片','拼豆纯图','熨烫效果'].forEach((name,i)=>styles.append(button8(name,()=>{style=i;paint()})));
 avail.forEach(i=>sealRow.append(button8(i<0?'海岛章':launchChapters[i][1],()=>{r.stamp=seal=i;persist8();paint()})));
 linkRecipe8(t,byId8('recipe8'));paint();
 at8('advance8',()=>{if(wall)hub8(2);else if(t.daily)profile9();else if(isPic(t))hub8(1);else if(next)start8(next,rec8(next).method);else hub8(2)});
 at8('redo8',()=>wall?offer8(t):resetAsk8(t,m));
 if(canReplay)at8('replay8',()=>playback8(t,finished?s:r[other],()=>display8(t,wall)));
 frameButton9(byId8('recipe8').parentElement,t,()=>display8(t,wall));
}
function playback8(t,s,back){
 show('从第一颗豆开始','<canvas id="look8" width="864" height="864" aria-label="作品回放"></canvas><p id="replayN8"></p><div class="actions">'+action8('repeat8','重新播放')+action8('returnGift8','返回作品','cta')+'</div>');
 const cv=byId8('look8'),c=cv.getContext('2d'),unit=cv.width/t.n;
 let frame=0;
 function run(){
  cancelAnimationFrame(frame);let i=0;const start=performance.now();
  c.clearRect(0,0,cv.width,cv.height);
  function drawOne(time){
   if(!cv.isConnected||!dialog.open)return;
   const last=Math.min(s.order.length,1+Math.floor((time-start)*s.order.length/4900));
   while(i<last){
    const k=s.order[i++];bead(c,(k%t.n+.5)*unit,(Math.floor(k/t.n)+.5)*unit,unit*1.05,t.pal[s.cells[k]])
   }
   byId8('replayN8').textContent=i+' / '+s.order.length+' 颗 · 按成品落豆顺序';
   if(i<s.order.length)frame=requestAnimationFrame(drawOne)
  }
  frame=requestAnimationFrame(drawOne)
 }
 at8('repeat8',run);at8('returnGift8',back);run()
}


// album
const pickers9=[0,1,2,3,4,5],iconNames9=['雏菊','小鲸','草莓','汽水','兔子','帆船'];
const {member:inClub9}=vault9;
const identity9=()=>inClub9?vault9.profile:vault9.guest;
const face9=(cv,i)=>front8(stamps9[pickers9.includes(i)?i:0],null,cv);
const amount9=()=>pages.filter(a=>a.won).length+chart8.filter(complete8).length;
const held9=()=>chart8.filter(t=>rec8(t).medal===3).length;
const backupText9='包括内置关卡、挑战、图册成就和每日印章。照片图纸、自由画稿与撤销记录仅留在原设备的对应档案。';
const dateFmt9=t=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(t));
const btn9=(key,label,kind='light9')=>action8(key+'9',label,kind);
const link9=(key,label)=>'<a class="light9" href="'+(key==='login'?I9.login:I9.logout)+'" target="_top">'+label+'</a>';
const status9='<p class="feedback9" id="reply9" role="status"></p>';
const bar9=(txt,warning=false)=>{
 const node=byId8('reply9');
 if(node){node.classList.toggle('warn9',warning);node.textContent=txt}
};
function badge9(){
 const u=identity9(),b=byId8('me9');face9(b.firstChild,u.avatar);
 b.classList.toggle('fresh9',!hasToday9());b.title=inClub9?'我的 · '+u.nickname:'我的 · 游客档案'
}
function noteCard9(p){
 return '<div class="cloudInfo9"><span>云端备份 · 北京时间 '+dateFmt9(p.saved)+'</span><strong>'+p.completed+' / 21 幅　'+p.marks+' 枚日章</strong></div>'
}
function panel9(title,html){
 show(title,'<section class="passport9">'+html+status9+'</section>')
}
function confirm9(title,words,yes,fn,back=profile9){
 panel9(title,'<p>'+words+'</p><div class="row9">'+btn9('no','返回')+btn9('yes',yes,'deep9')+'</div>');
 at8('no9',()=>back());at8('yes9',fn)
}
function tap9(name,fn){const b=byId8(name+'9');if(b)b.onclick=fn}
let sending9=false;
async function change9(op,props,fn){
 if(sending9)return;
 const row=byId8('reply9');
 const p=vault9.profile;
 if(!vault9.canSave()){bar9('当前浏览器禁止保存，换用普通浏览窗口后再操作。',true);return}
 if((op!=='restore'&&op!=='join')&&(!vault9.current()||p?.revision!==vault9.revision)){
  showConflict9();return
 }
 sending9=true;bar9('正在连接云端…');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),13000);
 const buttons=[...body.querySelectorAll('button:not(:disabled)')];
 buttons.forEach(b=>b.disabled=true);
 try{
   const resp=await fetch('/api/player',{method:'POST',headers:{'content-type':'application/json','x-island':'v9'},credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal,body:JSON.stringify({op,player:p?.player,revision:vault9.revision,...props})});
   const out=await resp.json();
   if(!resp.ok){
    if(resp.status===409){if(row?.isConnected)showConflict9();return}
    throw Error(({name:'昵称用 1 至 12 个字，请去掉特殊标记。',signin:'登录状态已过期，请刷新页面后重新登录。',missing:'未找到此档案，请刷新页面。',size:'这份进度太大，暂时无法备份。',format:'请检查存档内容后重试。'})[out.error]||'本次云端操作没有成功，请稍后再试。')
   }
   if(!row?.isConnected||!dialog.open){msg('云端已响应，刷新页面查看最新状态。',3200);return}
   fn(out)
 }catch(err){
   if(row?.isConnected)bar9(err.name==='QuotaExceededError'?'本机空间不足，请释放空间后刷新核对云端。':err.name==='AbortError'||err.name==='TypeError'||err.name==='SyntaxError'?'暂时无法确认云端结果。请刷新核对，本机进度仍保留。':String(err.message),true)
 }finally{clearTimeout(timer);sending9=false;buttons.forEach(b=>b.disabled=false)}
}
function showConflict9(){
 panel9('进度有更新','<p>另一台设备或标签页可能已经保存。为保护两边的进度，本次没有覆盖云端。</p><p>刷新可查看最新状态。取回云端前可以先核对进度。</p><div class="row9">'+btn9('keepHere','保留本机')+btn9('again','刷新查看','deep9')+'</div>');
 at8('keepHere9',closeDialog);at8('again9',()=>location.reload())
}
function profile9(message=''){
 if(active8)finish8();
 const u=identity9(),p=vault9.profile,device=vault9.local;
 const identity=inClub9?'岛民号 '+p.player.slice(0,8).toUpperCase():'游客 · 本机档案';
 let account='';
 if(!inClub9){
   if(I9.unavailable)account='<p>云端暂时不可用，游客仍可游玩。</p>'+btn9('reload','重新连接');
   else if(!I9.hosted)account='<p>网页版使用本机档案，换设备前请先导出进度。</p>';
   else if(!I9.authenticated)account='<p>登录后可以开通云档案，在另一台设备继续拼。</p>'+link9('login','用 ChatGPT 登录');
   else if(!p)account='<p>已登录 ChatGPT。可把内置进度复制到个人档案，游客存档继续保留。</p>'+btn9('join','创建云档案','deep9')+link9('logout','退出登录');
   else account='<p>已登录，当前正在使用游客进度。进入岛民档案后可切回。</p>'+noteCard9(p)+(device?btn9('resume','继续本机岛民进度','deep9'):'')+btn9('sync',device?'取回云端进度':'取回并进入云档案',device?'light9':'deep9')+link9('logout','退出登录');
 }else{
   account=noteCard9(p)+'<p>本机自动保存。换设备前请点「备份到云端」。</p>'+
    ((vault9.revision!==p.revision)?'<p class="warn9">云端已有较新版本，请先取回或继续留在本机。</p>':'')+
    '<div class="row9">'+btn9('sync','取回云端')+btn9('backup','备份到云端','deep9')+'</div>'+
    (vault9.undo?btn9('undoCloud','撤销上次取回'):'')+
    '<div class="row9">'+btn9('guest','切回游客')+link9('logout','退出登录')+'</div>'
 }
 panel9('我的海岛','<div class="id9"><canvas id="face9" width="180" height="180"></canvas><section><strong id="nickname9"></strong><small>'+identity+'</small></section>'+btn9('edit','编辑')+'</div>'+
 '<div class="totals9"><span><b>'+amount9()+'/21</b>经典图</span><span><b>'+held9()+'</b>主题金星</span><span><b>'+marks9()+'</b>每日印章</span></div>'+
 '<div id="dailyEntry9"></div><div class="trail9" aria-label="相框解锁进度">'+Array.from({length:7},(_,i)=>'<i class="'+(i<marks9()?'hit9':'')+'">'+(i<marks9()?'✦':(i+1))+'</i>').join('')+'</div>'+
 '<p class="rewardLine9">'+(marks9()>=7?'两款相框已集齐':marks9()>=3?'再集 '+(7-marks9())+' 天，解锁极光相框':'再集 '+(3-marks9())+' 天，解锁珊瑚相框')+' · 无需连续</p>'+
 '<div class="row9">'+btn9('frame','相框工坊')+btn9('wall','作品墙')+'</div>'+
 '<section class="sync9"><h4>账号与存档</h4>'+account+'</section>'+
 '<p class="explain9">'+(inClub9?backupText9:'游客进度只保存在当前浏览器。')+'</p>'+
 (inClub9?btn9('remove','删除云档案','minor9 danger9'):'')+
 '<small class="version9">岛屿拼豆 v5.0 · 每日小图按北京时间更新</small>');
 face9(byId8('face9'),u.avatar);
 str8(byId8('nickname9'),u.nickname);
 dailyCard9(byId8('dailyEntry9'));
 tap9('edit',()=>edit9(inClub9?'profile':'local'));tap9('join',()=>edit9('join'));
 tap9('wall',()=>hub8(2));tap9('frame',()=>frames9());
 tap9('reload',()=>location.reload());
 tap9('guest',()=>vault9.switchTo(null));tap9('resume',()=>vault9.switchTo(p.player));
 tap9('backup',()=>confirm9('备份内置进度','将用本机进度更新云端备份。'+backupText9,'确认备份',()=>{
  const snapshot=vault9.exportState().data;
  change9('backup',{snapshot},out=>{vault9.apply(out.profile);profile9('已备份至云端。')})
 }));
 tap9('sync',()=>change9('restore',{},out=>{
  const cloud=out.profile;
  confirm9('取回云端进度',noteCard9(cloud)+(vault9.local?'取回将替换本机岛民的内置进度，保留一次撤销。':'将在本机启用这份岛民档案。')+'游客存档不变。照片与自由画稿不受影响。','确认取回',()=>{
    try{vault9.install(cloud,out.snapshot)}catch{bar9('无法在本机保存，原有进度保留。',true)}
  })
 }));
 tap9('undoCloud',()=>confirm9('撤销上次取回？','将恢复取回前的内置进度。之后新放的豆不会保留。云端和本机照片图纸保持不变。','确认恢复',()=>{try{vault9.restoreUndo()}catch(e){bar9(e.message,true)}}));
 tap9('remove',()=>confirm9('删除云档案？','将删除云端昵称、备份和偏好记录，以及此设备的岛民副本（含该档案的本机画稿）。请先导出需要的作品。此操作无法撤销。游客进度和 ChatGPT 账号不受影响。','确认删除',()=>change9('remove',{confirm:'remove_profile'},()=>vault9.forget())));
 if(message){bar9(message);byId8('reply9').scrollIntoView({block:'nearest'})}
}
function edit9(op){
 const p=identity9();let avatar=p.avatar;
 panel9(op==='join'?'创建云档案':'编辑岛民资料','<div class="faces9" id="faces9"></div><label class="name9">昵称<input id="alias9" maxlength="12" autocomplete="off" type="text"></label>'+
 (op==='join'?'<p>使用当前登录身份保存昵称、头像和内置进度。'+backupText9+'首次备份会复制游客的内置进度，此后两个档案分别保存。</p>':'')+
 '<div class="row9">'+btn9('cancel','取消')+btn9('confirm',op==='join'?'创建并备份':'保存资料','deep9')+'</div>');
 const field=byId8('alias9');field.value=p.nickname;
 function draw(){[...byId8('faces9').children].forEach((b,i)=>pair8(b,avatar===i))}
 pickers9.forEach(i=>{
   const b=button8('',()=>{avatar=i;draw()}),cv=cv8(160);face9(cv,i);b.setAttribute('aria-label',iconNames9[i]);b.append(cv);byId8('faces9').append(b)
 });draw();
 tap9('cancel',()=>profile9());tap9('confirm',()=>{
  const nickname=field.value.trim();
  if(!nickname||[...nickname].length>12||/[\p{Cc}\p{Cf}<>]/u.test(nickname)){bar9('昵称用 1 至 12 个字，请去掉特殊标记。',true);return}
  if(op==='local'){
   try{vault9.saveGuest({nickname,avatar});badge9();profile9('本机资料已保存。')}catch{bar9('本机无法保存，请检查存储权限。',true)}
  }else if(op==='join'){
   const snapshot=vault9.exportState().data;
   change9('join',{nickname,avatar,snapshot},out=>vault9.install(out.profile,snapshot,false))
  }else change9('profile',{nickname,avatar},out=>{vault9.apply(out.profile);badge9();profile9('岛民资料已更新。')})
 })
}

// Optional collectible frames. Votes are explicit research, never entitlements or billing.
function decorate9(c,index){
 if(!index)return;
 c.save();
 const sky=index===2,base=sky?'#412c85':'#ee7259',edge=sky?'#f6c969':'#ffdf91',trim=sky?'#7be9dc':'#fff2d2';
 c.beginPath();c.roundRect(16,16,1168,960,54);
 c.strokeStyle=base;c.lineWidth=21;c.stroke();
 c.lineWidth=6;c.strokeStyle=trim;c.setLineDash([14,12]);c.stroke();c.setLineDash([]);
 for(const dir of [1,-1]){
  c.save();if(dir===-1){c.translate(1200,0);c.scale(-1,1)}
  if(sky){
   const top=c.createLinearGradient(46,75,165,860);
   top.addColorStop(0,'#3b2078');top.addColorStop(.54,'#364e9e');top.addColorStop(1,'#3f96a5');
   c.fillStyle=top;c.fill(new Path2D('M25 65Q25 26 65 26H243Q160 35 154 112V875Q167 943 244 963H60Q28 963 26 916Z'));
   c.strokeStyle='#6adecd';c.lineWidth=13;
   for(let j=0;j<3;j++){
    c.globalAlpha=.35+j*.22;c.beginPath();c.moveTo(26,202+j*91);c.bezierCurveTo(153,297+j*64,13,510+j*64,153,628+j*90);c.stroke()
   }
   c.globalAlpha=1;circle(c,97,119,42,edge);circle(c,113,104,36,'#3d287d');
   for(let j=0;j<11;j++)sparkle(c,49+j*53%82,205+(j*67)%701,9+(j%3)*6,j%2?'#fff8b8':'#d8ffff')
  }else{
   for(let j=0;j<8;j++){
    c.fillStyle=j%2?'#fca379':'#fff3d4';c.beginPath();c.arc(27,77+j*121,36,-Math.PI/2,Math.PI/2);c.fill()
   }
   for(let j=0;j<3;j++){
     c.save();c.translate(101,148+j*323);c.rotate(j*.4);
     for(let k=0;k<5;k++){
      c.rotate(Math.PI*.4);c.fillStyle=k%2?'#fff3cc':'#ffd7ac';c.beginPath();c.ellipse(0,32,21,32,0,0,2*Math.PI);c.fill()
     }
     bead(c,0,0,46,base,0);c.restore();
     c.fillStyle='#148575';c.beginPath();c.ellipse(83,245+j*316,19,35,-.58,0,2*Math.PI);c.fill();
     c.fillStyle='#75d8b6';c.beginPath();c.ellipse(117,273+j*316,16,30,.62,0,2*Math.PI);c.fill()
   }
  }
  c.restore()
 }
 c.restore()
}
const frameStyle9=['海岛原色','珊瑚花信','极光星河'],goals9=[0,3,7];
function original9(i){
 const a=patterns[i],s=deskSpec[i];
 return {original:i, name:a.name,n:a.n,pal:[...tones(a,pages[i].theme),...s.colors.slice(4)],map:s.goal}
}
function frames9(active=null,back=null){
 const legacy=pages.findIndex(q=>q.won);
 const t=active||all8().find(complete8)||(legacy>=0?original9(legacy):postToday9());
 let frame=1,choice=inClub9?vault9.profile.choice:null;
 const options=[['ad_once','看一次广告，使用一次'],['pack_6','6 元买断两款'],['free','只用免费相框']];
 panel9('相框工坊','<img id="framed9" alt="相框预览"><div class="chips8" id="chooseFrame9"></div><p id="frameHint9"></p><div class="row9">'+btn9('return','返回')+'<a id="collect9" class="deep9" download>保存图片</a>'+btn9('stamp','去集章','deep9')+'</div>'+
 '<details class="poll9"><summary>未来的相框，你想怎么解锁？</summary><p>意向调查，可跳过。不会播放广告、下单或扣款，不影响集章。</p><div id="options9"></div><p>'+(inClub9?'自愿提交，仅保存此档案的最新选择和时间。可随时撤回。':'游客可预览选项。仅在云档案中可提交。')+'</p>'+
 (inClub9?'<div class="row9">'+btn9('clearVote','撤回')+btn9('vote','提交选择','deep9')+'</div>':'')+'</details>');
 const art=byId8('framed9'),save=byId8('collect9');
 const holder=byId8('chooseFrame9');
 function paint(){
  const owns=marks9()>=goals9[frame],finished=t.original!==undefined||complete8(t),can=owns&&finished;
  art.src=gift8(t,0,t.original!==undefined?-1:rec8(t).stamp,frame);
  [...holder.children].forEach((b,j)=>pair8(b,j===frame));
  save.hidden=!can;byId8('stamp9').hidden=can;
  byId8('frameHint9').textContent=(finished?t.name:'示例 · '+t.name)+'　'+(owns?(finished?'可保存明信片':'先拼好一幅再保存'):'累计 '+goals9[frame]+' 天解锁，已有 '+marks9()+' 天');
  if(can)offerPrint(save,art,t.name+'-'+frameStyle9[frame]+'.png');
  else save.removeAttribute('href');
 }
 frameStyle9.forEach((x,j)=>holder.append(button8(x,()=>{frame=j;paint()})));paint();
 tap9('return',()=>back?back():profile9());tap9('stamp',playDaily9);
 const poll=byId8('options9');
 function redraw(){
   [...poll.children].forEach((b,i)=>pair8(b,choice===options[i][0]));
   if(inClub9){
    byId8('clearVote9').disabled=!vault9.profile.choice;
    byId8('vote9').disabled=!choice||choice===vault9.profile.choice
   }
 }
 options.forEach(([id,label])=>poll.append(button8(label,()=>{choice=id;redraw();bar9('')})));redraw();
 function vote(v){
   change9('vote',{choice:v},out=>{
    vault9.apply(out.profile);choice=out.profile.choice;
    queueMicrotask(redraw);bar9(v?'已保存偏好，没有产生费用。':'已撤回偏好。')
   })
 }
 tap9('vote',()=>vote(choice));tap9('clearVote',()=>vote(null))
}
function frameButton9(parent,t,back){
 const b=button8('相框工坊',()=>frames9(typeof t==='function'?t():t,back));
 b.className='textbtn';parent.append(b)
}
mountPostcardFrame=i=>frameButton9(body,()=>original9(i),()=>postcard(i));
at8('me9',()=>profile9());
badge9();


if([0,1,2].includes(book8.chapter))chapter=book8.chapter;
progress8();
const last8=get8(book8.current);

const Voyage10=byId8("harbor")?.hasAttribute?.("data-launch")?(()=>{

// scenery
const { mix } = IB.random;
const { palette,art,guides,places,cast,letters,rows,minis,tinyPlaces,animals,freeform,allKeys,generated,pattern,grid,choose,islandName,advance,errand } = IB.route;
let activeImages={};
const seas={
      day:['#65cbea','#fff0cc','#fed45a','#179ccc','#49daca','#91e8ce','#81b9be','#fffdf3'],
      sun:['#ffaf96','#ffebbb','#fff1a2','#438fb6','#51c5c2','#ffe59f','#ac8391','#ffe8cc'],
      night:['#303b80','#d199bd','#fff3aa','#34457d','#267d9c','#29aaa9','#615985','#e8d6ff'],
      dawn:['#788bd4','#ffe3d0','#fff1a6','#4b86b7','#43c9c4','#b9e4be','#827cb3','#fce6ee']
    };
    const tau=Math.PI*2;
    const cache=new Map();
    function image(key){
      if(cache.has(key))return cache.get(key);
      const rows=activeImages[key]||art[key],w=Math.max(...rows.map(s=>s.length)),pic=document.createElement('canvas');
      pic.width=w*24+12;pic.height=rows.length*24+14;const g=pic.getContext('2d');
      for(let pass=0;pass<2;pass++)rows.forEach((row,j)=>[...row].forEach((c,i)=>{
        if(c==='.')return;
        const x=i*24+18,y=j*24+16;
        function dot(a,b,r,fill){g.fillStyle=fill;g.beginPath();g.arc(a,b,r,0,tau);g.fill()}
        if(!pass){dot(x,y+2,14.1,'#183956');return}
        dot(x,y+2,11.9,(activeImages[key]?.tones||palette)[c]);dot(x,y+2,11.9,'#151e474a');dot(x,y-.4,11.65,(activeImages[key]?.tones||palette)[c]);
        dot(x,y,4.7,c==='D'?'#25485e':'#ffffff69');dot(x,y-.85,4.1,(activeImages[key]?.tones||palette)[c]);dot(x,y-.85,4.1,'#101b3985');
        g.strokeStyle='#ffffff85';g.lineWidth=2.3;g.lineCap='round';g.beginPath();g.arc(x,y-.3,9,3.65,4.95);g.stroke()
      }));
      cache.set(key,pic);return pic
    }
    function swatch(k){
      const cv=document.createElement('canvas'),g=cv.getContext('2d'),obj=image(k);
      cv.width=cv.height=180;cv.setAttribute('aria-hidden','true');const z=162/Math.max(obj.width,obj.height);
      g.drawImage(obj,(180-z*obj.width)/2,(180-z*obj.height)/2,obj.width*z,obj.height*z);
      return cv
    }
    function scene(win,s,num,seed){
      const c=win.getContext('2d');
      cache.clear();
      const images={[s.place]:s.place&&pattern(s.place,num,seed),[s.friend]:s.friend&&pattern(s.friend,num,seed),[s.guide]:pattern(s.guide,Math.max(0,num-1),seed)};
      activeImages=images;
      c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,420,238);
      if(!(num%2)){c.translate(420,0);c.scale(-1,1)}
      let randomSeed=mix(seed,num,3)%2147483646+1;
      function rnd(){randomSeed=randomSeed*16807%2147483647;return randomSeed/2147483647}
      const which=['tower','moon','rocket'].includes(s.place)?'night':s.place==='palm'?'sun':s.guide==='jelly'?'dawn':['day','sun','day','dawn'][(num-1)%4];
      const dark=which==='night';
      const [sky,haze,sun,sea,shallow,tide,far,cloud]=seas[which];
      function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
      function oval(x,y,w,h,color,angle=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()}
      function stroke(pts,color,width){c.beginPath();c.moveTo(...pts[0]);for(const a of pts.slice(1))a.length===2?c.lineTo(...a):c.quadraticCurveTo(...a);c.strokeStyle=color;c.lineCap='round';c.lineWidth=width;c.stroke()}
      function poly(pts,color){c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);for(const a of pts.slice(1))a.length===2?c.lineTo(...a):c.quadraticCurveTo(...a);c.closePath();c.fill()}
      function grad(a,b,colors){const g=c.createLinearGradient(0,a,0,b);colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g}
      function star(x,y,z,fill){poly([[x,y-z],[x+z*.23,y-z*.22],[x+.85*z,y],[x+.22*z,y+.25*z],[x,y+z],[x-.22*z,y+.25*z],[x-.85*z,y],[x-.22*z,y-.22*z]],fill)}
      function sprite(k,x,bottom,maxW,maxH,angle=0){
        const img=image(k),z=Math.min(maxH/img.height,maxW/img.width),w=z*img.width,h=z*img.height;
        c.save();c.translate(x,bottom-h*.5);if(!(num%2))c.scale(-1,1);c.rotate(angle);c.shadowOffsetY=5;c.shadowBlur=5;c.shadowColor='#15244438';c.drawImage(img,-w/2,-h/2,w,h);c.restore()
      }
      rect(0,0,420,122,grad(0,120,[sky,haze]));
      const sx=203+Math.sin(num*3.4)*39,sy=which==='sun'?92:49;
      if(!dark){
        oval(sx,sy,38,38,sun+'2c');oval(sx,sy,29,29,sun+'55');oval(sx,sy,23,23,sun);
      }else{
        for(let i=0;i<50;i++)star(rnd()*420,4+rnd()*87,0.8+2.2*rnd(),i%2?'#ffe9a3':'#fff8eb');
      }
      function puff(x,y,z){
        c.save();c.translate(x,y);c.scale(z,z);c.globalAlpha=dark?.23:.91;
        c.beginPath();
        for(const [a,b,r] of [[-30,0,11],[-14,-5,14],[1,-11,19],[24,-4,14],[37,1,8]]){c.moveTo(a+r,b);c.arc(a,b,r,0,tau)}
        c.moveTo(52,4);c.ellipse(1,4,51,6,0,0,tau);c.fillStyle=cloud;c.fill();c.restore()
      }
      puff(29,76,1.03);puff(115,68,.52);puff(371,55,.95);puff(260,86,.42);
      for(const [x,y,z] of [[240,38,5],[258,29,7],[277,42,4]]){
        stroke([[x-z,y],[x-2,y-1,x,y+3],[x+2,y-1,x+z,y]],dark?'#fff0c6':'#39718a',1.7)
      }
      poly([[-5,108],[18,76,57,94],[89,105,106,97],[135,72,171,106],[202,103,226,121],[-5,123]],far);
      poly([[222,121],[257,90,288,100],[317,112,353,88],[392,67,425,84],[425,125]],far);
      rect(0,117,420,121,grad(117,238,[sea,shallow,tide]));
      stroke([[0,118],[420,118]],'#fffce980',1.2);
      for(let i=0;i<98;i++){
        let x=rnd()*440-10,y=rnd()*120+119;
        oval(x,y,2+rnd()*13,.45+rnd()*.6,i%3?'#fffee734':'#12576c24')
      }
      for(let i=0;i<17;i++)oval(sx+rnd()*42-21,120+i*5.3,rnd()*15+2,.9,'#fffad899');
      function reef(x,y,z){
        c.save();c.translate(x,y);c.scale(z,z);
        oval(0,4,94,18,'#fffde151');oval(0,2,85,16,dark?'#386a83':'#70dcd0');oval(-1,0,84,14,'#fff7d7');oval(0,0,81,12,dark?'#b98277':'#e6b276');
        oval(0,-4,81,13,dark?'#edc386':'#ffdf9f');oval(3,-8,70,12,dark?'#ffda99':'#ffedbd');
        for(let i=0;i<22;i++)oval(rnd()*118-59,rnd()*12-7,.7+rnd(),.8,'#bf85495c');c.restore()
      }
      function leaves(x,y,z){
        for(let i=-2;i<=2;i++){
          const a=i*.57-.07,dx=Math.sin(a)*z,dy=-Math.cos(a)*z;
          const hue=dark?['#215967','#29917f','#54b392']:['#268775','#4eb878','#99d963'];
          oval(x+dx*.55,y+dy*.55,z*.26,z*.7,hue[(i+2)%3],a);
          stroke([[x,y],[x+dx*.8,y+dy*.8]],'#164e595c',z*.055)
        }
      }
      function frond(x,y,size,tilt){
        c.save();c.translate(x,y);c.scale(size,size);c.rotate(tilt);
        stroke([[0,0],[15,-29,3,-61]],'#7e503f',6);
        stroke([[-1,-1],[13,-29,1,-61]],'#e59451',3);
        c.translate(2,-60);
        for(const [i,a] of [-.9,-.4,.07,.54,1].entries()){
          const u=Math.sin(a*1.9)*36,v=(Math.abs(a)-.36)*32;
          poly([[0,0],[u*.6-4,v-24,u,v],[u*.6+2,v-7,0,4]],(dark?['#1a5661','#1d8274','#51ae8a']:['#10736c','#25a27b','#69c76c'])[i%3]);
        }
        oval(2,2,4,4,'#ae6842');oval(-4,5,4,4,'#c78045');c.restore()
      }
      if(s.place==='tower'){
        const beam=c.createLinearGradient(120,0,319,0);beam.addColorStop(0,'#fff5a500');beam.addColorStop(1,'#fff5a5cf');
        poly([[320,68],[120,54],[120,114]],beam)
      }
      const shore=335+Math.sin(num*1.8)*13;
      reef(shore,141,.91);leaves(shore+44,132,19);leaves(shore-43,135,11);
      if(!s.place||['moon','rocket','balloon','boat'].includes(s.place)){
        frond(shore+24,129,.74,-.21);frond(shore+43,132,.52,.1)
      }
      if(s.place){
        const k=s.place;
        if(k==='boat'){
          oval(316,159,63,5,'#0549624d');sprite(k,316,160,102,94,.025);
          stroke([[246,158],[275,163,305,162],[338,164,374,155]],'#fff9da',2.8)
        }else if(['moon','rocket','balloon'].includes(k)){
          sprite(k,311,114,90,99,k==='rocket'?.4:0);star(257,74,6,'#fff6d6');star(365,29,4,'#ffebac')
        }else{
          oval(shore-10,133,42,5,'#6339493b');sprite(k,shore-10,133,94,100);
          if(k==='tower')star(shore-10,66,10,'#fff3a6')
        }
      }else{
        stroke([[shore-15,131],[shore-15,93]],'#735645',2.3);
        poly([[shore-14,93],[shore+11,99],[shore-14,105]],'#ff734c');
      }
      if(['jelly','whale','turtle'].includes(s.guide)){
        reef(6,159,.82);frond(16,150,1.06,.1);leaves(28,150,14);
        oval(106,186,75,8,'#0c7a8c44');oval(106,184,61,7,'#d2ffff8c');
        sprite(s.guide,106,186,121,103,.07);
        for(const [x,y] of [[164,173],[56,153],[126,200],[66,186]])stroke([[x-11,y],[x-4,y+4,x,y],[x+7,y+4,x+13,y-2]],'#fffde7ec',2);
        for(const [x,y] of [[185,123],[170,142],[53,127]])star(x,y,4,'#fffde7');
      }else{
        reef(79,186,1.44);frond(22,168,1.21,.08);leaves(48,166,24);leaves(15,174,14);leaves(160,171,17);
        oval(103,185,58,7,'#914f3b3d');sprite(s.guide,103,185,106,107,-.055);
        for(let i=0;i<3;i++){
          const x=[25,44,163][i],y=[179,172,181][i];
          for(let j=0;j<5;j++)oval(x+Math.sin(j*tau/5)*4,y+Math.cos(j*tau/5)*4,3,3,i===1?'#fffde7':'#ff8a69');
          oval(x,y,2,2,'#ffcb44')
        }
      }
      for(let j=0;j<5;j++){
        const x=10+j*95,y=224-4*(j%3);
        stroke([[x-24,y],[x-16,y+8,x-8,y],[x,y+8,x+8,y]],'#fffbe8a0',2)
      }
      if(s.friend){
        for(let i=0;i<20;i++){
          const t=i/19,x=155+169*t,y=191-30*t+Math.sin(t*5.8)*13;
          oval(x,y,2.5,2.1,'#fff3c2');oval(x,y,.93,.64,sea)
        }
        oval(246,217,55,6,'#12475844');sprite(s.friend,246,218,97,81,.08);
        for(const [x,y] of [[192,162],[294,192],[211,138],[279,154]])star(x,y,5,'#fffdc4');
        stroke([[202,217],[209,221,221,217],[235,220,240,217]],'#fffde3',2)
      }else{
        for(const [x,y] of [[214,156],[254,197],[345,186],[53,215]])star(x,y,4.8,'#fffde6')
      }
      if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)rect(0,0,420,238,'#192a4320');
      win.setAttribute('aria-label',[guides[s.guide][0],s.place&&places[s.place][0],s.friend&&guides[s.friend][0]].filter(Boolean).join('、')+'组成的海岛')
    }
    function frank(cv,item,goal){
 const c=cv.getContext('2d');
 c.save();c.setTransform(3,0,0,3,0,0);c.translate(item.i%2?377:43,40);c.rotate(-.18);
 c.fillStyle='#fffaf0f2';c.strokeStyle=goal.ink;c.lineWidth=1.8;
 c.beginPath();c.arc(0,0,29,0,tau);c.fill();c.stroke();
 c.beginPath();c.setLineDash([1.55,2]);c.lineWidth=1.3;c.arc(0,0,25.5,0,tau);c.stroke();c.setLineDash([]);
 c.fillStyle=goal.ink;c.font='bold 11px sans-serif';c.textAlign='center';
 c.fillText(goal.title,0,4,40);c.font='bold 7px sans-serif';c.fillText('No. '+item.i,0,15,30);
 for(let x=-1;x<=1;x++){
   c.beginPath();const size=x===0?5:2;
   for(let j=0;j<8;j++){const a=j*tau/8,r=j%2?.4*size:size;c.lineTo(x*10+Math.sin(a)*r,-10+Math.cos(a)*r)}
   c.closePath();c.fill()
 }
 c.restore()
}

// Large originals keep a single master palette and logical coordinates.
// A new master only needs one entry in the catalogue. Empty regions are skipped.
const originals11={"peach":{"short":"仙桃","version":1,"series":"西游","sprite":0,"art":{"format":"island-beads/master-grid-81","name":"瑶池仙桃","n":81,"pal":["#480a29","#f63360","#fd5375","#ff8a9e","#ffbab1","#fff6d5","#ffd83b","#e98b12","#29bd6b","#066241"],"colorNames":["紫墨","桃红","玫红","粉桃","水蜜","奶白","明黄","琥珀","嫩绿","松绿"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCDDDBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCBBBDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCBDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCBBEEDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCBBBBEEDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBEEEEDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBEEEEDDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBEEEEEEDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBEEEEEEEDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBEEEEEEEEEDDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBFEEEEEEEEEEDDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBFFEEEEEEEEEEEEDDDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBFFEEEEEEEEEEEEEEDDDDDDDDDDDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBFFFEEEEEEEEEEEEEEEEDDDDDDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBFFFEEEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFFEEEGGGGEEEEEEEEEEEEEDDDDEDDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFFEEEGGGGGGEEEEEEEEEEEEEDDDEEEDDDDDDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFEEEGGGGGGGGEEEEEEEEEEEEEDDDEEEEEDDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBFFFEEEGGGGGGGGEEEEEEEEEEEEEDDDEEEEEEEEDDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBFFFEEEGGGGGGGGEEEEEEEEEEEEEEDDDEEEEEEEEEEDDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAABBBFFEEEEGGGGGGGGEEEEEEEEEEEEEEDDDEEEEEEEEEEEEEDDDDDDBBBAAAAAAAAAAAAAAAAAAAAAAAABBBFFEEEEGGGGGGGGEEEEEEEEEEEEEEEDDEEEEEEEEEEEEEEEDDDDDBBBBAAAAAAAAAAAAAAAAAAAAAABBBFFEEEEGGGGGGGGEEEEEEEEEEEEEEEDDEEEEEEEEEEEEEEEEEDDDDDBBBAAAAAAAAAAAAAAAAAAAAABBBFFEEEEGGGGGGGGEEEEEEEEEEEEEEEEDEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAAAAAAAAABBBFFEGEEGGGGGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAAAAAAABBBFFEGGEEGGGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDDBBBAAAAAAAAAAAAAAAAABBBFFEGGGEEEGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAAAAABBBFFGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAAAABBBFFFGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDDBBBAAAAAAAAAAAAAAABBBFFGGGEGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAABBBFFFGGEEGGGEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEDDDDBBBBAAAAAAAAAAAAABBBFFFFFEGGGGEEEEEEEEEEEEEEEECEEEEEEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDBBBAAAAAAAAAAAABBBFFFFFFEGGGEEEEEEEEEEEEEEEECCEEEEEEEEEEEEEEEEEEEDDDDDDDDDDDCDDDDBBBAAAAAAAAAAAABBBFFFFFFGGGGEEEEEEEEEEEEEEECCEEEEEEEEEEEEEEEEEEDDDDDDDDDDDDDCCDDDBBBAAAAAAAAAAAABBBFFFFFFGGGEEEEEEEEEEEEEEECCCEEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDCCCDDBBBAAAAAAAAAAAABBBFFFFFFFGEEEEEEEEEEEEEEEECCEEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDCCCCDBBBBAAAAAAAAAAABBFFFFFFFFFEEEEEEEEEEEEEEECCCEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDCCCCCDBBBAAAAAAAAAAAABBFFFFFFFFFFFEEEEEEEEEEEECCCEEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDDCCCCCCBBBAAAAAAAAAAABBBFFFFFFFFFFFFEEEEEEEEEEECCCEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDDDCCCCCCBBBAAAAAAAAAAABBBFFFFFFFFFFFFFFEEEEEEEECCCCEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDDDCCCCCCBBBAAAAAAAAAAABBBFFFFFFFFFFFFFFFFFEEEEECCCEEEEEEEEEEEEEEEDDDDDDDDDDDDDDDDDCCCCCCCBBBAAAAAAAABBAABBFFFEFFFFFFFFFFFFFFEEEECCCFEEEEEEEEEEEDDDDDDDDDDDDDDDDDDDDCCCCCCCBBBABBAAAAABBBABBFFEEFFFFFFFFFFFFFFFEECCCCFFEEEEEEEEDDDDDDDDDDDDDDDDDDDDDCCCCCCCBBBABBBBAAABBBBBBBFFEEFFFFFFFFFFFFFFFFFCCCCFFFEEEEEDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCBBBABBBBAAABBHBBBBBEEEEFFFFFFFFFFFFFFFFCCCCFFFFFEEDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCCBBBBBJBBAAABBJHBBBBEEEDDFFFFFFFFFFFFFFFCCCCFFFFFFDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCCBBBBBBJBBAABBJJHHBBBBEDDDFFFFFFFFFFFFFFFCCCFFFFFFDDDDDDDDDDDDDDDDDDDDDDDCCCCCCCCBBBBBBJJBBAABBJJJHHBBBBDDDDDFFFFFFFFFFFFFCCCFFFFFDDDDDDDDDDDDDDDDDDDDDBBBBBBBBBBBBBBBHHJJBBAABBJJJJHHHBBBBBBDEFFFFFFFFFFFFCCCCFFFDDDDDDDDDDDDDDDDDDBBBBBBBBBBBBBBBBBHHJJJJBBAABBJJJJJHHHHBBBBBBBBBBBFFFFFFFCCCCFFFEEDDDDDDDDDDDDDDBBBBBHHHHHHHHHHHHHHHJJJJJBBAABBJJJJJJJHHHHHHHBBBBBBBBBFFFFCCCCFFEEEDDDDDDDDDDDDBBBBHHHHHHHHHHHHHHHJJJJJJJJBBAABBJJJJJJJJJHHHHHHHHHHHBBBBBFFCCCCFFEEDDDDDDDDDDDBBBBHHHJJJJJHHHHHJJJJJJJJJJJJBBAABBJJJJJJJJJJJHHHHHHHHHHHHBBBBCCCCFFEEDDDDDDDDDDBBBHJJJJJJJJJHHHHHJJJJJJJJJJJJBBAABBJJJJJJJJJJJHHHHHHJJJJJJHHBBBCCCCEEDDDDDDDDDDBBBJJJJJJJJJJJHHHJJJJJJJJJJJJJBBBAABBJJJJJJJJJJJJHHHHHJJJJJJJJJBBBCCCEEBBBBBBDDDBBBJJJJJJJJJJJHHHJJJJJJJJJJJJJJBBBAABBBJJJJKJJJJJJJHHHHJJJJJJJJJJBBCCCBBBBBBBBBDDBBJJJJJJJJJJJJJJJJJJJJKKKJJJJJJBBAAAABBJJJJKKJJJJJJJJHHHJJJJJJJJJJBBCBBBHHHHHBBBBBBJJJJJJKKJJJJJJJKKKKKKKJJJJJJJBBAAAABBJJJJJKKJJJJJJJJJHJJKJJJJJJJBBBBHHGHHHHHHBBBJJJJJJKKJJJJJKKKKKKKKKJJJJJJJBBBAAAABBBJJJJJKKKJJJJJJJJJJKKJJJJJJJBBHHGGGHHHHHHBBJJJJJKKKJJJKKKKKKKKJJJJJJJJJJBBAAAAAABBJJJJJJKKKKKKKJJJJJJKKJJJJJJBBHGGGHHHHHHHBBJJJJJKKJJKKKKKKJJJJJJJJJJJJJBBBAAAAAABBBJJJJJJJKKKKKKKKKKJKKKJBBBBBBHGGHHHHIIHHHBBBBBKKKKKKKKKJJJJJJJJJJJJJJJBBBAAAAAAABBBJJJJJJJJJKKKKKKKKKKBBBBBBBBHHHHHIBBBBBHBBBBBBBKKKKKJJJJJJJJJJJJJJJJBBBAAAAAAAAABBJJJJJJJJJJJJKKKKKKBBBGGGGGBHHHHIBBBBBBBHHHHHBBBKKKKKKKKJJJJJJJKKJJJBBAAAAAAAAAABBBJJJJJJJJKKKKKKKKBBGGGGHHHHHHHHBBHHHHBBHHHHHHBBKKKKKKKKKKKKKKKKJJJBBBAAAAAAAAAAABBBJJJJJKKKKKKKKKBBGGGGHHHHHHHHHBHHHHHHBBHHHHHHBBKKKKKKKKKKKKKKKJJBBBAAAAAAAAAAAAABBBBJJKKKKKKKKKKBBHGGHHIIBHHHHHBHHHHHHBBHHHHHHBBBBBKKKKKKKKKKKJJBBBAAAAAAAAAAAAAAABBBBBJKKKKKKKKBBHHHHHIBBBBBHHHHHHHBHBBHHHHHHHBBBBBBBKKKKKKKKJJBBBAAAAAAAAAAAAAAAAABBBBBBBBBKBBBBBHHHHIBBHHHBBHHHHHHBBBBHHHHHHHBBHHHHBBBKKKKKJBBBBAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBHHHHHIBHHHHBBHHHHHHHHHHHHHHHHBBHHHHHHBBKKKJJBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBHHHHHHHHHHHBBHHHHBIHHHHHHHHHHIIBBBBIIIIIHHHBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBHHHHHHHHHHHHHHHBBIIHHHHHHHHIIBBIIIIIIBBBBHHBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBHHHBBBHHHHHHHBBIIIIIIIIIIIIBBIIIIBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBHHBBBBBIIIIIIIIIBBBBBBBBBBAAAABBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBAABBBBBBBBBBBBIIIIIBBBBBBBBBBAAAAAAABBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAABBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"瑶池仙桃","n":27,"pal":["#480a29","#f63360","#fd5375","#ff8a9e","#ffbab1","#fff6d5","#ffd83b","#e98b12","#29bd6b","#066241"],"colorNames":["紫墨","桃红","玫红","粉桃","水蜜","奶白","明黄","琥珀","嫩绿","松绿"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,2,2,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,0,2,2,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,3,3,2,2,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,3,3,3,2,2,2,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,3,3,3,3,3,2,2,2,2,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,4,3,5,5,3,3,3,3,2,2,2,2,2,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,4,5,5,5,3,3,3,3,3,2,3,3,3,2,2,0,-1,-1,-1,-1,-1,-1,-1,-1,0,0,3,5,5,5,3,3,3,3,3,2,3,3,3,3,3,2,2,0,-1,-1,-1,-1,-1,-1,-1,0,4,3,5,5,3,3,3,3,3,3,3,3,3,3,3,3,3,2,0,0,-1,-1,-1,-1,-1,0,4,5,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,2,2,0,-1,-1,-1,-1,0,0,4,3,5,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,2,2,0,0,-1,-1,-1,0,4,4,5,5,3,3,3,3,3,3,3,3,3,3,3,2,2,2,2,2,1,0,0,-1,-1,-1,0,4,4,4,3,3,3,3,3,1,3,3,3,3,3,2,2,2,2,2,2,1,0,0,-1,-1,-1,0,4,4,4,4,4,3,3,1,1,3,3,3,3,3,2,2,2,2,2,1,1,0,0,-1,-1,0,0,4,4,4,4,4,4,3,1,4,3,3,3,2,2,2,2,2,2,2,1,1,0,0,0,0,8,0,3,2,4,4,4,4,4,1,4,4,2,2,2,2,2,2,2,2,1,1,1,0,0,0,0,8,6,0,0,0,4,4,4,4,1,4,4,2,2,2,2,2,0,0,0,0,0,0,6,8,0,0,8,8,8,6,6,6,0,0,4,1,4,3,2,2,2,2,0,8,8,6,6,8,8,8,8,0,0,8,8,8,8,6,8,8,8,0,1,1,0,0,2,2,0,8,8,8,6,8,8,8,8,8,0,0,8,8,9,8,8,8,8,8,8,0,0,6,6,6,0,8,8,8,8,9,9,9,8,8,8,0,-1,0,8,8,9,9,9,9,9,8,0,6,5,6,6,0,0,9,9,9,8,8,8,8,8,0,-1,-1,0,0,8,8,9,9,9,0,5,6,6,6,6,6,6,6,0,9,9,9,9,9,8,0,0,-1,-1,-1,0,0,9,9,9,0,6,6,0,6,6,6,6,0,6,6,0,0,9,9,9,0,0,-1,-1,-1,-1,-1,-1,0,0,0,6,6,6,6,0,6,6,6,6,0,0,7,6,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,7,7,7,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"cloud":{"short":"祥云","version":1,"series":"西游","sprite":1,"art":{"format":"island-beads/master-grid-81","name":"七彩祥云","n":81,"pal":["#570827","#f72244","#b90d2d","#ffd228","#fff9ba","#ef8b0b","#05bc9f","#79fcd9","#005d54","#ffe370"],"colorNames":["绛紫","朱红","枣红","金黄","奶黄","橙金","青绿","薄荷","墨绿","蜜黄"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCKBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCKKBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCCCKKKBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCCCCKKKBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBABBCCCCCCCCCCCCCCCKKKKBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBKBBBBBBBBBBBBCCCCCBBBBBBBBBBKKKCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBKKKCCCCCCCCCCCCBBBCCCCBBAAAAAABBBBBBKCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBKKKKCCCCCCCCCCCCCCCCCCCCBBAAAAAAAAAABBBBCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBKKKCCCCCCCCCCCCCCCBBBBBBBBBAAAAAAAAAAAABBBCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKKCCCCCCCCCCCCCCBBBBBBBBBBBBBBAAAAAAAAAAABBBCCBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKCCCCCCCCCCCCCBBBBBBFFKKKEEEBBBBBAAAAAAAAABDDBCBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKCCCCCCCCCCCCCBBBBFFFEEEEEEEEEEEBBBAAAAAAABBDDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKCCCCCCCCCCCCCBBBFFFEEEEEEEEEEEEEEBBBAAAAAABBDDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKCCCCCCCCCCCCBBBBFFEEFFFFFFEEEEEEEEEBBBAAAABBDDDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBKKCCBBBCCCCCCCBBFFFFFFFFFFFFEEEEEEEEEGBBAABBBDDDDDBBAAAAAAAAAAAAAAAAAAAAAAAAAABBKKBBBBBBBBBBCCBBBFFFFFFFFFFFEEEEEEEEEEGGBBBBBDDDDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAABKBBBAAAAAAABBBBBBFFEFFFFFFEEEEEEEEEEEEEGGBBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAABBBBAAAAAAAAAAABBBFFEEFFFFFEEEEEEEEEEEEEEGGBBBBKKKBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAABBAAAAAAAAAAAAAABBFEEEFFFEEEEEEEEEEEEEEEEEEEBKKKKKKKBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBAAAAAAAAAAAAABBFFEEEFFEEEEEEEEEGGGGGGEEEEEEKKKEEEKKKBBBAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAABBBBBBBBFFEFEEEEEEEEEEGGGGGGGGGEEEEEEEEEEEEEEKBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBFEEFFFEEEEEEEGGGGGGGGGBBBBBEEEEEEEEEEEGBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFFKKKKEEEFFFEEEEEEGGGGGGGBBBBBBBBBBEEEEEEEEEGGBBAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFEEEEEEEEEEEEEEEEEEGGGGGGBBBBFFFEEEBBBEEEEEEEEEGBBBBAAAAAAAAAAAAAAAAAAAAAAABBBFFEEEEEEEEEEEEEEEEEEEEGGGGGBBBFFFFEEEEEEBBEEEEEEEEGBBBBBBAAAAAAAAAAAAAAAAAAAAABBBFEEEEEEEEEEEEEEEEEEEEEGGGGBBGEFFFEEEEEEEEBBEEEEEEEGBBEEBBBAAAAAAAAAAAAAAAAAAABBBFEEEEEEGGEEGGEEEEEEEEEEGGGBBGEEFFEEEEEEEEEBBEEEEEEEGGBEEEBBBAAAAAAAAAAAAAAAABBBBFEEGGGGGGGGGGGGGGEEEEEEEGGGBBGEEEEEEEEBEEEEBBEEEEEEGGGBEEEEBBAAAAAAAAAAAABBBBBBBBFGGGGGGGGGGGGGGGGGGEEEEEGGGBGEEEEEEEEEBEEEEBBEEEEEEGGBBEEEEEBBAAAAAAAAAABBBBFEEBBGGGGGGGGGGGBBBBBBGGGEEEGGGBBGEEEEEEEEEBBEEBBBEEEEEGGGBEEEEEEBBAAAAAAAAABBBFEEEEEEGGGGGGGGBBBBBBBBBBBGGEGGGGBBGEEEEEEEEEBBBBBBEEEEGGGGGBEEEEEEEBBAAAAAAABBFEEFFFFEEGEEEGGGBBFFFFFFFFFBBBGGGGGBBGGEEEEEEEEEBBBBEEEEGGGGGBEEEEEEEEBBAAAAAABBFEEFFFFFEEEEEEEBBBFFFFFFFFFFFFBBGGGGGBGGGEEEEEEEEEEEEEEEGGGGGGEEEEEEEEEBBAAAAAABBEEFFFFFEEEEEEEEBBFFFEEEEEEEEFFFBBGGGGBBGGEEEEEEEEEEEEEEGGGGGGGGGGGGEEEEEBBAAAABBFEFFFFEEEEEEEEEBBFFEEEEEEEEEEEEFFBBGGGBBGGGGEEEEEEEEEEEGGGGGGGGGGGGGGEEEEBBAAAABBEEFFFEEEEEEEEEEBFFEEEEEEEEEEEEEEEFBBGGGBBGGGGGGEEEEEGGGGGGGGGGBBBBBBBGGGBBBAAAABBEEEEEEEEEEEEEEEBFFEEEEEEEEEEEEEEEEBBBBBBBBBGGGGGGGGGGGGGGGGBBBBBEEEBBBBGGBBAAABBKEEEEEEEEEEEEEEEBFEEEEBBBEEEEEEEEEEEBBKKKKKBBBGGGGGGGGGGGBBBBEEEEEEEEEEBBBBAAAABBKEEEEEEEEEEGGEEEBFEEEEEEBBEEEEEEEEGEBBKKKKKKBBBBBBBBGGGBBBEEEEEECCCCCEEEEBBAAAABBBEEEEEEEGGGGEEEEBBEEEEEEEBEEEEEEEEGGEBKKKKKKKKBBBBBBBBBBEEEECCCCCCCCCCCCCEBBAAAABBGEEEEEGGGGGEEEEBBEEEEEEBBEEEEEEEEGGEBEEEEEKKKKBGGGBBBEEEECCCCCCCCCCCCCCCDBBAAAABBGGEEEGGGGGGEEEEEBBBEEBBBBEEEEEEEGGGBEEEEEEEEKKBBGBBEEECCCCCCCCCCCCCCCCCCDDBAAAABBBGGGEGGGGGGEEEEEEBBBBBBBEEEEEEEGGGGBEEEEEEEEEKBBBBEECCCCCCCCCCCCCCCCCCCCDDBBAAAABBBGGGGGGGBBEEEEEEEEEEEEEEEEEEGGGGGGEEEEEEEEEEEBBEECCCCCCCCCCCCCCCCCCCCCCDDBBAAAAABBBGGGGGGGBGEEEEEEEEEEEEEGGGGGGGGGEEEEEEEEEEEBBECCCCCCCCCCCCCCCCCCCCCCCCCDBBAAAAAABBBBBGGGBBGGEEEEEEEEEEEEGGGGGGGGEEEEEEEEEEBBBCCCCCCCCCCCCCCCCCCCCCCCCCCCDBAAAAAAAABBBBBBBBBBGGEEEEEEEEEEGGGGGGGEEEEEEGGGGGBBCCCCCCCCCCCCCCCBBBBBBBCCCCCCCDBAAAAAAAAAAABBBBDDBBGGGGEEEEGGGGGGEEEEEEEEEGGGGGBBCCCCCCCCCCCBBBBBBBEEEBBBBBCCCCDBAAAAAAAAAABBBDDDDDBBGGGGGGGGGGGGGGEEEEEEEGGGGBBCCCCCCCCCCCBBBBEEEEEEEEEGBBDBBCCDBAAAAAAAABBBCDDDDDDDBBBGGGGGGGGBGGGGGGGGGGGGGBBCCCCCCCCCBBBBGGGEEEEEEEEEGBBDDBBCCBAAAAAAABBBCCBDDDDDDBBBBBBBBBBBBGGGGGGGGGGGBBBCCCCCCCCBBBGGGGGGGGEEEEEGGBBBDDDDBCBAAAAAAABBCCCCBDDDBBBBABBBBBBBBBBGGGGGGGGGBBCCCCCCCBBBGGGGGGGGGGGGGGGGGGBBBDDDDBBBAAAAAABBCCCCCBBDBBBAAAAAAAAAAABBBGGGGGGBBCCCCCCCBBBGGGBBBBBBBBGGGGGGGGBBBBDDDDBBBAAAAAABCCCCCCCBBBBAAAAAAAAAAAAABBBBBBBBBCCCCCCBBBGGGBBBIIIIIBBBGGGGGBBBABDDDDDBBBAAAAABBCCCCCCCCBBBAAAAAAAAAAAAAABBBBBBCCCCCCBBBGGGGBBIIIIIIIIIBBGGBBBBABBDDDDDBBAAAAAABBCCCCCCCCCCBBBBBAAAAABBBBBBBBKCCCCCCCBBBBBBBBIIIIIIIIIIIIBBBBBAAABBDDDDBBAAAAAAABBKCCCCCCCCCCCBBBBBBBBBBBBBKKCCCCCCCBBBBBBBBBBIIIIIHHHHIIIIBBAAAABBDDDDBBBAAAAAAABBKCCCCCCCCCCCCCCCCCCCCCKKKCCCCCCCBBBBAABBBBBIIIIIHHHHHHHIIIBBAABBDDDDBBBAAAAAAAABBEKKCCCCCCCCCCCCCCCCKKKCCCCCCCCBBBBAAAAAAABBIIIIHJJJHHHHIIIBBABBDDDBBBAAAAAAAAAAABBKKKCCCCCCCCCCCCKKKCCCCCCCCCBBBBAAAAAAAAABBIIIIIIIJJHHHHIIBBBBDDDBBBAAAAAAAAAAAAABBKKKKKKKCKKKKKKCCCCCCCCCCBBBBAABBBBBBAAABBIIIIIIIIJHHHHIIBBBDBBBBAAAAAAAAAAAAAAABBBKKKKKKKKKCCCCCCCCCCCCBBBBAABBBBIIBBBBABBIIIIIIIJJJHHHHIBBBBBBAAAAAAAAAAAAAAAAAAABBBBCCCCCCCCCCCCCCCBBBBBAAABBIIIIIIIIBBABBIIIIIIJJJHHHIIBBAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCCCCCCCCBBBBBAAAAABBIIIIIIIIIIBBABBBBBBBJJJHHHIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBAAAAAAABBIIIIIHIIIIIIBAABBBBBBJJHHHHIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIBBBBBBBBAAAAAAABBBIIIIHHHHHIIIIBBAAAAABJJHHHHIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIHHHHHBBBBBBBBBBBBIIIIBBHHHHIIIBBAAAABBJHHHHIIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIIIHHHHHHHHHHHHBBIIIIIBBHHHIIIBBAABBBJHIHHIIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIIIIHHHHHHHHHHHBIIIIIBBHHHIIIBBBBBBHHHIHIIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIIIIIIHHHHHHHHBBIIIIBHHHHIIIBBBBHHHHIIIIBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBIIIIIIIIIHHHHHBBBBBHHHHHIIBBHHHHHIIIIBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBIIIIHHHHHHHHJJJJJHHHHHIIIBBIIIIIBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBIIIIIHHHHHHHHHHHHHHIIIBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBIIIIIIIHHHHHHHIIIIIBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBIIIIIIIIIIIIIBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBIBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"七彩祥云","n":27,"pal":["#570827","#f72244","#b90d2d","#ffd228","#fff9ba","#ef8b0b","#05bc9f","#79fcd9","#005d54","#ffe370"],"colorNames":["绛紫","朱红","枣红","金黄","奶黄","橙金","青绿","薄荷","墨绿","蜜黄"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,1,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,1,1,0,0,0,9,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,1,1,1,1,1,1,0,0,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,9,1,1,1,1,0,0,3,3,3,0,0,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,9,0,0,1,1,0,4,4,4,3,3,3,0,0,0,2,2,0,-1,-1,-1,-1,-1,-1,-1,-1,0,0,-1,-1,0,0,4,4,4,3,3,3,3,5,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,4,3,3,3,3,5,5,5,3,3,3,3,9,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,3,3,3,4,3,3,5,5,5,0,0,0,3,3,3,5,0,-1,-1,-1,-1,-1,-1,-1,0,0,3,3,3,3,3,3,3,5,0,3,4,3,3,0,3,3,5,0,0,-1,-1,-1,-1,0,0,0,5,5,5,5,5,5,3,3,5,0,3,3,3,3,0,3,3,5,3,3,0,-1,-1,0,4,4,3,3,5,0,4,4,4,0,5,5,5,3,3,3,0,3,3,5,5,3,3,0,-1,0,3,4,3,3,3,0,4,3,3,3,3,0,5,0,5,3,3,3,3,5,5,5,5,5,0,-1,0,3,3,3,3,3,0,3,3,3,3,3,3,0,9,0,5,5,5,5,0,3,3,3,3,0,-1,0,3,3,5,5,3,0,3,3,0,3,3,5,3,3,9,0,0,0,3,1,1,1,1,1,1,0,-1,0,5,5,5,3,3,3,3,3,3,5,5,3,3,3,3,0,1,1,1,1,1,1,1,1,0,-1,-1,0,0,0,5,3,3,3,5,5,5,3,3,5,0,1,1,1,1,1,0,0,1,1,1,0,-1,-1,0,2,2,0,0,5,5,5,5,5,5,5,0,1,1,1,0,5,3,3,3,0,2,1,0,-1,0,1,1,2,0,-1,0,0,0,5,5,0,1,1,1,0,0,0,0,5,5,5,0,2,2,0,-1,0,1,1,1,0,0,0,0,0,0,1,1,0,0,0,0,7,7,7,0,0,0,0,2,0,-1,-1,0,1,1,1,1,1,1,1,1,1,1,0,-1,-1,0,7,7,6,6,7,0,0,2,0,-1,-1,-1,0,0,9,9,1,1,1,1,0,0,0,0,0,0,0,7,7,8,6,6,0,0,0,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,-1,-1,0,7,7,7,0,0,0,8,6,7,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,7,6,6,6,0,0,7,7,6,7,0,-1,0,6,6,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,7,7,6,6,6,0,0,6,7,0,0,6,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,7,6,6,6,7,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"staff":{"short":"金箍棒","version":1,"series":"西游","sprite":2,"art":{"format":"island-beads/master-grid-81","name":"如意金箍棒","n":81,"pal":["#4b0625","#f9243b","#b7072a","#ffd918","#e88904","#fff3c3","#044f55","#00a681","#3ce0ac","#a0ffcd"],"colorNames":["深绛","朱红","胭脂","明黄","琥珀","月白","墨绿","青绿","碧绿","浅玉"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEGGGEEBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAABBEEGGEEEEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBEEEBBBBBBBAAAAAAAAAAAAAAAAAAAAAABEEBBBBEEEEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAABBBEEEEEECCCCCCCBBBBAAAAAAAAAAAAAAAAAAABBDEEEGEBBEEEFBBBAAAAAAAAAAAAAAAAAAAAAAABBBEEEEECCCCCCCCCCCCCBBBAAAAAAAAAAAAAAAAABBEEEGGGEEBEEFFBBAAAAAAAAAAAAAAAAAAAAAABBBEEEECCCCCCCCCCCCCDDDDBBAAAAAAAAAAAAAAABBEEEGGGEEEEBFFFFBBAAAAAAAAAAAAAAAAAAAABBEEEEECCCCCCCCCCCCDDDDDDDBBBAAAAAAAAAAAABBEEEEGGEEEEFFBFFFBBAAAAAAAAAAAAAAAAAAABBEEEEECCCCCCCCCCCCCDDDDDDDDBBBAAAAAAAAABBBBEEEEEEEEEFFFFBFFFBAAAAAAAAAAAAAAAAAAABBEEEECCCCCCCCCCCCCDDDDDDDDDDDBBAAAAAAABBGEBBBBBBBEEEFFFFBFFFBAAAAAAAAAAAAAAAAAABBBBBBBBCCCCCCCCCCCDDDDDDDDDDDDDBBAAAAABBEEEBGGEEEBBEEFFEEEBEEBAAAAAAAAAAAAAAAAAABBBBAABBBCCCCCCCCCCDDDCCCCCCCCDDDBBAAAABEEFEGGEEEEEBBFFFEEEBFBBAAAAAAAAAAAAAAAAAABBAAAAAABCCCCCCCCCCDDBBBCCCCCCCCCBBBBBBBEFBEEEBFFEEFBFFFEEEDEBBAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCBBAAABBBBBCCCCCCCBBBBBFBEEBGEEEEFBFFFEEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCBBAAAAAAABBBBBCCCCCBBEBBBBFBEEEEEBBBBBEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCBBAAAAAAAAHBBDBBBCCBEEEGGEEBBBEEFFBFFFBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABCCCCCCCCBBAAAAABHHHHBBDDDDBBEEEGEEEEBBBBBBBFFEBBBAAAAAAAAAAAAAAAAAAABBBBBBBBAAABBCCCCCCBBBAAAABBBJJJJJBDDDDBFFFFFEEEEEBBFFFBFFFFBAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBCCCCBBBBBAAAAHBJJJJJJJBDDDBBBBBBBFEEEEBFFFFFFFBBAAAAAAAAAAAAAAAAABBBEEEEEEEEEEBBBBBBBBEBBAAAAHHJJJJJJJJJBDDBCCCCCBBFEEEEBEFEEFFBBAAAAAAAAAAAAAAABBBEECCCCCCCCCCEEEEEEECBBABBAAHHJJJJIIJJJJBBCCEECCCBBFFFFBBBBFFBBAAAAAAAAAAAAAAAABBECCCCCCCCCCCCCCCCCCCBBBBBBBBHHJJJIIIIJJJBBCEEECCCDBBFFFEBFFBBBAAAAAAAAAAAAAAAABBECCCCCCCCCCCCCCCCCCCBBGGGGGGGGHHHIIIIIIIBBCEEECCCCDDBFFFEBFBBAAAAAAAAAAAAAAAAABBECCCCCCCCCCCCCCCCCCBBBGGGGGGGGGGGHHIIIIIBBCCEECCCCCDDBBFFEBBBAAAAAAAAAAAAAAAAAABECCCCCCCCCCCCCCCCCCBBGGGGGGGGGGGGGGHHIIIBBCCEECCCCCDDDBBFFBBBHAAAAAAAAAAAAAAAAABBECCCCCCCCCCCCCCCCBBBGGGGGGGGGGGGGGGGHHIBBCCEEECCCCDDDCBFFEBBJJBAAAAAAAAAAAAAAAABBCCCCCCCCCCBBBBBBBBGGGGGGGGGGGGGGGGGGGHBBCCEEECCCCDDDCBBFBBBJJJBBAAAAAAAAAAAAAABBCCCCCCCBBBBBBBBBBBGGGGGGGGGGGGGGGGGGGGHBCCEEECCCCCDDCBBBBBJJJJJJBBAAAAAAAAAAAAABBCCCCCBBBAAAAAAAHBGGGGGGGGGGGGGGGGGGGGGBCCEEECCCCCDDCBBJJJJJJJJJJBBAAAAAAAAAAAAABBCCCBBDBBAAAAAAAHHGGGGGGGGGGIIIGGGGGGGBBCCEECCCCCDDCBBJJJJJJJJJJJBBAAAAAAAAAAAAABCCCBBCCBAAAAAHHHHHGGGGGGGGIIIIIIIGGGGBBCCEECCCCCDDDBBJJJJJJJJHHHHHHAAAAAAAAAAAAABCCBBCCBBAAAHHHHGGGGGGGGGIIGGGGGGIIGGBBCCEECCCCCDDDBBJJJJJJHHHHHGGHHHHHAAAAAAAAAABCBBCCCBAAAHHGGGGGGGGGGGGIGGGGGGGGHHBBCCEECCCCCDDDBBJJJJJJHHGGGGGGGGGHHHAAAAAAAAABCBCCCCBAAHHGGGGGGGGGGGGGIGGGGGGGGGBBCCCCCCCCCDDDCBJJJJJJHHGGGGGGGGGGGGHHAAAAAAAABBBCCCCBBHHGGGGGGGGGGGGGGIGGGIGGGGBBCCCCCCCCCDDDCBJJJJJJHHGGGGGGGGGGGGGGHHAAAAAAABBCCCCCCBHGGGGGGGGGGGGGGGIIIIIGGGGBCCCCCCCCCDDDCBJJJJJJHHGGGGGGGGGGGGGGGGHHAAAAAAABCCCCCCHHGGGGGGGGGJJGGGGGIIIGGGGBCCCCCCCCCDDDCBIIJJJJJHGGGGGGGGGGGGGGGGGHHAAAAAAABBCCCCCHGGGGGGGGJJJJGGGGGGGGGGGBCCCCCCCCCDDDCBBIHHHHHHHGGGGGGGGGGGGGGGGGGHAAAAAAAABBCCCCHGGGGGGGJJJJJGGGGGGGGGGBBCCCCCCCCDDDCBBIHHHGGHHHGGGGGGGGGGGGGGGGGGHAAAAAAAAABBCCCHGGGGGGJJJJJJJGGGGGGGGBBCCCCCCCCCDDDBBHHGGGGGGGGGGGGGGGIIIIIGGGGGGHAAAAAAAAAABBBBHGGGGGGJJJJJJJJJGGGGGBBCCCCCCCCCDDDBBHHGGGGGGGGGGGGGGIIIIGIIIIGGGGHAAAAAAAAAAAAABHHGGGGGJJJJJJJJJJJJJBBCCCCCCCCCDDDBBIHGGGGGGGGGGGGGGGIIGGGGGIIIGGGGHHAAAAAAAAAAAAHHGGGGGGGJGIIJJJJJJBBCCCCCCCCCDDDBBIIGGGJJJJJGGGGGGGIIGGGGGGGIIJJGGGHHAAAAAAAAAAAAHHGGGGGGGHIIIIIIJBBCCCECCCCCDDDCBIIIGJJJJJJJJGGGGGGIIGGGGGGGGIJJJGGHHAAAAAAAAAAAAHHHHGGGHHIIIIIIIIBCCCEECCCCDDDCBIIIJJJJJJJJJJGGGGGGIIGGGGGGGGIIJJGGGHHAAAAAAAAHHHHHHHHHHHJIIIIIIIBCCCEECCCCDDDCBBIIJJJJJJJJJJJGGGGGGGIIIIGGGGGIIJJJGGHHAAAAAAHHHHKKKKKKKJJJJJJJJJBBCCEECCCCDDDDBBBBBBBBBJJJJJJJJGGGGGGGGGGGGGGGIIJJJGGHHAAAAAHHHKKKKJJJJJJJJJJJJJBBCCEECCCCDDDDBBCCCCEEBBBBJJJJJJJGGGGGGGGGGGGGGIJJJJGGHHAAAAHHKKKKJJJJJJJJJJJJJJBBCCEEECCCDDDDBBCCCCCCCCEEBBBJJJJJJGGGGGGGGGGGGIIJJJJGGHHAAAAHHKKKJJJJJJJJJJJJJBBBBBCEECCCDDDDBBCCCCCCCCCCCEEBBJJJJJJJGGGGGGGGGGHIJJJJGGHHAAAHHKKJJJJJJJHHHHHHJBBEGGBBBCCCDDDDBBCCCCCCCCCCCCCEEEBBJJJJJJJGGGGGGGHHJJJJGGGHHAAAHKKKJJJJJHHHHHHHHBBEEGGEEBBCDDDDDBCCCCCCCCCCCCCCCEEBBBJJJJJGGGGGGHHHJJJJJGGHHAAAHHKKJJJJHHHAAAAAABBEEEGEEEEBBDDDDBBBBBBBCCCCCCCCCCCEEBBJJJGGGGGGHHHHJJJJJGGHHHAAAHHKJJJJHHHAAAAAABBBBBBBEEEEEBBDDBBBBABBBBBBBCCCCCCCEEDBHHHGGHHHHHHJJJJJJGKHHHAAAAHHKJJJJHHAAAAABBBEEEEGEBBEEEEBDBBAAAAAAABDDDBBCCCCCCEDBBHHHHHHHHJJJJJJJKGHHHAAAAAHHKJJJJHAAAABBBBEEEEBBEEEBEEFBBBAAAAAAAABDDDDDBCCCCCEDBBHHHHHHHJJJJJJKHHHHHAAAAAAAHKJJJHHAAABBEBBEEBEEEBBEEBFFEBAAAAAAAAABDDDDDDBCCCCEDBHHHHAAHHHHHHHHHHHHAAAAAAAAAHHJJJJHAABBEEBBEEEEEEEBEEBFFFBAAAAAAAABBDDDDDDDBCCCEBBHHAAAAAAAAHHHHAAAAAAAAAAAAAAHHJJJHHABBEEFBEEEEBEEFBFFBFFBAAAAAAAABDDDDDDDDBCCEBBBAAAAAAAABBBBBBBBBAAAAAAAAAAAAHHJJJHHBBEEFBBEEBEEEFBFFBFBBAAAAAAABDDDDDDDDDBBCBBBAAAAAAABBBBBEEEBBBBBAAAAAAAAAAAHHHBBBBBEEEEBBBBEEEFBFFBFBBAAAAAABBDDDDDDDDDBBBBBAAAAAABBBEEEEEEEEEEBBBAAAAAAAAAAAABBBEEGGBBEEEEEEEFFBFFBBBAAAAAABBFDDDDDDDDDBBBAAAAAAABBEEECCCCCEEEEEEBBAAAAAAAAAABBEEEGGGGEBBEEEFFFBBBBBAAAHHHHHBBFDDDDDDDDDBBAAAAAAABBECCCCCCCCCCEEEEEBBAAAAAAAABBEEEEGGGGEEEBBFBEEFFBBAAHHHGGGGBEFDDDDDDDDDBAAAAAABBBCCCCCCCCCCCCCEEEEBBAAAAAAAABBFFFFFFEEEEEEBBBEFFFFBAHHGGGGGGBECFDDDDDDDDBBAAAABBCCCCCCCCCCCCCCCCEBBBAAAAAAAABBFGGGGBBFFEEEEEBBFFFFFBHHGGGGGGGBECFFDDDDDDDDBBBBBBCCCCCCCCCCCCCCCCCBBAAAAAAAAAABBEGEEEEEBBFEEEEEBFFFFBBHGGGGGGJJBBCCFFBDDDDDDDBBBBCCCCCCCCCCCCCCCCCCBAAAAAAAAAAABBEEFFFFFEEBFEEEFBFFFFBHHGGGGGJJJBBCCCFFBBBDDBBBBCCCCCCCCCCCCCCCCCCCBBAAAAAAAAAAABBEFFFFFFFFEBFEFFFBFBBBJHGGGGJIJJJBBCCCCFFFBBBBCCCCCCCCCCCCCCCCCCCCCBAAAAAAAAAAAABBEFFFFFFFFFEBFFFFBBBKJJHGGGGIIIJJJBCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCBAAAAAAAAAAAABBFFFFFFFFFFEEBFFFBBKKJJHGGGGGIIJJJJBBCCCCCCCCCCCCCCCBBBBBBBCCCCCCCCBAAAAAAAAAAAAABBFFFFFFFFFFEBFFFBBKKJJJHGGGGIIJJJJHBBCCCCCCCCCCCCBBBAAAAABBBCCCCCBBAAAAAAAAAAAAABBBFFFFFFFFFFBFFFBKKKKJJJJHHIJJJJJHHBBBBCCCCCCCCBBBAAAAAAAAABBCCCCBBAAAAAAAAAAAAAABBBFFFFFFFFFBFFBBHHHHHJJJJJJJJJJJHHAAABBBBBBBBBBAAAAAAAAAAAABBCCBBAAAAAAAAAAAAAAAABBBFFFFFFEEBFBBAAHHAHHJJJJJJJJHHHAAAAAABBBBBBAAAAAAAAAAAAAAABBBBAAAAAAAAAAAAAAAAAAABBBEEEEEBBBBBAAAAAAHHHHJJHHHHHAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBAAAAAAAAAAAAAAAAAAAABBBBBBBBBBAAAAAAAAAAHHHHHHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAABBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"如意金箍棒","n":27,"pal":["#4b0625","#f9243b","#b7072a","#ffd918","#e88904","#fff3c3","#044f55","#00a681","#3ce0ac","#a0ffcd"],"colorNames":["深绛","朱红","胭脂","明黄","琥珀","月白","墨绿","青绿","碧绿","浅玉"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,0,5,3,3,0,-1,-1,-1,-1,-1,-1,-1,-1,0,3,1,1,1,1,1,0,-1,-1,-1,-1,-1,-1,0,5,3,3,4,0,-1,-1,-1,-1,-1,-1,0,3,1,1,1,1,2,2,2,0,-1,-1,-1,0,0,3,3,3,4,4,0,-1,-1,-1,-1,-1,-1,0,0,0,1,1,1,0,0,1,1,0,0,0,3,3,3,3,4,3,3,0,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,0,-1,-1,0,0,1,1,0,5,0,3,3,0,3,0,-1,-1,-1,-1,-1,0,0,0,0,0,1,1,0,-1,0,8,8,2,0,0,4,3,0,4,4,0,-1,-1,-1,-1,-1,0,1,1,1,1,1,1,0,0,6,8,8,8,8,1,3,1,4,4,0,0,0,-1,-1,-1,-1,0,1,1,1,1,1,1,0,5,5,5,5,7,7,0,3,1,1,0,4,0,-1,-1,-1,-1,-1,0,1,1,1,0,0,0,5,5,5,5,5,5,5,0,3,1,1,2,0,0,8,0,-1,-1,-1,-1,0,1,0,0,-1,-1,0,5,5,5,5,5,5,0,1,1,1,2,0,8,8,8,6,-1,-1,-1,-1,0,1,0,-1,6,5,5,5,5,5,5,5,0,1,1,1,2,0,8,8,6,5,5,5,6,-1,-1,0,1,1,6,5,5,5,5,5,7,5,5,1,1,1,2,0,8,8,5,5,5,5,5,5,-1,-1,-1,0,1,5,5,5,8,5,5,5,5,1,1,1,2,0,6,6,6,5,5,5,5,5,5,6,-1,-1,-1,0,5,5,8,8,8,8,8,1,1,1,2,0,5,5,5,5,5,5,5,5,7,5,6,-1,-1,-1,-1,6,6,5,7,7,7,1,3,1,2,2,7,8,8,8,5,5,5,5,5,5,8,5,6,-1,6,9,9,8,8,8,8,0,3,1,2,2,1,1,0,0,8,8,5,5,5,5,5,8,5,6,6,9,8,8,6,6,8,0,0,1,1,2,1,1,1,1,1,3,8,8,8,5,5,6,8,5,6,6,8,8,6,-1,0,0,3,3,3,2,0,0,0,1,1,1,3,0,6,5,6,6,8,8,6,-1,6,8,6,-1,0,3,3,3,3,4,0,-1,-1,0,2,2,1,1,0,6,6,6,6,6,6,-1,-1,-1,6,8,0,3,0,3,3,4,4,0,-1,-1,0,2,2,0,0,0,-1,-1,0,0,0,0,-1,-1,-1,-1,0,3,5,3,3,4,0,0,6,6,0,2,2,2,0,-1,-1,0,0,1,1,1,3,0,-1,-1,0,4,5,3,3,3,4,4,6,5,5,0,1,2,2,2,0,0,1,1,1,1,1,0,-1,-1,-1,0,4,4,4,0,4,0,0,5,5,8,8,1,1,0,0,1,1,1,1,1,1,1,0,-1,-1,-1,0,4,4,4,4,4,0,9,8,5,7,8,0,0,1,1,1,0,0,0,0,1,1,0,-1,-1,-1,-1,0,4,4,3,0,0,6,6,8,8,8,6,-1,0,0,0,-1,-1,-1,-1,0,0,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,6,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"monkey":{"short":"悟空","version":1,"series":"西游","sprite":3,"art":{"format":"island-beads/master-grid-81","name":"齐天小圣","n":81,"pal":["#490825","#a03c1c","#df5826","#ffc5a4","#ff836a","#fffcf0","#fc1b36","#ffc222","#158779","#b80a28"],"colorNames":["深栗","赭石","朱棕","杏仁","珊瑚","月白","朱红","金黄","青玉","枣红"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDBBBAAAAAAAABBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDCCBBAAAAAAABBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDCCDCCBBBBAAAAAABBCBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDCCCCCCCBBBBBAAAAABCCCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBAABBBDCCCCCCCCCCBBBBBBABBCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBAABBDCCCCCCCCCCCCCCBBBBBBCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBDBBAABBCCCCCCCCCCCCCCCCCCBBBCCCCCCBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDBBABBBCCCCCCCCCCCCCCCCCCCBCCCCCCCBBBCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDCBBBBBCCCCCCCCCCCCCCCCCCCCCCCCCCCCCBBCCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDCCBBBBCCCCCCCCCCCCCCCCCCCCCCCCCCCCCBBBCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDCDDCCCBCCCCCCCCCCCCCCCCBBBBBCCCCCCCCBBBBCCCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDCCDCCCCCCCBBBBCCCCCCBBBBEIIBBBCCCCCCBBBCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABDDDCCCCCCCCBBBBBBBBCCCCBBEIIIIIIBBCCCCCCBBCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDCCCCCCCBBGGIIIIIBBCBBEEIIIIIIIBBCCCCCBCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDCCCCCCCBBGGGIIIIIIBBBEEIIIIIIIIIBCCCCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAABBAAABBDDCCCCCCBBGGGIIIIIIIIBBEEICCIIIIIIBBCCCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAABBBBAABBDCCCCCCCBBGGICBCCIIIIBIEIIBIIIIIIIBBCCCCCCCCCCCCCBBBBAAAAAAAAAAAAAAAAAAABBDBBBBBBDCCCCCCCBIIIICIIIBIIIBIIIIBIIIIIIDBBBBBCCCCCCCCCCBBBBBAAAAAAAAAAAAAAAAAABBDDBBBBBDCBCCCCCBIIIICIIIBIIIIIIIIBIIIIIDDBIIEBBBBCCCCCCCBBCBBAAAAAAAAAAAAAAAAAABBDDDDDDDDCBBCCCCBBIIIIIIIBIIIDIIIIBBIIIDBBBIIIEEIIBBCCCCCCCCBBAAAAAAAAAAAAAAAAAABBDDDDDDDDCBBBBBBBBIIIIIIBIIIIDBIIIIIBBBBBIIIIIEEIIIIBBCCCCCCBBAAAAAAAAAAAAAAAAAABBDDCDDDDDCCCBBBBGBBBIBBBBIIIDBBDIIIIIIIIIIIIIEEEIIIIIBBCCCCCBBAAAAAAAAAAAAAAAAABBBDDCCCCCCCCCBBGEIIIBBBBIIIIIDBBBDIIIIIIDDDDDDDDDDIIIIIBBCCCCBBAAAAAAAAAAAAAAAAABBBBDCCCCCCCBBEEEIIIIIIIIIIIDDBBCBBDDDDDDBBBBBBBBBBDDDIIIBBCCCBBAAAAAAAAAAAAAAAABBCBBDDCCCCCBBIIGEEIIIIIIIIDDBBBCCCCBBBBBBBBEEEECCCBBBDDIIIBCCBBBAAAAAAAAAAAAAAAABBCCCBCCCCBBEIIIIEEDDDDDDDDBBBBCCCCCCCCCCCBEEEEEECCCCBBBDDIBBBBBBBBAAAAAAAAAAAAAABBDCCCCCCBBEIIIIIDDDBBBBBBBBCCCCCCCCCCCCCBBEEEEEEEECCCCBBDDBBBBBBBBBAAAAAAAAAAAAABBDDCCCCCBEIIIIDDBBBBBBCCCCCCCCCCCCCCCCCCBEEEEEEEEEECCCCBBBBEEEEEEBBBAAAAAAAAAAAABBCDCCCCBEIIIDDBBBCDEEEBCCCCCCCCCCCCCCCCBBEEEEEBEEEECCCCBBBEEEEEEEEEBBAAAAAAAAAAABBCCCBBBBIIIDDBBCCCEEEEEBCCCCCCCCCCCCCCBBEEEEEBBEEEECCCCBBEEEEEEEEEEEBBAAAAAAAAAABBBCCCBBIIIDBBCCCEEEEEEEEBBCCCCCCCCCCCCBEEEEEBBBBBEEECCCCEEEEEBBBEEEEBBAAAAAAAAAABBBBCCBBIIDBBCCCCEEEEEEEEEBBBCCCCCBCCCBEEEEEBBBBBBBEECCCCBEEBBFFFBEEEEBBAAAAAAABBBBCCCCBIIDBBCCCCEEEBBEEEEEEEEBBBCCCBECBEEEEBBBGGGBBBECCCBBEBFFFFFFFEEEBBAAAAAABBCCCCBBBBIDBBCCCCEEEEEBBBBEEEEEEBBBBCBEEEEEEBBBBBBGGBBEECCCBBFFFFFFFFEEEBBAAAAABBCCBBBBEEBBBBBCCCCEEEEEBBBBBBEEEEEBBBBBBEEEEBBGGBBBGGGBBECCCBBFFFFFFFFEEEEBAAAAABCCBBEEEEEEEEBBBCCCCEEEBBBBBBBBEEEEEEEBBBEEEEBBGGBBBBGGBBECCCBFFFFFFFFFEEEEBAAAABBCBBEEEEEEEEEEBCCCCCEEBBBBGGBBBBBEEEEEEEEEEEBBBBBBBBBGGGBECCCBBFBBFFFFFEEEEBAAAABCBBEEEEEEEEEEEBCCCCEEEBBGGGBBBBGGBBEEEEEEEEEEBBBBBBBBGGGEECCBBBBBBFFFFFEEEBBAAAABBBEEEEBBBBBBEECCCCCEEBBBGGBBBBBGGBEEEEEEEEEEEBBBBBCCBGGBEECCCCCCCBFFFFEEEEBBAAAABBBEEEBFFFFFFBBCCCCCEEBBGGGBBBBBBBBBEEEEEEEEEEEBBCCCCBGGEECCCCCCCBBFFFFEEEEBBAAAABBEEEEFFFFFFFFBCCCCCEEBBGGGBBBBBBBBBEEEEEECBEEECCCCCCCGGEEEECCCCBBBBBEEEEEEBAAAAABBEEEBFFFFFFFFBCCCCCEEBBGGGBBBBBBBBBEEEEBBCEEEEEECCCBGEEEEEECCCCCCCCBEEEEEBBAAAAABBEEEFFFFFFBFFBBCCCCCEEBGGGBBCCCCCCEEEEEEECEEEEEEEEEEEFFFFFFECCCCCCBBEEEEBBBAAAAABBEEEFFFFFFBBBBBCCCCCEEEBGGGBCCCCCCEEEEEEEEEEEEBEEEEEFFFFFFFECCCCCCBEEEEBBBAAAAAABBEEEEFFFFFBCCCCCCCCCCEEEGGGGCCCCCEEEEEEEEEEBBBBEEEEEFFFFFFFECCCCCBBEEEBBBAAAAAAABBEEEEFFFFFBCCCCCCCCCCEEEEEGGGEEEEEEEEEEBBKFBBBBEEEEEFFFFFFEECCCBBBBBBBBAAAAAAAAAABBEEEEFFFFFBCCCCCCCCCCCEEFFFFEEEEEEBBBKFFFFFFBBEEEEEEFFFFCECCCCCBBBBBAAAAAAAAAAAABBEEEEEFFFFFBBBCCCCCCCEEFFFFFFEEEEEEKBFFFFFFFFBEEEEEEEEEECCCCCCCBBBBAAAAAAAAAAAAAABBEEEEEEEEBBCCCCCCCCCEFFFFFFFFEEEEEBFFFFFFFFFBEEEEEEEEEECCCCCCCBBBBAAAAAAAAAAAAAABBBEEEEEEBCCCCCCCCCCEEFFFFFFFFEEEEEEFFFFFFFFFEEEEEEEEEEBCCBCCCBBABAAAAAAAAAAAAAAAABBBEEEEEEBBBCCCCCCCCCFFFFFFFEEEEEEEBFFFFFFFBEEEEEEEEEBCCBBCBBBAAAAAAAAAAAAAAAAAAABBBBBBEEEEBBBBCCCCCCCEEFFCFEEEEEEEEEBFFFFFBEEEEEEEEBBBCBBBBBBAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBCCCCCCCCBBBBBBEEEEEEEEEEEEBFFBEEEEEEEBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAABBHHHHHBBBBBBCCCCCBBBBBBBBBBBBBBEEEEEEEEEEEEEEEEBBBBBBBHHHBBBBBAAAAAAAAAAAAAAAAABBHHHHHHHHBBBBBBBBBBBHHHHHHHHHHHHBBBBEEEEEEEEEBBBBBBBKHHHHHBBBBBBAAAAAAAAAAAAAAAABBHHHHHHHHHBBBBBBHHHHHHHHHHHHHHHHHHHBBBBBBBBBBBDBBBBBHHHHHHBBHHHBBAAAAAAAAAAAAAAABBHHHHHHHHHHHBBBHHHHHBBBBBHHHHHHHHHHHHHBBBBBBDDDBBBBHHHHHHHBHHHHBBAAAAAAAAAAAAAAABBHHHHHHHHHHHHBBKKKBBBBIIBBBBHHHHHHHHHHHBBBDDDDDBBBHKKHHHHHHHHHBBBAAAAAAAAAAAAAAABBHHHHKKKHHHHHBBBBBBIIIIIIIBBBBHHHHHKKKKHHBBDDBBBBKKKHHHHHHHHHBBBBBAAAAAAAAAAAAAABBHHKKKKKKKKHHHBBBJJJJJBIIIIIBBBHHHHHKKKKKHBBBBBBBBKHHHHHHHHBBJJJJBBBAAAAAAAAAAAABBHKKKBBBBBBBBBBJJJJJJJJJBIIIBBDBHHHHHHKKKKHBBHHHHBBHHHHHBBBBJJJJJJBBBAAAAAAAAAAABBHKKKBIIBBBBBJJJJJJJJJJJJJIIIBDDBHHHHHHHHBBBHHHHHHBBBBBBBJJJJJJJJJBIBBAAAAAAAAAABBKKKBBIIBBBIBJJJJJJJBBJJJJBIIBIIBBBHHHHHHHBHHHHHHHBBBBIIBJJBBBJJJJBIIBAAAAAAAAAAABBKKBIIIIIIIJJJJJJBBEEEBJJBIIBIIBBBBBBBHBBHHHHHHHHBBBBIIBJBEIEBJJJIIIBBAAAAAAAAAAABBBBIIIIIIIJJJJJJBIIIIIBBIIIBIIBBJBBBBBBBHHHHHHHHBHHBBIIJBIIIIJJBIIBBAAAAAAAAAAAAABBBBIIIIIIIJJJJBIIIBIIIIIIBBIIBBJJJBBHHBHHKHHHHHBHHHHBBIBBIIIJBIIIBBAAAAAAAAAAAAAAABBIDBBIIIIJJJBIIIBIIIIIIBIIIBJJJBHHHHBBHBHHHHBBBHHHHBIIIIIBBIIIBBAAAAAAAAAAAAAAAAABBBBBBIIIIBJJBIIBIIIIBBIIIIBJJBHHHHHBBBBHHHBBBKBHHHHBIIIIIIIIBBAAAAAAAAAAAAAAAAAABBBBBBIIIIIBBBBBBIIIBBIIIIBBJBHHHHHBKKBBBBBBHBKKBHHHBBIIIIIIBBAAAAAAAAAAAAAAAAAAAAABBBBBIIIIIIIIIIIIBBBIIBBBJBBHHHHKKKKBHHBBHHHKKKHHHHBBIIIBBBAAAAAAAAAAAAAAAAAAAAAAABBBBBBIIIIIIIIIBBBBBBBJJJBHHHHHKKKKHHBBBHHHHKKHHHHBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBIIIIIIIBBJJJJJJJJBBHHHHHKHHHHHBBBHHHHHHHHHHHBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBIBBBJJJJJJJJJBHHHHHHHHHHHHBBBHHHHHHHHHHHBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBJJJJJJJJJBBHHHHHHHHHHHBBBBHHHHHHBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBJJJJJJJJBBHHHHHHHHHBBBBBBBHHHBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBAAABBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBAAAAAAAAAAABBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"齐天小圣","n":27,"pal":["#490825","#a03c1c","#df5826","#ffc5a4","#ff836a","#fffcf0","#fc1b36","#ffc222","#158779","#b80a28"],"colorNames":["深栗","赭石","朱棕","杏仁","珊瑚","月白","朱红","金黄","青玉","枣红"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,1,0,-1,-1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,0,1,1,1,1,0,0,0,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,0,0,1,1,1,1,1,1,1,1,1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,1,1,1,1,1,0,1,1,1,0,1,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,1,1,0,5,7,0,0,3,7,7,0,1,1,1,1,0,-1,-1,-1,-1,-1,-1,-1,0,0,0,1,1,1,5,7,7,7,7,7,7,7,0,1,1,1,1,0,0,-1,-1,-1,-1,-1,-1,0,2,2,1,1,0,7,7,7,7,7,7,7,0,7,7,7,0,1,1,0,-1,-1,-1,-1,-1,-1,0,1,1,1,0,7,7,7,7,7,0,7,7,2,2,2,2,7,7,1,0,-1,-1,-1,-1,-1,0,1,1,1,7,7,3,2,2,0,1,1,1,1,0,3,3,1,0,2,0,0,0,-1,-1,-1,-1,0,1,1,7,7,0,0,3,1,1,1,1,1,1,3,3,3,3,1,0,3,3,3,0,-1,-1,-1,0,1,0,7,0,1,3,3,3,0,1,1,1,3,3,0,0,0,1,3,3,4,3,0,-1,-1,0,0,3,0,0,1,3,0,0,0,3,3,0,0,3,0,5,0,0,1,1,4,4,4,3,0,0,0,3,3,3,3,1,3,0,0,5,0,3,3,3,3,5,0,0,3,1,1,0,4,4,3,0,0,3,3,4,4,0,1,3,0,5,0,0,0,3,3,3,5,1,1,3,3,1,0,0,3,0,-1,0,3,4,4,0,0,1,1,0,5,1,1,3,3,3,3,3,3,3,4,4,1,1,3,3,0,-1,-1,0,3,4,4,1,1,1,3,4,4,3,3,0,0,0,3,3,3,4,1,1,0,0,0,-1,-1,-1,0,3,3,0,1,1,1,4,4,4,3,3,0,4,0,3,3,3,3,1,1,0,0,-1,-1,-1,-1,0,0,0,0,0,1,1,0,0,3,3,3,3,4,3,3,3,0,0,0,0,-1,-1,-1,-1,-1,-1,0,6,6,6,0,0,6,6,6,6,6,6,0,0,0,0,0,0,6,6,6,0,-1,-1,-1,-1,-1,0,6,6,6,6,0,0,7,7,0,6,6,9,6,0,2,0,9,6,6,6,0,0,-1,-1,-1,-1,0,9,0,0,0,8,8,8,8,7,0,6,6,6,0,6,6,0,0,0,8,8,8,0,-1,-1,-1,0,0,7,7,8,8,0,7,0,7,7,0,0,0,6,6,6,0,0,0,7,8,7,0,-1,-1,-1,-1,-1,0,0,7,8,7,7,7,7,7,8,6,6,0,0,0,9,6,0,7,7,0,-1,-1,-1,-1,-1,-1,-1,0,0,7,7,7,0,0,0,0,6,9,9,0,6,6,6,6,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,8,8,8,6,6,6,6,0,0,6,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,-1,0,0,-1,-1,-1,-1,-1,-1,-1,-1]}},"luna":{"short":"月汐","version":1,"series":"星海","sprite":4,"art":{"format":"island-beads/master-grid-81","name":"月汐魔女","n":81,"pal":["#151337","#392071","#5935a2","#844ac3","#c68ef9","#ffdcce","#de8782","#fffcf5","#1ccedf","#ffd362"],"colorNames":["藏青","深紫","葡萄","紫罗兰","香芋","桃肤","玫瑰","雪白","湖蓝","星金"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBEBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEEEEEEEEEEEBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDEDDDDDDDDDDEEEEBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEDDDDDDDDDDDDDDDDEEEBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEDDDBDDDDDDDDDDDDDDDDEEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEDDDDBDDDDDDDDDDDDDDDDDDDEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDBBDDDDDDDDBBBBBBDDDDDDDEEBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDBDDDDDDDBBBGGGGKBBDDDDDDDEBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDBBDDDDDBBBGGGKKKBBBBDDDDDDBBBJJBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDDBBDDDDBBGGGKKKBBDDDDDDDDBBBJJJJJJBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDBBBDDDBBGGGKKKBDDDDDDDDDBBJJJJJJJJJBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDDBBDDDDBGGGGKKBDDDDDDDDDBBJJJJJJJJJJBBAAAAAAAAAAAAABBBBBBBAAAAAAAAAAAAAAABBDDDDDDBBBDDDBGGGGKKBBDDDDDDDDBBJJJJJJJJJJJJBBBAAAAAAAABBBBBBBBBBBBAAAAAAAAAAAAABBDDDDDBBBBDDDBGGGKKKBDDDDDDDDBBJJJJJJJJJJJJJJJBBAAAABBBBDBBBBBBBBBBBAAAAAAAAAAABBDDDDBBBBBBDDBBGGGKKKBDDDDDDDDBJJJJCCCCJJJJJJJJJBBBBBBDDBBBBEEEEEEEBBBAAAAAAAAABBDDDDBBBBBBBDDBGGGGKKKBDDDDDDDBJJJJCCCJJJJJJJBBBBBBBBDDBBBEEEEEEEEEEEBBAAAAAAAAABBDDBBBBBBBBBDDBGGGKKKKBBBBBBBBBJJJCCJJJJJBBBBBBBBDDDDBBBEEEEEEEEEEEEEEBBAAAAAAABBDDBBBBBBBBBBBDBGGGKKKKBBJJJJJBJJJCCJJJBBBBBDDDDDDEEBBBEEEEEEEEEEEEEEEEBBAAAAAAABBDBBBBBBBBBBBBDBKKGKKKKKBJJJJCBJJCBJJBBBBDDDDDDDEEEBBEEEEEEEEEEEEEEEEEEBBAAAAAABBBBBBBBBBBBBBBBBBKKGGKKKKKBJJJCCCBBBBBBDDDDDDDDDEEBBBEEEEEEEEEEEEEEEEEEEBBAAAAAABBBBBBBBBBBBBBBBBBBKKGKKKKKKBBJBBBBKBBDDDDDDDDDEEEBBBBBEEEEEEEEEEEEEEEEEEBBAAAAABBBBBBBBBAAAAABBBBBBKKKKKKKKKKKBBBKKBBDDDDDDDDDEEBBBCCBBBBEEEEEEEEEEEEEEEEBBAAAAABBBBBBBAAAAAAAABBBBBKKKKKKKKKKKKKKKKBDDDDDDDDDEEBBBCCCCCCBBEEEEEEEEEEEEEEEBBAAAABBBBBBAAAAAAABBBBBBBBBKKKKKKKKKKKKKKBDDDDDDDDEEEBBBCCBDDCCCBBBEEEEEEEEEEEEEBBAAAAABBBAAAAAABBBBJJJJJJJBBKKKKKKKKKKKKBBDDDDDDDEEEBBBBCCCBDDDCCDBBEEEEEEEEEEEEBAAAAAAAAAAAAABBBJJJJJJJJJJCBBBKKKKKKKKBBDDDDDDDDEEBBBBBBCCCCBDCCDDCBBEEEEEEEEEEBBAAAAAAAAAAAABBJJJJJJJJJCCCBJJBBBBBBBBBBDDDDDDDEEEBBCCCBHBCCCBDDFEEEDBBEEEEEEEEEBBAAAAAAAAAAAABBJJJJJJJJCCCBJJJBBBBBBBDDDDDDDDDEEEBBCCCDBHHBDCCBDDEEEEEBEEEEEEEEBBAAAAAAAAAAAAAABJJJJJJJCCCBJJJJBDDDDDDDDDDDDDDEEBBBCCDEEBGGHBCDBDDDEFEEBBEEEEEEEBBAAAAAAAAAAAAAABBJJJJJCCCJJJJJJBDDDDDDDDDDDDEEEBBBCBDEEEBGGGGBDCBDDDFCDEBEEEEEEEBAAAAAAAAAAAAAAAABBJJJJCCJJJJJJBDDDDDDDDDDDDEEEBBCCCBEEEEBBBBGBBCBDDDEBDDBEEEEEEBBAAAAAAAAAAAAAAAAABJJJJJJJJJJJJBDDDDDDDDDDEEEBBBBBCDDDEEDEBGGGGBBCDDDDDBDBEEEEEBBBAAAAAAAAAAAAAAAABBBJJJJJJJJJJBDDDDDDDDDDEEEBBBCCDDDDDEEDDGGGGGGBCDDDDDBCBEEEEEBBAAAAAAAAAAAAAAABBBBBBJJJJJJJJBBDDDDDDDDEEEBBBBBBDDDDDDFDDDGGGGGGBBBDDDDBBBEEEEBBAAAAAAAAAAAAAABBBBEEDBBJJJJJJJBDDDDDDDEEEEBBCCBHBDDDDDDDDDDGGGGGGGBBDDDDBBBEEEBBBAAAAAAAAAAAAABBBEEEDDDBBJJJJJBBDDDDDEEEEBBBCBBBBGBDDDDDDDDBGGBBBBGBBDDDDBBBEEEBBAAAAAAAAAAAAABBEEEDDDDDDBBJJJBBDDDDEEEEBBBCCBDBGGGBCDDDDDDDBGBBBBBBBBDDDDBBEEEBBAAAAAAAAAAAAABBEEEDDDDDDDDDBBBBDDDFEEEBBBBCCDDDBGGGGBDDDDDDDBGBBBGBBBBDDDBBDEEBBAAAAAAAAAAAAABBEEEEEEDDDDDDDDBBEFEEEEBBBCBCCDDDBGGGGGGDDBDDDDBGBCDBGBBBDDDBBEEBBAAAAAAAAAAAAABBEEEEEEEEEEEEEEEFFEEEBBBBBCCBDDDDDBGGGHHGBDBDDDBGBCIIBIBBBDDBBBBBBAAAAAAAAAAAAABBEEBBBBBBBBBBBBBBBBBBBBBCBBDDBDDDDBGBBBBGGGBBDDDBGBCIIDIGBBDBBBBBBAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBCCCBDDDBDDDDBBBBBBBBGGBDDBGGGCCJJIIBBBBDBBBAAAAAAAAAAAAAABBBBEEEEEEEEEEEEBBBBBBBCCDBBDDDBDDDBBBBCCBIBGGBDDBGGGDCJJIIBBBBDDBBAAAAABAAAAAAAABBEEEEEEEEEEEEEEBBBBBBBDDCBDDDDBDDBBBBCIIDGIGGBDBGGGGJJJJIGBBCBDDDBBAAAABBAAAAAAABBEEEEEEEEEEBEEEBBBBBBDDDBDDDDDBBBBBBCCIIDBIGGBBGGGGGGJJJGGBBCDBDDDBBBBBBBAAAAAAABBEEEEEEEEEEBBEEBBBBBDDDBFDDDDDDBBBBGCCCCJDIIGGGGGGGGGGJGGGGBBBDDDDDDDDDBBAAAAAAABBEEEEEEEEEEBDBBBBBBDDBBEDDDDDDBBBBBICCCCJJBIGGGGGGGGGGGGGGGBBBDDBDDDDDDBAAAAAAAAABBEEEEEEEEEBDDBBBBBBBFEEDDDDDBBBBBBIBJJCJJJIGGGGGGGGGGGGGGGBBBDDDBDDDBBAAAAAAAAAAABBEEEEEEEEBBDDDDDEEEEFDDDDDBBDBGGBGGJJJJJBGGGGGGGGGGGGGGGGBBBBDDDBBBBAAAAAAAAAAAAABBBEEEEEEEBDDDDDDDEEDDDDBBDDDDBGGBIBJJJJGGGGGGGGHGGGGGGGGBBBBDDDFBBAAAAAAAAAAAAAAABBBEEEEEEEBDDDDDEEDDDBBHHDDDDBBGGGGGBBGGGGHGGGHBGGGGGGGBBBBBBDDEEBBBAAAAAAAAAAAAAAABBBBEEEEBBBBDDDBBBBBHHHBDDDDBBGGGGGGGGGGGHHHHGGGGGGGBBBBBBBDDEEEBBBAAAAAAAAAAAAAAAABBBBBBBCBBBBBBBBBBHHHBDDDDDDBBBGGGGGGGGGGGGGGGGGGBBBBBBBBDDEEEBDBBAAAAAAAAAAAAAAAAABBBBDDDDDDDBBBBBBHHBDDDDDDDBBGGGGGGGGGGGGGGGGGBBBBBBBBBEFEDEEBDBBAAAAAAAAAAAAAAABBBDDDDDDDDBBBBBBBBHHBDDDDEBBGGGGGGGGGGGGGGGGBBBBBBBBBBBEEEDDEBDDBBAAAAAAAAAAAAABBEEDDDDBBDDBBBBBBBBBBBEEDEEBBBBGGGGGGGGGGGGGBBBBBBBBBBBBEEDDDDBBDDBAAAAAAAAAAAABBDEDDDBBBDDBBBBBBBBBBBBBEEEDEBBBHBBBBBBBBBBBBBBBBBBBBBBBFEEDDDDBBDDBBAAAAAAAAAABBDDDDBBBBDDDBBBBBBBBBBBBBEEEDDBBBHHHHHHBBBBBBBBBBBBDBBBBEEDDDDDDBBBDDBAAAAAAAAABBDDDBBBBBBDDBBBBBBBBBBBDDDBEEDDBBBBHHHHHHBBBBDEBBBBBBDDDDDDDDDDDBBBBDDBAAAAAAAAABDDDBBBBABDDDBBBBBBBBDDDDDBBDDDDBBBBBBHHHHBBBBBFBBBBBBBDDDDDDDDDDBBBBDDBAAAAAAAABBDDBBBBAABDDDBBBBEEDDDDDDDBBDDDDBFFFFBBBHHBBBBFFCBBBBBBBBBBDDDDDBBBBBDDBAAAAAAAABBDDBBBBAABDDCBBEEEDDDDBDDBBBDDDBBFFFFFFBBHHBBBFBBFFFBBBBBDDDDDBBBBBBBDDBAAAAAAAABBDBBBBAAABDBBDEEDDDDDBBBBBBBDDDBCCCCFFFFBBBGBFFBFFFFFBBBBBBBBBBAAABBBDBBAAAAAAAABBDBBBBAAABBDDCEDDDDDBBBDDDDDDDBBBDDDDCFFFBBGKBBFFFFFFBBBBBBBBBBAAABBBBBAAAAAAAAAABDBBBBAABBDDBEDDDDDDBBBBDDDDBBFFFFFFBCCCBBBGKKKKBDDFFFBBBBBBBCBAAABBBBAAAAAAAAAAABBBBBBBBBCCBDDDDDDDBBBBBBBBBBFFFFFFFFFFBKGGGGKKKBFFFFFFBBBBBBBDBABBBBAAAAAAAAAAAAABBBBBBBBCBBDDDDDDBBBBBFFFFFFFFFFFFFFFFBBKKKKKKBCFFFFFFFFBBBBBDBBBBBAAAAAAAAAAAAAAABBBBBBDBBBDDDDDDBBBBFFFFFFFFFFFFFFCCCCBBKKKKKBFFCDFFFFFFBBBBDDBBAAAAAAAAAAAAAAAAAABBBBDDBBBDDDDDDBBBFFFFFFFFFFFFFFCCDFFFBKKKKKKBKFFCDKFFFFKBBDDBAAAAAAAAAAAAAAAAAAAAABBCBBBBDDDDDDBBFFFFFFFFFFFFFFCCFFFFKBKKBBBKBBKFFFGKFFFKBBDDBAAAAAAAAAAAAAAAAAAAAABBCBBBBDDDDDDBKKKKFFFFFFFKFFFFFFFFKBBKBBFFBBBBKKFFKFFKKBBCBBAAAAAAAAAAAAAAAAAAAAAABBBBBBDDDDDDBKKKKKKFFFFFKKKFFFFKKBBBBCCBFFCEBBKKFFFKKBBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBBBDDDDDBBBBBKKKKFFFFFFFFFKKBBBKCCCBGFCCFBBKKKKKBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBDDDDBBBBBBBKKKFFFFFFKKBBBCKKCCCCBFBCFBBBBKKBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBDDDBBBFBBBBKKKKKKKKBBCCCKKCCCCBKFBFBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBFBBBBBBKKKKKBBBCCCCKBCCCCCGFBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBCCCBKBCBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"月汐魔女","n":27,"pal":["#151337","#392071","#5935a2","#844ac3","#c68ef9","#ffdcce","#de8782","#fffcf5","#1ccedf","#ffd362"],"colorNames":["藏青","深紫","葡萄","紫罗兰","香芋","桃肤","玫瑰","雪白","湖蓝","星金"],"map":[-1,-1,-1,-1,-1,-1,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,2,2,2,2,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,2,2,2,2,2,2,2,2,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,0,2,2,5,5,0,2,2,2,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,2,0,2,5,9,0,2,2,2,8,8,8,8,0,-1,-1,-1,0,0,0,0,-1,-1,-1,0,2,2,0,0,0,5,9,2,2,2,8,8,1,8,8,8,0,0,0,0,3,3,3,0,-1,-1,0,0,0,0,0,0,5,9,0,8,0,8,8,0,0,2,2,3,0,3,3,3,3,3,0,-1,0,0,0,0,0,0,0,9,9,9,0,0,0,2,2,2,3,0,0,3,3,3,3,3,3,0,-1,0,0,-1,-1,0,0,0,9,9,9,9,9,2,2,2,3,0,1,1,1,0,3,3,3,3,0,-1,-1,-1,0,0,8,8,1,8,0,0,0,2,2,2,3,1,0,0,1,2,3,3,3,3,0,-1,-1,-1,-1,-1,0,8,1,8,8,2,2,2,2,3,0,0,3,3,5,0,2,2,0,3,3,0,-1,-1,-1,-1,-1,0,8,8,8,0,2,2,2,3,0,1,2,3,2,5,5,2,2,0,3,3,0,-1,-1,-1,0,0,2,0,8,8,2,2,3,0,0,0,2,2,2,0,0,0,0,2,0,3,0,-1,-1,-1,0,3,3,2,2,0,3,3,0,0,1,2,5,5,2,2,7,0,8,0,2,0,0,-1,-1,-1,0,0,0,3,0,0,0,0,1,0,2,2,0,0,0,5,5,7,8,8,0,0,0,-1,-1,-1,-1,0,3,3,3,3,3,0,0,2,2,2,0,7,0,8,5,5,5,5,5,0,2,2,0,0,-1,-1,0,3,3,3,0,0,0,3,2,2,0,0,7,8,8,5,5,5,5,5,0,0,2,2,0,-1,-1,-1,0,0,3,3,2,2,2,2,0,2,0,5,5,5,5,5,6,5,5,0,0,2,0,-1,-1,-1,-1,-1,-1,0,0,2,2,0,0,6,2,2,0,5,5,6,6,5,5,0,0,0,3,3,0,0,-1,-1,-1,0,2,2,0,2,0,0,0,0,3,0,0,5,5,5,0,0,0,0,0,3,2,0,0,-1,-1,-1,0,0,0,2,0,0,0,2,2,2,2,0,0,6,0,0,0,0,2,2,2,2,0,0,-1,-1,0,2,0,-1,0,0,2,2,0,0,2,0,4,4,0,0,0,4,4,0,0,0,0,0,0,-1,-1,-1,0,0,0,0,2,2,0,0,0,0,4,4,4,0,5,9,0,4,0,0,0,0,0,-1,-1,-1,-1,-1,0,0,0,2,2,0,4,4,4,4,4,1,0,9,9,0,4,4,4,0,0,-1,-1,-1,-1,-1,-1,-1,0,0,2,2,0,9,4,4,9,4,4,0,0,4,0,0,4,9,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,9,4,9,0,9,1,1,4,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1]}},"jet":{"short":"疾风","version":1,"series":"星海","sprite":5,"art":{"format":"island-beads/master-grid-81","name":"疾风飞行员","n":81,"pal":["#16142f","#fe7228","#ba381a","#ffcc58","#1db6ce","#fcf8ed","#ffd6bb","#ef4853","#8f1329","#3f3f78"],"colorNames":["墨蓝","橘橙","栗棕","明黄","湖蓝","云白","蜜杏","朱红","绛红","宝蓝"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBCCBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCBBBBAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCCBBBAAABBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCBBAABBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBAAAAAAAAAAAAAAAAABBCCCCCCCCBBAABCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBAAAAAAAAABBBBBBBBBBCCCCCCCCBBABCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCBBBAAAAABBBBBCCCCCBBBCCCCCCCCBBBCCCCBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABCCCCBBBBBBBBCCCCCCCCCCCBCCCCCCCJBBCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBJCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCJBBCCCCCBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBJCCCCCCCCCCCCCCCCCJJCCCCCCCCCCCJBCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJCCCCCCCCCCCEEEEEECCCJJCCCCCCCCJCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJCCCCCCCCCEEEEECCCCCCCCCCCCCCCBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJJCCCCCCEEEEEECCCCCCCCCCCCCCCBEEEEEEEEEBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJJJCCCEEEEEECCCCCCCCCCCCCJCCBEEBBFFFFBBEEBBBBAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAABBDJJJCCCCCCCCCCBBBBBBBCCCCJBBBEEFFFFFFFFFBEEBBBBBBBBBBBAAAAAAAAAAAAAAAAAABBAAAAABBDJJJJCCCCCCCBBEEEEEEEBBBBBBBBEEFFFFFFFFAFBEEBCCBBBBCCBAAAAAAAAAAAAAAAAAABBBBAAABBDJCCCCCCCCBBEEBBFFFBEEBKKKKKBEEFFFFFFFAAAFFEEBCCCCCCCBAAAAAAAAAAAAAAAAAABCCBBBBBCCCCCCCCCCBEEBFFFFFFFBEEBKKKKBEEFFFFFFFFAAAFBEBCCCCCCDBAAAAAAAAAAAAAAAAAABCCCCCCCCCCCCCCCCBEEBFFFFFFFFFEEBKKKKKBEEFFFFFFFFFFFFBEBCCCCDBBAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCCCBEBFFFFFFFFFFFEEBKKKKKBEEEFFFFFFFFFFFBEBCCCDJBAAAAAAAAAAAAAAAAAAAABCCCCCCCCCCCCCBEEFAAAFFFFFFFFEEBKKKBBBBEEEBFFFFFFFFFFEBCDDDBBAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCBEBFAAAFFFFFFFBEEBBBBBBBJBEEEEBFFFFFFFBEBDDDDBAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCBEEFFAAFFFFFFFFEEBKBBBBBBJJJBEEEEEBBBBBEEBBDDBBAAAAAAAAAAAAAAAAAAAAAABBJCCCCCCCJJBEBFFFFFFFFFFFEEEBKBCCCCCBJJJJBEEEEEEEEEBBBBBBAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCJJJBEBFFFFFFFFFBEEEBKBBCCCCCCBBJJJJBBBEEEEBBBKBBBAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCDJJJBEEFFFFFFFBEEEEBJJBCCCCCCCCBBBJJJJJJJJJKBKKBDBBAAAAAAAAAAAAAAAAAAAAABCCCCCCCJDDBBBEEBFFFFBEEEEBJJJBBCCCCCCCCBBBBBBJJJJJJBBKKBDDBBAAAAAAAAAAAAAAAAAAABCCCCCCCDJJBEEBBEEEBEEEEEBBJJJBBBCCCCCCCCCHEBBBBBBBBBBBKKBDDDBBBBBBAAAAAAAAAAAAABBCCCCCCDDDBEEEBBBEEEEEEBBJJJBBBEBCCCCCCCCBHEEBCCCCBBCBBBBBDDDDDDBBBAAAAAAAAABAABBCCCCCJDDJBEBBEEBBBBBBBJJJJJBBEHHBCCCCCECCBHHHHBCCCCCCCCBBBDDDDDDDBAAAAAAAAAABBBBCCCCDJJJDBEBKKBEBBJKKKKKJJBBBHHHHHCCCCEECCBHHHHBBCCCCCCCCBBDDDDDDBAAAAAAAAAAABBCCCCCCCCCCBEBKKKKEBBBBJKBBBBBJBHHHHHBCCEECCCBHHBJBBCCCCCCCCCBDDDDBBAAAAAAAAAAAAABDCCCCCCCCCBEEKKKKBEBBBBBBBBHHBJJJBHHBCEECCCCHHBJHHHBCCCCCCCCCBBBBBAAAAAAAAAAAAAABBDDCCCCCCCCBEBKKKBEBCCCCCCBHHHHBJJBHBCECCCCBHJJHHHHBCCCCCCCCCCBBAAAAAAAAAAAAAAAAABBDJDDCCCCBBEBKKBEBBCCCCCBHHHHHHHBJBBCCCCCCBBJHHHHHHBCCCCJCCCCBAAAAAAAAAAAAAAAAAAABBDDDJJCBBBBEBBEBBCCCCCCBHBBBBBHHHBBCCCCCBHBHHHHHHHBCCCCBBCCCCBAAAAAAAAAAAAAAAAAAABBBJDCCBBBBEEEBBCCCCJCCBBBBBBBBBHHBCCCCCBHHHHHHHHHHBCCCBBBCCCBAAAAAAAAAAAAAAAAAAAAABBBCCBBBBBEBBCCCCCJCBBBBBKKKBBBHBCCCCBHHHHHHBBBBHBCCCBBBBBCBAAAAAAAAAAAAAAAAAAAAAABCCCBBBBBBBJCCCCCJCBBGBKKGGKGBHBCCCCHHHHHBBBBBBBBCCBJBBABCBBAAAAAAAAAAAAAAAAAAAABBCCCBBBBBBCJCCCCCBBBBGBKKGGFGGHBCCCBHHHHBBBBHBBBHCCBJJBAABBBAAAAAAAAAAAAAAAAAAABBCCCCBBBBBCCBCCCCCCBBGGBKKKKFBGHBCCBHHHHHBHHHHHHHBCBBJJBAAABAAAAAAAAAAAAAAAAABBBCCCCCJJBBBBCCBCCCCCCBBGGBKFKKFFGHBCBHHHHHHHHHHHHHHBBBJJJBAAAAAAAAAAAAAAAAAAAAAABBDCJJJJJBBBCCCCBCCCCCCHBGBFFFFFFGHBBHHHHHHHHHHHHHHHBBBBJBBAAAAAAAAAAAAAAAAAAAAAAABBJJJJJJJBCCCCJBCCCCCCJHGGBFFFFBGHHHHHHHHHHHHHHHHHHBBBBJBAAAAAAAAAAAAAAAAAAAAAAAAABBBBJJBBBCCCCJJBCCCCCCHHGGFFFFHHHHHHHHHHHHHHHHHHHHBBHHBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBCCCCDDBBBCCCCCJHHHHHHHHHHHHHHHHHHHHHHHHHHHBBHHBAAAAAABBBBBBBBBBAAAAAAAAAAAAAAABBCCCDDDBBHHBCBBCCJHHHHHHHHHHHHHBBBBBBHHHHHHHBBHBBAAAABBBBIIIIIIBBBBAAAAAAAAAAAABBDCDDBDDBHHICBJJBBBHHHHHHHHHBBJJJJJJJBHHHHHHHBBBBAAABBBIIIIIIIIIIIIBBAAAAAAAAAAABBBBBBDDDBHHCEEBBBHHHHHHHHHHHBIIIIIIIJHHHHHHHHBBBAABBBIIIIIIIIIIIIIBBAAAAAAAAAAAAABAAABDDDBHHEEEDHBHHHHHHHHHHHBCIIIIIIEHHHHHHHBBAAABBIIIIIIIIIIIIIIIBAAAAAAAAAAAAAAAAABBDDBBBHHECEHHHHHHHHHHHHHBCIIIIIIBHHHHHHHBBAABBIIIIIIIIIIIIIIIBBAAAAAAAAAAAAAAAAABBBBBDBBHHHHHHHBHHHHHHHHHHCIIIIIIBHHHHHHBBAABBIIIIIIIIIIIIIIIBBAAAAAAAAAAAAAAAAAABBAABDDBBHHHHBBBBBBBBBHHHHJIIIIICHHHHHBBBAABBIIIIIIIIIIIIIIIIBAAAAAAAAAAAAAAAAAAAAAAABDBBBBBBBBBBBEEEEBHHHHHJIIICHHHHHBBBAABBIIIIIIIIIIIIIIIIIBAAAAAAAAAAAAAAAAAAAAAABBBBAAABBBBEEEEEEBBHHHHHHHHHHHHHBBBBAABBIIIIIIIIIIIIIIIIIIBBAAAAAAAAAAAAAAAAAAAAAABAAABBBEEEEBBKBEBBBBHHHHHHHHHBBBBBBBBBIIIIIJJJJIIIIIIIIIIIBAAAAAAAAAAAAAAAAAAAAAAAABBBEEEBKKKKKEEBBBBBBBBBHHBBBBJJJJIBBBIJJJJJJJJIIIIIIIIIIBAAAAAAAAAAAAAAAAAAAAAAAABBEEKKKKKKKKEEBIIIIIIIBBBBBBJJJJJJIIBBJJJJJJJIIIIIIIIIIIBBAAAAAAAAAAAAAAAAAAAAABBBBBKKKKKKKKKEEBIIIIIIIIIIIBBBBBBBBIIIBJJJJJIIIIIIIIIIIIIIBAAAAAAAAAAAAAAAAAAAABBBBBBKKKKKKKKKEEBJIIIIIIIIIIIIIBBIIIIIIBJJJJIIIIIIBBBBBBIIIBAAAAAAAAAAAAAAAAAAAAABBBBBBKKKKKKKKEEBBJJJIIIIIIIIIIIIIIIIIIBJJJIIIIBBBBJJJJJJJIBAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBKKKKEEBIBJJJJJIIIIIIIIIIIIIIBBJJIIBBBBBBBBBBBJJJJBAAAAAAAAAAAAAAAAAAAABBBKKKKBBBEBBKKEEBIIIIJJJJIIIIIIIIIIIIBBBBBBBJJJBBAAAABBBBJJBAAAAAAAAAAAAAAAAAAABBKKKKKKKBBBEBBBEEBIIIIIIIIIIIIIIIIIIIJBBBBJJJJJJJJBAAAAAABBBBAAAAAAAAAAAAAAAAAABBKKKKKKKKKBBBEBKKBBBIIIIIIIIIIIIIIIIIJJBBBBBJJJJJJJJBAAAAAAABAAAAAAAAAAAAAAAAAABBKKKKKKKKKKKBBBEBKKKBBBIIIIIIIIIIIIJJJJIBEBBBBJJJJJJJBBAAAAAAAAAAAAAAAAAAAAAAAABBKKKKKKKKKKKKBBEEKBBKKBBBIIIIIIIIJJJJJJIIBBEBBBBJJJJJJJBBAAAAAAAAAAAAAAAAAAAAAAABKKKKKKKBKKKKKBEEKBEEEKBHBBIIIIIIIIIIIIIIIBKBEBBBBJJJJJJBBAAAAAAAAAAAAAAAAAAAAAABBKKKKKBBBBKKKBEEBKBEEEBBBHBBBIIIIIIIIIIIIBBEKBEBBBJJJJJJBAAAAAAAAAAAAAAAAAAAAAAABBKKKBBBBBBKKKKBEEBKEEEBKBHBBBBBIIIIIIIIIIBBEBBEBBBBJJJBBAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBKKKKBBEEBKBBKKBGHBBHBBBIIIIIIIBKKBBEEBBBBJJBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBKKBBBBEEBKKKKBBHBBHHHBBBBIIIBBKKKBEBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBKKBBBBBEEKKKKKBGBBGGHHHHBBBBBKKKKEEBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBKBBBBBBBEEKKKKBGHGGGGHHHHGBBBKKKBEBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBEEKKKBHGGGGGGGHHGBBBKKKBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBEBKKBBGGGGGGGGGGBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"疾风飞行员","n":27,"pal":["#16142f","#fe7228","#ba381a","#ffcc58","#1db6ce","#fcf8ed","#ffd6bb","#ef4853","#8f1329","#3f3f78"],"colorNames":["墨蓝","橘橙","栗棕","明黄","湖蓝","云白","蜜杏","朱红","绛红","宝蓝"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,0,0,-1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,-1,-1,0,0,0,1,1,1,0,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,0,0,0,1,1,1,1,1,1,8,1,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,3,3,1,1,1,1,1,3,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,1,1,1,1,3,3,1,0,0,4,4,4,0,0,0,0,0,-1,-1,-1,-1,-1,-1,0,0,1,1,1,1,3,4,4,4,3,9,9,4,4,4,-1,0,1,1,0,-1,-1,-1,-1,-1,-1,0,1,1,1,1,3,4,4,4,4,3,0,0,3,3,4,4,4,0,2,0,-1,-1,-1,-1,-1,-1,0,1,1,1,8,4,4,4,4,3,9,0,1,8,8,3,3,3,0,0,-1,-1,-1,-1,-1,-1,-1,0,1,1,2,0,3,4,4,3,8,0,1,1,1,0,0,8,8,9,0,0,-1,-1,-1,-1,0,0,1,1,2,0,0,0,3,8,8,0,6,1,1,1,6,0,1,1,0,2,2,0,-1,-1,-1,0,1,1,1,1,9,9,0,0,0,6,8,6,1,1,1,6,6,1,1,1,0,0,-1,-1,-1,-1,-1,0,2,1,0,3,0,1,1,0,0,0,0,1,1,6,6,6,6,1,0,1,0,-1,-1,-1,-1,-1,-1,0,1,0,0,1,1,1,5,0,9,5,1,1,6,0,0,0,1,0,0,0,-1,-1,-1,-1,-1,0,1,1,0,1,1,1,1,5,0,4,5,1,6,6,6,6,6,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,8,0,1,8,1,1,5,4,4,6,6,6,6,6,6,6,0,0,-1,-1,-1,0,-1,-1,-1,-1,-1,0,0,2,0,6,8,6,6,6,6,8,0,0,8,6,6,0,-1,0,0,0,7,0,0,-1,-1,-1,-1,-1,0,0,6,6,6,6,6,6,6,7,7,8,6,0,-1,0,7,7,7,7,0,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,3,0,6,6,7,7,6,0,0,0,7,7,7,7,7,0,-1,-1,-1,-1,-1,-1,-1,-1,0,3,9,9,0,0,0,6,0,8,8,0,7,8,8,7,7,7,0,-1,-1,-1,-1,-1,-1,-1,0,0,9,9,9,0,7,7,7,7,0,7,7,8,8,7,7,7,7,0,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,9,0,7,8,7,7,7,7,7,0,0,8,0,0,0,0,-1,-1,-1,-1,-1,-1,0,9,9,9,0,9,0,7,7,7,7,7,8,0,0,8,8,8,0,-1,-1,-1,-1,-1,-1,-1,0,9,9,9,9,3,9,3,0,0,7,7,7,7,0,3,0,8,8,0,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,9,0,3,9,9,0,6,0,7,0,9,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,9,9,5,5,6,5,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"kit":{"short":"绯羽","version":1,"series":"星海","sprite":6,"art":{"format":"island-beads/master-grid-81","name":"绯羽猫骑士","n":81,"pal":["#131637","#314a89","#a6bad8","#e3ecf7","#fff0dc","#573038","#fa5257","#9f152b","#fec34c"],"colorNames":["墨蓝","钴蓝","银蓝","雾蓝","奶油","栗色","朱红","枣红","金黄"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBABBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBHHBBBBHHHHHHHBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHHHHBBHHHHHHHHHHHHHBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHHHHBBHHHHHHHHHHHHHHHHHBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHHHHBHHHHHHHHHHHHHHHHHHHHBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBHHHHHHHHHHHHHHHHHHHHHBBBHHHBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBHHHHHHHHHHHHHHHHHHHHHHHBIIIHHBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHBHHHHHHHHHHHHHHHHHHHHHHHHBIIIIHHBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABHHBHHHHHHHHHHHHHHHHHHHHHHHHBIIIIIHBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHHBHHHHHHHHHHHHHHHHHHHHHHHHBBIIIIIBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABHHHBHHHHHHHHHHHHHHHBBHHHHHHHBBBBIIIBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABHHHHHHHHHHHHHHHHHHHHHBBBBHHBBAAABBIBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABHHHHHHHHHHHHHHHHHHHHHHBBBBBBAAAAABBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBHHHHHHHGHHHHHHHHHHHHHHHBAABAAAAAAABBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBAAAAAAAAAAAAABBHHHHHHHGHHHHHHHHBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBAAAAAAAAAABHBHHHHHGHHHHHHBBBBBBBAAABAAAAAABBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAABFFFFFBBBAAAAAAAABHHHHHHHGHHHHIIIIIIIBAAAAAAAABBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBFFFFFFFBBBAAAAAABBHHHHHGBBBIIIIIIIBBAAAAAAABBBBFFFFFFBAAAAAAAAAAAAAAAAAAAAAAAAABFFFGFFFFFFBBBAAAAABHHHBBBEEDBBIIIIBBAAAAAABBBFFFFFFFFFBAAAAAAAAAAAAAAAAAAAAAAAAABFFJHBFFFFFFFBBBAAABBBBBEEEEDDBBIBBBAAAAABBBFFFFFFFFJFFBBAAAAAAAAAAAAAAAAAAAAAAABBFFHHHGFFFFFFFFBBAABBBDDEBBBBBBBBBAAAAABBBFFFFFFFFFHHJFBBAAAAAAAAAAAAAAAAAAAAAAABBFFHHHHBFFFFFFFFBBBBDDBBBFFFEDEEBBBBABBBFFFFFFFFFBJJHHFBBAAAAAAAAAAAAAAAAAAAAAAABBFFHHHHHBFFFFFFFFBBBBBEEDDDDEDDDDEEBBBBFFFFFFFFFBHHJJJFBBAAAAAAAAAAAAAAAAAAAAAAABFFJJHHHHHBFFFFFFFBBEEEEDDDDDEDDBDDDDEBBFFFFFFFFBHHHJJJFFBAAAAAAAAAAAAAAAAAAAAAAABFFJJHHHGGHBFFFFFBEEEEBBBDDDDEDDBBBDDDDDBBFFFFFBHHJHHHJFFBAAAAAAAAAAAAAAAAAAAAAAABFFJJHJHGFFGBFFBBEDEEEBBBDDDDDDDBBBBDDDDDBBFFFFBGGGHHHHFBBAAAAAAAAAAAAAAAAAAAAAABBFFJJJJHGFFFFBBEDDDEEEBBBDDDDDDDDBBBDDBBDDDBFFBFFFHHHHHFBBAAAAAAAAAAAAAAAAAAAAAABBFFJJHJGGFFFBBDDBBBDEBBBBDDDDDDDDBBBDDDBBDDDBBFFFGHJHHHFBBAAAAAAAAAAAAAAAAAAAAAABBFFJJGFFFFFBBDDDBBDDDBBBBDDDDDDDDBBBDDDBBBDDDDBFFFFGHJFFBBAAAAAAAAAAAAAAAAAAAAAABBFFJJGFFFFBDDDDBBBDDDBBBBDDDDDDDDBBBBDDBBBDDDDDBFFFFGHFFBBAAAAAAAAAAAAAAAAAAAAAABBFFJHJGFFBDDDDDBBBDDDBBBBDDDDDDDDBBBBDDBBBDDDBDDBFFGJJFFBAAAAAAAAAAAAAAAAAAAAAAABBFFJHHFFBDDBDDDBBBDDDBBBDDDDDDDDDDDDDDDBBBDDDBBDDBFGHJFFBAAAAAAAAAAAAAAAAAAAAAAABBFFJHGFBDDBBDDDBBBDDDDDDDDDDDDDDDDDDDDDDDBDDDBBDDBFFJJFBBAAAAAAAAAAAAAAAAAAAAAAAABFFFHHBDDDBBDDDBDDDDDDEEECEEDDDDDEDCDDDDDDDDDBBBDDBHJFFBBAAAAAAAAAAAAAAAAAAAAAAAABFFFHHBDDBBBDDDDDDEECCCBBBCCCEEECCBBBBBCDDDDDDBBDDDBBFFBAAAAAAAAAAAAAAAAAAAAAAAAABFFBBBDDDBBBDDDDECCBBBBGDDDBBCCCBBDDDDBBBBCDDDDBDDDBJBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBJJBDDDBDDDDDCBBBFFFFGDDDDDBBBDDDDFDFFFFBBBDDDDDDJJJBBAAAAAAAAAAAAAAAAAAAAAAAAABBJJJJDDDDDDEBBBFFFFFFFFFFFFDDDDDDFFFFFFFFFFBBBDDDDJJJBBAAAAAAAAAAAAAAAAAAAAAAAAABJJJJJDDDDDBBBFFFFBBBBBFFFFFFFDDFFFFFFFFBBBBFFBBDDDBJJJBAAAAAAAAAAAAAAAAAAAAAAAABBJJJJJDDDBBBFFFFBBBBBBBBFFFFFFFFFFFFFFFBBBBBBBFFBBDBJGIBAAAAAAAAAAAAAAAAAAAAAAAABBIIJJBDBBBFFFFFBBDBBBEEBFFFFFFFFFFFFFFBBEEBBBBBFFBBCBJJBAAAAAAAAAAAAAAAAAAAAAAAABBJJJJCBBBFFFFFBBDBBBBEEBBFFFFFFFFFFFFFBBEEBBBDBFFBBCBJJBAAAAAAAAAAAAAAAAAAAAAAAAABJJJBBBBBFFFFFBDDBBBBBBBBFFFFFFFFFFFFFBBBBBBBDBBFFBBCBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBCCDBBFFFFFBBFFBBBBBBBBFFFFFFFFFFFFFBBBBBBBFFBFFBBDDBBAAAAAAAAAAAAAAAAAAAAAAAAABDCCDDBBFFFFFBBFFBBBBBBBBFFFFFFFBFFFFFBBBBBGGFFBFFFBBDBBAAAAAAAAAAAAAAAAAAAAAAAABBDDDDBBBFFFFFBFFFBGGBBBGGFFFFFFBBBFFFFFGGBGGGFFFFFFBBDDBBAAAAAAAAAAAAAAAAAAAAAABBEDDDDBBBFFFFFFFFFBGGGGGGBFFFFFFFFFFFFFFGGGGGGFFFFFFBBBDDBBAAAAAAAAAAAAAAAAAAAABBEDDDDBBBBGFFFFFFFFFGGGGGGFFFBFFFFBBFFFBFFGGGGFFFFFFFFBBDDEBBAAAAAAAAAAAAAAAAAABBEDDDDEBBBFFFFFFFFFFFFGGGGFFFFBBBBBGGBBBFFFFFFFFFFFFFFFBBBDEEBBAAAAAAAAAAAAAAAABBEDDDDDBBFFFFFFFFFFFFFFFFFFFFFFFBHHHHGGGBFFFFFFFFHHHHHFFFFBBBBEBAAAAAAAAAAAAAAAABEEEBBBBBFFFFFFFFFFFFFHFFFFFFFFFFBHHHHHHGFFFFFFFFFHHHHHHFFFFBBCCBAAAAAAAAAAAAAAAABCCCCCCBBBFFFFFFFHHHHHHHFFFFFFFFFBHHHHHHBFFFFFFFFFFFFFFFFFFBBBCBBAAAAAAAAAAAAAAAABBCCCCCBBBBBBFFFFHHHFFFFFFFFFFFFFBHHHHHHBFFFFFFFFFHHFFFFFFBBBCCBAAAAAAAAAAAAAAAAAABBCCCCCBBBBFFFFFFFFFFHHFFFFFFFFFFBHHHHHBFFFFFFFFFHHHHFFFFBBBCBAAAAAAAAAAAAAAAAAAAABBCCCCCBBFFFFFFFFFHHHHFFFFFFFFFFBHHHHBFFFFFFFFFFFFHHHFFFBBCBAAAAAAAAAAAAAAAAAAAAAABBCCCCBBFFFFFFFFHHHFFFFFFFFFFFFFBHHHFFFFFFFFFFFFFFFFFFFBBBAAAAAAAAAAAAAAAAAAAAAAAABBBCCBBFFFFFFFFHHFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFBBBFFBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBFFFFFFFFFFFFFFBBBBBHBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBDDDDDDBBBBHHHHHHHHBBBBBFFFFFFFFBBBHHHHHHBBDBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABDDBCCBDDDEBBHHHHHHHHHHHBBBDBBBBBBHHHHHHHHBBDBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCBDDBBHHHHHHHHHHHHBBFFJJJBHHHHHHHHBDDCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCCCCCDDBBIHHHHHHHHHHBFFFJJJJBHHHHHHBDDCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCCBDEBIIIIIIHHHHBJJFFJJJJBHHHGBBDBCCCCCBBBAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCCCCBDBBIBGIIIIBBJJJJJJJJJBBBBBBDBCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAABBBJJBBCCCCCCCCCCCCDDBBHHHIGHHBBJJJJJIJJBHHHHBBCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAABBJJJJJJJJBCCCCCCCCCBDBHHHHHHHHHBJJGHIGJJBGHHHHBBCCCCCCBJJBBAAAAAAAAAAAAAAAAAAAAABJJJJJJJJJJJBCCCCCBJJJBHHHHHHHHHBBJJJJJJBGIIHHHHBBCCCBJJJJJBAAAAAAAAAAAAAAAAAAAABBJBBBBBJJJJJJBCCCJJJJJBHHHHHHHHBBBBJJJJBBHHIIHHHHBJBJJJJJBBBAAAAAAAAAAAAAAAAAAAAABBBBBCBBBBJJJJJBJJJJJBBHHHHHHBBBDCBBBBBBHHHHHHHHHBJJJJJBBBBAAAAAAAAAAAAAAAAAAAAAAABBBBCCCCBBJJJJJJJJBBBBHHHHHBBBDDCCCBBBBBHHHHHHHHBBJJJBBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCBBJJJJJBBBCBHHHBBBDEEBCCCCBBBBBHHHHHHHBBJBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCBBJJJBBBBDBHHBBBDDEECCCCCCBBBBBBHHHHHBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCBBJBBBBDDBBBBDDDEEBCCCCCCBDBCCBBBBBHBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCBBBBBBDDDDDDDDDEBCCCCCCCDEBCCCCCBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBDDDDDDDDDEECCCCCCCCDECCCCBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBDDDDDDEBCCCCCCCBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"绯羽猫骑士","n":27,"pal":["#131637","#314a89","#a6bad8","#e3ecf7","#fff0dc","#573038","#fa5257","#9f152b","#fec34c"],"colorNames":["墨蓝","钴蓝","银蓝","雾蓝","奶油","栗色","朱红","枣红","金黄"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,6,6,6,6,6,6,6,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,6,6,6,6,6,6,6,6,7,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,6,6,6,6,6,6,6,6,6,0,7,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,6,6,6,6,6,6,6,0,0,-1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,0,6,6,6,6,6,7,0,0,-1,-1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,4,4,4,0,0,-1,0,6,3,0,7,0,-1,0,0,0,4,4,0,-1,-1,-1,-1,-1,-1,-1,0,4,6,4,4,4,0,0,3,2,2,0,0,0,4,4,4,8,8,0,-1,-1,-1,-1,-1,-1,-1,0,8,6,6,4,4,3,3,0,2,2,0,2,2,4,4,0,6,6,0,-1,-1,-1,-1,-1,-1,-1,0,8,8,4,0,2,2,0,0,2,2,0,2,0,2,0,4,6,6,0,-1,-1,-1,-1,-1,-1,-1,0,8,4,0,2,0,2,0,0,2,2,2,2,0,2,0,0,4,4,0,-1,-1,-1,-1,-1,-1,-1,0,4,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,8,2,2,2,0,4,4,4,2,2,2,4,4,0,2,2,8,0,-1,-1,-1,-1,-1,-1,-1,-1,0,8,2,0,4,0,0,0,4,4,4,4,4,0,0,0,4,2,0,-1,-1,-1,-1,-1,-1,-1,-1,0,8,0,4,4,0,3,0,4,4,4,4,4,3,0,0,4,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,2,0,4,4,0,5,0,4,4,4,4,4,0,5,0,4,0,0,-1,-1,-1,-1,-1,-1,-1,0,2,2,0,4,4,4,5,4,4,4,0,4,4,4,5,4,4,4,0,0,-1,-1,-1,-1,-1,0,1,1,0,4,6,6,6,4,4,4,0,0,0,4,4,4,6,6,4,0,0,-1,-1,-1,-1,-1,-1,0,1,0,4,4,4,4,4,4,4,0,6,0,4,4,4,4,6,4,0,0,-1,-1,-1,-1,-1,-1,-1,0,0,0,4,4,4,4,4,4,4,6,4,4,4,4,4,4,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,0,0,6,6,6,4,4,4,4,0,6,6,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,2,0,6,6,6,0,4,8,6,6,0,1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,1,1,2,0,6,6,8,8,8,0,6,0,1,1,1,0,-1,-1,-1,-1,-1,-1,0,0,0,8,8,1,8,8,6,6,6,0,8,8,6,6,6,0,8,8,0,-1,-1,-1,-1,-1,-1,-1,0,0,1,0,8,8,0,6,6,0,1,1,0,0,6,6,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,2,2,2,3,1,1,1,1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"sakura":{"short":"樱岚","version":1,"series":"星海","sprite":7,"art":{"format":"island-beads/master-grid-81","name":"樱岚弓手","n":81,"pal":["#191332","#f06588","#a63861","#ffa4ba","#ffe2cc","#fdf6ef","#2698a1","#ffd466","#4d2147","#df4c55"],"colorNames":["深墨","樱粉","酒红","浅樱","杏仁","月白","海蓝","蜜金","葡萄","珊瑚"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBCBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBEECCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCCCCCCCCCCDBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCCCCCCCCCJDDDJJBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCCCCCCCCJJJCCJJDDBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCBBBCCCCCCCCJJCCCCCCFBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABCCBBCCCCCCCCCJCCCCCCCCEEBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBCCCBCCJCCCCBBCCCCCCCCCCEFBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBCCCBCCJCCBBBGBBCCCCCCCCEEEEBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBCCCCCBBBBBBCJCCJBFFGFFBBCCCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCCCCCCCCJCCCBBBBJBGFGGGGBCCCJJJJCCCCCCBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBCCCCBBBBBCCCCCCCCCCBBBBGGGGGFBBJBBBCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBECCCBCCCCCCCBCCCCCCCCCCBBFGGGFFGBBFGGBBCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAAAABBECCBCCCCCCCCCCBCCCCCCCCBBBBGGFFFFBFGGGGBCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAAAABEECCBCCCCCCCBJJBCCCCCCCBBGGGBFFFIGGFFGFGFFBCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAAAAABCEEEFECCCCCCBJJCCCCJJJCBGFGGGGFFGIFFGIGFFGGBCCCCCCCCCCCBAAAAAAAAAAAAAAAAAAAAAAABBCEJFFFCCCCCBJCCCCCCCCJJBBGGGGGFGFIDFIIGGFGBBCCCCCCCCCCCBBAAAAAAAAAAAAAAAAAAAAABBCCJFFFFCCCCBJCCCCCCCCCCJBFGGGGFIIIIIIKGFGFFBCCCCCCCCJCCCCBBAAAAAAAAAAAAAAAAAAABBCCCFFFFFFCCCJCCCCCCCCCCCCBGGFFGGGFFIIIFFFGBBCCCCCCCCCJJCCCCBAAAAAAAAAAAAAAAAAAABCCBCFFFFFFFCCCCCCCCCCBCCCCCBGGFGFGFFIKKIIGGBBBBBCCCCCCCJJCCCBBAAAAAAAAAAAAAAAAABBCBCFFFFFFFFFCCCCCCCCCBCCCCCCBBBBBFGIIFGGIGFFBBBBBBCCCCCBJJCCCBAAAAAAAAAABAAAAAABBBCCFFCCFFFFFFCCCCCCCCBCCCCCCCDDBBFGGCFGFFFGGGBDDBBBCCCCBJJJCCBBAAAAAAAAABBAAAABBBCCCCCCCCFFJFFFFFCCCCCBBCCCCCCCJBGGFFFFGFGFGFGGBDDDBBCCCCBJJCCBBAAAAAAAAABBBBBBBCCCCCCCCCCFFJFFFFFEFCECBBCCCCCCCCBGFFFFGBBGFFFFGBDDDDDBCCCBBJJCCBAAAAAAAAABCCCCCCCCCCCCCCCCCCCCFFEFFECECEEBCCCCCCCBFGFFFFBBBFGFBBDDDDDDDBCCBBBJCCBAAAAAAAAABCCCCCCCCCCCCCCCCCJCCEFEFCCCCBFFFBCCCCCCBGGFGFBBIBBBBBDDDDDDDDJBCBBABCCBBAAAAAAAAABCCCCCCCCCCCCCCCCJCCCFECCCCCBBBBBBCCCCCCBBFGBBIIBBBIBBDDDDDDCCJCCBABBCBBAAAAAAAAABBBBCCCCCCCCCCCCJBCCCCCCCCCBBFFFFBBCCCCCCCBBJJBIIBBIIIBBDDDDDCCJCBABBDDBAAAAAAAAAABBBCCCCCCCCCCCCJBCCCCCCCCCCFFFFFFBCCCCCCCCCJJBIIIBBIIIIBDDDDCCJJBABBDBBAAAAAAAAAABCCCCCCCCCCCCCJBCCCCCCCCCCBFFFFFFFFBCJCCCCCCCBIIIBJBIIIIBDDDCCCJBBBDDBBAAAAAAAABBCCCCCJCCCCCCCBBBCCCCCCJCCCFFFFFFFFFFBJJCCCCCCCBIIIBDBIIIIBDDCCCCBBBJJBAAAAAAAABBCCCCCCJCCCCCBCBEBCCCCCCJCCBFFFFFBBBBBFFJJCCCCCCBIIIBDDBIIIBDDDCCCCBBDBBAAAAAAAABCCCCCCCCCCCCCCCBEFCCCCCBCCCFFFFBBBBBBBBFBCCJJCCCBIIIIBJJBIBDDDDCCCCCBDBAAAAAAAABECCCCCCJCCCCCCCBEFFCCCCBBCCBFFFBBBBBBBBBBBBCCCJJJBIIIIBBJBBDDDDDCCCCCBBAAAAAAAABBECCCCCCJCCCCCCCBFFFCCCBFBCCFFFFBBBBBGGBBBBCCCCJDDDBIIBBDJJDDDDDDCCCCCCBAAAAAAABBECCCCBCCJCCCCCCBFFFFBCBFFBCBFFFBBFBBBGGBBBBBCCCBDDDBBBBDDDDDDDDDCCCCCCCBBAAAAAABFECCCBBCCJCCCCCCBFBBBJBFFFCBFFFFBGGBBBBJBGBBBCCCBBBJJJBBDDDDDDDDDCCCCCCCCBAAAAAABCECCBBCCCJCCCCCBBBBBBBFFFBBFFFFFFGGJJBBJJBBFBCCCBFFBJJBBDDDDDDDDDCCCCCCCCBBAAAABBCCCBBBCCCJBCCCBEBBBBBBBFFBFFFFFFFGGJJBBJJBFFCCCCBDFFBJBBDDDDDDDDJCCCCCCCCCBAAAABBCCBBBBCCCCBCCCBBBBFBBBGGFFFFFFFFFFGGDDDDDGFBCCCCCEEFBJBBBDDDDDJDCCCCCCCCCCBAAAABBCCBABBCCCCJCCCBBBFGBBBGGFFFFFFFFFFGGDDDDJFFBCCCCCEEFBJBABDDDDDJDCCCCCCBCCCBAAAABBCBBABBCCCCJBCCCBBGGBJBBJJFFFFFFFFFFFGDDFFFFCCCCCCBCFBBBABBDDDDJJCCCCCCBCCCBAAAAABCBBABBCCCCCBBCCBBBGBJJBDDFFFFFFFFFFFFFFFFFBCCCCCCBFBBBAABBDDDDJCCCCCCCBCCCBAAAAABCBBABBCCCCCJBBCBBBGFJDDDDFFFFFFFFFFFFFFFFFCCCBCCCBFBBBAABBDDDDCCCCCCCBBCCBBAAAAAABBBAABBCCCCCBBBBBFFGGDDDDFFFFFFFFFFFFFFFFCCBBCCCCBBBBAAABBDDDBCCCCCCCBBBCBAAAAAAABBBAAABBCCCCCBBJJBFFGGDDFFFFFFFFFJJFFFFFBBBFBCCCCBBBAAAABBDBCCCCCCCCCBBBBAAAAAAAAAABAAAABBCCCCCBCCJBFFFFFFFFFFFJCCCCFFFFFFFFFCCCCCBAAAAABBJBCCCCCCCCCBBBBBAAAAAAAAAAAAAAAABBBBBBCCCJBJFFFFFFFFJJCCCCCFFFFFFFFBCCCCCBAAAABBBBCCCCCCCCCCBABAAAAAAAAAAAAAAABBAAAAABBCCCBBFFFFFFFFFJJCCCCCFFFFFFFBBCCCCBBBBBBBCCCCCCCCCCCCBBABBBBBBBAAAAAAAAABBBAAAABCCCCBBBFFFFFFFFFJCCCCCFFFFFFBBBCCCCBABBCCCCCCCCCCCCCCBBBBIIIIIIBAAAAAAAABBFBBAABBCCCCBBBFFFFFFFFFFFCCCFFFFFFBBBBCCCCBAABBBBCBJJCCCCCCCBABIIIIIIBAAAAAABBBBBFFBAABCCCCBBABBFFFFFFFFFFFFFFFFFFBBBBBCCCBBAAABBBDDJCCCCCCBBABBIIBIIBBAAAAAABBFBBFFBBBCCCCCBAAABBBBFFFFFFFFFFFFFJJBAABCCCBBAAAAABDDDDCCCCCBBAABBIIBIBBAAAABBBBBFFBFFFBBCCCCBAAAAAABBBBBBBFFFFFFJJCEBAABCCBBAAAAAABDDDCCCCBBBAAAABBBIIBAAAAABBFFGJFFBFFBCCCCBBAAABBBBBBBBBBBBBBJJEEEEBABCCBBBBBBAAABDDDCCBBBAAAAABBBIIBAAAAAAABBFFJFFBJFBCCCCBAABBBBBBBBBBBAABBECEEEEEBBBBBHHHHHBBBABDDDCBBAAAAABBBBBIIBAAAAAAAABFFFFFFBFBCCCCBABBFFFFFFFFFBBBBBEEEEEEEBBBJHHHHHHHHBBBBDDDBAAAABBJBBBIIBBAAAAAAAABBFFFJFBJBCCCCBBBFFFHHHFFFFFFBBBBBEEEEEBBBBHHHHHHHHHBBBBBBBAAABBBBAABIIBAAAAAAAAAABBFFJJBJJBCCCBBBHHHHHHHHHHFFFFBBHBBEEEBCCEBBHHHHHBFFBAABBBAABDBBAAABIIBAAAAAAAAAAABBBJJBBJBCCCBBHHHHHHHHHHHHHFFFFBBHHBEBBBEBBHHHBBFFFBAAAAABBDBBAAAABIIBAAAAAAAAAAAABBBJDBBJBCCCBBHHHHHHHHHHHHHHHFFFBHHBBIIBBHHHBFFFHHBAAAABBDBAAAAABBIIBAAAAAAAAAAAAAABBDBBBBBBBBBHHHHHBBBBBBHHHHHFFFBBHBIIBBHBFFFFHHBBAABBDBBAAAAAABBIIBAAAAAAAAAAAAAABBDBBIIIIIBHHHHBBHHHHHHBBBBHHHFFBBBIIIBBBFFHHHHBBABBDBBAAAAAAABIIIBAAAAAAAAAAAAAAABBBIIIIBBBHHBBHHHHHHHHHBCKBBBHBIIIIIIIIIBHHHHBBBBDDBBAAAAAAAABIIIBAAAAAAAAAAAAAABBIIIIBBJBBHHBHHHHHHHHHBCCKKBBBBIIIIIIIIBBBBBHJBBDBBAAAAAAAAABBIIIBAAAAAAAAAAAAAABIIIIBJJJJBHBHHHHHHHHHHBKCDKKBBBBBIIIIIBBBBHHHHHBBBAAAAAAAAAABJJJBBAAAAAAAAAAAAAABBIBJJJJJJBBBHHHHHHHHHBBKKCCKCKKKBIIIIIIBBFBHHHHBBBAAAAAAAAABBJJJBAAAAAAAAAAAAAAAABBJJJJJJJBBHHHHHHHHHBFFBCCKBBBBBBIIIBIIBBBFFBHHHHBBAAAAAAABBJJJBBAAAAAAAAAAAAAAAAABBJJJJJBBHBBFBBHHHBFFFFBBBBBBBHBBIBBBBBBBBFFFHHHHBBBAAAABBJJJJBAAAAAAAAAAAAAAAAAAABJJJJBBFFFFFFFFFFFFFFFBCBDBBHHHBBHBFBKBFFBFFFFFFFBBBAABBJJJJBAAAAAAAAAAAAAAAAAAAAABBJBFFFFFFFFFFFFFFFFBBCBKBHHHHHHBFFBCKBFFBFFFFFFFFBBBBJJJBBAAAAAAAAAAAAAAAAAAAAAAABBFFBBBBBBBBFFFFFFFBBCBBKBHHHHBFFFHKCBFFFBFBBBBBBFBBJJBBBAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBFFFFBFFFFBBBCBBKBHHHBFFBHHBCBFFFFBFBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBFFFFFFFBFFBBBCBBKBHHBFFBHHHBKBFFFFFFBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBFFFFFFFBBBBKCBBCKHBFFBHHHHBKBBFFFFFBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBFFFFBBBCCBBKKBFFBHHHHHBKBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"},"small":{"format":"island-beads/1","name":"樱岚弓手","n":27,"pal":["#191332","#f06588","#a63861","#ffa4ba","#ffe2cc","#fdf6ef","#2698a1","#ffd466","#4d2147","#df4c55"],"colorNames":["深墨","樱粉","酒红","浅樱","杏仁","月白","海蓝","蜜金","葡萄","珊瑚"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,1,1,1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,1,1,1,1,1,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,1,1,1,5,1,1,1,1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,1,1,1,1,1,1,0,5,4,0,0,1,1,1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,1,8,1,1,1,5,5,4,4,4,5,1,1,1,1,0,-1,-1,-1,-1,-1,-1,-1,0,4,4,1,1,1,1,1,1,5,5,7,7,4,4,1,1,1,1,0,-1,-1,-1,-1,-1,-1,0,1,4,4,4,1,1,1,1,1,0,0,4,4,4,5,0,0,1,1,1,0,-1,-1,-1,0,0,1,1,1,1,4,4,4,1,0,1,1,0,4,4,4,4,2,2,0,1,0,0,-1,-1,-1,0,1,1,1,1,1,1,1,1,1,4,1,1,1,0,0,0,0,2,2,2,1,0,0,-1,-1,-1,0,1,1,1,1,1,1,1,1,4,4,4,4,1,1,1,7,0,7,0,2,1,0,0,-1,-1,0,1,1,1,1,1,4,1,1,1,4,0,0,0,4,1,1,7,7,0,7,2,1,1,0,-1,-1,0,1,1,1,1,1,4,1,4,4,4,0,5,8,4,1,2,0,0,2,2,2,1,1,0,-1,0,1,0,1,1,1,1,0,0,0,4,4,5,8,2,4,1,4,8,0,2,2,2,1,1,0,-1,0,0,0,1,1,1,1,0,5,8,4,4,4,2,2,1,1,1,0,0,2,2,1,1,1,0,-1,-1,0,0,1,1,0,4,5,8,2,4,4,4,4,4,1,1,0,0,-1,0,1,1,1,0,0,-1,-1,-1,-1,0,0,0,1,4,2,2,4,4,9,9,4,0,1,0,0,0,1,1,1,1,0,0,-1,-1,-1,0,0,-1,0,1,0,4,4,4,4,9,8,4,0,1,0,0,1,1,1,1,0,7,7,0,0,0,4,4,0,1,0,0,0,0,4,4,4,4,4,1,0,-1,0,2,1,0,0,0,0,0,-1,-1,0,4,0,1,1,0,4,4,4,0,0,3,3,0,6,6,0,0,0,0,-1,0,0,0,-1,-1,-1,0,0,0,0,1,6,6,6,6,6,4,0,3,0,0,6,4,0,-1,0,0,0,0,0,-1,-1,-1,-1,-1,0,7,0,6,6,6,6,0,6,6,0,7,0,0,6,0,0,0,-1,-1,0,0,-1,-1,-1,-1,0,7,8,8,0,6,6,6,0,1,0,0,7,7,0,6,0,0,-1,-1,-1,0,0,-1,-1,-1,-1,-1,0,8,8,0,6,6,6,4,0,0,0,7,0,0,4,6,0,0,-1,0,8,0,-1,-1,-1,-1,-1,-1,0,0,0,4,4,4,4,0,0,6,6,4,0,4,4,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,4,4,0,1,9,6,4,6,9,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}},"star":{"short":"星汐","version":1,"letter":"star","series":"星海","art":{"format":"island-beads/master-grid-81","name":"星汐领航员","n":81,"pal":["#201d33","#302e4b","#46476c","#b59ad4","#fffcef","#ffddc7","#f6aa96","#914d47","#d3b6a7","#f36b57","#ffc04a","#3c7482","#62bfbb","#25475a","#a9d0be"],"map":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBBBABBBNNNNNNNNNBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABDAAABBNNNNNNNNNNNNDDBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABDAABBCCCBCCCCBBBNNNNNBCCCBBAAAAAAAAAAAAABBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABDAABBBCCDDCCCCBBBBNNNNBDDCCCBBAAAAAAAAAABLFFBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABABBBBDDDDCBBBBCCDDBBNNNBBDDDDBBAAAAAAAAABLLLBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBGGBBBDDDBBBCCCCCDDDDDBNNNNNNBBBBBBAAAAAAABBLBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBGGBBBBDDDDBBCCDDDDDDDDDDDBNBGGGJBDDBBBBAAAAABLJBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBGGBBBBBDDDDBBCCDBBDDDDDDDBDDDDDDGJJBDDDBBBAAAABLBAAAAAAAAAAAAAAAAAAAAAAAAAAAAABGGBBAGBBDDDDDBCCCBBDDBDDDDDBLBDDDDGGJBDDDDBBBAAABLBAAAAAAAAAAAAAAAAAAAAAAAAAAAABGDBAAGGBDDDDDBCCCDBDDDDDDDDDBLLBDDDBGJJBDDDDBBAABLJBAAAAAAAAAAAAAAAAAAAAAAAAAAABGDBAAGGBBDDDDDCDCDBDDDDDDDDDDBLFLBCGBBGJBDDDDDBBABLJBAAAAAAAAAAAAAAAAAAAAAAAAAABGDBAAGGBBDDDDDDCDDDDDBCBDDDDDBLLFLBBBBBBBBBDDDDBBBBLBAAAAAAAAAAAAAAAAAAAAAAAAAABGDBAAGGCBDDDDDDDCDEDEBDCBCDDDBLLLFLLLLBGBGGJBDDDDBBBBBAAAAAAAAAAAAAAAAAAAAAAAABBGGBAAGGCBDEDDDDEEDDDDDBBBCBDBFFFFFLLLLBBGBGGJBDDDDBBGJBAAAAAAAAAAAAAAAAAAAAAABBGGDBAAGGGCBEDDDBEEEDEDDCBCBBGDDBBBLLLLBBBBJJBGGJBDDDBBGJBAAAAAAAAAAAAAAAAAAAAABGGGDDBBGGGCBEEDDDBEEDDDDDCBCBGGCDDDDBBLLBBCBBBBBBBBBDCDBJJBAAAAAAAAAAAAAAAAAAAABGGGDDBGGGCDBBBDDDDBEDDDDDCCBGBGGCCDDDDBBLBCCCBBBGGGJJBDBGGJBAAAAAAAAAAAAAAAAAAABGGGDDBGGGCDDBDBDDDDBCDDDDDCBGGBGGCCCDDDDBBBCCBCBJJGJJJJBBBBBBBAAAAAAAAAAAAAAAAABBGGDDBGGGCDDBBDDDDDCDCDDDDDCBGBBCCCCCCBDBBBBCCCBBGBGJBBBBBGJJBCBAAAAAAAAAAAAAAAABGGDBAGGGCCDDDBCDDDCDDCCDDDBCBCBGGGGGGGCBCDDDDCCBBBBGGGJJBBBJGBCBAAAAAAAAAAAAAAABGGDBAGGGCCBDDDBDCDCCDDCCBDCDBCCBGGGGGGGGCBDDDDDBBBGGGBNNNNNNBBBCBAAAAAAAAAAAAAAABGDBAGGGCCCBDDCBDCCCCDCCBCCCDBCBGGGGGGHHGGBCCDDBDBGGGBNNNNNNNNNBCBBAAAAAAAAAAAAABGGBAGGGGCCBBDDCBCCCCCCBBDDCDDCBBGGHHHHHHBBBBBCBDDBGGBNNNNNLLLNNNBCBAAAAAAAAAAAAABGDBAGGCCCBBBDDCBCCCCCBBDDDDDCBBGGHHGHBBBBBBBBBBDDBGBNFFNNLNNNLNNBCDBAAAAAAAAAAAABGDAGGCCCBBCDDDCBCCCBBGCBDDDDBBBGGGGBBIBFFIBBBCBBBBGBNNFNLNNLNNLNBCDDBBAAAAAAAAAABDAGGGCCBBCDDDDCBCCBGGGCBDCCDDBBGGGBFFIBBIIFBGBBDBGGBNNNLNNNLNNNLBBCCDDBAAAAAAAAABDDGCCCBBCDDDCDCBCCGGGGCBCCBBDBCGGBFFFLIBLLFIGBBDBGGBNNNLMNLLLMNLBCBBCDDBAAAAAAAABBDCCCBBCDDDDCCCBCBGGHGBCDCCBDCBGGGFFFILLLFIGGBBDBGGBNNNLLLLLLLLLBCCBABDBAAAAAAAAABBBBBCCCDDCCBCCBCBGIIHBDDDCBDDBGGGGGGGIIGGGGBBBDBJJBNMMLMMLLLMMLBCDDBABBAAAAAAAAAABBCCCCDDCCBBCCBBBHGGGBCCDDCBDDGGGGGGGGGHGHGBBBBBJJBMMMLMMMLMMMLBCCDBABBAAAAAAAABDEBBCCCCBBBDDDDCBCBBBBBBBCDDCBBGGGGGGGGHGHGBBDBCBJJBMMMMLMMLMMLMBCCDDBDBAAAAAABBGGEDDCCCBBBBDDDDCBBBBFFIBFBBCCCCBGGGGGGHGHGBBCDBCBJJBMMMMMLMMMLMBCCBDDDDBAAAAABGGEDCCCCCBBDBBBCDDCCBBFFFIBILGBBCBGGGGGGGHGGBBDDDBBBBBJBMMMMMLLLMMBCCBCDBDBAAAABGGEDCCCCCBBCDCBBCDCCCBGFFFLILLGGGBBGGGGGGGGGBGGBDCDBBBJJBMMMMMMMMMMBDCBCCBBAAAABGEDDBBBBBBDDDBEBEBDDCCBBGFGIILGGFGGGGGGGGGGGGGGBDDCDBBBJJJBMMMMMMMMBBDCBDDBBAAAABGEBBBABDBBAABDEDEBBDDDCBHGGIHGGGGGGGGGGGGGGGGGBDDCDCCBBBJJJBBMMMMBBJBDCBDCBBAAABGEBAAABDDBAABGEEDEEBCCDCCBHGHGGGGHGGGGGGGGGGGGBBDCCDCDDBBBJJJBBBBBJJBBCBCDBDBAABGEEBAAABDCBABGEEEDEEBBCDDCBGGHGGGGGGGGGIIIIGBBBCCCCBDCDGHBBBBBBJJJJJBBCDBCBBDBABGEDBBAAABDBBBGEEDBDEEDBBCCCCBBBGGGGGGGIIFFFKGGGBBBBGGCCBGHHBBBBBBBBBBBCCDBBABDBABEDBAAAABDCBBGEEDBBDBEEDBBBBCCBBGGGGGGIFFKKKIGGGGGGGBBCBGHHGGBCDDBBBBCCCDBBBABDBABEDBAAAABDBBGEEEDBCBBDEEDBEEBBBGBGGGGGGIKKKKHGGGGGGBCCBBGGHHGBCDDBBCCCCDBDBBBDCBAABEDBAAABDBGEEEDBBCBCDEEEEDDDBBBCFGGGGGGIKKHGGGGGGCBBCBGGBBBBCDDDBBDDDCBBBDDDDBAAAABBBBAABBGEEEDBBBCBBEEEDEEDDDDDBFFGGGGGGGHGGGGGGGBBCCBBBCCCBDCDDBCDDCCBBBBBBBAAAAAAAAAAAABGEEEDBCCCCBDEEEEEEDDEBBFFGGGGGGGGGGGGGGBCCCBGBCDBCCCDDBCCDCCCBAAABBAAAAAAAAAAAABGEEEDBBCCBBCBDEEEDEDEEEBBGFGGGGGGGGGGGGGIBCCBGBCBCCCDDBBCDBBCBBAAAAAAAAAAAAAAAAABGEBEDBBCABDBBBDDEDEDEEEEDBBFFGGGGGGGGGIIBDCBGGBCCCCDDBABBBABCBAAAAAAAAAAAAAAAAABGEBEDBBBCABDBAABBDDEEDEEEDEBBGGGGGGGGGIIBDBBGGGBCCDDBBABBAABBBAAAAAAAAAAAAAAAAAABGBBEDDBBAABDBAAABBBEEEEDDDEDEBBGGGGGGIIHBCBGGGBCDDBBAABBAABBAAAAAAAAAAAAAAAAAAAABBABEEEDBAABCDBAABCCCBBBBEDDDBBBBGGIIIHHBBBGGGBCDBBAAABBAAAAAAAAAAAAAAAAAAAAAAAAABBAABEEDBDDBBABBBDDBBCDDEEEBBDBBCBBBIHHBBBGGBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAABEEEDDDDBAABBDDAABBDDDDDBBBEBBBGHHHGGGGGGGGGBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAABEEBABDDBABBDBAAAABBBBBABBBBBBBGHGGGGGGGGGGBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABEEBABDDBADDAAABBBBBBBBJJBJJJBBBGGGGGGGGGGGBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABBBAABBBAAAAABBFFFFMMMBBBJJJJJBBGGGGGGGGGGBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABFFFFFFFMMMMMBBJJJJJJBGGGGGGGGGBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABFBBMMMMBBBFFMMMFFJJJJJBGGGGGGGGBBBBBBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJBBMMMMMMBBBFMMFFFFJJJJBGHGGGGGBBJJFFFBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJBPMMMMMMMMOMBBFFMMFFFFJJJBGHGGGHGBJJJFFFBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJBBPMMMMMMMMMOMBBBFMMFFFFFJJBHHGHHJBBJJJFFFBJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJBPPMMMMMMMOMOMMBBBFMMFFFFFJBBGHHGJJBBJJFFFFBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJBPPMMMMMMMOMMMOMBIBBFFMFFFFFFBGGHGJJJBJJFFFFFBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABJJBBPPMMMMMMOMMMMOMBJIBBFFMFFFFFFBGGGJJJJBJFFFFFFJBBAAAAAAAAAAAAAAAAAAAAAAAAAAABJJJBPPPMOOOOOMMMMMOMMJIIBBFFMFFFFFFBMMMMMMJBFFFFFFFFBBAAAAAAAAAAAAAAAAAAAAAAAAABJJJBPPPOOOOOOOMMMMMOOMJIIIBBFFMMFFFFFBBFFFFMBFFFFFFFFFFBBAAAAAAAAAAAAAAAAAAAAAABJBJJBPPOOOOOMMOMMMMMOOMJIIIIBBBFMMMFFFBFFFFFFBFFFFFFFMMMMJBAAAAAAAAAAAAAAAAAAAABJBFJBPPOOOOMMMOMMMMMMOOMJIIIIBMBBBFMMFFFBFFFFFBFFFFFMMMFFBBBBAAAAAAAAAAAAAAAAAABJJFJJBPOOOOMMMMOMMMMMMOOMJIIIIBMBKBBBFMMFBFFFFFFFFFMMFFFBBBBBBAAAAAAAAAAAAAAAAABFJJJJBPPOOPMMMMMOOMMMMMOOMJIIIIBMMBKHKBBMMMBFFFBFFMMFFFBBBBOOBBAAAAAAAAAAAAAAAABFFJJJJBPPPMMMMMMMOOMMMMMOOMBBBBBBMMOBKKHKBBMMBFFBFMMFBBBBOOOMOBBJAAAAAAAAAAAAABBFFJJJJJBPPPMMMMMMMOMMMMOMMMMBLLLLBMOOBBKKHHIBBBFBBBFBBHHHBBOMMOMBJAAAAAAAAAAABBFFFJJJJJBPPPMMMMMMMMMOMMMOMMMBLLBBLLBMMMBBKKIIIIBBFLLBBHHHKBBMMMMMBJAAAAAAAAABBFFFFJJJJJBPPPMMMMMMMMMMMOOMMOMMBLBIILBMMMMMBBKKKKKBFLLLLBKIIKBBOMMMMBJAAAAAAAABFFFFFJJJJBPPPPMMMMMMMMMMMMOOMOOOMBLBBBLBMMMMMMBBIIIBLLBBLLLIIIKBBOMMMMBJAAAAAAABFFFFFJJJJBPPPPMMMMMMMMMMMMMOOMOOOBLLLLLBMMMMMMMMMBBBBBBKKKBBBBBBBOOOMMMBJAAAAAABFFFFFJJJJBPPPPMMMMMMMMMMMMMMMOOOOOBBBBBBBMMBBBMMMMMMBHHHKKIKBIBBBBOOOOMMBJAAAAABFFFFFFFJJBPPPPMMMMOOOOOMMMMMMMOOOOOBIIIIBBMBLLLBMMMMBBHHKKIKKBIIKKBBOOOOMBJJAAABFFFFFFFFJBPPPPMMOOOOOOOOOOMMMMMMOOOBJIIIIBOMBLLLBMMBBKHHKKKIKKKKIKKKBBOOOOBJJJAAFFFFBBBBBJBPPPPOOOOOOOMMMOOOMMMMMOOOBJIIIIBBMBLLLBBMMMHHKKKIKKIIKKKKKIBMMMMOJJJJABBBBAAAAABBPPMMMMOOOOOOOOOMMMMMMMOOOBJIIIBBBMMBBBMBMMMKKKKIKKIIIKKKKKIBMMMOBJJJJJ","colorNames":["墨夜","靛影","星蓝","丁香","月白","蜜桃","珊瑚粉","栗棕","浅杏","夕霞","琥珀金","海松","薄荷","深海","浅湾"]},"small":{"format":"island-beads/1","name":"星汐领航员","n":27,"pal":["#241f3b","#474b76","#9a8ecc","#ffdfc6","#ffad9a","#ef635c","#fffcf0","#ffc03a","#45b4b1","#175870"],"map":[-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,8,8,8,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,0,1,1,1,1,8,8,8,0,0,-1,-1,-1,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,0,1,1,1,1,1,1,7,6,6,0,0,0,-1,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,1,1,1,1,1,1,0,1,7,0,6,6,0,1,0,0,-1,-1,-1,-1,-1,-1,-1,-1,0,1,1,2,1,1,0,1,0,7,7,6,7,7,6,0,1,0,7,-1,-1,-1,-1,-1,-1,-1,0,1,1,2,2,1,1,1,0,3,0,1,7,1,1,6,6,0,0,7,-1,-1,-1,-1,-1,-1,0,1,2,1,1,1,0,1,1,0,3,3,0,7,1,1,0,6,6,0,7,-1,-1,-1,-1,-1,0,1,1,0,0,1,2,1,1,0,3,3,3,4,3,0,1,0,0,6,6,0,-1,-1,-1,-1,-1,1,0,0,1,1,0,1,1,0,3,3,3,0,0,0,0,0,6,6,8,8,8,0,-1,-1,-1,1,0,-1,0,1,0,1,0,1,0,3,0,0,0,6,0,0,0,6,8,9,9,9,8,0,-1,-1,0,-1,0,1,1,0,3,3,1,1,0,3,6,0,7,6,3,0,9,8,9,7,9,9,0,-1,-1,-1,0,1,1,0,0,0,0,0,1,0,3,3,6,7,7,4,0,9,8,7,6,7,8,0,-1,-1,0,2,2,0,3,6,0,7,6,3,0,3,3,3,4,4,0,0,9,8,9,7,9,8,0,-1,0,2,1,0,1,0,3,7,7,6,3,3,3,3,3,3,1,0,1,0,9,8,9,9,8,0,0,1,1,0,1,2,0,3,4,3,3,3,3,0,0,0,3,0,1,1,0,0,0,0,0,0,-1,-1,0,-1,0,2,1,1,1,0,3,3,3,0,6,5,5,3,3,0,4,0,1,0,0,-1,1,-1,-1,-1,0,2,1,2,0,1,1,1,1,3,3,5,5,4,3,4,0,1,0,1,0,-1,0,1,-1,-1,0,2,2,2,1,0,0,0,0,0,3,3,3,3,3,4,2,2,1,0,0,0,1,0,-1,-1,-1,-1,0,2,2,0,-1,0,1,1,0,0,0,3,3,3,4,0,1,0,1,0,-1,0,-1,-1,-1,-1,-1,0,2,1,2,-1,-1,2,2,0,0,0,4,4,0,4,3,3,0,1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,1,0,-1,-1,0,0,0,0,0,4,4,3,3,3,3,0,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,2,0,-1,0,6,6,6,0,0,4,4,3,3,3,3,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,-1,0,6,9,6,6,6,6,0,4,3,3,3,3,0,0,6,6,0,-1,-1,-1,-1,-1,-1,-1,-1,0,6,8,9,9,0,1,9,6,6,3,3,4,4,3,6,6,6,9,0,-1,-1,-1,-1,-1,-1,0,9,9,8,9,9,0,1,0,9,6,6,3,3,3,3,6,6,8,8,6,0,-1,-1,-1,-1,-1,9,9,8,9,9,9,0,4,0,9,9,5,5,5,6,6,6,5,5,5,9,9,-1,-1,-1,-1,0,9,8,8,9,9,9,0,7,0,9,9,5,5,5,5,7,7,5,5,5,5,9,9],"colorNames":["夜蓝","苍蓝","淡紫","肤色","胭脂","珊瑚","白雪","金黄","青绿","深青"]}}};for(const item of Object.values(originals11))item.art.map=Array.from(item.art.map,c=>c.charCodeAt(0)-66);

// zones
const mosaics = new Map();
function series11(id){
 if(mosaics.has(id))return mosaics.get(id);
 if(!Object.hasOwn(originals11,id))return null;
 mosaics.set(id,partition11({...originals11[id],id}));
 return mosaics.get(id)
}
function regionRecord11(t){
 if(!records.has(t.id)){
  const g=series11(t.key),stored=read(g.disk+t.segment);
  const bare=sheetFrom8(t,stored,'bare');
  if(Number.isInteger(stored?.lens20)&&stored.lens20>=0&&stored.lens20<9)bare.lens20=stored.lens20;
  if(Number.isInteger(stored?.stamps20)&&stored.stamps20>0&&stored.stamps20<=511)bare.stamps20=stored.stamps20;
  for(const k of ['done20','half20','full20'])if(stored?.[k]===true)bare[k]=true;
  records.set(t.id,{method:'bare',bare,medal:stat8(t,bare).done?(bare.assist?2:3):0,stamp:-1})
 }
 return records.get(t.id)
}
function summary11(g){
 let n=0,finished=0,assist=false;
 const cells=Array(g.art.map.length).fill(-1),done=new Set();
 for(const t of g.tiles){
  const sheet=regionRecord11(t).bare,stat=stat8(t,sheet);
  if(stat.done){finished++;done.add(t.segment)}
  n+=stat.ok;assist=assist||sheet.assist;
  for(const i of sheet.order)cells[t.globalIndex[i]]=t.inks[sheet.cells[i]]??-1
 }
 return {n,finished,assist,done,cells,complete:finished===g.tiles.length}
}
function saveRegion11(t){
 if(t.photo&&!photos14.beforeMove())return;
 const live=s.playing;
 if(!live||live.mosaic!==t.key||live.zone!==t.segment)return;
 const g=series11(t.key),rec=regionRecord11(t);
 s.large??={};s.large[t.key]=t.segment;
 if(rec.medal&&g.letter){
   const stats=summary11(g);
   if(stats.complete)s.cards[g.letter]=Math.max(s.cards[g.letter]||0,stats.assist?2:3)
 }
 if(lens8>=0)rec.bare.lens20=lens8;else delete rec.bare.lens20;
 if(rec.changed20)journal20.milestones(g,t,rec);
 commit(null,{key:g.disk+t.segment,value:rec.bare});
}
function nextRegion11(g,stats,after=-1){
 for(let j=1;j<=g.list.length;j++){
  const k=(after+j)%g.list.length;
  if(g.list[k]&&!stats.done.has(k))return k
 }
 return -1
}
function playRegion11(g,z,origin='route'){
 if(pen8||!g.list[z])return;
 const t=g.list[z];
 s.screen=origin;s.playing={mosaic:g.id,zone:z,origin};
 start8(t,'bare')
}
function openSeries11(id,origin='route'){
 const g=series11(id);if(!g)return;
 const stats=summary11(g),recent=s.large?.[g.id];
 if(stats.complete){return artwork11(g,origin)}
 playRegion11(g,Number.isInteger(recent)&&g.list[recent]&&!stats.done.has(recent)?recent:nextRegion11(g,stats),origin)
}
function resumeRegion11(t){
 const g=series11(t.key);if(!g)return;
 regionPanel11(t)
}
function dotMap11(t,cv){
 if(t.simple){front8(t,now8,cv,-1,-1,true);return}
 const g=series11(t.key),size=cv.width/g.span,c=cv.getContext('2d');
 c.clearRect(0,0,cv.width,cv.height);
 g.list.forEach((p,j)=>{
  const x=(j%g.span)*size,y=Math.floor(j/g.span)*size;
  c.beginPath();c.roundRect(x+7,y+7,size-14,size-14,11);
  c.fillStyle=t.segment===j?'#ffaf42':p&&regionRecord11(p).medal?'#119d91':'#a2cbc9';c.fill()
 });
}
function regionPanel11(t){
 if(!t?.mosaic||target!==t||pen8)return;
 clearTimeout(settle8);
 const g=series11(t.key),a=summary11(g),origin=s.playing?.origin||'route';
 if(g.simple){if(a.complete)artwork11(g,origin);else mosaicReference11(t);return}
 const done=a.done.has(t.segment),next=nextRegion11(g,a,t.segment);
 show(a.complete?'整幅拼好啦！':done?t.name+' 已完成':'分区进度',
  '<div id="mPanel" class="mPanel"></div>');
 const el=q('mPanel'),board=element('div',a.complete?'mParts complete':'mParts');
 board.style.setProperty('--parts',g.span);
 const cv=cv8(g.art.n*16);front8(g.art,a,cv);board.append(cv);
 const gridEl=element('div','mButtons');
 g.list.forEach((p,i)=>{
  const b=button(i===t.segment?'current':'','',()=>playRegion11(g,i,origin));
  const number=element('span','',a.done.has(i)?'✓':String(i+1));
  b.disabled=!p;b.setAttribute('aria-label',p?p.name+(a.done.has(i)?' 已完成':''):'留白');
  if(p)b.append(number);else if(g.photo)b.append(element('span','','空'));gridEl.append(b)
 });
 board.append(gridEl);
 el.append(element('p','mInfo',a.finished+' / '+g.tiles.length+' 区　·　'+a.n.toLocaleString('en-US')+' / '+g.total.toLocaleString('en-US')+' 颗'),board);
 el.append(element('p','mSub',pending20.size?'有进度尚未存好，请重试或先导出进度。':a.complete?'已合成完整作品，点下方查看熨烫效果。':g.photo&&g.tiles.length<9?'留白区域自动跳过，其余分区可自由切换。':'点分区自由切换，进度自动保存在本机。'));
 const bar=element('div','actions');
 const forward=button('cta',a.complete?'查看作品':done?'下一块 · '+g.list[next].name.split(' · ')[1]:'继续拼',()=>{
  if(a.complete)artwork11(g,origin);else if(done)playRegion11(g,next,origin);else closeDialog()
 });
 forward.id='mNext';
 bar.append(button('dialogbtn',g.photo?'我的图纸':'回图鉴',()=>g.photo?photos14.back():home('gallery')),forward);
 el.append(bar);
 if(!a.complete&&a.n>=Math.ceil(g.total/2))el.append(button('textbtn','保存半程纪念图',()=>journal20.memento(g,a)))
}
function artwork11(g,origin){
 const a=summary11(g);if(!a.complete)return;
 show(g.art.name+(g.simple?' · 已完成':' · 已合成'),'<div id="mFinal" class="mPanel"><img id="mImage" alt="整幅拼豆作品"><p class="mInfo"></p><div class="actions" id="mStyles"></div><div class="actions" id="mOut"></div></div>');
 const img=q('mImage'),cv=cv8(g.art.n*24),c=cv.getContext('2d');
 q('mFinal').querySelector('p').textContent=g.art.n+' × '+g.art.n+'　·　'+g.total.toLocaleString('en-US')+' 颗'+(g.letter?'　·　已收录来信':'');
 const link=element('a','cta','保存成品');link.id='mDownload';link.setAttribute('download','');
 function draw(style){
  if(!style)front8(g.art,a,cv);
  else{
   c.clearRect(0,0,cv.width,cv.height);
   a.cells.forEach((v,i)=>{if(v>=0)fused8(c,(i%g.art.n+.5)*24,(Math.floor(i/g.art.n)+.5)*24,24,g.art.pal[v])})
  }
  img.src=cv.toDataURL('image/png');offerPrint(link,img,g.art.name+'-'+g.art.n+'-'+(style?'熨烫':'拼豆')+'.png');
  [...q('mStyles').children].forEach((b,i)=>pair8(b,i===style))
 }
 for(const [i,title] of ['拼豆成品','熨烫效果'].entries())q('mStyles').append(button('dialogbtn',title,()=>draw(i)));
 const out=q('mOut');
 out.append(button('dialogbtn',g.photo?(origin==='wall'?'回作品墙':'我的图纸'):'回图鉴',()=>g.photo?photos14.back(origin==='wall'?2:1):home('gallery')),link);
 const alt=g.simple?g.root:g.root+'-27';
 if(!g.photo&&Object.hasOwn(originals11,alt))out.after(button('alt13',g.simple?'再试 81×81 分区精拼 ›':'打开 27×27 轻松拼 ›',()=>openArt13(alt)));
 if(g.letter&&s.cards[g.letter])out.append(button('textbtn','读来信',()=>{home('post');portrait(g.letter)}));
 q('mFinal').append(button('textbtn','分享这幅作品',()=>journal20.share(cv,g.art.name)),button('textbtn','摆到我的海岛',()=>{if(active8)home('book');islet20.open()}));
 draw(0)
}
function zoomRegion11(){
 if(pen8||win8||!target?.mosaic)return;
 if(lens8>=0){lens8=focus8=-1;refresh8();persist8();return}
 show('放大到 9 × 9','<div id="mZoom" class="mPanel"><p class="mInfo">选择本区中要放大的位置</p></div>');
 const grid=element('div','mParts');grid.style.setProperty('--parts',3);
 const cv=cv8(648);front8(target,now8,cv);grid.append(cv);
 const pad=element('div','mButtons');
 regionNames.forEach((label,i)=>{
  const b=button('','',()=>{lens8=i;focus8=-1;closeDialog();refresh8();persist8()});
  b.append(element('span','',label));pad.append(b)
 });
 grid.append(pad);q('mZoom').append(grid)
}
// Explicit reference view. The workbench and the region selector never use this painting pass.
function mosaicReference11(t,original=false){
 if(pen8)return;
 if(win8){regionPanel11(t);return}
 const g=series11(t.key),magnified=lens8>=0;
 const [xx,yy,w]=view8();
 const closeup=magnified?{n:w,pal:t.pal,map:Array.from({length:w*w},(_,i)=>t.map[(yy+Math.floor(i/w))*t.n+xx+i%w])}:null;
 const views=magnified?[[closeup,'9 × 9']]:[];
 views.push([t,g.simple?'整张 27×27':'本区']);if(!g.simple)views.push([g.art,'整幅']);
 let active=0,filter=false;
 const artwork=()=>{
  const view=body.querySelector('.mRefTabs'),p=q('look8'),note=q('read8');
  if(!p)return;
  const panel=element('div','artPeek13');panel.append(artFace13(g.root));p.after(panel);p.hidden=true;q('limit8').disabled=true;
  [...view.children].forEach((b,i)=>pair8(b,i===views.length));note.textContent='原画对照 · 切回图纸可点豆取色'
 };
 show('参考图纸','<div class="mRefTabs" id="mRefTabs"></div><canvas width="1296" height="1296" id="look8" aria-label="点图中一颗豆取色"></canvas><p id="read8"></p><div class="actions">'+action8('limit8','只看选色')+action8('ok8','继续拼','cta')+'</div>');
 const cv=q('look8'),note=q('read8');
 function paint(){
  body.querySelector('.artPeek13')?.remove();q('look8').hidden=false;q('limit8').disabled=false;
  const src=views[active][0],full=src===g.art;
  [...q('mRefTabs').children].forEach((el,i)=>pair8(el,i===active));
  front8(src,null,cv,-1,filter?(full?t.inks[now8.ink]:now8.ink):-1,src!==closeup);
  if(full){
   const c=cv.getContext('2d'),l=cv.width/g.span;
   c.lineWidth=8;c.strokeStyle='#00a2a1';c.strokeRect(t.segment%g.span*l+4,Math.floor(t.segment/g.span)*l+4,l-8,l-8);
  }
  q('limit8').textContent=filter?'全部颜色':'只看选色';
  note.textContent=filter?'正在查看 '+t.labels[now8.ink]:full?'青框是当前分区':'点图中一颗豆即可取色'
 }
 views.forEach((a,i)=>q('mRefTabs').append(button('',a[1],()=>{active=i;paint()})));
 if(!g.photo)q('mRefTabs').append(button('','原画',()=>{if(!body.querySelector('.artPeek13'))artwork()}));
 cv.onclick=e=>{
  const src=views[active][0],b=cv.getBoundingClientRect(),j=Math.floor((e.clientX-b.left)*src.n/b.width),k=Math.floor((e.clientY-b.top)*src.n/b.height);
  if(j<0||k<0||j>=src.n||k>=src.n)return;
  let ink=src.map[k*src.n+j];
  if(ink<0){note.textContent='这里留白';return}
  if(src===g.art)ink=t.inks.indexOf(ink);
  if(ink<0){note.textContent='本区不需要这种颜色';return}
  color8(ink);paint();note.textContent='已选中 '+t.labels[ink]
 };
 q('limit8').onclick=()=>{filter=!filter;paint()};q('ok8').onclick=closeDialog;original?artwork():paint()
}

// One portrait, two separately authored bead charts. Only the main copy earns the postal reward.
const sheets13=["./portraits-0.webp","./portraits-1.webp"];
const order13=['monkey','luna','peach','jet','cloud','kit','staff','sakura','star'].filter(id=>originals11[id]);
for(const id of Object.keys(originals11))if(!order13.includes(id))order13.push(id);
for(const id of order13){
 const main=originals11[id];
 main.root=id;
 if(main.small)originals11[id+'-27']={root:id,art:main.small,version:main.miniVersion||main.version,short:main.short,simple:true,series:main.series}
}
let shelfFilter13='全部',returnShelf13='route',lastRead13='';
function artFace13(id){
 const g=originals11[id];
 if(g.letter)return poster(g.letter,'plateFace');
 if(!Number.isInteger(g.sprite)){
  const c=cv8(378);c.className='plateFace';front8(g.art,null,c);return c
 }
 const frame=element('div','plateFace'),k=g.sprite,im=element('img','');
 im.alt='';im.draggable=false;im.src=sheets13[Math.floor(k/4)];
 im.style.left=k%2?'-100%':'0';im.style.top=k%4>1?'-100%':'0';frame.append(im);
 frame.setAttribute('role','img');frame.setAttribute('aria-label',g.art.name+'原画');return frame
}
function record13(id){
 const g=series11(id);
 let placed=0,done=0,started=false;
 for(const t of g.tiles){
  const a=regionRecord11(t);
  placed+=a.bare.order.length;done+=Number(!!a.medal);
  if(a.bare.order.length||a.medal)started=true
 }
 return {g,started,placed,done,complete:done===g.tiles.length}
}
function row11(box,page){
 const b=button('mStrip artDoor','',()=>{returnShelf13=page;shelfFilter13='全部';home('gallery')});
 b.id='gallery13';b.setAttribute('aria-label','双尺寸图鉴，西游与原创角色，选择 27 或 81 格');
 const cluster=element('div','artFan');
 for(const id of ['luna','kit','monkey'])cluster.append(artFace13(id));
 const copy=element('div','mCopy');
 copy.append(element('strong','','西游与星海 · '+order13.length+' 幅'),element('span','','27×27 轻松拼　81×81 精拼'));
 b.append(cluster,copy,element('span','mAction','选图 ›'));box.append(b)
}
function openArt13(key,source='gallery'){
 if(!Object.hasOwn(originals11,key))return;
 lastRead13=originals11[key].root;
 if(dialog.open)closeDialog();
 openSeries11(key,source)
}
function selectSize13(id,small=false,mini=false){
 const key=id+(small?'-27':''),{g,placed,started,complete,done}=record13(key);
 const text=complete?'看成品':started?(small?'续拼 '+placed+' 颗':'续拼 '+done+'/'+g.tiles.length+' 区 · '+summary11(g).n+' 颗'):small?'轻松拼':g.tiles.length+' 区精拼';
 const b=button('pick13 '+(small?'mini13':'big13')+(complete?' complete13':''),'',()=>openArt13(key));
 if(!mini)b.id='mosaic-'+key;
 b.dataset.chart=key;
 b.setAttribute('aria-label',g.art.name+' '+g.art.n+'×'+g.art.n+' '+text);
 b.append(element('b','',(complete?'✓ ':'')+g.art.n+'×'+g.art.n),element('small','',text));
 if(started&&!complete){const meter=element('i','');meter.style.width=Math.min(99,Math.max(3,placed/g.total*100))+'%';b.append(meter)}
 return b
}
function artView13(id,tab=0){
 const g=originals11[id];show(g.art.name,'<div class="artModal"><div class="mRefTabs" id="cmpTabs"></div><div class="artCompare"></div><p id="cmpLabel"></p><div class="twoSizes"></div></div>');
 const tabs=q('cmpTabs'),media=body.querySelector('.artCompare'),sizes=body.querySelector('.artModal .twoSizes');
 function view(j){
  const a=j===1?g.small:g.art;
  media.replaceChildren();
  if(j===0)media.append(artFace13(id));
  else{
   const c=cv8(a.n*18);front8(a,null,c);media.append(c)
  }
  const n=a.map.filter(v=>v>=0).length;
  q('cmpLabel').textContent=!j?'同一幅原画，两种尺寸各自保存进度':n.toLocaleString('en-US')+' 颗 · '+a.pal.length+' 色 · '+(j===1?'整张白板':series11(id).tiles.length+' 个分区');
  [...tabs.children].forEach((b,i)=>pair8(b,i===j))
 }
 for(const [i,tag] of ['原画',g.small?'27×27':'',g.art.n+'×'+g.art.n].entries())if(tag)tabs.append(button('',tag,()=>view(i)));
 if(g.small)sizes.append(selectSize13(id,true,true));sizes.append(selectSize13(id,false,true));view(tab)
}
function showShelf13(box){
 const rows=order13.map(id=>{const g=originals11[id],all=[record13(id)];if(g.small)all.push(record13(id+'-27'));return {id,g,all}});
 const h=element('div','shelfTitle');
 const close=button('shelfBack','‹ 返回',()=>{lastRead13='';home(returnShelf13)});close.id='shelfBack';
 const all=rows.flatMap(r=>r.all);
 h.append(close,element('h2','','双尺寸图鉴'),element('b','',all.filter(r=>r.complete).length+' / '+all.length+' 完成'));
 const tabs=element('div','shelfTabs'),grid=element('div','shelfGrid');
 box.append(h,tabs,grid);
 function filter(tag){
  shelfFilter13=tag;grid.replaceChildren();[...tabs.children].forEach(b=>pair8(b,b.textContent===window.IBText(tag)));
  const list=rows.filter(r=>tag==='全部'||tag==='在拼'&&r.all.some(t=>t.started&&!t.complete)||r.g.series===tag);
  if(!list.length){grid.append(element('p','shelfNone','还没有在拼的图。选一幅喜欢的，放下第一颗豆就会出现在这里。'),button('vPrimary','去选图',()=>filter('全部')));return}
  for(const {id,g} of list){
   const tile=element('article','albumTile type-'+id);tile.dataset.item=id;
   const see=button('openArt','',()=>artView13(id));
   see.setAttribute('aria-label','对比原画和图纸 · '+g.art.name);
   see.append(artFace13(id),element('span','artTag',g.series==='西游'?'西游':'原创'),element('span','artEnlarge','⤢'));
   const title=element('h3','',g.art.name);
   const choices=element('div','twoSizes');
   if(g.small)choices.append(selectSize13(id,true));choices.append(selectSize13(id));tile.append(see,title,choices);grid.append(tile)
  }
 }
 for(const tag of ['全部','西游','星海','在拼'])tabs.append(button('shelfChip',tag,()=>{lastRead13='';filter(tag)}));
 filter(shelfFilter13);
 if(lastRead13){
  const part=[...grid.children].find(el=>el.dataset.item===lastRead13);
  if(part)requestAnimationFrame(()=>{if(part.isConnected)part.scrollIntoView({block:'nearest'})})
 }
}

// Row and column clues are derived from the pictured cells. No clues are
// discarded, and a board is accepted only if propagation proves every cell.


// challenge
const challenge12=(()=>{
 const key='sail.1.riddles.v1',limit=48;
 let current=null,blocked=false,unavailable=false,concurrent=false,busy=false,finishDrag=null;
 const trophy='<svg aria-hidden="true" viewBox="0 0 32 32"><path fill="#ffac45" d="M8 7H3v3c0 5 3 7 8 7m13-10h5v3c0 5-3 7-8 7M14 19h4v7h-4z"/><path fill="#ffda67" d="M7 4h18v5c0 7-4 12-9 12S7 16 7 9Z"/><path fill="#ed8052" d="M9 25h14v4H9z"/><path fill="#fcfff5" stroke="none" d="m16 6 1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z"/></svg>';
 const grade=i=>i<4?'入门':i<8?'进阶':i<13?'巧思':'高手';
 const award=n=>n>=100?'星海领航员 '+(1+Math.floor((n-100)/25))+' 阶':n>=50?'潮汐大师':n>=25?'谜画达人':n>=12?'海岛推理家':n>=5?'寻迹水手':n?'解谜新星':'解谜学徒';
 const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
 const count=()=>current.level-1+Number(current.best>0);
 const fresh=IB.rounds.fresh;
 const initial=()=>({v:1,level:1,seed:s.seed,rev:0,recent:[],stars:0,...fresh(riddleGenerate(s.seed,1))});
 const validArt=a=>a&&Number.isInteger(a.n)&&a.n>=5&&a.n<=10&&typeof a.dots==='string'&&a.dots.length===a.n*a.n&&
   [...a.dots].every(x=>x==='.'||Object.hasOwn(riddleInk,x))&&typeof a.name==='string'&&a.name.length<30;
 function valid(d){
  if(!d||d.v!==1||!Number.isSafeInteger(d.rev)||d.rev<0||!Number.isSafeInteger(d.level)||d.level<1||
     !Number.isSafeInteger(d.seed)||!Number.isSafeInteger(d.stars)||d.stars<0||!validArt(d.art)||
     ![0,1,2,3].includes(d.best)||!['1','2'].includes(d.brush)||!Array.isArray(d.past)||d.past.length>90||
     !Array.isArray(d.recent)||d.recent.length>limit||!d.recent.every(a=>validArt(a)&&Number.isSafeInteger(a.level)&&[1,2,3].includes(a.best)))return false;
  const ok=m=>typeof m==='string'&&m.length===d.art.n**2&&/^[012]+$/.test(m);
  return ok(d.marks)&&d.past.every(ok)&&riddleProof(d.art)&&(!d.finished||(d.best&&lSolved(riddleLines(d.art),d.marks)))
 }
 function loadGame(){
  if(current)return current;
  try{const raw=vault9.getItem(key);
   if(raw!==null){const d=JSON.parse(raw);if(valid(d))current=d;else blocked=true}
  }catch{blocked=true}
  if(!current)current=initial();return current
 }
 function warning(){
  if(!q('chSave'))return;
  const note=blocked?'原存档无法读取，已保留。当前仅试玩。':concurrent?'其他页面已更新挑战，请刷新后继续。':unavailable?'无法保存，关闭页面可能丢失进度。':'';
  q('chSave').textContent=note;q('chSave').hidden=!note
 }
 function storeGame(){
  if(blocked||concurrent){warning();return}
  try{
   const raw=vault9.getItem(key),rev=raw===null?0:JSON.parse(raw).rev;
   if(current.rev!==rev){concurrent=true;warning();return}
   const next=current.rev+1;
   vault9.setItem(key,JSON.stringify({...current,rev:next}));current.rev=next;unavailable=false
  }catch{unavailable=true;if(pending20.has(key))current.rev=read(key).rev}
  warning()
 }
 document.addEventListener('ib20retry',()=>{if(unavailable&&!pending20.has(key)){unavailable=false;warning()}});
 function painted(a,size=460){
  const cv=cv8(size),c=cv.getContext('2d'),step=size/(a.n+.6);cv.className='chArt';
  const bg=c.createLinearGradient(0,0,size,size);bg.addColorStop(0,'#e2f9f2');bg.addColorStop(1,'#c7edf1');c.fillStyle=bg;c.fillRect(0,0,size,size);
  for(let i=0;i<a.dots.length;i++){
   const x=step*(.8+i%a.n),y=step*(.8+Math.floor(i/a.n)),v=a.dots[i];
   if(v==='.')circle(c,x,y,step*.063,'#85c5cc99');else bead(c,x,y,1.04*step,riddleInk[v])
  }
  cv.setAttribute('aria-label',a.name+' · 拼豆成品');cv.setAttribute('role','img');return cv
 }
 function advance(){
  if(!current?.best||busy||concurrent)return;
  busy=true;
  try{
   const g=current,next=g.level+1;
   const recent=g.recent.concat({...g.art,level:g.level,best:g.best}).slice(-limit);
   const a=riddleGenerate(g.seed,next,recent);
   current={...g,level:next,recent,...fresh(a)};
   storeGame();screen()
  }finally{busy=false}
 }
 function restart(){
  const g=current;
  current={...g,...fresh(g.art),best:g.best};storeGame();screen()
 }
 function quitDrag(){if(finishDrag)finishDrag();finishDrag=null}
 function rules(daily=false){
  const row=a=>'<span class="chDemo">'+[...a].map(v=>v==='0'?'<i></i>':'<img alt="'+(v==='1'?'橙豆':'排除')+'" src="'+lImage(+v)+'">').join('')+'</span>';
  show(daily===true?'今日同题 · 谜画挑战':'无限挑战 · 海岛谜画','<section class="chHelp"><p>左边读行，上面读列。数字表示每段相连的橙豆有几颗。先找能直接确定的格子，再交叉推理。</p>'+
   '<div><b>5</b>'+row('11111')+'</div><p>一行有 5 格，线索为 5 时整行放满。</p><div><b>2　1</b>'+row('11210')+'</div>'+
   '<p>先连放 2 颗，再放 1 颗，两段至少隔一格。0 表示整行或整列留空。</p>'+
   '<p>横滑或竖滑可连续落豆。同色再点一次就能擦掉。蓝豆只标记排除格，可以不放。青色线索表示当前相符，红色表示有冲突。</p>'+
   '<p>通关得 1 星，没用提示再得 1 星，没有出现红色冲突再得 1 星。重玩只计最佳成绩。每关都能靠行列线索解出。</p>'+
   '<p>'+(daily===true?'北京时间零点更新三幅谜画。当天解开其中一幅就能获得纪念品。每题独立存档，不推进无限挑战。':'独立保存本机进度。挑战册保留最近 48 幅，累计关数和星数持续保留。100 关后每 25 关提升一阶。')+'</p></section><div class="actions"><button id="chBack" class="cta">知道了</button></div>');
  q('chBack').onclick=closeDialog
 }
 function journal(){
  const g=loadGame(),n=count(),gallery=g.best?[{...g.art,best:g.best,level:g.level},...g.recent.slice().reverse()]:g.recent.slice().reverse();
  show('挑战册','<section class="chJournal"><div class="chRecord">'+trophy+'<b></b><span></span></div><p class="chMilestone"></p><div class="chGrid"></div><div class="actions"><button id="chClassic" class="dialogbtn">经典 12 题</button><button id="chResume" class="cta">继续挑战</button></div></section>');
  const el=body.querySelector('.chJournal');
  el.querySelector('b').textContent=award(n);
  el.querySelector('.chRecord span').textContent=n+' 关　★ '+g.stars;
  const milestone=[1,5,12,25,50,100].find(j=>j>n)??(Math.floor(n/25)+1)*25;
  el.querySelector('p').textContent=!n?'解开谜画，收集彩色拼豆图章。':'再解开 '+(milestone-n)+' 关获得「'+award(milestone)+'」';
  const grid=el.querySelector('.chGrid');
  for(const a of gallery.slice(0,48)){
   const b=button('chStamp','',()=>{
    show(a.name,'<div class="chDetail"></div><div class="actions"><button class="dialogbtn" id="chAlbum">挑战册</button><button class="cta" id="chBack">返回游戏</button></div>');
    body.querySelector('.chDetail').append(painted(a),element('p','','第 '+a.level+' 关　'+stars(a.best)));
    q('chAlbum').onclick=journal;q('chBack').onclick=closeDialog
   });
   b.append(painted(a,220),element('b','',a.name),element('small','','第 '+a.level+' 关 · '+a.best+'★'));
   grid.append(b)
  }
  q('chClassic').onclick=()=>{home('route');lMenu()};
  q('chResume').onclick=()=>{closeDialog();if(s.screen!=='challenge')home('challenge')}
 }
 function banner(box){
  const g=loadGame();
  const link=button('chLink','',journal);
  link.innerHTML=trophy+'<b>挑战册</b><span>已解开 '+count()+' 关　★ '+g.stars+'　›</span>';box.append(link)
 }
 function win(){
  const g=current;if(g.finished)return;
  const rating=3-Number(g.help)-Number(g.miss);
  g.stars+=Math.max(0,rating-g.best);g.best=Math.max(rating,g.best);
  g.finished=true;g.past=[];storeGame();if(!blocked&&!concurrent)journal20.gain('riddle',g.art.name,g.level,g.art);
  [0,2,3,4].forEach((v,j)=>ring(v,.1*j,true));screen()
 }
 function header(box){
  const g=current;
  const head=element('div','chHead');
  head.innerHTML='<div class="chBadge">'+trophy+'</div><div><h2>无限挑战 <span>第 '+fmt(g.level)+' 关</span></h2><div class="chLevel" aria-label="'+grade(g.level)+'，'+g.art.n+' 乘 '+g.art.n+'，累计 '+g.stars+' 星">'+grade(g.level)+' · '+g.art.n+'×'+g.art.n+' · ★ '+g.stars+'</div></div>';
  const log=button('chLog','挑战册 ›',journal);log.id='chJournal';head.append(log);box.append(head);
  const status=element('p','');status.id='chSave';status.setAttribute('role','alert');box.append(status);warning()
 }
 function won(box){
  const g=current,now=3-Number(g.help)-Number(g.miss);
  const card=element('div','chWon');card.id='chWin';
  const pic=painted(g.art,720),info=element('div','chWinText');
  const score=element('div','chStars',stars(now));score.setAttribute('aria-label','本次 '+now+' 星');
  info.append(score,element('h2','',g.art.name),element('p','chExplain',(g.help?'使用了提示':'独立解出')+' · '+(g.miss?'出现过冲突':'全程无冲突')+' · 最佳 '+g.best+' 星'));
  const label=award(count());info.append(element('p','chRank',label+'　·　已解开 '+count()+' 幅谜画'));
  const next=button('vPrimary','下一关　→',advance);next.id='chNext';
  const retry=button('chRetry','再拼一次',restart);retry.id='chReplay';
  info.append(next,retry);card.append(pic,info);box.append(card)
 }
 function play(box,session=null){
  const g=session?session.game:current,a=g.art,n=a.n,lines=riddleLines(a),size=Math.max(...lines.map(l=>l.nums.length)),side=[1.1,1.12,1.49,2.13,2.9][size]||3.5;
  const goal=a.dots.replaceAll('.','').length;
  const u=element('section','logic chGame');u.id='chGame';
  u.innerHTML='<div class="puzzle" id="chBoard" aria-label="谜画棋盘"><div class="corner">橙豆</div></div>'+
   '<section class="chControls"><div class="chStats"><span id="chCount"></span><button id="chRule">玩法 ？</button></div><div class="chProgress"><i></i></div>'+
   '<div id="chSay" role="status"></div><div class="mBtns"><button data-chink="1"><img alt="" src="'+lImage(1)+'">放橙豆</button><button data-chink="2"><img alt="" src="'+lImage(2)+'">标排除</button></div>'+
   '<div class="mActions"><button id="chUndo">'+icon('back')+'撤销</button><button id="chReset">重开</button><button id="chHint">'+icon('bulb')+'提示</button></div></section>';
  box.append(u);
  const mat=q('chBoard'),say=q('chSay'),imgs=['',lImage(1),lImage(2)],holes=[];
  const layout=side+'fr repeat('+n+',minmax(0,1fr))';
  mat.style.setProperty('--extent',n+side);mat.style.gridTemplateColumns=mat.style.gridTemplateRows=layout;
  const label=l=>{
   const tag=element('div','clue'+(l.id>=n?' col':''));
   for(const v of l.nums)tag.append(element('span','',v));
   tag.setAttribute('aria-label',l.name+' 线索 '+l.nums.join('，'));mat.append(tag);l.el=tag
  };
  lines.slice(n).forEach(label);
  let stroke=null;
  for(let i=0;i<n*n;i++){
   if(i%n===0)label(lines[i/n]);
   const cell=button('hole','',e=>{if(!e.detail&&!e.pointerType&&!stroke){begin(i);finish()}});
   cell.dataset.index=i;holes.push(cell);mat.append(cell)
  }
  function message(txt,cl=''){say.textContent=txt;say.className=cl}
  function refresh(){
   let bad=null,met=0;
   holes.forEach((cell,i)=>{
    cell.classList.remove('glint');
    const v=g.marks[i];if(cell.dataset.v===v)return;
    cell.dataset.v=v;cell.innerHTML=v==='0'?'':'<img alt="" src="'+imgs[v]+'">';
    cell.setAttribute('aria-label','第 '+(Math.floor(i/n)+1)+' 行 '+(i%n+1)+' 列 '+['空格','橙豆','排除'][v])
   });
   for(const l of lines){
    const ok=lMatch(l,g.marks),fit=ok.includes(l.cells.map(i=>g.marks[i]==='1'?'1':'2').join(''));
    if(!ok.length)bad??=l;
    if(fit)met++;
    l.el.classList.toggle('met',fit);l.el.classList.toggle('bad',!ok.length);l.el.classList.remove('lamp')
   }
   const placed=g.marks.split('1').length-1;
   q('chCount').textContent='橙豆 '+placed+' / '+goal+'　·　线索 '+met+' / '+(2*n);
   u.querySelector('.chProgress i').style.width=(100*met/(2*n))+'%';
   q('chUndo').disabled=!g.past.length;q('chReset').disabled=!g.help&&!g.miss&&!g.past.length&&!/[12]/.test(g.marks);
   for(const b of u.querySelectorAll('[data-chink]'))pair8(b,b.dataset.chink===g.brush);
   if(bad)message(bad.name+' 与线索冲突，可擦除或撤销。','warn');
   else if(g.brush==='2')message('蓝豆只用来标出留空格，不必全部标完。');
   else if(g.level===1&&!placed)message('左边看行，上面看列。数字表示连续橙豆的颗数。');
   else if(g.level<=3)message('多段橙豆之间至少留一格，可滑动连续放豆。');
   else message('青色线索已满足。再完成 '+(2*n-met)+' 条即可揭晓谜画。');
   return bad
  }
  function place(i){
   if(!stroke||stroke.touched.has(i)||i<0||i>=n*n)return;
   stroke.touched.add(i);
   if(stroke.v==='0'&&g.marks[i]!==g.brush||g.marks[i]===stroke.v)return;
   g.marks=g.marks.slice(0,i)+stroke.v+g.marks.slice(i+1)
  }
  function begin(i,id=-1){
   if(g.finished||(session?session.locked():concurrent)||!u.isConnected)return;
   stroke={id,start:i,last:i,axis:null,touched:new Set(),before:g.marks,v:g.marks[i]===g.brush?'0':g.brush};
   place(i);refresh()
  }
  function finish(){
   if(!stroke)return;
   const old=stroke.before;stroke=null;
   if(old===g.marks)return;
   if(session)session.moved();
   g.past.push(old);if(g.past.length>(session?24:90))g.past.shift();
   if(refresh())g.miss=true;
   if(lSolved(lines,g.marks)){if(session)session.win(g);else win();return}
   (session?session.write(g):storeGame());ring(g.brush==='1'?0:2)
  }
  finishDrag=finish;
  mat.onpointerdown=e=>{
   const b=e.target.closest('.hole');if(!b||stroke||!e.isPrimary||e.button!==0)return;
   e.preventDefault();mat.setPointerCapture(e.pointerId);begin(+b.dataset.index,e.pointerId)
  };
  function dragTo(e){
   if(!stroke||e.pointerId!==stroke.id)return;
   const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.hole');
   if(!b||!mat.contains(b))return;
   const i=+b.dataset.index,from=stroke.start,x=i%n,y=Math.floor(i/n),u=from%n,v=Math.floor(from/n);
   if(!stroke.axis){if(i===from)return;stroke.axis=Math.abs(x-u)>=Math.abs(y-v)?'row':'col'}
   const row=stroke.axis==='row',to=row?v*n+x:y*n+u;
   if(to===stroke.last)return;
   const inc=(row?1:n)*Math.sign(to-stroke.last);
   for(let j=stroke.last+inc;j!==to+inc;j+=inc)place(j);
   stroke.last=to;refresh()
  }
  mat.onpointermove=dragTo;mat.onpointerup=e=>{if(stroke?.id===e.pointerId){dragTo(e);finish()}};
  mat.onpointercancel=mat.onlostpointercapture=e=>{if(stroke?.id===e.pointerId)finish()};
  mat.oncontextmenu=e=>e.preventDefault();
  for(const b of u.querySelectorAll('[data-chink]'))b.onclick=()=>{
   if(stroke||(session?session.locked():concurrent))return;
   g.brush=b.dataset.chink;
   // Keep the logical step visible when switching to the exclusion marker.
   if(say.classList.contains('tip')){
    for(const tool of u.querySelectorAll('[data-chink]'))pair8(tool,tool.dataset.chink===g.brush)
   }else refresh();
   (session?session.write(g):storeGame())
  };
  q('chRule').onclick=()=>rules(!!session);
  q('chUndo').onclick=()=>{if(!stroke&&g.past.length){g.marks=g.past.pop();refresh();(session?session.write(g):storeGame());ring(0)}};
  q('chReset').onclick=()=>{
   if(stroke)return;
   show('重新挑战本关？','<p>只清空这一关的落豆和提示记录，保留最佳星数。</p><div class="actions"><button class="dialogbtn" id="chNo">继续拼</button><button class="cta" id="chYes">重开本关</button></div>');
   q('chNo').onclick=closeDialog;q('chYes').onclick=()=>{closeDialog();if(session)session.restart();else restart()}
  };
  q('chHint').onclick=()=>{
   if(stroke)return;
   refresh();const {fail,move}=lAnalysis(lines,g.marks);
   if(fail){message('按当前摆法推理，'+fail.name+' 会冲突。试试撤销最近几步。','warn');return}
   if(!move){message('请先检查行列是否有冲突。');return}
   const {line,i,k,v,count}=move;
   g.help=true;q('chReset').disabled=false;(session?session.write(g):storeGame());
   line.el.classList.add('lamp');holes[i].classList.add('glint');
   message(line.name+'只有 '+count+' 种摆法，'+(line.id<n?'从左':'从上')+'第 '+(k+1)+' 格'+(v==='1'?'一定有橙豆。':'要留空，可标排除。'),'tip')
  };
  refresh()
 }
 function screen(){
  finishDrag=null;
  const box=q('vContent');if(!box||s.screen!=='challenge')return;
  const g=loadGame();if(!g.rev&&!blocked)storeGame();box.replaceChildren();dom.scrollTop=0;
  header(box);if(g.finished)won(box);else play(box)
 }
 window.addEventListener('pagehide',()=>{if(finishDrag)finishDrag()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&finishDrag)finishDrag()});
 return {screen,rules,banner,quitDrag,trophy,play,painted,fresh,grade}
})();



// patches
// The original bead chart determines which holes are open and which colours go in them.
// Partition connected real crops, then enumerate colour-legal placements for the hint engine.
function cropCells13(a,n,x,y){
 return Array.from({length:n*n},(_,i)=>a.map[(y+Math.floor(i/n))*a.n+x+i%n])
}
function adjacent13(i,n){
 const out=[];
 if(i%n)out.push(i-1);if((i+1)%n)out.push(i+1);
 if(i>=n)out.push(i-n);if(i+n<n*n)out.push(i+n);return out
}
function connected13(ids,n){
 if(!ids.length)return false;
 const rest=new Set(ids),q=[ids[0]];rest.delete(ids[0]);
 while(q.length)for(const j of adjacent13(q.pop(),n))if(rest.delete(j))q.push(j);
 return !rest.size
}
function shuffle13(list,r){
 for(let i=list.length-1;i>0;i--){const j=r(i+1);[list[j],list[i]]=[list[i],list[j]]}return list
}
function carve13(cells,n,r){
 let nodes=0;
 const split=(pool,count)=>{
  if(++nodes>220)return null;
  if(count===1)return pool.length>=2&&pool.length<=7?[pool]:null;
  const len=pool.length;
  const target=Math.max(2,Math.min(7,Math.round(len/count)+r(3)-1));
  const bag=new Set(pool);
  const starts=shuffle13(pool.slice(),r).sort((a,b)=>degree(a)-degree(b));
  function degree(k){return adjacent13(k,n).filter(i=>bag.has(i)).length}
  for(let j=0;j<Math.min(12,starts.length*2);j++){
   const size=Math.max(2,len-7*(count-1),Math.min(7,len-2*(count-1),j<4?target:Math.round(len/count)+r(3)-1));
   const part=[starts[j%starts.length]];
   while(part.length<size){
    const options=[...new Set(part.flatMap(i=>adjacent13(i,n)))].filter(i=>bag.has(i)&&!part.includes(i));
    if(!options.length)break;
    part.push(options[r(options.length)])
   }
   if(part.length!==size)continue;
   const remain=pool.filter(k=>!part.includes(k));
   if(!connected13(remain,n))continue;
   const sub=split(remain,count-1);if(sub)return [part,...sub];
   if(nodes>220)return null
  }
  return null
 };
 const pool=cells.map((v,i)=>v>=0?i:-1).filter(k=>k>=0);
 const count=Math.min(9, Math.max(3,Math.ceil(pool.length/(n===4?4:n===5?4.4:n===6?5:5.7))));
 return split(pool,count)
}
function key13(p){return [p.id,p.n,p.x,p.y].join('/')}
function shapeKey13(p){return p.parts.map(a=>a.join('.')).sort().join('/')}
function solvePatch13(t,loc){
 const used=new Set(),ans=loc.slice();
 for(const [j,k] of loc.entries()){
  if(k<0)continue;
  if(!t.options[j].includes(k))return null;
  for(const d of t.form[j]){const v=k+d.dx+d.dy*t.n;if(used.has(v))return null;used.add(v)}
 }
 function search(){
  let which=-1,best=null;
  for(let j=0;j<ans.length;j++){
   if(ans[j]!==-1)continue;
   const free=t.options[j].filter(k=>t.form[j].every(d=>!used.has(k+d.dx+d.dy*t.n)));
   if(!free.length)return false;
   if(!best||free.length<best.length){which=j;best=free}
  }
  if(which===-1)return true;
  for(const k of best){
   ans[which]=k;const covers=t.form[which].map(d=>k+d.dx+d.dy*t.n);
   for(const v of covers)used.add(v);
   if(search())return true;
   for(const v of covers)used.delete(v);ans[which]=-1
  }
  return false
 }
 return search()?ans:null
}
function buildPatch13(p,cat){
 const {n,id,x,y,parts}=p,a=cat[id]?.small;
 if(!a||!Number.isInteger(n)||n<4||n>7||![x,y].every(v=>Number.isInteger(v)&&v>=0&&v<=a.n-n))throw Error('Invalid crop');
 const cells=cropCells13(a,n,x,y),holes=new Set(cells.map((v,i)=>v>=0?i:-1).filter(i=>i>=0));
 if(!Array.isArray(parts)||parts.length<3||parts.length>9||!parts.every(f=>Array.isArray(f)&&f.length>=2&&f.length<=7&&f.every(i=>holes.has(i))&&connected13(f,n))||
    parts.flat().length!==holes.size||new Set(parts.flat()).size!==holes.size)throw Error('Invalid partition');
 const t={...p,cells,holes,a,form:parts.map(f=>rectFor({n},f))};
 t.options=t.form.map((f,j)=>{
  const spots=[parts[j][0]];
  for(const k of holes)if(k!==spots[0]&&validAt(t,[],j,k)&&f.every(d=>cells[d.k]===cells[k+d.dx+d.dy*n]))spots.push(k);
  return spots
 });
 return t
}
function generatePatch13(seed,level,history,cat){
 const r=riddleRng(seed,level+63211);
 const n=level<=3?4:level<=7?5:level<=12?6:[6,7,5,7,6,7][(level-13)%6];
 const ids=shuffle13(Object.keys(cat).filter(k=>cat[k].small&&!history.slice(-4).some(p=>p.id===k)),r);
 if(level===1&&ids.includes('monkey'))ids.unshift(...ids.splice(ids.indexOf('monkey'),1));
 const old=new Set(history.map(p=>p.key)),shapes=new Set(history.map(p=>p.shape));
 for(const id of ids){
  const a=cat[id].small,span=a.n-n+1;
  const ord=shuffle13(Array.from({length:span**2},(_,i)=>i),r);
  let tries=0;
  for(const ix of ord){
   const x=ix%span,y=Math.floor(ix/span),p={x,y,n,id};
   if(old.has(key13(p)))continue;
   const cells=cropCells13(a,n,x,y),pool=cells.map((v,i)=>v>=0?i:-1).filter(k=>k>=0);
   if(pool.length<n*n*(level<=2?.999:.77)||new Set(pool.map(i=>cells[i])).size<(level<=2?3:2)||!connected13(pool,n))continue;
   if(pool.length<cells.length&&(!pool.some(k=>k<n)||!pool.some(k=>k%n===0)||!pool.some(k=>k>=n*n-n)||!pool.some(k=>k%n===n-1)))continue;
   const parts=carve13(cells,n,r);if(!parts)continue;
   p.parts=shuffle13(parts.map(f=>f.sort((a,b)=>a-b)),r);
   if(shapes.has(shapeKey13(p)))continue;
   const t=buildPatch13(p,cat);
   if(t.form.filter(f=>new Set(f.map(d=>cells[d.k])).size>=2).length<Math.floor(parts.length*.55)&&++tries<12)continue;
   if(solvePatch13(t,t.parts.map(()=>-1)))return p
  }
 }
 throw Error('No valid crops in this catalogue')
}

// Classic piece controls with a separate, bounded, resumable infinite run.
const patches13=(()=>{
 const key='sail.1.patches.v1',glyph='<svg aria-hidden="true" viewBox="0 0 30 30"><path d="M4 4h8a3.5 3.5 0 1 0 7 0h7v8a3.5 3.5 0 1 1 0 7v7h-8a3.5 3.5 0 1 0-7 0H4v-8a3.5 3.5 0 1 0 0-7Z" fill="#bd97e3" stroke="#593d74" stroke-width="1.7" stroke-linejoin="round"/><circle fill="#ffe392" cx="15" cy="15" r="3.5" stroke="#593d74" stroke-width="1.4"/></svg>';
 const inks=['#167970','#a15286','#474f94','#b25626','#2583ad','#925f2f','#6760a0','#398c4a','#ae3d52'];
 let game=null,t=null,fault='',selected=-1,drag=null,tip=null,cv=null,frame=null,tray=null;
 const blank=p=>({p,loc:p.parts.map(()=>-1),past:[],help:false,moves:0,best:0,finished:false});
 const fresh=()=>({seed:s.seed,rev:0,level:1,stars:0,recent:[],...blank(generatePatch13(s.seed,1,[],originals11))});
 const count=()=>game.level-1+Number(game.best>0);
 function valid(loc){
  return Array.isArray(loc)&&loc.length===t.parts.length&&loc.every((a,j)=>a===-1||validAt(t,loc,j,a))
 }
 function load(){
  if(game)return;
  try{
   const raw=vault9.getItem(key);
   if(raw!==null){
    const g=JSON.parse(raw);
    t=buildPatch13(g.p,originals11);
    if(!valid(g.loc)||!Array.isArray(g.past)||g.past.length>60||!g.past.every(valid)||
     ![g.stars,g.level,g.seed,g.moves,g.rev].every(n=>Number.isSafeInteger(n)&&n>=0)||!g.level||
     typeof g.help!=='boolean'||typeof g.finished!=='boolean'||g.finished&&![1,2,3].includes(g.rating)||
     !Array.isArray(g.recent)||g.recent.length>48||!g.recent.every(p=>p&&typeof p.key==='string'&&typeof p.id==='string'&&typeof p.shape==='string')||
     ![0,1,2,3].includes(g.best)||g.finished&&(!g.best||g.loc.includes(-1)||!solvePatch13(t,g.loc)))throw Error('Invalid patch history');
    game=g;return
   }
  }catch{fault='旧拼块记录无法读取，已保留。当前仅试玩。'}
  game=fresh();t=buildPatch13(game.p,originals11);save()
 }
 function status(){
  const el=q('pcSave');if(el){el.textContent=fault;el.hidden=!fault}
 }
 function save(){
  if(fault&&!pending20.has(key)){status();return}
  try{
   const raw=vault9.getItem(key),rev=raw===null?0:JSON.parse(raw).rev;
   if(rev!==game.rev)fault='其他页面更新了拼块，请刷新后继续。';
   else{const g={...game,rev:game.rev+1};vault9.setItem(key,JSON.stringify(g));game.rev=g.rev;fault=''}
  }catch{fault='当前浏览器未能存档，请勿关闭页面。';if(pending20.has(key))game.rev=read(key).rev}
  status()
 }
 document.addEventListener('ib20retry',()=>{if(game&&!pending20.has(key)&&fault.startsWith('当前浏览器')){fault='';status()}});
 function cancel(){
  if(drag?.ghost)drag.ghost.remove();
  drag=null;tip=null;selected=-1
 }
 function rules(){
  show('经典拼块 · 无限','<section class="explain"><p>每关从一张拼豆图里截取一小块。按「看图」对照要拼的局部，图案与颜色都要吻合。</p><p>先选下方的拼块，再点空槽，让白点落在点中的位置。也可以从下方把拼块拖上去。方向固定，不用旋转。</p><p>点已放的块就能取回。用「提示」查看下一步，或找出需要拿回的块。查看参考图不扣星。</p><p>拼对得 1 星，不用提示再得 1 星，不返工再得 1 星。同一关只计最好成绩。拼块、谜画挑战和图鉴的进度独立保存。</p></section><div class="actions"><button id="pcOk" class="cta">开始拼</button></div>');
  q('pcOk').onclick=closeDialog
 }
 function reference(){
  if(drag)return;
  show(t.a.name+' · 拼块图纸','<section class="reference13"><div class="mRefTabs"><button id="pcNear">本关局部</button><button id="pcWhole">整幅图</button></div><div id="pcProof"></div><p></p></section><div class="actions"><button id="pcOk" class="cta">继续拼</button></div>');
  function draw(full){
   const picture=full?t.a:{n:t.n,map:t.cells,pal:t.a.pal},a=cv8(810);front8(picture,null,a);
   if(full){
    const u=810/t.a.n,c=a.getContext('2d');c.fillStyle='#17213f75';c.beginPath();c.rect(0,0,810,810);c.rect(t.x*u,t.y*u,t.n*u,t.n*u);c.fill('evenodd');
    c.strokeStyle='white';c.lineWidth=11;c.strokeRect(t.x*u,t.y*u,t.n*u,t.n*u);c.strokeStyle='#ef6926';c.lineWidth=6;c.strokeRect(t.x*u,t.y*u,t.n*u,t.n*u)
   }
   q('pcProof').replaceChildren(a);body.querySelector('.reference13 p').textContent=full?'橙框标出了这一关的位置':'对照豆子的颜色和位置，拼好这块图。';
   pair8(q('pcNear'),!full);pair8(q('pcWhole'),full)
  }
  q('pcNear').onclick=()=>draw(false);q('pcWhole').onclick=()=>draw(true);q('pcOk').onclick=closeDialog;draw(false)
 }
 function tell(text,style=''){
  const el=q('pcText');if(!el)return;
  el.className=style;el.textContent=text
 }
 const u=()=>840/t.n;
 const at=k=>[30+(k%t.n+.5)*u(),30+(Math.floor(k/t.n)+.5)*u()];
 const on=(k,j,a)=>t.form[j].some(d=>a+d.dx+d.dy*t.n===k);
 const owner=k=>game.loc.findIndex((a,j)=>a!==-1&&on(k,j,a));
 function paint(ctx,j,x,y,d,kind,mark=false){
  const f=t.form[j],edge=kind==='bad'?'#e03943':kind==='hint'?'#15857a':inks[j%inks.length];
  ctx.save();ctx.lineCap='round';
  for(const a of f)for(const b of f){
   if((a.dx===b.dx&&b.dy===a.dy+1)||(a.dy===b.dy&&b.dx===a.dx+1)){
    ctx.strokeStyle=edge;ctx.lineWidth=d*.70;ctx.beginPath();ctx.moveTo(x+a.dx*d,y+a.dy*d);ctx.lineTo(x+b.dx*d,y+b.dy*d);ctx.stroke()
   }
  }
  for(const a of f){
   const xx=x+a.dx*d,yy=y+a.dy*d;
   paintDot(ctx,xx,yy,d*.49,edge);
   if(kind==='hint')paintDot(ctx,xx,yy,d*.42,'#89ead1');
   else bead(ctx,xx,yy,d*.984,t.a.pal[t.cells[a.k]])
  }
  if(mark)stamp(ctx,x,y,d);ctx.restore()
 }
 function drawBoard(){
  if(!cv||!cv.isConnected)return;
  const c=cv.getContext('2d'),d=u();c.clearRect(0,0,900,900);
  for(let k=0;k<t.cells.length;k++){
   const [x,y]=at(k);
   if(t.cells[k]<0){peg(c,x,y,d*.65);continue}
   const g=c.createLinearGradient(x,y-d*.48,x,y+d*.48);
   g.addColorStop(0,'#b08358');g.addColorStop(.28,'#e1bd82');g.addColorStop(1,'#fff4d8');
   paintDot(c,x,y+d*.016,.457*d,'#fff6da');paintDot(c,x,y,.46*d,g);
   paintDot(c,x,y+.019*d,.395*d,'#fff2d8');
   paintDot(c,x,y+.05*d,.111*d,'#bc9363');paintDot(c,x,y,.114*d,'#fffefa','#e1bf89',d*.015)
  }
  game.loc.forEach((k,j)=>{if(k>=0&&(!drag?.active||drag.j!==j))paint(c,j,...at(k),d,tip?.remove===j?'bad':'placed')});
  if(tip?.remove>=0){
   const j=tip.remove;c.lineWidth=d*.052;c.strokeStyle='#e64138';
   for(const a of t.form[j]){const [x,y]=at(game.loc[j]+a.dx+a.dy*t.n);c.beginPath();c.arc(x,y,.43*d,0,Math.PI*2);c.stroke()}
  }
  if(tip?.place>=0)paint(c,tip.j,...at(tip.place),d,'hint',true);
  if(drag?.active&&drag.anchor>=0){
   c.save();c.globalAlpha=.74;paint(c,drag.j,...at(drag.anchor),d,'placed',true);c.restore()
  }
 }
 function shapeCanvas(j,scale=false){
  const f=t.form[j],left=Math.min(...f.map(a=>a.dx)),w=Math.max(...f.map(a=>a.dx))-left+1,h=Math.max(...f.map(a=>a.dy))+1;
  const a=cv8(260);a.height=214;
  let d=Math.min(237/w,198/h,98);
  if(scale){d=96;a.width=w*d+12;a.height=h*d+12}
  const x=(a.width-w*d)/2+(.5-left)*d,y=(a.height-h*d)/2+d*.5;
  paint(a.getContext('2d'),j,x,y,d,'rack',true);
  return {a,x,y,d}
 }
 function update(message='',style=''){
  if(!frame?.isConnected)return;
  const placed=game.loc.filter(k=>k>=0).length;
  q('pcCount').textContent=placed+' / '+t.parts.length+' 块';
  q('pcMeter').style.width=100*placed/t.parts.length+'%';
  q('pcUndo').disabled=!game.past.length;q('pcReset').disabled=!game.moves&&!game.help;
  [...tray.children].forEach((b,j)=>{
   pair8(b,j===selected);
   b.disabled=game.loc[j]!==-1;b.classList.toggle('onBoard',b.disabled)
  });
  [...frame.querySelectorAll('.pcCell')].forEach(b=>{
   const k=+b.dataset.slot,j=owner(k);
   b.setAttribute('aria-label','第 '+(Math.floor(k/t.n)+1)+' 行，第 '+(k%t.n+1)+' 列，'+(j<0?'空槽':'取回拼块 '+(j+1)))
  });
  drawBoard();
  if(message)tell(message,style);
  else if(!game.loc.includes(-1))tell('形状拼满了，颜色还没有对上。点「看图」核对。','warn');
  else if(selected>=0)tell('点一个空槽，把拼块上的白点对准它。');
  else if(game.loc.some((k,j)=>k===-1&&![...t.holes].some(v=>validAt(t,game.loc,j,v))))tell('有一块放不下了，点已放的块取回。','warn');
  else tell(placed?'点已放的拼块可取回。按「看图」对照颜色。':'选块点空槽或拖入，点「看图」对照颜色。')
 }
 function change(j,k){
  if(game.finished||game.loc[j]===k)return;
  if(k!==-1&&!validAt(t,game.loc,j,k)){update('这块放不下，换个空槽试试。','warn');return}
  game.past.push(game.loc.slice());if(game.past.length>60)game.past.shift();
  game.moves++;game.loc[j]=k;tip=null;selected=-1;
  if(k>=0){trial30.update("act");research20.event("move","patch")}
  if(!game.loc.includes(-1)&&solvePatch13(t,game.loc)){
   game.finished=true;game.rating=1+Number(!game.help)+Number(game.moves===t.parts.length);
   game.stars+=Math.max(0,game.rating-game.best);game.best=Math.max(game.best,game.rating);game.past=[];
   save();if(!fault||pending20.has(key))journal20.gain('patch',t.id,game.level,{n:t.n,map:t.cells,pal:t.a.pal});[0,2,3,4].forEach((v,j)=>ring(v,.1*j,true));screen();return
  }
  save();ring(k===-1?2:0);update()
 }
 function select(j){
  if(game.loc[j]!==-1)return;
  // A suggested piece is already selected. The first tap confirms that choice.
  selected=j===selected&&tip?.j!==j?-1:j;tip=null;update()
 }
 function tapCell(k){
  const j=owner(k);
  if(j>=0){change(j,-1);return}
  if(selected<0){tell('先在下方选一块。');return}
  change(selected,k)
 }
 function hint(){
  if(drag||game.finished)return;
  const solution=solvePatch13(t,game.loc);
  game.help=true;save();selected=-1;tip=null;
  if(!solution){
   const touched=game.loc.map((k,j)=>({k,j})).filter(({k,j})=>k>=0&&k!==t.parts[j][0]);
   const wrong=touched.find(({k,j})=>!t.options[j].includes(k))||
    touched.find(({j})=>solvePatch13(t,game.loc.map((k,b)=>b===j?-1:k)))||touched[0];
   if(!wrong)return;
   tip={remove:wrong.j};update('红圈这块妨碍还原图案，点它取回。','warn');return
  }
  const j=game.loc.map((k,j)=>j).filter(j=>game.loc[j]===-1).sort((a,b)=>t.options[a].length-t.options[b].length||t.parts[b].length-t.parts[a].length)[0];
  selected=j;tip={place:solution[j],j};update('已选好一块，点绿色区域中的白点。','hint')
 }
 function anchor(e,h){
  const b=cv.getBoundingClientRect(),d=b.width*840/900/t.n;
  const x=(e.clientX-b.left-b.width/30)/d-.5-h.dx,y=(e.clientY-b.top-b.height/30)/d-.5-h.dy;
  let best=-1,dist=.82**2;
  for(const k of t.holes){
   const dd=(x-k%t.n)**2+(y-Math.floor(k/t.n))**2;
   if(dd<dist&&validAt(t,game.loc,h.j,k)){best=k;dist=dd}
  }
  return best
 }
 function pointer(e,j,k,el){
  if(drag||!e.isPrimary||e.button!==0)return;
  if(j<0&&k<0)return;
  e.preventDefault();el.setPointerCapture(e.pointerId);
  const h=drag={j,k,el,id:e.pointerId,x:e.clientX,y:e.clientY,active:false,dx:0,dy:0,anchor:-1};
  if(k>=0&&j>=0){const a=game.loc[j];h.dx=k%t.n-a%t.n;h.dy=Math.floor(k/t.n)-Math.floor(a/t.n)}
  if(j>=0&&k<0){
   const box=el.querySelector('canvas').getBoundingClientRect(),can=shapeCanvas(j);
   const scale=Math.min(box.width/can.a.width,box.height/can.a.height);
   const x=((e.clientX-box.left-box.width/2)/scale+can.a.width/2-can.x)/can.d;
   const y=((e.clientY-box.top-box.height/2)/scale+can.a.height/2-can.y)/can.d;
   const grab=t.form[j].slice().sort((a,b)=>(a.dx-x)**2+(a.dy-y)**2-(b.dx-x)**2-(b.dy-y)**2)[0];
   h.dx=grab.dx;h.dy=grab.dy
  }
 }
 function move(e){
  const h=drag;if(!h||h.id!==e.pointerId||h.j<0)return;
  if(!h.active&&Math.hypot(h.x-e.clientX,h.y-e.clientY)<6)return;
  if(!h.active){
   h.active=true;tip=null;selected=h.j;
   const m=shapeCanvas(h.j,true),d=cv.getBoundingClientRect().width*840/900/t.n;
   h.ghost=m.a;h.ghost.className='pcGhost';h.ghost.style.width=m.a.width*d/m.d+'px';
   h.offsetX=(m.x/m.d+h.dx)*d;h.offsetY=(m.y/m.d+h.dy)*d;
   document.body.append(h.ghost);tell('对准空槽，松开放下。')
  }
  h.ghost.style.transform='translate('+(e.clientX-h.offsetX)+'px,'+(e.clientY-h.offsetY)+'px)';
  h.anchor=anchor(e,h);h.ghost.style.opacity=h.anchor>=0?.24:.88;drawBoard()
 }
 function finish(e,drop){
  const h=drag;if(!h||h.id!==e.pointerId)return;
  if(drop&&h.active)move(e);
  drag=null;h.ghost?.remove();
  if(!drop){selected=-1;update();return}
  if(h.active){
   selected=-1;
   if(h.anchor>=0&&game.loc[h.j]!==h.anchor)change(h.j,h.anchor);else update(h.anchor>=0?'':'移到空槽上再松开。');return
  }
  if(h.k>=0)tapCell(h.k);else select(h.j)
 }
 function bind(el,j,k){
  el.onpointerdown=e=>pointer(e,k>=0?owner(k):j,k,el);
  el.onpointermove=move;el.onpointerup=e=>finish(e,true);
  el.onlostpointercapture=el.onpointercancel=e=>finish(e,false);
  el.oncontextmenu=e=>e.preventDefault()
 }
 function next(){
  if(!game.finished)return;
  const p=game.p,n=game.level+1;
  const rec={id:p.id,key:key13(p),shape:shapeKey13(p),best:game.best,level:game.level};
  const recent=game.recent.concat(rec).slice(-48),np=generatePatch13(game.seed,n,recent,originals11);
  game={...game,...blank(np),level:n,recent};
  save();screen()
 }
 function retry(){
  game={...game,...blank(game.p),best:game.best};save();screen()
 }
 function reset(){
  if(drag)return;
  show('重拼本关？','<p>收回当前拼块并重置提示，保留本关最佳星数。</p><div class="actions"><button class="dialogbtn" id="pcContinue">继续拼</button><button class="cta" id="pcRestart">重拼</button></div>');
  q('pcContinue').onclick=closeDialog;q('pcRestart').onclick=()=>{closeDialog();retry()}
 }
 function won(box){
  const panel=element('section','pcWon'),img=cv8(729),info=element('div','pcResults');
  front8(t.a,null,img);img.setAttribute('aria-label',t.a.name+'完整拼豆图');
  const nextBtn=button('vPrimary','下一关　→',next);nextBtn.id='pcNext';
  const pair=element('div','pcBottom');
  const again=button('','再拼一次',retry);again.id='pcReplay';
  pair.append(again,button('','拼完整图 ›',()=>artView13(t.id,1)));
  info.append(element('div','chStars','★'.repeat(game.rating)+'☆'.repeat(3-game.rating)),element('h2','',t.a.name+' · 拼好啦'),element('p','',game.moves+' 步 · '+(game.help?'使用提示':'独立完成')+' · 已解开 '+count()+' 关'),nextBtn,pair);
  panel.append(img,info);box.append(panel)
 }
 function screen(){
  cancel();load();t=buildPatch13(game.p,originals11);
  const box=q('vContent');box.replaceChildren();dom.scrollTop=0;
  const head=element('div','pcHead'),img=button('pcFace','',reference);
  img.append(artFace13(t.id));img.setAttribute('aria-label','查看'+t.a.name+'图纸');
  const text=element('div','');text.append(element('h2','','经典拼块 · 第 '+fmt(game.level)+' 关'),element('span','',t.a.name+' · '+t.n+'×'+t.n+'　★ '+game.stars));
  const look=button('pcLook','看图',reference);look.id='pcLook';head.append(img,text,look);
  const note=element('p','');note.id='pcSave';note.setAttribute('role','status');box.append(head,note);status();
  box.classList.toggle('pcDouble',!game.finished&&t.parts.length>5);
  if(game.finished){won(box);box.append(weave20.button());return}
  const play=element('div','pcGame');frame=element('div','pcFrame');cv=cv8(900);cv.id='pcCanvas';cv.setAttribute('aria-hidden','true');frame.append(cv);
  const mat=element('div','pcBoard');mat.id='pcBoard';mat.style.gridTemplateColumns=mat.style.gridTemplateRows='repeat('+t.n+',1fr)';
  for(const k of t.holes){
   const b=button('pcCell','',e=>{if(!e.detail&&!e.pointerType&&!drag)tapCell(k)});
   b.dataset.slot=k;b.style.gridColumn=k%t.n+1;b.style.gridRow=Math.floor(k/t.n)+1;bind(b,-1,k);mat.append(b)
  }
  frame.append(mat);
  const desk=element('div','pcDesk');
  desk.innerHTML='<div class="pcStatus"><b id="pcCount"></b><div class="chProgress"><i id="pcMeter"></i></div><button id="pcRule">玩法 ？</button></div><p role="status" id="pcText"></p>';
  tray=element('div','pcRack');tray.id='pcRack';tray.style.setProperty('--cols',t.parts.length<=5?t.parts.length:t.parts.length===6?3:t.parts.length<=8?4:5);
  for(let j=0;j<t.parts.length;j++){
   const b=button('pcPiece','',e=>{if(!e.detail&&!e.pointerType&&!drag)select(j)});
   b.setAttribute('aria-label','拼块 '+(j+1));b.dataset.piece=j;
   b.append(shapeCanvas(j).a);bind(b,j,-1);tray.append(b)
  }
  const bar=element('div','pcBar');
  bar.innerHTML='<button id="pcUndo">'+icon('back')+'撤销</button><button id="pcReset">重拼</button><button id="pcHint">'+icon('bulb')+'提示</button>';
  desk.append(tray,bar);play.append(frame,desk);box.append(play);q('pcRule').before(weave20.button());
  q('pcUndo').onclick=()=>{if(drag||!game.past.length)return;game.loc=game.past.pop();tip=null;selected=-1;save();update()};
  q('pcRule').onclick=rules;q('pcReset').onclick=reset;q('pcHint').onclick=hint;
  update()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&drag){cancel();update()}});
 return {screen,rules,cancel,glyph}
})();

// Player photos never enter originals11 or the puzzle generator. Keep only the
// validated master chart in a local album. Each region uses the normal mosaic save.


// photos81
const photos14=(()=>{
 const catalog='sail.1.photo81.v1';
 let rows=[],snapshot=null,invalid=false;
 const canCount=()=>custom8.length+rows.length;
 function warn(){
  if(invalid)return '照片图册读取异常，原存档已保留。';
  if(vault9.getItem(catalog)!==snapshot||conflict)return '其他页面已修改图册，请刷新后再操作。';
  if(damaged)return '本机进度读取异常，原存档已保留。';
  return ''
 }
 function store(data){
  const note=warn();if(note)return note;
  const value=JSON.stringify(data.map(g=>({...portable8(g.art),id:g.id})));
  try{vault9.writePhotos14(value);snapshot=value;return ''}
  catch{return '暂时无法写入本机。请先导出图纸，检查存储空间。'}
 }
 function register(t,id){
  const art={...t,colorNames:t.labels};
  const g=partition11({id,version:1,short:'照片',art,photo:true});
  mosaics.set(id,g);return g
 }
 function load(){
  snapshot=vault9.getItem(catalog);
  if(snapshot===null)return;
  try{
   const list=JSON.parse(snapshot),seen=new Set();
   if(!Array.isArray(list)||list.length>16)throw Error('photo count');
   for(const raw of list){
    const t=readPhoto8(raw);
    if(t?.n!==81||typeof raw.id!=='string'||!/^p81[a-z0-9]{3,36}$/.test(raw.id)||seen.has(raw.id)){invalid=true;continue}
    seen.add(raw.id);rows.push(register(t,raw.id))
   }
  }catch{invalid=true}
 }
 function open(){
  if(canCount()||invalid)hub8(1);else newPhoto8()
 }
 function back(tab=1){
  if(active8&&target?.photo)home('route');
  hub8(tab)
 }
 function accept(t){
  const art=readPhoto8(portable8(t));if(art?.n!==81)return;
  const prior=rows.find(g=>g.art.pal.join()===art.pal.join()&&g.art.map.join()===art.map.join());
  if(prior){offer(prior);return}
  const id='p81'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
  const g=register(art,id),next=[g,...rows];
  const msg=canCount()>=16?'图册最多保留 16 张。请先导出本图，整理后再导入。':store(next);
  if(msg){
   mosaics.delete(id);
   show('这张图还没有保存','<div class="mPanel"><p class="mInfo" id="problem14"></p><div class="actions">'+action8('arrange8','管理图纸')+'<a class="cta" id="paper8" download>导出图纸</a></div></div>');
   q('problem14').textContent=msg;linkRecipe8(art,q('paper8'));q('arrange8').onclick=()=>back();return
  }
  rows=next;offer(g)
 }
 function remove(g){
  show('移除这张照片图纸？','<p id="dropName8"></p><p>会同时移除本机分区进度和作品墙中的成品，已下载的文件不受影响。</p><div class="actions">'+action8('no8','保留')+action8('yes8','确认移除','cta')+'</div><p role="alert" id="problem14"></p>');
  q('dropName8').textContent=g.art.name;q('no8').onclick=()=>offer(g);
  q('yes8').onclick=()=>{
   const next=rows.filter(v=>v!==g),problem=store(next);
   if(problem){q('problem14').textContent=problem;return}
   if(s.playing?.mosaic===g.id||target?.key===g.id)leave();
   if(s.large)delete s.large[g.id];
   rows=next;mosaics.delete(g.id);
   for(const t of g.tiles)records.delete(t.id);
   let partial=false;
   for(let z=0;z<9;z++)try{vault9.eraseRegion14(g.disk+z)}catch{partial=true}
   home('route');hub8(1);
   if(partial)q('importStatus8').textContent='图纸已移除，浏览器未能清理全部分区存档。'
  }
 }
 function stats(g){
  let done=0,placed=0;
  for(const t of g.tiles){
   const a=regionRecord11(t);done+=Number(!!a.medal);placed+=a.bare.order.length
  }
  return {done,placed,complete:done===g.tiles.length}
 }
 function offer(g){
  const a=summary11(g),{placed}=stats(g);
  const next=!a.complete&&Number.isInteger(s.large?.[g.id])&&g.list[s.large[g.id]]&&!a.done.has(s.large[g.id])?s.large[g.id]:nextRegion11(g,a);
  show('照片分区拼图','<section class="mPanel photoOffer14"><h2 id="title8"></h2><div id="desc8"></div><div class="mParts" id="regions14"></div><p class="mSub" id="how14"></p><div class="actions">'+action8('list8','我的图纸')+action8('start14','从白板开始','cta')+'</div><div class="footBtns8"><a id="paper8" class="textbtn" download>导出图纸</a>'+action8('drop8','移除','textbtn')+'</div><small>本机保留图纸和进度。导出图纸不含进度。</small></section>');
  q('title8').textContent=g.art.name;
  q('desc8').textContent='81×81  ·  '+g.total.toLocaleString('en-US')+' 颗  ·  '+g.art.pal.length+' 色  ·  '+a.finished+'/'+g.tiles.length+' 区';
  const board=q('regions14'),cv=cv8(972),pad=element('div','mButtons');
  board.style.setProperty('--parts',3);front8(g.art,null,cv);board.append(cv,pad);
  g.list.forEach((t,i)=>{
   const mark=!t?'空':a.done.has(i)?'✓':String(i+1);
   const b=button(next===i?'current':'','',()=>playRegion11(g,i));
   b.disabled=!t;b.setAttribute('aria-label',regionNames[i]+(!t?' 留白':a.done.has(i)?' 已完成':' 第 '+(i+1)+' 区'));
   b.append(element('span','',mark));pad.append(b)
  });
  q('how14').textContent=a.complete?'已拼好整幅图，点下方查看成品。':g.tiles.length<9?'点分区开始，留白区自动跳过。':'点任意分区开始，每区 27×27，可放大到 9×9。';
  q('start14').textContent=a.complete?'查看成品':(placed?'续拼':'开拼')+'第 '+(next+1)+' 区';
  q('start14').onclick=()=>openSeries11(g.id);
  q('list8').onclick=()=>back();q('drop8').onclick=()=>remove(g);linkRecipe8(g.art,q('paper8'))
 }
 function countWall(){return rows.filter(g=>stats(g).complete).length}
 function cards(room,wall=false){
  const box=room.querySelector('.chartlist8');
  for(const g of rows){
   const a=stats(g);if(wall&&!a.complete)continue;
   const b=button('chart8 largeCard14','',()=>wall?artwork11(g,'wall'):offer(g));
   const frame=element('span','mini8'),cv=cv8(405);
   front8(g.art,null,cv);frame.append(cv);
   if(a.complete)frame.append(element('i','','✓'));
   const info=a.complete?'已完成':a.done+' / '+g.tiles.length+' 区';
   b.append(frame,element('strong','',g.art.name),element('small','','81×81 · '+info));
   if(a.placed&&!a.complete){
    const w=element('div','resumeBox20'),progress=summary11(g),at=s.large?.[g.id],z=g.list[at]&&!progress.done.has(at)?at:nextRegion11(g,progress);
    b.append(element('small','amount20','已拼对 '+progress.n.toLocaleString('en-US')+' / '+g.total.toLocaleString('en-US')+' 颗'));
    const lens=regionRecord11(g.list[z]).bare.lens20;
    w.append(b,button('resume20','续拼第 '+(z+1)+' 区'+(lens>=0?' · '+regionNames[lens]+' 9×9':'')+' ›',()=>openSeries11(g.id)));
    box.append(w)
   }else box.append(b)
  }
  if(!wall&&warn())room.querySelector('#importStatus8').textContent=warn()
 }
 function beforeMove(){
  const msg=warn();if(!msg)return true;
  q('cache8').textContent=msg;q('cache8').hidden=false;return false
 }
 return {load,open,back,accept,cards,albums:()=>rows.slice(),count:canCount,countWall,beforeMove}
})();

// A seam marked "=" links two equal beads. Check all six orders before accepting a crop.


// weave
function makeWeave31(daily=null){
 const key='sail.1.weave.v1',letters='ABC',orders=['ABC','ACB','BAC','BCA','CAB','CBA'];
 const roots=['cloud','peach','staff','monkey','luna','jet','kit','sakura','star'];
 // The original 962738 / 87 crop. Slots 1, 2 and 3 use parts 0, 2 and 4 in reading order.
 const first={
  id:'cloud',x:20,y:15,n:5,
  cells:[1,1,1,1,1, 1,0,0,1,1, 3,3,3,0,2, 5,5,5,0,2, 0,0,0,0,2],
  parts:[[0,1,5,6],[17,20,21,22],[7,8,12,13],[2,3,4,9],[10,11,15,16],[14,18,19,23,24]]
 };
 function assemble(t,order){
  const cells=t.cells.slice();
  t.slots.forEach((slot,j)=>slot.forEach((k,i)=>cells[k]=t.pieces[letters.indexOf(order[j])]?.[i]??-1));
  return cells
 }
 function solution(t,order){
  const cells=assemble(t,order);
  return cells.every((v,k)=>v===t.cells[k])
 }
 function makeLinks(t,r){
  const own=t.cells.map((_,k)=>t.slots.findIndex(slot=>slot.includes(k)));
  const variants=orders.map(order=>assemble(t,order)),edges=[];
  for(const [a,color] of t.cells.entries()){
   for(const b of [a+1,a+t.n]){
    if((b===a+1&&(a+1)%t.n===0)||color!==t.cells[b]||own[a]===own[b])continue;
    let mask=0;
    variants.forEach((v,i)=>{if(v[a]===v[b])mask|=1<<i});
    // No trivial clue that solves the whole puzzle by itself.
    if(mask!==63&&(mask&(mask-1)))edges.push({a,b,mask})
   }
  }
  shuffle13(edges,r);
  // Disjoint markers stay legible. Every slot has at least one visible clue.
  function select(start,mask,used,links,count){
   if(links.length===count){
    if(mask!==(1<<orders.indexOf(t.answer))||!t.slots.every(slot=>slot.some(i=>used.has(i))))return;
    return links
   }
   for(let j=start;j<=edges.length-count+links.length;j++){
    const {a,b,mask:m}=edges[j];
    if(used.has(a)||used.has(b))continue;
    const found=select(j+1,mask&m,new Set([...used,a,b]),[...links,[a,b]],count);
    if(found)return found
   }
  }
  return select(0,63,new Set(),[],2)||select(0,63,new Set(),[],3)
 }
 function generate(seed,level){
  if(level===1){
   const slots=[0,2,4].map(j=>first.parts[j]),pieces=[2,4,0].map(j=>first.parts[j].map(k=>first.cells[k]));
   return {...first,slots,pieces,answer:'CAB',links:[[1,2],[11,12],[16,17]]}
  }
  const r=riddleRng(seed,level+76231),deck=riddleRng(seed,76231);
  const id=['cloud',...shuffle13(roots.slice(1),deck)][(level-1)%roots.length];
  const chart=originals11[id].small;
  const other=shuffle13(orders.filter(o=>o!=='CAB'),deck);
  const answer=(level%2?['CAB',...other.slice(0,2)]:other.slice(2))[r(3)];
  const forms=[[2,2],[3,1],[1,3],[3,2],[2,3]];
  if(level>3)shuffle13(forms,r);
  for(const [w,h] of forms){
   const n=w*h>4||level>3&&r(2)?6:5,span=chart.n+1-n;
   const shape=Array.from({length:w*h},(_,k)=>k%w+n*Math.floor(k/w));
   const positions=[];
   for(let y=0;y<=n-h;y++)for(let x=0;x<=n-w;x++)positions.push(shape.map(k=>k+x+y*n));
   const crops=shuffle13(Array.from({length:span*span},(_,k)=>k),r);
   for(const start of crops){
    const x=start%span,y=Math.floor(start/span),cells=cropCells13(chart,n,x,y);
    if(cells.includes(-1)||new Set(cells).size<3)continue;
    const options=positions.filter(slot=>slot.some(k=>cells[k]!==cells[slot[0]]));
    for(let attempt=0;attempt<4;attempt++){
     const slots=[],used=new Set(),textures=new Set();
     for(const slot of shuffle13(options,r)){
      if(slot.some(i=>used.has(i)))continue;
      const seq=slot.map(k=>cells[k]).join();
      if(textures.has(seq))continue;
      slot.forEach(i=>used.add(i));textures.add(seq);slots.push(slot);
      if(slots.length===3)break
     }
     if(slots.length!==3)continue;
     slots.sort((a,b)=>a[0]-b[0]);
     const pieces=[...letters].map(l=>slots[answer.indexOf(l)].map(i=>cells[i]));
     const t={id,n,x,y,slots,cells,pieces,answer};
     t.links=makeLinks(t,r);
     if(t.links)return t
    }
   }
  }
  throw Error('No unique seam puzzle in '+id)
 }
 let game=null,t=null,baseline=null,fault='',selected='',targetSlot=-1,view=0,wrong=[];
 const blank=()=>({order:'---',past:[],finished:false,won:false,tries:0});
 const fresh=()=>({v:1,seed:s.seed>>>0,level:1,rev:0,marks:false,...blank()});
 const validOrder=o=>typeof o==='string'&&/^[ABC-]{3}$/.test(o)&&[...letters].every(l=>o.indexOf(l)===o.lastIndexOf(l));
 function load(){
  if(game)return;
  if(daily){game=daily.restore(blank());return}
  try{
   baseline=vault9.getItem(key);
   if(baseline!==null){
    const g=JSON.parse(baseline);
    if(g?.v!==1||![g.seed,g.level,g.rev,g.tries].every(n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER)||
      g.level<1||g.seed>4294967295||![g.won,g.finished,g.marks].every(b=>typeof b==='boolean')||
      !validOrder(g.order)||!Array.isArray(g.past)||g.past.length>40||!g.past.every(validOrder)||
      (g.finished&&(!g.won||!solution(generate(g.seed,g.level),g.order))))throw Error('Invalid weave record');
    game=g;return
   }
  }catch{fault='旧记录无法读取，已保留。接纹路暂时只能试玩。'}
  game=fresh()
 }
 function save(){
  if(daily){fault=daily.write(game);return !fault}
  if(fault&&!pending20.has(key))return false;
  try{
   if(vault9.getItem(key)!==baseline){fault='另一页面已更新接纹路。请刷新读取新进度。';return false}
   const next=JSON.stringify({...game,rev:game.rev+1});
   vault9.setItem(key,next);
   if(vault9.getItem(key)!==next)throw Error('Unavailable storage');
   baseline=next;game.rev++;fault='';return true
  }catch{if(pending20.has(key)){baseline=vault9.getItem(key);game.rev=JSON.parse(baseline).rev}
    fault='接纹路暂时无法存档，进度只保留到关闭本页。';return false}
 }
 if(!daily&&typeof document!=='undefined')document.addEventListener('ib20retry',()=>{
  if(!fault.startsWith('接纹路暂时')||pending20.has(key))return;
  fault='';if(game.won)document.dispatchEvent(new CustomEvent('ib20gain',{detail:{kind:'weave',id:t.id,level:game.level}}));
  if(q('wvFault'))q('wvFault').hidden=true
 });
 const count=()=>game.level-1+Number(game.won);
 function progress(b){
  b.querySelector('small').textContent=count()?'已解 '+count()+' 关':'第 1 关'
 }
 function door(){
  load();
  const b=button('wvDoor','',open);b.id='weaveDoor';
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 30 30"><g stroke-width="1.7"><circle cx="9" cy="10" r="6.4" fill="#ffd367"/><circle cx="21" cy="19" r="6.4" fill="#ec98b5"/><path d="M11 20h6m-4-5h6" stroke="#634670" stroke-width="2.6"/></g></svg><b>接纹路</b><small></small><span aria-hidden="true">›</span>';
  progress(b);return b
 }
 const marks=['●','▲','■','★','◆','✚','♥','×','☾','≋'];
 function textAt(c,text,x,y,size,ink,edge){
  c.font='900 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  if(edge){c.strokeStyle=edge;c.lineWidth=size*.21;c.strokeText(text,x,y)}
  c.fillStyle=ink;c.fillText(text,x,y)
 }
 function dot(c,x,y,u,v){
  const color=originals11[t.id].small.pal[v];bead(c,x,y,u*.94,color);
  if(game.marks)textAt(c,marks[v],x,y+.018*u,u*.48,'#10253b','#fff')
 }
 function bounds(slot){
  const a=slot[0],b=slot.at(-1);
  return [a%t.n,Math.floor(a/t.n),1+b%t.n-a%t.n,1+Math.floor(b/t.n)-Math.floor(a/t.n)]
 }
 function describe(k){
  const index=t.slots.findIndex(slot=>slot.includes(k));
  if(index<0)return '固定的'+originals11[t.id].small.colorNames[t.cells[k]]+'豆';
  const first=t.slots[index][0];
  const row=Math.floor(k/t.n)-Math.floor(first/t.n)+1,col=k%t.n-first%t.n+1;
  return (index+1)+'号位第'+row+'行第'+col+'列'
 }
 function paint(){
  const a=originals11[t.id].small,cv=q('wvCanvas'),c=cv.getContext('2d'),u=cv.width/t.n;
  const clues=t.links.map(([i,j])=>describe(i)+'与'+describe(j)+'同色').join('。');
  cv.setAttribute('aria-label',view===2?a.name+'整图，橙框标出本题位置':'接纹路线索。'+clues);
  c.clearRect(0,0,cv.width,cv.height);
  if(view===2){
   front8(a,null,cv);
   const z=cv.width/a.n;c.fillStyle='#223e625c';c.beginPath();c.rect(0,0,cv.width,cv.height);
   c.rect(t.x*z,t.y*z,t.n*z,t.n*z);c.fill('evenodd');c.strokeStyle='white';c.lineWidth=13;
   c.strokeRect(t.x*z,t.y*z,t.n*z,t.n*z);c.strokeStyle='#fa8311';c.lineWidth=7;c.strokeRect(t.x*z,t.y*z,t.n*z,t.n*z)
  }else{
   const cells=view?t.cells:assemble(t,game.order);
   t.slots.forEach((slot,j)=>{
    const [x,y,w,h]=bounds(slot),on=!view&&(j===targetSlot||game.order[j]===selected),empty=cells[slot[0]]<0;
    c.beginPath();c.roundRect(u*(x+.03),u*(y+.03),u*(w-.06),u*(h-.06),u*.28);
    c.fillStyle=on?'#fff2b6':empty?'#dbf2e9':'#fafff6';c.fill();
    c.lineWidth=u*(on?.078:.04);c.strokeStyle=on?'#e98713':'#11857e';if(empty&&!on)c.setLineDash([u*.11,u*.07]);
    c.stroke();c.setLineDash([])
   });
   cells.forEach((v,i)=>{
    const x=(i%t.n+.5)*u,y=(Math.floor(i/t.n)+.5)*u;
    if(v>=0)dot(c,x,y,u,v);else paintDot(c,x,y,u*.305,'#ffffff94','#a8d7ca',u*.02)
   });
   t.slots.forEach((slot,j)=>{
    const [x,y,w,h]=bounds(slot);
    if(cells[slot[0]]<0){
     paintDot(c,(x+w/2)*u,(y+h/2)*u,u*.317,'#147779','#fff',u*.035);
     textAt(c,String(j+1),(x+w/2)*u,(y+h/2+.02)*u,u*.395,'white')
    }else if(!view){
     paintDot(c,(x+.18)*u,(y+.18)*u,u*.205,'#124b62','#fff',u*.029);
     textAt(c,game.order[j],(x+.18)*u,(y+.193)*u,u*.27,'white')
    }
   });
   t.links.forEach(([a,b],j)=>{
    const x=(a%t.n+b%t.n+1)*u/2,y=(Math.floor(a/t.n)+Math.floor(b/t.n)+1)*u/2;
    const bad=!view&&wrong.includes(j);
    paintDot(c,x,y,u*.225,bad?'#b52d25':'#293852','#fffcef',u*.04);
    textAt(c,bad?'×':'=',x,y+.018*u,u*.345,bad?'white':'#ffe77e')
   })
  }
  for(const [j,el] of [...q('wvRack').children].entries()){
   const cv=el.querySelector('canvas'),c=cv.getContext('2d'),[,,w,h]=bounds(t.slots[0]),d=240/Math.max(w,h);
   cv.width=w*d;cv.height=h*d;
   t.pieces[j].forEach((v,k)=>dot(c,(k%w+.5)*d,(Math.floor(k/w)+.5)*d,d,v))
  }
 }
 function clearPick(){selected='';targetSlot=-1}
 function change(order){
  if(daily)game.moves++;
  game.past.push(game.order);if(game.past.length>40)game.past.shift();
  game.order=order;clearPick();wrong=[];save();ring(1);update()
 }
 function put(letter,j){
  const pos=game.order.indexOf(letter),next=[...game.order];
  if(pos===j)next[j]='-';
  else{if(pos!==-1)next[pos]=next[j];next[j]=letter}
  if(pos!==j){trial30.update("act");research20.event("move",daily?"tide":"weave");if(daily)daily.moved()}
  change(next.join(''))
 }
 function choose(letter){
  if(targetSlot>=0){put(letter,targetSlot);return}
  selected=selected===letter?'':letter;update()
 }
 function tap(j){
  if(selected){put(selected,j);return}
  const here=game.order[j];
  if(here!=='-'){choose(here);return}
  targetSlot=j===targetSlot?-1:j;update()
 }
 function check(){
  if(game.finished||game.order.includes('-')||view)return;
  clearPick();game.tries++;
  const cells=assemble(t,game.order);
  wrong=t.links.flatMap(([a,b],j)=>cells[a]===cells[b]?[]:[j]);
  if(!solution(t,game.order)){save();update();return}
  const firstWin=!game.won;
  game.finished=game.won=true;game.past=[];
  const saved=save();
  [0,2,3,4].forEach((v,j)=>ring(v,.09*j,true));update();
  if(daily){daily.done(game,firstWin&&saved);return}
  if(firstWin&&saved)document.dispatchEvent(new CustomEvent('ib20gain',{detail:{kind:'weave',id:t.id,level:game.level}}))
 }
 function restart(next){
  if(next){
   if(!game.finished)return;
   game.level++;Object.assign(game,blank())
  }else if(game.finished)Object.assign(game,blank(),{won:true});
  else if(game.order!=='---'){change('---');return}
  save();open()
 }
 function update(){
  const full=!game.order.includes('-'),done=game.finished,play=!view&&!done,door=q('weaveDoor');
  if(door&&!daily)progress(door);
  q('wvFault').hidden=!fault;q('wvFault').textContent=fault;
  q('wvBoard').hidden=!play;q('wvRack').hidden=done||view===2;
  q('wvBar').hidden=!play;q('wvWin').hidden=!done||!!view;q('wvRef').hidden=!view;
  q('wvUndo').disabled=!game.past.length;q('wvReset').disabled=game.order==='---';q('wvCheck').disabled=!full;
  pair8(q('wvMarks'),game.marks);q('wvMarks').disabled=view===2;
  q('wvLook').textContent=view?'返回':'看图';pair8(q('wvLook'),view);pair8(q('wvNear'),view===1);pair8(q('wvFar'),view===2);
  [...q('wvRack').children].forEach((el,j)=>{
   const letter=letters[j],pos=game.order.indexOf(letter);
   el.querySelector('b').textContent=letter+(pos<0?'':' · '+(pos+1));
   el.classList.toggle('wvUsed',pos>=0);pair8(el,letter===selected);el.disabled=!!view||done;
   const a=originals11[t.id].small;
   el.setAttribute('aria-label','拼块 '+letter+'，'+t.pieces[j].map(k=>a.colorNames[k]).join('、')+(pos<0?'':'，在 '+(pos+1)+' 号位'))
  });
  [...q('wvBoard').children].forEach((b,j)=>{
   const l=game.order[j];b.setAttribute('aria-label',(j+1)+' 号位，'+(l==='-'?'空':'拼块 '+l));
   pair8(b,j===targetSlot||selected===l)
  });
  let note='选一块，再点空位。三块都能放进任意空位。';
  if(game.order!=='---')note='点两块可交换，连点同一块可收回。';
  if(full)note='拼满了！点两块可交换，或检查整盘。';
  if(wrong.length)note='还有 '+wrong.length+' 处没接上。点两块交换，再试试。';
  if(selected)note='已选 '+selected+'，点位置'+(game.order.includes(selected)?'交换或移动，再点原位收回。':'放下或替换。');
  if(targetSlot>=0)note='已选 '+(targetSlot+1)+' 号位，点一块放进去。';
  if(done)note='接好啦！'+[...game.order].join(' · ')+'　已解开 '+count()+' 关';
  if(view)note=view===1?'对照每个框里的图案，找出对应的拼块。':'橙框标出了这道题在原图中的位置。';
  if(daily&&done&&!view)note=daily.note(game);
  q('wvNote').textContent=note;
  q('wvNote').className=done&&!view?'wvGreat':wrong.length&&!view?'wvOops':'';
  q('wvRule').hidden=!!view||done;
  paint()
 }
 function open(){
  load();t=generate(game.seed,game.level);clearPick();wrong=[];view=0;
  const a=originals11[t.id].small;
  show(daily?daily.title:'接纹路 · 第 '+fmt(game.level)+' 关',
   '<section id="wvGame"><div id="wvHeader"><strong></strong><button id="wvMarks" aria-label="为相同颜色标上相同符号">符号</button><button id="wvLook">看图</button></div>'+
   '<p id="wvFault" role="alert" hidden></p><div class="wvLayout"><div class="wvFrame"><div class="wvSquare"><canvas id="wvCanvas" width="1080" height="1080" role="img"></canvas><div id="wvBoard" role="group" aria-label="拼块位置" aria-describedby="wvCanvas"></div></div></div>'+
   '<div class="wvPanel"><div id="wvRule"><i aria-hidden="true">=</i> 等号两边紧挨着的豆子要同色</div><p id="wvNote" role="status"></p>'+
   '<div id="wvRack"></div><div class="wvActions" id="wvBar"><button id="wvUndo">撤销</button><button id="wvReset">重试</button><button id="wvCheck" class="cta">检查整盘</button></div>'+
   '<div class="wvActions" id="wvWin"><button id="wvRetry">再拼一次</button><button class="cta" id="wvNext">下一关 →</button></div>'+
   '<div class="wvActions" id="wvRef"><button id="wvNear">局部</button><button id="wvFar">整幅图</button><button class="cta" id="wvBack">返回</button></div></div></div></section>');
  q('wvHeader').querySelector('strong').append(artFace13(t.id),a.name);
  t.slots.forEach((slot,j)=>{
   const b=button('wvSlot','',()=>tap(j)),[x,y,w,h]=bounds(slot);
   b.dataset.slot=j+1;
   Object.assign(b.style,{left:100*x/t.n+'%',top:100*y/t.n+'%',width:100*w/t.n+'%',height:100*h/t.n+'%'});
   q('wvBoard').append(b);
   const l=letters[j],p=button('wvPiece','',()=>choose(l));p.dataset.piece=l;
   p.append(cv8(240),element('b','',l));q('wvRack').append(p)
  });
  function peek(v){if(daily&&v&&!game.won&&!game.peek){game.peek=true;save()}view=v;clearPick();update()}
  q('wvLook').onclick=()=>peek(view?0:1);q('wvNear').onclick=()=>peek(1);q('wvFar').onclick=()=>peek(2);q('wvBack').onclick=()=>peek(0);
  q('wvMarks').onclick=()=>{game.marks=!game.marks;save();update()};
  q('wvUndo').onclick=()=>{if(!game.past.length)return;if(daily)game.moves++;game.order=game.past.pop();wrong=[];clearPick();save();update()};
  q('wvCheck').onclick=check;q('wvNext').onclick=()=>restart(true);
  q('wvReset').onclick=q('wvRetry').onclick=()=>restart(false);
  if(daily)daily.controls(game);
  update()
 }
 return {open,button:door,generate}
}
const weave20=makeWeave31();

// The postcard and editor share a painter. Pegs and drag targets live in the DOM only.


// island
const islet20=(()=>{
 const key='sail.1.islet.v1',hours={day:'晴空',sun:'晚霞',night:'星夜'};
 // x, ground level, maximum artwork size, accessible landmark
 const spots=[[210,113,94,'灯塔丘'],[142,171,76,'西草坡'],[278,171,76,'东草坡'],[56,117,69,'花屿北岸'],[63,198,67,'花屿沙滩'],[364,117,69,'月牙湾北岸'],[357,198,67,'月牙湾南岸']];
 const need=i=>i<3?1:i<5?3:5;
 const emit=kind=>document.dispatchEvent(new CustomEvent('ib20decor',{detail:{kind}}));
 const blank=()=>({v:1,light:'day',slots:spots.map(()=>null),rev:0});
 let temporary=null;
 document.addEventListener('ib20retry',()=>{if(!pending20.has(key)){
   temporary=null;const note=q('isleAlert');
   if(note?.textContent.includes('临时保留')){note.textContent='布置已保存';note.hidden=false}
 }});
 function readIsland(){
  let raw=null,state=blank(),warning='';
  try{
   raw=vault9.getItem(key);
   if(temporary&&temporary.raw===raw)return {...temporary,temporary:true};
   if(raw!==null){
    const d=JSON.parse(raw);
    if(d?.v!==1||!Object.hasOwn(hours,d.light)||typeof d.light!=='string'||!Array.isArray(d.slots)||d.slots.length!==spots.length||
       !d.slots.every(id=>id===null||typeof id==='string'&&id&&id.length<=512)||!Number.isSafeInteger(d.rev)||d.rev<0)throw Error();
    state=d
   }
  }catch{warning='海岛存档读取异常，已保留原记录。本次仅可临时布置。'}
  return {state,raw,warning}
 }
 function collection(){
  const all=new Map();
  for(const item of journal20.items()){
   const a=item?.art;
   if(typeof item?.id!=='string'||!item.id||item.id.length>512||all.has(item.id)||!Number.isInteger(a?.n)||a.n<1||a.n>96||a.map?.length!==a.n*a.n||!a.pal?.length)continue;
   all.set(item.id,item)
  }
  return all
 }
 const capacity=(items,d)=>items.size>=5||d.slots.slice(5).some(Boolean)?7:items.size>=3||d.slots.slice(3).some(Boolean)?5:3;
 // A full square chart (especially a photograph) keeps its frame. Other charts are
 // cropped to the occupied pegs so figures can stand directly on the grass.
 const figures=new WeakMap();
 function figure(item){
  const a=item.art;
  if(figures.has(a))return figures.get(a);
  const n=a.n,u=Math.ceil(365/n),cv=cv8(n*u);
  let l=n,r=-1,t=n,b=-1,count=0;
  a.map.forEach((v,i)=>{
   if(v<0)return;
   const x=i%n,y=Math.floor(i/n);
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);count++
  });
  if(!count)return null;
  const framed=item.group==='相册'||count>n*n*.92;
  if(framed){l=t=0;r=b=n-1}
  const w=(r-l+1)*u,h=(b-t+1)*u,pad=framed?15:8;
  const out=cv8(w+pad*2);out.height=h+pad*2;
  const c=out.getContext('2d');
  if(framed){
   c.fillStyle='#c68551';c.fillRect(0,0,out.width,out.height);
   c.fillStyle='#fff9dd';c.fillRect(0,0,out.width,out.height-4)
  }
  if(n<=27){
   if(!framed){
    // A cream backing joins the beads, like a finished ironed motif.
    c.fillStyle='#fff9e6';
    c.beginPath();
    a.map.forEach((v,i)=>{
     if(v<0)return;
     const x=(i%n-l+.5)*u+pad,y=(Math.floor(i/n)-t+.5)*u+pad;
     const radius=.52*u+Math.min(5,u*.16);
     c.moveTo(x+radius,y);c.arc(x,y,radius,0,Math.PI*2)
    });
    c.fill()
   }
   front8(a,null,cv);
   c.drawImage(cv,l*u,t*u,w,h,pad,pad,w,h)
  }else{
   // On large charts the actual beads are only a few export pixels across.
   a.map.forEach((v,i)=>{
    if(v<0)return;
    const x=(i%n-l)*u+pad,y=(Math.floor(i/n)-t)*u+pad;
    c.fillStyle=a.pal[v];c.fillRect(x,y,u,u);
    c.fillStyle='#13264a33';c.fillRect(x+u*.35,y+u*.35,u*.3,u*.3);
    c.fillStyle='#ffffff38';c.fillRect(x,y,u,u*.14)
   })
  }
  figures.set(a,out);return out
 }
 function paint(cv,d,all){
  const night=d.light==='night',gold=d.light==='sun',cap=capacity(all,d);
  const [sky,mist,sun,deep,sea,tide,far,cloud]=seas[d.light];
  const grass=night?['#255571','#16827f','#50b98f','#88d599']:gold?['#368464','#78b957','#afd75f','#e0ee8b']:['#158365','#4db865','#99db66','#cbef88'];
  const sand=night?['#855f69','#cc947f','#efc58f']:['#c17a48','#ffbc6e','#ffe2a0'];
  const ink=night?'#fffad3':'#1d6485',foam=night?'#7fe8e5':'#ffffed';
  const c=cv.getContext('2d'),turn=Math.PI*2;
  c.save();c.setTransform(cv.width/420,0,0,cv.height/238,0,0);
  c.lineJoin=c.lineCap='round';
  let seed=4283;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const rect=(x,y,w,h,tone)=>{c.fillStyle=tone;c.fillRect(x,y,w,h)};
  function oval(x,y,w,h,tone,a=0){c.fillStyle=tone;c.beginPath();c.ellipse(x,y,w,h,a,0,turn);c.fill()}
  function line(path,tone,w=0){
   c.beginPath();c.moveTo(...path[0]);
   for(const p of path.slice(1))if(p.length===2)c.lineTo(...p);else c.quadraticCurveTo(...p);
   if(w){c.lineWidth=w;c.strokeStyle=tone;c.stroke()}
   else{c.closePath();c.fillStyle=tone;c.fill()}
  }
  function grad(a,b,...colors){
   const g=c.createLinearGradient(0,a,0,b);
   colors.forEach((cl,i)=>g.addColorStop(i/(colors.length-1),cl));return g
  }
  function star(x,y,r,tone){
   line(Array.from({length:8},(_,i)=>[x+Math.sin(i*turn/8)*r*(i%2?.32:.84),y+Math.cos(i*turn/8)*r*(i%2?.32:1)]),tone)
  }
  function local(x,y,z,f){c.save();c.translate(x,y);c.scale(z,z);f();c.restore()}
  function puff(x,y,z){
   local(x,y,z,()=>{
    c.globalAlpha=night?.23:.88;
    c.beginPath();
    for(const [a,b,r] of [[-28,1,9],[-13,-4,14],[6,-9,18],[26,0,11],[37,5,6]]){
     c.moveTo(a+r,b);c.arc(a,b,r,0,turn)
    }
    c.moveTo(49,8);c.ellipse(1,8,48,4,0,0,turn);c.fillStyle=cloud;c.fill()
   })
  }
  rect(0,0,420,90,grad(0,90,sky,gold?'#ffce95':night?'#6a71ba':'#a1e7f8',mist));
  if(night)for(let i=0;i<80;i++)star(420*rnd(),rnd()*78,.6+1.6*rnd(),i%2?'#fcf5c8':'#fff');
  const sx=298,sy=gold?67:34;
  for(const [r,alpha] of [[38,'25'],[29,'4f'],[21,'ff']])oval(sx,sy,r,r,sun+alpha);
  if(night)for(const [x,y,r] of [[-10,4,4],[1,14,2],[12,-6,3]])oval(sx+x,sy+y,r,r,'#eecc84a6');
  puff(22,37,.92);puff(110,62,.45);puff(367,46,1);puff(225,65,.6);puff(405,12,.4);
  for(const [x,y,z] of [[103,28,7],[120,19,4],[127,33,5]])line([[x-z,y],[x-1,y,x,y+3],[x+2,y-1,x+z,y]],ink,1.7);
  for(let j=0;j<2;j++){
   c.save();if(j){c.translate(420,0);c.scale(-1,1)}
   line([[-1,65],[13,48,39,65],[60,82,81,74],[105,65,122,78],[175,84,188,91],[-1,90]],far+'a6');
   line([[-1,71],[32,56,55,81],[78,98],[-1,96]],night?'#535587':'#529ea0');
   c.restore()
  }
  rect(0,88,420,150,grad(87,238,deep,sea,tide));
  rect(0,88,420,1.3,foam+'b8');
  for(let i=0;i<160;i++){
   const x=rnd()*440-10,y=90+rnd()*148;
   oval(x,y,1.5+10*rnd(),.3+.7*rnd(),i%3?foam+'65':'#0d607529')
  }
  for(let j=0;j<14;j++)oval(sx+32*rnd()-16,90+j*2,4+12*rnd(),.7,sun+'af');
  function flower(x,y,r,tone){
   for(let j=0;j<5;j++)oval(x+Math.sin(j*turn/5)*r,y+Math.cos(j*turn/5)*r,r*.82,r*.82,tone);
   oval(x,y,r*.65,r*.65,'#ffbd3e')
  }
  function bush(x,y,z,fl=true){
   local(x,y,z,()=>{
    for(let i=-3;i<=3;i++){
     const a=i*.41,h=9+Math.cos(i*4)*2.2;
     oval(Math.sin(a)*h*.8,-Math.cos(a)*h*.8,4.2,h,grass[(i+4)%3],a)
    }
    if(fl){flower(-6,-8,2.6,'#fffceb');flower(4,-6,3,'#ff8192')}
   })
  }
  function palm(x,y,z,dir){
   local(x,y,z,()=>{
    c.scale(dir,1);
    line([[0,0],[0,-24,16,-52]],'#935133',6.8);
    line([[-1,-1],[-1,-24,15,-52]],'#ee9d53',4);
    for(let j=0;j<5;j++)line([[j*j*.52-2,-5-j*8],[j*j*.52+2,-4-j*8]],'#b8693c',1.4);
    c.translate(16,-52);
    for(const [i,[x,y]] of [[-28,17],[30,19],[-36,-1],[27,-9],[-16,-20],[9,-24]].entries()){
     line([[0,0],[x*.3,y-18,x,y],[x*.7,y-2,x*.61,y*.75],[x*.56,y*.55-5],[x*.51,y*.73],[x*.3,y*.57,0,2]],grass[i%3]);
     line([[0,0],[x*.44,y-10,x*.81,y-2]],'#16634b66',1)
    }
    for(const [x,y] of [[-3,4],[4,6],[0,0]])oval(x,y,4,4,'#ae623d')
   })
  }
  function beach(x,y,w,h,green){
   oval(x,y+6,w+11,h+6,'#08788442');oval(x,y+4,w+6,h+3,foam+'cc');
   oval(x,y+3,w+3,h,sand[0]);oval(x,y,w+2,h,sand[1]);oval(x,y-3,w,h-1,sand[2]);
   for(let j=0;j<27;j++){
    const z=rnd()*Math.PI;
    oval(x+Math.cos(z)*w*.89,y-4+Math.sin(z)*(h-2),1+rnd(),.72,'#bd723c66')
   }
   if(green){
    oval(x,y-6,w*.93,h*.88,grass[0]);oval(x,y-9,w*.93,h*.89,grass[1]);
    oval(x,y-11,w*.91,h*.85,grass[2]);oval(x-3,y-13,w*.83,h*.74,grass[3])
   }
  }
  function planks(x,y,n,v){
   local(x,y,1,()=>{
    if(v)c.rotate(Math.PI/2);
    rect(-3,-7,n*6,19,'#844932');
    for(let j=0;j<n;j++){
     const x=j*6-3;
     rect(x,-10,5.3,19,j%2?'#ed9960':'#f5b66d');
     rect(x,-9,.9,17,'#ffe6a7');
     for(const k of [-7,6])oval(x+2.8,k,.7,.7,'#784632')
    }
   })
  }
  // Each new shore appears on the postcard when its collection milestone is met.
  for(const j of [0,1]){
   const x=j?364:56,sgn=j?1:-1,unlocked=cap>(j?5:3);
   if(unlocked){
    beach(x,121,48,17,true);beach(x-sgn*7,197,52,19,false);
    planks(x-sgn*31,139,8,true);bush(x+sgn*33,118,.83);palm(x+sgn*32,192,.72,sgn);
    bush(x+sgn*25,199,.7);flower(x-sgn*26,206,2,'#ff9172')
   }else{
    beach(x+sgn*7,124,34,12,false);
    palm(x+sgn*5,118,.82,sgn);palm(x-sgn*4,119,.47,-sgn);bush(x,121,.8);
    for(let i=0;i<4;i++)oval(x+sgn*(i*7-8),194+i%2*4,7,4,foam+'7a')
   }
  }
  beach(210,170,121,37,true);
  // A little trail winds through the terraced lawn and ends at the jetty.
  line([[210,126],[171,148,208,160],[221,166,210,194]],sand[2],18);
  for(const [x,y] of [[195,148],[206,158],[214,170],[208,182]])oval(x,y,5.6,3,'#fff8ce');
  oval(210,132,66,18,grass[0]+'55');
  oval(210,127,64,16,grass[0]);rect(146,109,128,19,sand[0]);
  oval(210,124,64,15,sand[0]);oval(212,121,62,15,sand[1]);
  for(let i=0;i<19;i++){
   const a=i*.164;
   oval(210+Math.cos(a)*60,112+Math.sin(a)*15,3.8,9-(i%4),i%2?sand[0]:sand[1])
  }
  oval(210,113,66,17,grass[0]);oval(210,110,66,17,grass[1]);oval(210,106,66,17,grass[2]);
  oval(210,106,59,14,grass[3]);oval(210,108,42,9,sand[2]);
  for(const sg of [-1,1]){
   palm(210+sg*62,128,sg===1?.75:.86,sg);bush(210+sg*56,131,.86);
   bush(210+sg*104,165,1);bush(210+sg*89,178,.74);bush(210+sg*36,179,.74);
   for(let i=0;i<4;i++)flower(210+sg*(24+i*8),111+Math.sin(i)*3,1.7,i%2?'#ff7169':'#fffbd1');
   for(let i=0;i<4;i++)oval(210+sg*(45+i*9),187-i%2*4,2.4,1.2,'#fffaf2')
  }
  planks(210,193,6,true);
  for(const x of [198,222])for(const y of [199,222]){
   rect(x-2.5,y-7,5,12,'#975139');oval(x,y-7,2.5,1.7,'#ffdb92');
   rect(x-3,y-4,6,2,'#fff7ce')
  }
  if(night||gold)for(const [x,y] of [[168,121],[251,121],[198,191],[222,191],[102,171],[319,171]]){
   const halo=c.createRadialGradient(x,y,1,x,y,12);halo.addColorStop(0,'#fff1a6');halo.addColorStop(1,'#ffd25200');
   oval(x,y,12,12,halo);star(x,y,4,'#fff7ce')
  }
  // The sea has a little red dinghy, gulls and a scattered trail of glints.
  local(255,222,.76,()=>{
   oval(0,1,24,2,'#09799777');line([[0,-1],[0,-39]],'#a16146',2);
   line([[2,-38],[14,-35],[2,-31]],'#ff6552');
   line([[-2,-33],[-18,-10],[-2,-10]],'#ffffec');line([[2,-27],[15,-10],[2,-10]],'#ffbd45');
   line([[-23,-8],[22,-8],[15,0],[-15,0]],'#e85848');rect(-20,-7,40,2,'#ffeaaf')
  });
  for(const [x,y] of [[19,158],[31,222],[88,88],[124,211],[292,218],[382,145],[397,216],[63,164],[348,166]])star(x,y,3.6,foam);
  for(const [x,y] of [[18,176],[364,225],[148,221],[309,201],[49,148],[392,161]])line([[x-10,y],[x-5,y+4,x,y],[x+5,y+4,x+10,y]],foam+'cd',1.5);
  const labels=[];
  d.slots.forEach((id,i)=>{
   const item=all.get(id);if(!item)return;
   const art=figure(item);if(!art)return;
   const [x,y,size]=spots[i],scale=size/Math.max(art.width,art.height),w=art.width*scale,h=art.height*scale;
   oval(x,y-1,w*.49,4.6,'#4d364044');oval(x,y,w*.37,2.7,'#392b4542');
   c.save();c.imageSmoothingQuality='high';c.shadowColor='#17244c59';c.shadowBlur=4;c.shadowOffsetY=4;
   c.drawImage(art,x-w*.5,y-h,w,h);c.restore();labels.push(item.name)
  });
  c.restore();
  cv.setAttribute('aria-label','我的海岛 · '+hours[d.light]+(labels.length?' · '+labels.join('、'):''))
 }
 function preview(canvas){
  paint(canvas,readIsland().state,collection());return canvas
 }
 function open(preselect){
  const saved=readIsland(),all=collection(),undo=[];
  let d=saved.state,raw=saved.raw,warning=saved.warning||'',blocked=!!warning&&!saved.temporary;
  let from=-1,pick=all.has(preselect)?preselect:'',group=all.get(pick)?.group||'',page=pick?Math.floor([...all.values()].filter(a=>a.group===group).findIndex(a=>a.id===pick)/4):0;
  function persist(next,kind){
   if(kind!=='undo'){undo.push(d);if(undo.length>24)undo.shift()}
   d={v:1,rev:d.rev+1,light:next.light,slots:next.slots.slice()};
   const value=JSON.stringify(d);
   if(!blocked)try{
    if(vault9.getItem(key)!==raw){
     blocked=true;warning='其他窗口已更新海岛。本页改动仅可导出，重新打开可读取新布置。'
    }else{
     vault9.setItem(key,value);
     if(vault9.getItem(key)!==value)throw Error();
     raw=value;temporary=null;warning=''
    }
   }catch{
    // The legacy guest vault may already hold a volatile copy after a failed write.
    try{if(vault9.getItem(key)===value)raw=value}catch{}
    warning='未能存到本机。本次布置仅临时保留，请先保存海岛图片。';
    temporary={raw,state:d,warning}
   }
   from=-1;pick='';render();
   if(kind==='place'){emit('place');if(!reduce.matches)q('isleCanvas')?.animate?.([{filter:'brightness(1.2)'},{filter:'brightness(1)'}],{duration:400})}
  }
  function place(i){
   if(i>=capacity(all,d))return;
   if(pick){
    const slots=d.slots.slice();slots[i]=pick;persist({...d,slots},'place')
   }else if(from===i){from=-1;render()}
   else if(from>=0&&d.slots[from]){
    const slots=d.slots.slice();[slots[from],slots[i]]=[slots[i],slots[from]];persist({...d,slots},'place')
   }else{from=i;render()}
  }
  function chooseItem(id){
   pick=pick===id?'':id;
   if(from>=0&&pick)place(from);else render()
  }
  function exportView(){
   const cv=cv8(1260);cv.height=714;paint(cv,d,all);
   show('海岛明信片','<section id="isleExport"><img id="islePrint" class="vPicture" alt="海岛明信片"><p class="foot8">1260 × 714 像素 · 也可以长按图片保存</p><div class="actions"><button id="isleBack" class="dialogbtn">返回布置</button><a download id="isleDownload" class="cta">下载 PNG</a></div><button id="isleShare" class="textbtn">分享海岛</button></section>');
   const img=q('islePrint');img.src=cv.toDataURL('image/png');
   const link=q('isleDownload');
   offerPrint(link,img,'岛屿拼豆-我的海岛-'+hours[d.light]+'.png');link.onclick=()=>emit('save');
   q('isleBack').onclick=editor;q('isleShare').onclick=()=>journal20.share(cv,'我的海岛 · '+hours[d.light])
  }
  function inventory(){
   const allItems=[...all.values()],groups=[...new Set(allItems.map(a=>a.group))];
   const list=group?allItems.filter(a=>a.group===group):allItems;
   const per=4,last=Math.max(0,Math.ceil(list.length/per)-1);
   page=Math.max(0,Math.min(page,last));
   const picker=q('isleFilter'),row=q('isleItems');
   if(!picker.options.length){
    picker.add(new Option('全部作品',''));
    groups.forEach(g=>picker.add(new Option(g,g)));
    picker.hidden=groups.length<=1
   }
   picker.value=group;
   q('islePrev').disabled=page===0;q('isleNext').disabled=page===last;
   q('islePages').hidden=!last;
   q('islePage').textContent=(page+1)+' / '+(last+1);
   row.replaceChildren();
   for(const item of list.slice(page*per,page*per+per)){
    const b=button('isleItem','',()=>chooseItem(item.id));
    b.dataset.isleItem=item.id;b.setAttribute('aria-pressed',String(pick===item.id));b.title=item.name;
    const pic=figure(item),cv=cv8(160);
    if(pic){
     const k=150/Math.max(pic.width,pic.height),w=pic.width*k,h=pic.height*k;
     const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(pic,(160-w)/2,(160-h)/2,w,h)
    }
    const n=d.slots.filter(id=>id===item.id).length;
    b.append(cv,element('span','',item.name));
    if(n)b.append(element('small','',n===1?'在岛上':'×'+n));
    row.append(b)
   }
   if(list.length<=2){
    const hint=element('div','isleCollect',!all.size?'完成一幅拼豆就能布置海岛。':list.length===1?'完成拼豆，收集更多作品。\n同一幅可以放在不同位置。':'同一幅可以放在不同位置。');
    hint.style.gridColumn='span '+(4-list.length);row.append(hint)
   }
  }
  function render(){
   const cap=capacity(all,d),area=cap===3?'花屿':'月牙湾',missing=d.slots.filter(id=>id&&!all.has(id)).length;
   q('isleLevel').textContent=cap===7?'三片岛屿已开放':'再集 '+(need(cap)-all.size)+' 幅解锁'+area;
   q('isleCount').textContent=all.size+' 幅作品 · 已放 '+d.slots.filter(id=>all.has(id)).length+' / '+cap;
   const note=q('isleAlert');
   note.textContent=[warning,missing?missing+' 幅原作已不在图册，点问号可替换或收回。':''].filter(Boolean).join(' ');
   note.hidden=!note.textContent;
   q('isleUndo').disabled=!undo.length;
   q('isleRemove').hidden=from<0||!d.slots[from];
   q('isleCancel').hidden=from<0&&!pick;
   const chosen=all.get(pick)?.name;
   const text=chosen?'点 ＋ 摆放「'+chosen+'」，点已有作品可替换':from<0?'选作品，再点 ＋ 摆放。已放的作品可以拖动。':
    !d.slots[from]?'已选'+spots[from][3]+'，点下方作品摆放':'点另一处移动或交换，选作品替换';
   q('isleHint').textContent=text;
   for(const el of q('isleTime').children)el.setAttribute('aria-pressed',String(d.light===el.dataset.light));
   paint(q('isleCanvas'),d,all);
   for(const [i,b] of [...q('islePegs').children].entries()){
    const [x,y,z,label]=spots[i],id=d.slots[i],item=all.get(id);
    b.hidden=i>=cap;
    b.classList.toggle('filled',!!item);b.classList.toggle('absent',!!id&&!item);
    b.setAttribute('aria-pressed',String(i===from));
    b.setAttribute('aria-label',label+' · '+(item?.name||(id?'原作缺失':'空位')));
    b.style.left=x/4.2+'%';b.style.top=(y-(item?z*.46:15))/2.38+'%';
    b.style.setProperty('--peg',z/4.2+'%');
    b.textContent=item?'':id?'?':'＋'
   }
   inventory()
  }
  function editor(){
   show('我的海岛','<section id="isleEditor">'+
    '<div class="isleHeading"><b id="isleCount"></b><span id="isleLevel"></span></div>'+
    '<div id="isleMap"><canvas id="isleCanvas" width="1260" height="714"></canvas><div id="islePegs"></div></div>'+
    '<div class="isleBar"><div id="isleTime" aria-label="景致时段"></div><button id="isleUndo">↶ 撤销</button></div>'+
    '<div id="isleAlert" role="alert" hidden></div>'+
    '<div class="isleTools"><span id="isleHint" role="status"></span><button id="isleRemove">收回</button><button id="isleCancel">取消</button></div>'+
    '<div class="isleShelf"><b>作品匣</b><select id="isleFilter" aria-label="筛选作品"></select><div id="islePages"><button id="islePrev" aria-label="上一页">‹</button><span id="islePage"></span><button id="isleNext" aria-label="下一页">›</button></div></div>'+
    '<div id="isleItems"></div><div class="actions"><button id="isleDone" class="dialogbtn">完成布置</button><button class="cta" id="isleSave">保存海岛</button></div></section>');
   q('isleDone').onclick=closeDialog;
   q('isleSave').onclick=exportView;
   q('isleUndo').onclick=()=>{if(undo.length)persist(undo.pop(),'undo')};
   q('isleRemove').onclick=()=>{
    if(from<0)return;
    const slots=d.slots.slice();slots[from]=null;persist({...d,slots},'remove')
   };
   q('isleCancel').onclick=()=>{from=-1;pick='';render()};
   q('islePrev').onclick=()=>{page--;inventory()};
   q('isleNext').onclick=()=>{page++;inventory()};
   q('isleFilter').onchange=e=>{group=e.target.value;page=0;inventory()};
   for(const [k,label] of Object.entries(hours)){
    const b=button('',label,()=>{if(d.light!==k)persist({...d,light:k},'light')});
    b.dataset.light=k;q('isleTime').append(b)
   }
   const layer=q('islePegs');
   let drag=null;
   spots.forEach((spot,i)=>{
    const b=button('islePeg','',()=>place(i));b.dataset.isleSlot=i;
    layer.append(b);
    b.onpointerdown=e=>{
     if(!e.isPrimary||e.button||drag||!all.has(d.slots[i]))return;
     drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,i};b.setPointerCapture(e.pointerId)
    };
    b.onpointermove=e=>{
     if(drag?.pointer!==e.pointerId)return;
     const {x,y}=drag,dx=e.clientX-x,dy=e.clientY-y;
     if(!drag.ghost&&Math.hypot(dx,dy)>7){
      const ghost=cv8(200),img=figure(all.get(d.slots[i])),scale=200/Math.max(img.width,img.height);
      ghost.getContext('2d').drawImage(img,100-img.width*scale/2,100-img.height*scale/2,img.width*scale,img.height*scale);
      ghost.className='isleGhost';q('isleMap').append(ghost);drag.ghost=ghost
     }
     if(drag.ghost){
      const r=layer.getBoundingClientRect();
      drag.ghost.style.left=(e.clientX-r.left)+'px';drag.ghost.style.top=(e.clientY-r.top)+'px';
      let dest=-1,best=Infinity;
      for(const [k,target] of [...layer.children].entries()){
       const a=target.getBoundingClientRect(),dist=Math.hypot(e.clientX-a.x-a.width/2,e.clientY-a.y-a.height/2);
       if(k!==i&&!target.hidden&&dist<Math.max(31,r.width*.105)&&dist<best){best=dist;dest=k}
      }
      drag.dest=dest;
      [...layer.children].forEach((el,j)=>el.classList.toggle('over',j===dest))
     }
    };
    b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>{
     if(drag?.pointer!==e.pointerId)return;
     const {ghost,dest}=drag;drag=null;
     if(!ghost)return;
     ghost.remove();for(const el of layer.children)el.classList.remove('over');
     if(e.type==='pointerup'){
      // Pointer capture routes the synthetic click back to the starting peg.
      const release=()=>{layer.removeEventListener('click',stop,true);layer.removeEventListener('pointerdown',release,true)};
      const stop=ev=>{if(ev.detail)ev.stopImmediatePropagation();release()};
      layer.addEventListener('click',stop,{capture:true,once:true});
      layer.addEventListener('pointerdown',release,{capture:true,once:true});setTimeout(release,400);
      if(dest>=0){from=i;pick='';place(dest)}
     }
    }
   });
   render()
  }
  editor();emit('open')
 }
 return {open,preview,figure}
})();

// Each mini has an independent, hand-pixelled silhouette. A dot is an empty peg.
const minis20=(()=>{
 const raw=[
 ['山海异兽','fox','九尾灵狐','O..O.O..O OO.O.O.OO OOOO.OOOO .OOOWOOO. .OWWWWWO. .WWDWDWW. ..WWDWW.. ...WWW... ..OO.OO..'],
 ['山海异兽','bird','青鸾','....Y.... ...YMY... G..MMW..G MGMMDYO.G .MMMWMMM. ..GMMMG.. ...gMg... ..Mg.gM.. .MY...YM.'],
 ['山海异兽','dragon','小角龙','.Y...Y... .YGGGY... .GGGGG..G GGWDGGG.G GGWGCGG.G .GCCCGGG. ..GCCCGg. ..gg.gg..'],
 ['萌宠','bun','蜜桃兔','.WW...WW. .WPW.WPW. .WPW.WPW. .WWWWWWW. WWWWWWWWW WWDWWWDWW .WPWDWPW. ..WWWWW.. ...pWp...'],
 ['萌宠','pup','吐司犬','..OOOOO.. .OCCCCCO. ONCCCCCNO ONDCCCDNO ONCCWCCNO .CCWDWCC. ..CCpCC.. ...RRR...'],
 ['萌宠','mew','橘团子','O.......O OO.....OO OPOOOOOPO OOOoOoOOO OOOOOOOOO OODOWODOO .OPWDWPO. ..WWWWW..'],
 ['东方神话','lotus','莲台','....p.... .p.PWP.p. .PPWWWPP. ..PPWPP.. P..PPP..P .PPPPPPP. ...YYY... .GGG.GGG. ..g...g..'],
 ['东方神话','fan','芭蕉扇','...GGGG.. ..GMgMMG. .GMMgMMMG GMMMgMMMg gMMMgMMg. .ggNgMg.. ...Ngg... ..N...... .R.......'],
 ['东方神话','moon','月宫灯','....N.... ..YYYYY.. .rRRRRRr. rORYYYROr rORYWYROr .rRYYYRr. ..YYYYY.. ....R.... ...R.R...'],
 ['四季','spring','春樱','...PPP... P..PWP..P PPPPWPPPP .PWWYWWP. .PPWYWPP. ..PPWPP.. .PPP.PPP. ..P...P..'],
 ['四季','summer','夏日西瓜','......... RRRRRRRRR RDRRDRRDR .RRRRRRR. G.RDRDR.G GGWWWWWGG .ggggggg. ...ggg...'],
 ['四季','autumn','秋枫','....R.... ...ORO... .R.ORO.R. .ROOROOR. ORRRRRRRO .ORRRRRO. ..RRNRR.. ....N.... ...N.....'],
 ['四季','winter','冬雪','....B.... .A.BBB.A. ..A.B.A.. .B.ABA.B. BBBBWBBBB .B.ABA.B. ..A.B.A.. .A.BBB.A. ....B....'],
 ['奇幻冒险','gem','海蓝宝','..AAAAA.. .AWABABA. AbAABAABb bbbbbbbbb .BbAAAbB. ..BbAbB.. ...BbB... ....b....'],
 ['奇幻冒险','hat','星尘帽','.....Vvv. ....VV..Y ...VVV... ...VYVV.. ..VVVVV.. ..YYYYYY. .VVVVVVV. bbbbbbbbb'],
 ['奇幻冒险','key','琥珀钥匙','..YYY.... .Y...Y... .Y.W.Y... .Y...Y... ..YYY.... .....Y.Y. ......Y.. .....Y.Y. ........Y']
 ];
 const minis=new Map();
 for(const [group,key,name,str] of raw){
  const rows=str.split(' '),n=9,keys=[...new Set(str.replace(/[. ]/g,''))],pal=keys.map(ch=>palette[ch]);
  if(rows.length>9||rows.some(row=>row.length!==9)||pal.includes(undefined))throw Error('小图尺寸 '+key);
  const map=rows.join('').padEnd(n*n,'.').split('').map(ch=>keys.indexOf(ch));
  minis.set(key,{group,key,name,n,pal,map,parts:['上部','中部','下部']})
 }
 return minis
})();

// This literal is only flipped in memory by the optional same-origin server.


// telemetry
const served20=/*SERVICE20*/false;
const research20=(()=>{
 const key='ib.research.optin.20';
 const day=()=>Math.floor((Date.now()+28800000)/86400000);
 const read=()=>{try{const d=JSON.parse(IB.browser.storage().getItem(key));return d?.version===1&&d.days?d:null}catch{return null}};
 let log=read(),watch=null;
 function toggle(){
  if(log){IB.browser.storage().removeItem(key);log=null}
  else{
   const blank={version:1,first:null,days:{},completed:0,second:false,decor:0,downloads:0,placed:0};
   IB.browser.storage().setItem(key,JSON.stringify(blank));log=blank
  }
 }
 function event(kind,work){
  if(!log)return;
  try{
   if(!read()){log=null;return}
   const n=day();
   if(kind==='move'){
    log.days[n]=1;log.first??=n;log.moves31=(log.moves31||0)+1
   }else if(['dailyStarted41','dailySolved41','dailyShare41','dailyInvited41'].includes(kind)||kind==='tideStarted'||kind==='tideWon'||kind==='shareOpened'||kind==='inviteMove'){
    log[kind]=(log[kind]||0)+1
   }else if(kind==='place'){
    log.first??=n;log.days[n]=1;
    if(log.completed&&work!==log.after)log.second=true;
    log.placed++
   }else if(kind==='finish'){
    if(!log.completed)log.after=work;
    if(/^patch-/.test(work)&&!log.run)log.run={start:Date.now(),additional:0};
    else if(log.run&&/^(patch|weave)-/.test(work)&&Date.now()-log.run.start<=300000)log.run.additional++;
    log.completed++
   }else if(kind==='decor-place')log.decor++;
   else if(kind==='decor-save')log.downloads++;
   else return;
   for(const k of Object.keys(log.days))if(n-Number(k)>90&&Number(k)!==log.first+1)delete log.days[k];
   IB.browser.storage().setItem(key,JSON.stringify(log))
  }catch{log=null}
 }
 function enter(t,sheet){
  watch=null;
  if(!log||log.resume||!t.mosaic||t.simple||lens8<0||!sheet.order.length)return;
  const st=stat8(t,sheet);if(st.done)return;
  watch={t,base:st.ok};log.resume={start:Date.now(),done:false};
  try{if(read())IB.browser.storage().setItem(key,JSON.stringify(log))}catch{}
 }
 function observe(t,sheet){
  if(!log?.resume||watch?.t!==t||log.resume.done||Date.now()-log.resume.start>60000)return;
  const a=stat8(t,sheet);
  if(a.done||a.ok-watch.base>=3){
   log.resume.done=true;
   try{if(read())IB.browser.storage().setItem(key,JSON.stringify(log))}catch{}
  }
 }
 function summary(){
  if(!log)return null;
  return {puzzles41:[log.dailyStarted41||0,log.dailySolved41||0,log.dailyShare41||0,log.dailyInvited41||0],tide:[log.tideStarted||0,log.tideWon||0,log.shareOpened||0,log.inviteMove||0],firstTouchDay:log.first,activeDays:Object.keys(log.days).length,completed:log.completed,second:log.second,
   d1:log.first===null||day()<=log.first+1&&!log.days[log.first+1]?null:!!log.days[log.first+1],
   decor:log.decor,saveClicks:log.downloads,asOf:day(),
   zoom:!log.resume?'待续拼':log.resume.done?'达成':Date.now()-log.resume.start>60000?'未达成':'观察中',
   more:!log.run?'待首通':log.run.additional>=2?'达成':Date.now()-log.run.start>300000?'未达成':'观察中'}
 }
 return {summary,toggle,event,enter,observe}
})();


// saves
const backup20=(()=>{
 const mark='ib.infinite.v1.';
 const owned=k=>k.startsWith(mark)&&/^(?:sail\.1\.(?:state|page\.\d+|mosaic\.[a-z0-9-]{1,45}\.\d+\.[0-8]|(?:photo81|patches|riddles|islet|weave)\.v1)|island-beads\.(?:v[12]|(?:mystery|tide|restore|studio|blocks)\.v1|calendar\.9|paper\.8|visitor\.9))$/.test(k.slice(mark.length));
 const error=msg=>{throw Error(msg)};
 const obj=a=>a&&typeof a==='object'&&!Array.isArray(a);
 const parse=value=>JSON.parse(value,(k,v)=>{
   if(['__proto__','prototype','constructor','password','cookie','token','authorization'].includes(k)||/[<>]/.test(k)||typeof v==='string'&&/[<>]/.test(v))error('备份中含有不支持的字段。');
   return v
 });
 function check(data){
  if(!obj(data)||data.format!=='islands/2'||!Number.isSafeInteger(data.time)||!obj(data.files)||!data.files[mark+head]||Object.keys(data.files).length>2048)error('请选择完整的岛屿拼豆进度文件。');
  for(const [key,value] of Object.entries(data.files)){
   if(!owned(key)||typeof value!=='string')error('备份中含有无关文件。');
   const v=parse(value);
   if(key.endsWith('photo81.v1')){
    if(!Array.isArray(v)||v.length>16||new Set(v.map(t=>t.id)).size!==v.length||v.some(t=>!/^p81[a-z0-9]{3,36}$/.test(t.id)||readPhoto8(t)?.n!==81))error('照片图纸格式有误。')
   }else if(key===mark+head){
    if(!obj(v)||v.v!==1||!validIsland(v)||!Array.isArray(v.recent)||!v.recent.every(validIsland)||!Number.isSafeInteger(v.seed)||!Number.isSafeInteger(v.rev)||!obj(v.cards)||!obj(v.post)||!obj(v.drafts)||v.free20&&!obj(v.free20))error('航线存档有误。');
    if(!tide31.valid(v.tide31)||!validTide41(v.tide41))error('每日同题记录格式有误。');
    const d=v.studio;
    if(d&&(!obj(d)||d.v!==1||!['sets','route','mail','prizes','flags'].every(k=>obj(d[k]))||!['patch','weave','riddle','photos'].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)||Object.values(d.prizes).some(a=>!obj(a)||typeof a.name!=='string'||!a.art)))error('工坊存档有误。');
    if(v.free20&&Object.values(v.free20).some(a=>!obj(a)||!Number.isSafeInteger(a.i)||!(a.type==='side'?allKeys.includes(a.key):minis20.has(a.key))))error('作品存档有误。')
   }else if(key.includes('.mosaic.')){
    if(!Array.isArray(v?.cells)||v.cells.length!==729||v.cells.some(i=>!Number.isInteger(i)||i< -1||i>9)||!Array.isArray(v.order))error('分区存档有误。')
   }else if(key.includes('.page.')){if(!Array.isArray(v))error('岛册格式有误。')}
   else if(!obj(v))error('备份内容不完整。')
  }
  return data
 }
 function diskFiles(){
  const files={};
  for(const k of Object.keys(IB.browser.storage()))if(owned(k))files[k]=IB.browser.storage().getItem(k);
  return files
 }
 function pack(){
  let files={};try{files=diskFiles()}catch{if(!pending20.size)error('无法读取此浏览器的本机进度。')}
  for(const [k,r] of pending20)if(owned(mark+k))files[mark+k]=r.value;
  if(!damaged&&!conflict)files[mark+head]=JSON.stringify(s);
  return check({format:'islands/2',time:Date.now(),files})
 }
 function download(){
  try{
   const data=pack(),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
   journal20.download(url,'岛屿拼豆-进度-'+data.time+'.json');setTimeout(()=>URL.revokeObjectURL(url),60000)
  }catch(e){journal20.toast('导出失败 · '+e.message)}
 }
 function restore(data){
  check(data);
  if(conflict||pending20.size)error('请先处理未保存进度或其他窗口的变更。');
  const old=diskFiles(),files=data.files;
  if(!damaged&&old[mark+head]&&parse(old[mark+head]).rev!==s.rev)error('本机进度已变化，请刷新。');
  const next=parse(files[mark+head]);
  next.rev=Math.max(next.rev,Number(s.rev)||0)+1;
  files[mark+head]=JSON.stringify(next);
  const write=f=>{for(const k of Object.keys(IB.browser.storage()))if(owned(k)&&!Object.hasOwn(f,k))IB.browser.storage().removeItem(k);
   for(const [k,v] of Object.entries(f))if(IB.browser.storage().getItem(k)!==v)IB.browser.storage().setItem(k,v)};
  try{
   write(files);for(const [k,v] of Object.entries(files))if(IB.browser.storage().getItem(k)!==v)error('进度校验未通过')
  }catch{
   try{write(old)}catch{error('恢复中断，请保留导出的本机副本并检查浏览器存储空间。')}
   error('本机空间不足或不可写，已撤销恢复。')
  }
  trial30.update('invalid');location.reload()
 }
 function review(data,from){
  check(data);
  const snapshot=parse(data.files[mark+head]),len=Object.keys(data.files).length;
  show('恢复进度？','<div id="restore20" class="account20"></div>');
  const box=q('restore20'),note=element('p','status20','');
  box.append(element('p','info20',from+' · 第 '+snapshot.i+' 座岛 · '+len+' 份记录 · '+new Date(data.time).toLocaleString('zh-CN')),
   element('p','','确认后替换本机航线、单图、照片和挑战进度，不影响场景与 3D。建议先导出旧进度。'),
   hub20.act('saveOld20','先导出本机副本',download),note);
  const row=element('div','buttons20');
  row.append(hub20.act('cancelRestore20','取消',open),hub20.act('confirmRestore20','确认替换本机',()=>{try{restore(data)}catch(e){note.textContent=e.message}},'soft20 danger20'));box.append(row)
 }
 let warning;
 function dirty(){
  const show=!!pending20.size;
  if(!warning){
   warning=element('div','saveWarn20');warning.id='saveWarn20';warning.setAttribute('role','alert');
   const retry=button('','重试',()=>{
    if(!conflict&&!damaged&&(!read(head)||read(head).rev===s.rev)&&vault9.retry20()){
     commit();if(!pending20.size&&!conflict){
      document.dispatchEvent(new Event('ib20retry'));dirty();
      const tip=q('mPanel')?.querySelector('.mSub');if(tip)tip.textContent='已将进度写入本机。';
      journal20.toast('本机进度已保存');return
     }
    }
    warning.firstChild.textContent='仍未保存，请先导出进度'
   });
   retry.id='retry20';
   const out=button('','导出进度',download);out.id='exportDirty20';
   warning.append(element('span','','有进度未保存'),retry,out)
  }
  warning.hidden=!show;
  if(show){
   const host=dialog.open?dialog:document.body;if(warning.parentNode!==host)host.append(warning);
   let amount=0;
   for(const [k,r] of pending20)if(k.includes('.mosaic.'))try{
    const a=JSON.parse(r.value).cells,b=JSON.parse(r.base||'null')?.cells;
    amount+=a.filter((v,i)=>v!==(b?.[i]??-1)).length
   }catch{}
   warning.firstChild.textContent=amount?'有 '+amount+' 颗还没存好':'有进度尚未保存'
  }
 }
 function boot(){
  document.addEventListener('ib20dirty',dirty);document.addEventListener('ib20modal',dirty);dialog.addEventListener('close',dirty);dirty();
  window.addEventListener('pagehide',()=>{if(active8&&pen8)finish8()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active8&&pen8)finish8()})
 }
 async function request(path,method='GET',doc,user){
  if(!served20)error('当前为离线版。');
  const headers={'X-Island':'20'};
  if(doc)headers['Content-Type']='application/json';
  if(user)headers['X-Island-User']=encodeURIComponent(user);
  const r=await fetch('/api/v2/'+path,{method,headers,credentials:'same-origin',redirect:'error',cache:'no-store',
    signal:AbortSignal.timeout(16000),body:doc?JSON.stringify(doc):undefined});
  const body=await r.json();if(!r.ok||!body.ok)error(body.error||'服务不可用。');
  return body
 }
 function open(){
  show('我的进度','<section class="account20"><div id="sync20"></div><p class="status20" id="status20" role="status"></p><div id="local20"></div></section>');
  const box=q('sync20'),local=q('local20'),status=q('status20');
  const note=(t,css='')=>element('p',css,t);
  const action=(id,label,run,cls='')=>hub20.act(id,label,async e=>{
    if(box.ariaBusy==='true')return;
    const b=e.currentTarget;b.disabled=true;box.ariaBusy='true';status.textContent='';
    try{await run()}catch(e){status.textContent=e.message||'连接失败，请稍后重试。'}
    finally{b.disabled=false;box.ariaBusy='false'}
   },'soft20 '+cls);
  function row(...buttons){const r=element('div','buttons20');r.append(...buttons);return r}
  const file=element('input','');file.type='file';file.id='loadBackup20';file.accept='.json,application/json';file.hidden=true;
  file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   try{if(f.size>8388608)error('备份文件超过 8 MB。');const d=parse(await f.text());if(box.isConnected)review(d,'本机备份')}
   catch(e){status.textContent='未替换本机进度。'+e.message}finally{file.value=''}
  };
  local.append(element('h4','','本机进度 · 第 '+s.i+' 座岛'),note('包含航线、单图、照片图纸和挑战。场景与 3D 单独存档。'),
   row(action('export20','导出进度',download,'primary20'),action('import20','恢复备份',()=>file.click())),file);
  const lab=element('div','');local.append(lab);
  function labView(){
   const x=research20.summary();
   lab.replaceChildren(element('h4','','本机游玩记录 · 可选'),note(x?'落豆或摆块活跃 '+x.activeDays+' 天 · 完成 '+x.completed+' 次 · 下一幅落豆 '+(x.second?'有':'尚无')+' · 次日落豆或摆块 '+(x.d1===null?'待观察':x.d1?'有':'未记录到')+' · 摆放 '+x.decor+' 次。放大续拼 60 秒内净增 3 颗正确豆或完成本区，'+x.zoom+'。普通拼块首通后 5 分钟再过两关，'+x.more+'。每日谜画首次落豆、首解、打开分享、受邀后落豆分别记录 '+x.puzzles41.join(' / ')+' 次。旧同题记录 '+x.tide.join(' / ')+' 次。':'只在此浏览器记录落豆、拼块、完工、续拼、布置和同题互动次数。不上传、不含个人信息，不进入备份。'),
    action('metrics20',x?'关闭并清空记录':'开启本机记录',()=>{research20.toggle();labView()}))
  }
  labView();
  const first30=element('div','');local.append(first30);light30.controls(first30);
  if(!served20){
   box.append(note('进度保存在当前浏览器。换设备或清除浏览器数据前，请先导出备份。','info20'));return
  }
  function render(a){
   if(!box.isConnected)return;
   box.replaceChildren();
   const username=a.user?.username;
   if(!username){
    const name=element('input',''),pass=element('input','');
    name.id='user20';name.placeholder='用户名（3–24 个汉字、字母、数字或下划线）';name.autocomplete='username';name.setAttribute('aria-label','游戏用户名');
    pass.id='pass20';pass.placeholder='密码（10–100 个字符）';pass.type='password';pass.autocomplete='current-password';pass.setAttribute('aria-label','密码');
    const auth=kind=>async()=>{const session=await request(kind,'POST',{username:name.value.trim(),password:pass.value});pass.value='';render(session)};
    box.append(note('登录不会自动覆盖进度。当前浏览器上的游客存档由此设备共享。'),name,pass,
      row(action('login20','登录',auth('login'),'primary20'),action('register20','注册游戏账号',auth('register'))));
    return
   }
   const snapshot=a.rev?'云进度 v'+a.rev+' · '+new Date(a.updatedAt).toLocaleString('zh-CN'):'还没有云进度';
   const head=element('h4','',username+' · '+snapshot);
   const upload=action('upload20','备份到云端',async()=>{
    const data=pack();
    if(!confirm('把本机全部游戏进度和简化照片图纸上传到「'+username+'」？'+(a.rev?'将替换云进度 v'+a.rev+'。':'')))return;
    const result=await request('save','PUT',{expectedRev:a.rev,data},username);render({...a,...result});status.textContent='云备份已写入 v'+result.rev
   },'primary20');
   const fetchSave=action('receive20','恢复云进度',async()=>{
    const r=await request('save','GET',null,username);
    if(box.isConnected&&r.data)review(r.data,username+' · 云进度 v'+r.rev)
   });
   fetchSave.disabled=!a.rev;
   const logout=action('logout20','退出账号',async()=>{render(await request('logout','POST',{},username))});
   const remove=action('delete20','注销账号',async()=>{
    const pass=element('input','');pass.type='password';pass.autocomplete='current-password';pass.placeholder='输入当前密码确认注销';pass.setAttribute('aria-label',pass.placeholder);
    const yes=action('reallyDelete20','永久删除账号',async()=>{
     if(!pass.value)error('请输入当前密码');
     if(!confirm('永久注销账号「'+username+'」并删除云进度？'))return;
     const session=await request('account','DELETE',{password:pass.value},username);pass.value='';render(session);status.textContent='已注销云账号。'
    },'danger20');
    box.replaceChildren(note('注销会永久删除账号与云进度，保留本机进度。'),pass,row(action('backAccount20','取消',()=>render(a)),yes))
   },'danger20');
   box.append(head,note('操作前请确认这是你的本机进度。未开启自动同步，退出后本机进度仍保留。'),row(upload,fetchSave),row(action('refresh20','刷新',open),logout,remove));
   if(!a.sandbox)return;
   const demo=element('div','info20');box.append(demo);
   const simulate=kind=>async()=>{
    const id=crypto.randomUUID();
    if(!confirm(kind==='ad'?'模拟看完一段可选广告，获得 1 枚星贝？没有广告请求。':'模拟解锁晚霞相框？不扣款、不产生订单。'))return;
    render(await request('demo','POST',{kind,requestId:id},username))
   };
   const theme=action('theme20',a.demo.theme?'已试用晚霞框':'试用晚霞相框',simulate('theme'));theme.disabled=a.demo.theme;
   demo.append(note('仅本机演练 · 不计收入 · 星贝 '+a.demo.tokens+' 枚'),row(action('ad20','模拟激励完成',simulate('ad')),theme));
   if(a.demo.tokens||a.demo.theme){
    const card=cv8(1356);card.height=810;
    const c=card.getContext('2d'),g=c.createLinearGradient(0,0,0,810);
    g.addColorStop(0,a.demo.theme?'#563c89':'#037b9f');g.addColorStop(1,a.demo.theme?'#ffab6d':'#58dbb4');c.fillStyle=g;c.fillRect(0,0,1356,810);
    const p=cv8(1260);p.height=714;islet20.preview(p);c.drawImage(p,48,48);
    for(let i=0;i<Math.min(10,a.demo.tokens);i++)sparkle(c,1050+30*i,24,13,'#ffe169');
    card.style.width='100%';demo.append(card,action('frame20','保存试用相框',()=>journal20.download(card.toDataURL(),'试用海岛.png')))
   }
  }
  box.append(note('正在读取账号…'));
  request('session').then(render).catch(()=>{box.textContent='账号服务未连接，仍可使用本机进度。'})
 }
 return {open,boot,pack,check}
})();

// The journal follows the voyage revision. No photos, accounts or logins are copied into it.
// Route sketches are independent of the alternate route they came from.


// journal
const journal20=(()=>{
 const tiers=[['海岛新手',0],['拾贝人',1],['彩豆学徒',3],['筑岛师',6],['海风匠人',10],['星河藏家',18],['群岛艺术家',30]];
 const finishes=[['原色',0,0],['珍珠',1,1],['水晶',2,3],['夜光',4,5],['金属',5,8],['彩虹',6,12],['流星',7,18]];
 const store=()=>s.studio;
 const all=()=>Object.entries(s.free20||{});
 const knownArt=(a)=>a&&Number.isInteger(a.n)&&a.n>=1&&a.n<=81&&Array.isArray(a.map)&&a.map.length===a.n*a.n&&Array.isArray(a.pal)&&a.pal.length<=10&&a.pal.every(x=>/^#[0-9a-f]{6}$/i.test(x))&&a.map.every(i=>Number.isInteger(i)&&i>=-1&&i<a.pal.length);
 const starter=()=>({v:1,sets:{},route:{},mail:{},patch:0,riddle:0,weave:0,prizes:{},title:-1,mat:null,flags:{},extra:0,photos:0});
 let toastTimer;
 function toast(msg){
  let el=q('pop20');if(!el){el=element('div','');el.id='pop20';el.setAttribute('role','status')}
  (dialog.open?dialog:document.body).append(el);el.textContent=msg;el.hidden=false;el.getAnimations?.().forEach(a=>a.cancel());
  if(!reduce.matches)el.animate?.([{opacity:0,transform:'translate(-50%,12px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:220});
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true},2300)
 }
 function boot(){
  if(!s.studio||s.studio.v!==1){s.studio=starter();
   for(const v of [...s.recent,s])for(const k of [v.place,v.friend])if(k)store().route[k]=v.i;
   for(const k of cast)if(s.cards[k])store().mail[k]=1;
   for(const id of [...order13,...order13.map(k=>k+'-27')]){
    if(!s.large||!Object.hasOwn(s.large,id)||!originals11[id])continue;
    if(record13(id).complete)store().sets[id]=1
   }
   for(const [k,key] of [['patch','patches'],['riddle','riddles'],['weave','weave']]){
    const g=read(prefix+key+'.v1');if(Number.isSafeInteger(g?.level)&&g.level>0)store()[k]=g.level-1+Number(!!(g.won||g.best))
   }
   store().photos=photos14.countWall();
   if(store().photos||Object.keys(store().sets).some(id=>originals11[id]?.art.n===81))Object.assign(store().flags,{half:true,zone:true,full:true,tile:true})
  }
  const d=store();
  if(!d.route||!d.sets||!d.flags||!d.prizes||!d.mail){damaged=true;s.studio=starter()}
  if(finishes.some(([,k,min])=>k===store().mat&&points()>=min))finish20=store().mat;
  document.addEventListener('ib20gain',e=>{const {kind,id,level}=e.detail;if(kind==='weave'&&order13.includes(id))gain(kind,id,level)});
  document.addEventListener('ib20decor',e=>{
   const k=e.detail.kind;research20.event('decor-'+k);
   if(k==='place'&&!store().flags.placed){store().flags.placed=true;commit()}
  });
  dialog.addEventListener('close',()=>{if(q('islePreview20')&&!dom.hidden)islet20.preview(q('islePreview20'))});
 }
 function archive(except){
  for(const [key,r] of Object.entries(s.drafts)){
   if(key===except||!allKeys.includes(key)||(!r.bare?.order?.length&&!r.trace?.order?.length))continue;
   (s.free20??={})['side-'+s.i+'-'+key]={type:'side',key,i:s.i,record:r}
  }
 }
 function source(a){return a?.type==='side'&&allKeys.includes(a.key)?grid(a.key,a.i,s.seed):minis20.get(a?.key)}
 function resume(key){
  const a=s.free20?.[key],pic=source(a);if(!pic)return false;
  const t={...pic,labels:photoLabels8(pic.pal),voyage:true,post:false,extra20:true,key,id:'free-'+key,island:a.i};
  s.playing={extra:key};s.screen='book';start8(t,record(t).method);return true
 }
 function mini(key){
  if(!minis20.has(key))return;
  const id='set-'+key;(s.free20??={})[id]??={type:'set',key,i:s.i};resume(id)
 }
 function finishExtra(t){
  const a=s.free20[t.key];
  if(a.type==='side'){
   store().route[a.key]??=a.i;
   toast('自由作品已收好 · 航线不变')
  }else if(!store().sets[t.key]){
   store().sets[t.key]=1;toast(minis20.get(a.key).name+' · 已收入系列')
  }
  research20.event('finish',t.id);delete s.free20[t.key];records.delete(t.id)
 }
 function points(){
  const d=store();
  return 2*(s.i-1)+Number(!!s.place)+Number(!!s.friend)+Object.keys(d.mail).length+
   d.patch+d.riddle+d.weave+Object.keys(d.sets).reduce((n,k)=>n+(originals11[k]?.art.n===81?5:1),0)+d.photos*5+
   Number(!!d.flags.placed)+Number(!!d.flags.zone)+Number(!!d.flags.half)
 }
 const level=()=>tiers.findLastIndex(([,v])=>v<=points());
 const title=()=>{const a=store().title;return a>=0&&a<=level()?tiers[a][0]:tiers[level()][0]};
 function earn(kind,key,i,t){
  if(kind==='mail')store().mail[key]=1;else store().route[key]??=i;
  research20.event('finish',t.id);
  if(kind==='mail'||i!==1)toast('已收好'+t.name+' · 可在我的海岛摆放')
 }
 function gain(kind,id,n,art){
  const d=store();if(!Number.isSafeInteger(n)||n<=d[kind])return;
  d[kind]=n;
  const stamp=kind+'-'+(kind==='riddle'?((n-1)%12):id);
  if(kind==='riddle'){
   const pal=[...new Set([...art.dots].filter(v=>v!=='.').map(v=>riddleInk[v]))];
   art={n:art.n,pal,map:[...art.dots].map(v=>v==='.'?-1:pal.indexOf(riddleInk[v]))}
  }else if(kind==='weave')art=originals11[id].small;
  // Preserve the first earned motif in each group. Already placed objects never change.
  if(knownArt(art)&&!d.prizes[stamp])d.prizes[stamp]={art:{n:art.n,pal:art.pal,map:art.map},name:kind==='riddle'?id:originals11[id].short+(kind==='weave'?'织画':'拼块')};
  research20.event('finish',kind+'-'+n);commit();toast('第 '+n+' 关完成 · 成长 +1')
 }
 function milestones(g,t,rec){
  rec.changed20=false;
  if(!rec.bare.order.length)return;
  const d=store(),sheet=rec.bare;
  let message='';
  if(!g.simple){
   for(let j=0;j<9;j++){
    if((sheet.stamps20||0)&1<<j)continue;
    let occupied=false,ok=true;
    for(let k=0;k<81;k++){
     const i=(Math.floor(j/3)*9+Math.floor(k/9))*27+j%3*9+k%9;
     if(t.map[i]!==sheet.cells[i]){ok=false;break}
     if(t.map[i]>=0)occupied=true
    }
    if(ok&&occupied){sheet.stamps20=(sheet.stamps20||0)|1<<j;d.flags.tile=true;message='✦  '+regionNames[j]+'小格拼好啦'}
   }
   if(rec.medal&&!sheet.done20){d.flags.zone=sheet.done20=true;message='分区完成 · '+regionNames[t.segment]}
   if(!sheet.half20&&g.tiles.reduce((n,p)=>n+regionRecord11(p).bare.order.length,0)>=Math.ceil(g.total/2)&&summary11(g).n>=Math.ceil(g.total/2)){
    const first=!g.tiles.some(v=>regionRecord11(v).bare.half20);
    d.flags.half=sheet.half20=true;
    if(first)message='拼到一半啦 · 去分区页保存纪念图'
   }
  }
  if(rec.medal&&summary11(g).complete){
   if(!sheet.full20){
    if(g.photo){if(!g.tiles.some(v=>regionRecord11(v).bare.full20))d.photos++}
    else d.sets[g.id]=1;
    sheet.full20=true;
    if(!g.simple)d.flags.full=true;
    research20.event('finish','art-'+g.id);message=g.simple?'作品已收进岛册':'整幅完成 · 获得「大图匠人」徽章'
   }
  }
  if(message)toast(message)
 }
 function stroke(t,sheet,line){
  if(t.mosaic){regionRecord11(t).changed20=true;research20.observe(t,sheet)}
  const k=line.find(([i])=>sheet.cells[i]>=0)?.[0];
  if(k===undefined)return;
  focus31.note(t);light30.beadEvent(t);
  research20.event('place',t.mosaic?'art-'+t.key:t.id);
  if(finish20===7&&!reduce.matches){
   const [ox,oy,n]=view8(),b=board8.getBoundingClientRect(),r=b.width/n,x=k%t.n-ox,y=Math.floor(k/t.n)-oy;
   if(x>=0&&y>=0&&x<n&&y<n){
    const glint=element('span','glint20','✦');
    Object.assign(glint.style,{left:b.left+(x+.2)*r+'px',top:b.top+y*r+'px',fontSize:Math.max(16,r*.73)+'px'});
    document.body.append(glint);setTimeout(()=>glint.remove(),750)
   }
  }
 }
 function items(){
  const d=store(),a=new Map();
  const add=(id,name,art,group)=>{if(knownArt(art)&&!a.has(id))a.set(id,{id,name,art,group})};
  const tower=grid('tower',1,s.seed);tower.pal=tower.pal.map(c=>c===palette.R?'#1a9fc1':c===palette.r?'#185690':c);add('welcome','蓝湾灯塔',tower,'初遇');
  for(const one of tide31.collectibles())add(one.id,one.name,one.art,'每日');
  for(const [k,i] of Object.entries(d.route))if(allKeys.includes(k)){const g=grid(k,i,s.seed);add('route-'+k,g.name,g,'航线')}
  for(const k of cast)if(d.mail[k]||s.cards[k]){const g=grid(k,0,s.seed);add('mail-'+k,g.name,g,'来信')}
  for(const [k,v] of Object.entries(d.prizes))add(k,v.name,v.art,'挑战');
  for(const id of Object.keys(d.sets)){
   const a=originals11[id]?.art||minis20.get(id.replace(/^set-/,''));if(a)add('work-'+id,a.name,a,'图鉴')
  }
  for(const g of photos14.albums())if(summary11(g).complete)add('photo-'+g.id,g.art.name,g.art,'相册');
  for(const a of custom8)if(complete8(a))add('photo-'+a.id,a.name,a,'相册');
  for(const g of chart8)if(complete8(g))add('classic-'+g.id,g.name,g,'经典');
  return [...a.values()]
 }
 function download(href,name){
  const a=element('a','');a.href=href;a.download=name;document.body.append(a);a.click();a.remove()
 }
 function share(cv,name){
  // No network or public link. A share sheet is opened only by a user's tap.
  const filename=name.replace(/[\\/:*?"<>|]/g,'-')+'.png',uri=cv.toDataURL('image/png');
  try{
   const bytes=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0));
   const files=[new File([bytes],filename,{type:'image/png'})];
   if(IB.browser.canShare({files})&&IB.browser.shareAvailable()){
    IB.browser.share({title:name,files}).catch(e=>{if(e.name!=='AbortError')download(uri,filename)});return
   }
  }catch{}
  download(uri,filename)
 }
 function memento(g,a){
  const cv=cv8(1350);cv.height=1530;const c=cv.getContext('2d');
  c.fillStyle='#fff8e8';c.fillRect(0,0,1350,1530);
  const face=cv8(1242);front8(g.art,a,face);c.drawImage(face,54,54);
  c.fillStyle='#17576b';c.font='bold 54px sans-serif';c.fillText(g.art.name,64,1390,1200);
  c.font='bold 36px sans-serif';c.fillStyle='#008d85';c.fillText('岛屿拼豆    ·    半程留影     /     '+a.n+' 颗',64,1462);
  download(cv.toDataURL(),'半程留影-'+g.art.name+'.png')
 }
 const open=tab=>hub20.journal(tab);
 return {boot,toast,open,enter:research20.enter,points,level,title,tiers,finishes,items,share,download,archive,resume,finishExtra,earn,gain,stroke,milestones,memento,source,all,mini}
})();



// profileViews
const hub20=(()=>{
 const j=journal20;
 const act=(id,txt,fn,cls='soft20')=>{const b=button(cls,txt,fn);if(id)b.id=id;return b};
 const icon20=(path)=>'<svg viewBox="0 0 32 32" fill="none" stroke="#184763" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" aria-hidden="true">'+path+'</svg>';
 function profile(){
  const b=act('v-profile','',()=>backup20.open(),'raised');
  b.setAttribute('aria-label','我的账号与进度备份');b.title='我的账号与进度备份';
  b.innerHTML=icon20('<path d="M4 27q0-9 12-9t12 9Z" fill="#69ddcc"/><circle cx="16" cy="11" r="6.7" fill="#ffce7d"/>');return b
 }
 function isle(){
  const b=act('isleDoor','',islet20.open,'isleDoor20');
  b.innerHTML=icon20('<path d="M3 26q13-13 26 0M15 20q4-5 1-11" fill="#ffe465"/><path d="M16 9q6-10 14 0l-9 1q7 1 6 8l-11-8L6 17q-1-6 6-8L3 8q6-8 13 1Z" fill="#66cf8a"/>')+'我的海岛';return b
 }
 function route(photo){
  const buttons=element('div','route20');
  const b=act('journalDoor','收藏与成长',()=>journal('sets'),'capsule20');
  buttons.append(b,isle());photo.append(buttons);
  if(j.all().length)photo.append(act('loose20','在拼 '+j.all().length+' ›',()=>journal('drafts'),'capsule20'))
 }
 function book(box){
  const islands=element('div','book20'),cv=cv8(1260);cv.height=714;cv.id='islePreview20';islet20.preview(cv);
  const b=isle();b.id='isleAlbum31';b.prepend(cv);
  const list=element('div','');
  list.append(element('strong','',j.title()+' · '+j.points()+' 成长'),act('journalDoor','收藏与成长 ›',()=>journal('sets')),act('loose20','在拼与自由作品 ›',()=>journal('drafts')));
  islands.append(b,list);box.append(islands)
 }
 const note=txt=>element('p','note20',txt);
 function journal(tab='sets'){
  show('我的工坊','<section class="journal20"><nav class="tabs20" id="tabs20"></nav><div id="panel20"></div></section>');
  const panel=q('panel20'),nav=q('tabs20'),d=s.studio;
  for(const [k,t] of [['sets','系列'],['drafts','在拼'],['style','材质'],['levels','成就']]){
   const b=act('tab20-'+k,t,()=>journal(k));b.setAttribute('aria-pressed',String(tab===k));nav.append(b)
  }
  function row(text){const el=element('h4','',text);panel.append(el);return el}
  function grid20(){const el=element('div','jGrid20');panel.append(el);return el}
  function picture(g,id,t,label,go){
   const b=act('',t.name,go,'jcard20'),c=cv8(216);front8(t,null,c);b.prepend(c);b.dataset.work=id;
   b.append(element('small','',label));g.append(b)
  }
  if(tab==='sets'){
   panel.append(note('完成一幅，海岛就多一件装饰。双尺寸作品拼好任一尺寸即可点亮。'));
   const sets=new Map();
   for(const item of minis20.values()){if(!sets.has(item.group))sets.set(item.group,[]);sets.get(item.group).push(item)}
   for(const [group,items] of sets){
    const n=items.filter(a=>d.sets['set-'+a.key]).length;
    row(group+'　'+n+' / '+items.length+(n===items.length?'　✦ 已集齐':''));
    const g=grid20();
    for(const a of items)picture(g,a.key,a,d.sets['set-'+a.key]?'✓ 已收藏':s.free20?.['set-'+a.key]?'继续拼':counts8(a)+' 颗',()=>j.mini(a.key))
   }
   for(const group of ['西游','星海']){
    const ids=order13.filter(k=>originals11[k].series===group),done=id=>d.sets[id]||d.sets[id+'-27'];
    row((group==='星海'?'星海少女与伙伴':'西游')+'　'+ids.filter(done).length+' / '+ids.length+(ids.every(done)?'　✦ 已集齐':''));
    const g=grid20();
    for(const id of ids)picture(g,id,originals11[id].small,done(id)?'✓ 已收藏':'27 / 81',()=>artView13(id))
   }
  }else if(tab==='drafts'){
   panel.append(note('未选中的航线草稿也可以继续。自由完成只收录作品，不改变航线或重复发放星章。'));
   const g=grid20();
   for(const [id,a] of j.all().reverse()){
    const t=j.source(a);if(!t)continue;
    const rec=a.record,used=rec?.[rec.method]?.order?.length||0;
    picture(g,id,t,(a.type==='side'?'第 '+a.i+' 岛 · ':'')+used+' 颗',()=>j.resume(id))
   }
   for(const k of choose(s))if(s.drafts[k])picture(g,k,tile(k),'当前航线',()=>play(k));
   for(const k of cast)if(s.post[k])picture(g,'post-'+k,tile(k,true),'来信',()=>play(k,true));
   for(const id of Object.keys(s.large||{})){
    const a=series11(id);if(!a)continue;
    const b=summary11(a);if(!b.complete&&a.tiles.some(t=>regionRecord11(t).bare.order.length))picture(g,id,a.art,b.n+' / '+a.total,()=>openSeries11(id,'book'))
   }
   if(!g.children.length)panel.append(note('还没有未完成的图。试试系列里的 9×9 小图。'));
   panel.append(act('photoDraft20','管理我的照片图纸',photos14.open))
  }else if(tab==='style'){
   row('当前成长 '+j.points());
   panel.append(note('材质只改变外观，答案颜色与提示不变。流星会在落豆时闪烁。'));
   const g=grid20();
   for(const [name,k,min] of j.finishes){
    const ok=j.points()>=min,on=(finish20??0)===k;
    const b=act('skin20-'+k,name,()=>{d.mat=finish20=k;commit();journal('style')},'jcard20');
    b.setAttribute('aria-pressed',String(on));b.disabled=!ok;
    const cv=cv8(192);bead(cv.getContext('2d'),96,96,188,'#17b49e',k);
    b.prepend(cv);b.append(element('small','',on?'使用中':ok?'换上':min+' 成长'));g.append(b)
   }
  }else{
   const k=j.level(),level=j.points(),next=j.tiers[k+1];
   row('Lv.'+(k+1)+'　'+j.title());const progress=element('progress','');progress.max=next?.[1]||Math.max(level,1);progress.value=level;
   panel.append(progress,note('成长 '+level+(next?' · 再得 '+(next[1]-level)+' 解锁「'+next[0]+'」':' · 继续收集海岛作品')));
   panel.append(note('航线每幅、系列新图和挑战首通各 +1。完成 81×81 整幅 +5。首次布置、首次完成分区、首次半程各 +1。'));
   row('佩戴称号');const titles=element('div','titles20');panel.append(titles);
   j.tiers.forEach(([name,n],i)=>{
    const b=act('title20-'+i,name+(i>k?' · '+n:''),()=>{d.title=d.title===i?-1:i;commit();journal('levels')});
    b.disabled=i>k;b.setAttribute('aria-pressed',String(name===j.title()));titles.append(b)
   });
   row('岛民徽章');
   for(const [n,ok] of [['九格初成',d.flags.tile],['分区探险家',d.flags.zone],['半程留影',d.flags.half],['大图匠人',d.flags.full],['布景师',d.flags.placed],['接纹新手',d.weave],['拼块达人',d.patch>=5],['谜画高手',d.riddle>=5],['三岛船长',currentDone()>=3]]){
    panel.append(element('span','medal20'+(ok?' got':''),(ok?'✦ ':'◇ ')+n))
   }
  }
  panel.append(act('jIsland20','去布置我的海岛',islet20.open,'cta jCta20'))
 }
 function finished(t){
  show('作品已收好','<div id="miniWon20" class="journal20"></div>');
  const box=q('miniWon20'),cv=cv8(972);front8(t,null,cv);
  const earned=t.key.startsWith('side-')?'自由完成 · 原航线保持不变':'已收入系列 · 可在海岛摆放';
  box.append(cv,element('strong','',t.name),note(earned),act('shareMini20','分享作品',()=>j.share(cv,t.name)),
   act('continueMini20','继续收集',()=>journal('sets')),act('placeMini20','去布置我的海岛',islet20.open,'cta jCta20'))
 }
 function decorate(card,img,title,item){
  const base=cv8(card.width);base.height=card.height;base.getContext('2d').drawImage(card,0,0);
  const c=card.getContext('2d'),group=element('div','pin20'),art=element('select','');
  art.id='pinSelect20';art.setAttribute('aria-label','选一件装饰');
  art.add(new Option('原版合影',''));
  const all=j.items();
  for(const a of all)art.add(new Option(a.name+' · '+a.group,a.id));
  const loc=element('select','');loc.id='pinAt20';loc.setAttribute('aria-label','装饰位置');
  for(const name of ['云间','海边','船头'])loc.add(new Option(name));
  const share=act('shareScene20','分享合影',()=>j.share(card,title));
  const keep=act('reusePin20','下座岛沿用',()=>{
   s.pin20=art.value?{id:art.value,slot:loc.selectedIndex}:null;
   commit();j.toast(art.value?'新合影将沿用这件装饰':'已恢复原版合影')
  });
  group.append(art,loc,keep,share);q('vPicture').after(group);
  if(s.pin20&&all.some(v=>v.id===s.pin20.id)){art.value=s.pin20.id;loc.selectedIndex=s.pin20.slot}
  function paint(touched){
   const a=all.find(v=>v.id===art.value);c.drawImage(base,0,0);loc.disabled=!a;keep.textContent=a?'下座岛沿用':'沿用原版';
   if(a){
    const pic=islet20.figure(a),[x,y,u]=[[210,49,76],[367,198,64],[176,157,61]][loc.selectedIndex]||[210,49,76];
    const scale=u*3/Math.max(pic.width,pic.height),w=scale*pic.width,h=scale*pic.height;
    c.save();c.translate(40+3*(item.i%2?x:420-x),40+3*y);c.rotate(-.07);c.shadowColor='#12385260';c.shadowBlur=12;c.shadowOffsetY=8;
    c.drawImage(pic,-w/2,-h/2,w,h);c.restore();
    if(touched)research20.event('decor-place')
   }
   img.src=card.toDataURL('image/png');offerPrint(q('vDownload'),img,'岛屿拼豆-'+item.i+'-'+title+(a?'-装饰':'')+'.png')
  }
  art.onchange=loc.onchange=()=>paint(true);paint(false)
 }
 return {route,book,profile,journal,act,decorate,finished}
})();

// A small stage built in layers. The bead layouts and colours come from the playable charts.


// postcard
function coast30(cv,key,seed,friend){
 const dusk=key==='tower',sunny=key==='boat',end=4.25;
 const w=480,h=272,pi=Math.PI,TAU=2*pi,{sin,cos}=Math;
 const clamp=x=>Math.max(0,Math.min(x,1));
 function ease(x){x=clamp(x);return x*x*(3-2*x)}
 const buf=document.createElement('canvas');
 buf.width=cv.width;buf.height=cv.height;
 let c=buf.getContext('2d'),r=6831;
 const rnd=()=>((r=r*16807%2147483647)/2147483647);
 const size=cv.width/w;
 c.scale(size,size);
 function path(s,f,l,d=1){const p=new Path2D(s);if(f){c.fillStyle=f;c.fill(p)}if(l){c.strokeStyle=l;c.lineWidth=d;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
 function disk(x,y,a,b,f,t=0){c.beginPath();c.ellipse(x,y,a,b,t,0,TAU);c.fillStyle=f;c.fill()}
 function dot(x,y,a,f){disk(x,y,a,a,f)}
 function rect(x,y,a,b,f){c.fillStyle=f;c.fillRect(x,y,a,b)}
 function gradient(g,p){p.forEach((v,i)=>g.addColorStop(i/(p.length-1),v));return g}
 function vert(a,b,...p){return gradient(c.createLinearGradient(0,a,0,b),p)}
 function halo(x,y,a,col){dot(x,y,a,gradient(c.createRadialGradient(x,y,0,x,y,a),[col,col.slice(0,7)+'00']))}
 function at(x,y,z,theta,paint){c.save();c.translate(x,y);c.rotate(theta);c.scale(z,z);paint();c.restore()}
 function star(x,y,a,col){if(a>.05)at(x,y,a,0,()=>path('M0 -1Q.08 -.1 .8 0Q.1 .08 0 1Q-.1 .1 -.8 0Q-.08 -.1 0 -1',col))}
 const sky=dusk?['#111e50','#303882','#79529c','#f19095','#ffca82']:sunny?['#2b8cc4','#6bc9e4','#ffd49a','#ffe6a1']:['#2e4f9c','#8478c5','#fe9489','#ffd78b'];
 const sea=dusk?['#934d82','#413d87','#135586','#128ba0','#035068']:sunny?['#409cbc','#39cbcc','#14acbb','#06779f']:['#cd7786','#6077a7','#218ba7','#0a5f86'];
 rect(0,0,w,146,vert(0,146,...sky));
 const sx=dusk?284:199,sy=dusk?45:sunny?93:112;
 halo(sx,sy,97,dusk?'#ffcc9466':'#ffef97cd');
 if(dusk){
  for(let i=0;i<115;i++)dot(rnd()*w,rnd()*106,.2+1*rnd(),i%4?'#fffbe8ac':'#ffe88e');
  at(sx,sy,1,-.37,()=>path('M-3 -16 A17 17 0 1 0 16 5Q-9 6 -3 -16','#fff4bb'));
  star(sx+13,sy-9,4,'#fff7c7')
 }else{
  for(const [a,col] of [[61,'#fff9bd26'],[45,'#fff9bd36'],[31,'#ffed97'],[28,'#fff9ca']])dot(sx,sy,a,col)
 }
 function cloud(x,y,z){
  at(x,y,z,0,()=>{
   const f=dusk?'#ffb4b0':'#fffbdb',g=sunny?'#ffe3b2':'#e691a4';
   path('M-95 0Q-75 -4 -52 -5Q-48 -16 -33 -11C-28 -37 4 -42 19 -19Q38 -24 43 -11Q61 -14 70 -5L105 0Z',f);
   path('M-81 0Q-52 -6 -35 -5Q-29 -13 -13 -9Q-3 -26 16 -12Q46 -9 58 0Z',g);
   disk(16,4,52,1,f);disk(-54,9,26,.9,f)
  })
 }
 c.globalAlpha=dusk?.34:.78;cloud(12,91,1.33);cloud(134,101,.47);cloud(392,99,1.12);cloud(472,67,.8);cloud(288,70,.42);c.globalAlpha=1;
 for(let j=0;j<3;j++){
  const layer=[['#ae6b94','#694988','#333869'],['#da927e','#9d7796','#535f91'],['#85bacd','#539bb5','#246d8e']][dusk?0:sunny?2:1];
  const y=119+j*11;
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(480,0);c.scale(-1,1)}
   const span=(side?268:192)-j*36;
   let p='M-2 144';
   for(let x=0;x<=span;x+=4){
    const v=x/span;
    p+='L'+x+' '+(y-(sin(x/23+j*.7)*12+sin(x/8)*4+rnd()*4+24)*(1-v)+v*5)
   }
   path(p+'L'+(span+40)+' 145Z',layer[j]);c.restore()
  }
 }
 function hut(x,y,z){
  at(x,y,z,0,()=>{
   rect(-10,-12,20,12,'#f3b47b');rect(0,-12,11,12,'#a35162');rect(4,-21,3,11,'#613951');
   path('M-14 -11L-5 -21H6L15 -11Z','#77364c');path('M-14 -11L-5 -21L3 -11Z','#ff8159');
   rect(-7,-8,5,8,'#56374b');rect(-6,-7,3,4,'#ffdf74');rect(3,-9,5,5,'#ffdb71');halo(5,-7,9,'#fff284aa')
  })
 }
 for(let j=0;j<63;j++){
  const x=j%2?rnd()*150:w-rnd()*150,y=131+rnd()*12;
  hut(x,y,.14+rnd()*.23)
 }
 rect(0,143,w,130,vert(143,h,...sea));rect(0,143,w,1,'#ffefbb');
 rect(0,144,w,45,gradient(c.createLinearGradient(sx-97,0,sx+97,0),['#ffcb7800','#ffbe8877','#ffcb7800']));
 for(let j=0;j<145;j++){
  const y=145+rnd()*127;
  disk(rnd()*480,y,1+rnd()*(y-130)*.22,.45+rnd()*.8,j%3?'#f3ffff37':'#19225236')
 }
 function pine(x,y,z){
  at(x,y,z,0,()=>{
   rect(-1.6,-21,3.2,21,'#594051');
   for(let j=0;j<3;j++)at(0,-j*9,1-j*.18,0,()=>{
    path('M0 -26Q5 -13 13 -5Q1 -1 -13 -5Q-5 -13 0 -26',dusk?'#114459':'#157568');
    path('M0 -26L-1 -11L-4 -14L-13 -5Q-5 -13 0 -26',dusk?'#419381':'#7bbf69')
   })
  })
 }
 function bush(x,y,z){
  for(let j=-2;j<=2;j++){
   const a=j*.65+.1,v=z*(.72+rnd()*.45);
   disk(x+sin(a)*v,y-cos(a)*v,v*.49,v,[dusk?'#16445a':'#137266','#288779','#76b871','#2d7966','#194e5d'][j+2],a)
  }
 }
 function rocks(x,y,z){
  at(x,y,z,0,()=>{
   disk(0,0,119,11,'#8dedf68a');disk(-2,-2,108,9,'#fffce4');disk(0,2,98,6,'#225875');
   path('M-108 -2L-99 -9L-88 -9L-74 -32L-51 -40L70 -39L91 -24L99 -9L108 -4L71 1L53 1L48 6L-21 4L-52 0Z','#373456');
   path('M-98 -8L-74 -32L-50 -39L-76 -18L-84 -7ZM-70 -14L-56 -35L-19 -33L-53 -29L-56 -14ZM-26 3L-20 -23L-8 -28L-16 -6L-8 2ZM47 4L64 -10L54 -3L60 -30L86 -27L71 -22L65 -5L51 5','#78536b');
   path('M-84 -25L-64 -47L-9 -47L-27 -32L-46 -31L-39 -35L-62 -35Z','#db8369');
   disk(2,-38,79,12,dusk?'#275354':'#237357');disk(0,-42,78,10,dusk?'#699450':'#8ac860');disk(-2,-42,64,6,'#efbd74');
   for(let i=0;i<18;i++)disk(rnd()*162-81,5+rnd()*5,rnd()*9,.8,'#a7f9f0')
  })
 }
 rocks(380,186,.89);pine(460,143,1.56);pine(437,145,1.17);pine(419,145,.69);pine(316,148,.54);
 hut(417,151,.98);hut(304,152,.7);
 if(!dusk){pine(358,142,1.65);pine(337,146,1.23);hut(380,145,1.5);hut(351,152,1)}
 for(const x of [299,321,404,435,458])bush(x,152,5+rnd()*6);
 rocks(18,217,1.18);
 function palm(x,y,z){
  at(x,y,z,-.2,()=>{
   path('M-3 0Q13 -46 3 -82L8 -82Q18 -48 6 0Z','#93505a');
   path('M-3 0Q13 -46 3 -82Q19 -40 0 0Z','#fcb570');
   for(let j=0;j<6;j++){
    c.save();c.translate(5,-80);if(j%2)c.scale(-1,1);c.rotate(-.67+Math.floor(j/2)*.63);
    path('M-2 2Q20 -30 48 10L32 3L26 -4L28 2L17 -3L10 -6L11 -2Z',j<2?'#51a47b':j<4?'#187168':'#104863');
    path('M-2 2Q20 -30 48 10Q20 -16 -2 2','#8bd484');c.restore()
   }
   dot(5,-76,5,'#733749');dot(12,-77,4,'#a8533d')
  })
 }
 palm(25,162,1.13);palm(6,161,.72);
 for(const x of [9,46,99,113])bush(x,167,8+rnd()*6);
 // Timber jetty and mooring lamps
 for(let i=0;i<6;i++){
  const x=103+i*14,y=176+i*2;
  if(i%2===1){rect(x,y-6,5,24,'#472e4f');rect(x,y+6,1.2,9,'#f48b68')}
  rect(x,y,15,8,'#773f47');rect(x,y,14,4,'#f69964')
 }
 rect(173,166,4,22,'#5b394a');rect(170,158,10,12,'#793f47');rect(172,160,6,8,'#ffef8b');
 path('M167 159L175 152L183 159Z','#402b49');halo(175,164,17,'#ffae41aa');
 for(let i=0;i<4;i++){const x=[25,48,104,124][i],y=[173,177,175,194][i];for(let j=0;j<5;j++)dot(x+sin(j*TAU/5)*5,y+cos(j*TAU/5)*5,3,i%2?'#ff7a67':'#fff5cb');dot(x,y,2.7,'#ffb326')}
 const ocean=cv.getContext('2d');
 const charts={};
 function parts(k){
  if(charts[k])return charts[k];
  const a=grid(k,k==='cat'?0:1,seed),n=a.n;
  const tokens=a.map.map((v,i)=>v<0?null:[i%n-(n-1)/2,Math.floor(i/n)-(n-1)/2,a.pal[v]]).filter(Boolean);
  const img=document.createElement('canvas');img.width=img.height=n*28+6;
  const g=img.getContext('2d');
  for(const [x,y] of tokens){
    g.beginPath();g.arc(img.width/2+28*x,img.height/2+28*y+1,15.6,0,TAU);
    g.fillStyle='#142649';g.fill()
  }
  for(const [x,y,col] of tokens)bead(g,img.width/2+28*x,img.height/2+28*y,27.9,col,0);
  return charts[k]={tokens,img,n}
 }
 function actor(k,x,y,width,a,arrive=1){
  const {img,n,tokens}=parts(k),u=width/n;
  at(x,y,1,a,()=>{
   if(arrive>=1){
    const z=img.width/28*u;
    c.drawImage(img,-z/2,-z/2,z,z);return
   }
   for(const [dx,dy,col] of tokens){
    const t=ease((arrive-(n/2-.5-dy)*.48/(n-1))*1.93),v=1-t;
    if(!t)continue;
    c.globalAlpha=t;
    bead(c,(dx+v*(dx*1.65-3))*u,(dy-5*v-v*dx*dx*.39)*u,u*(1+.25*v),col,0)
   }
  })
 }
 function frame(seconds){
  const t=friend?end:Math.min(seconds,end),ignite=dusk?ease((t-.72)/.38):0;
  const arrive=ease((t-1.45)/2.25),wave=sin(t*4);
  c=ocean;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(buf,0,0);c.scale(size,size);
  if(dusk){
   for(let j=0;j<16;j++)star((j*171+29)%460+10,9+(j*93)%79,1.7+1.4*sin(j+4*t),'#ffface');
   const tail=clamp((t-.25)/1.2);
   c.globalAlpha=sin(pi*tail);const x=308-143*tail,y=5+68*tail;
   path('M'+x+' '+y+'l70 -34',null,gradient(c.createLinearGradient(x,y,x+70,y-34),['#fff4be','#fff4be00']),1.5);star(x,y,4,'#fff4d9');c.globalAlpha=1
  }else{
   for(let j=0;j<4;j++){
    const x=135+j*35+t*10,y=62-j*6+8*sin(j*2.4-t);
    at(x,y,.85+.3*cos(j),0,()=>{const a=sin(4.8*t+j)*5;path('M-10 '+a+'Q-5 -3 0 3 Q5 -3 10 '+a,null,'#fff7d5',2.2)})
   }
  }
  for(let j=0;j<40;j++){
   const y=146+j*3.22,x=sx+sin(j*3.9+t*.97)*(10+j*.87);
   disk(x,y,1+(6+.28*j)*(1+sin(j*9.5+3*t)),.52+j*.029,j%3?'#ffdf8db8':'#fff9dbdb')
  }
  for(let j=0;j<17;j++)star(5+(j*173)%470,151+(j*67)%120,2.7+2.6*sin(t*4+j*3),'#fffed7');
  if(dusk){
   const angle=-.39+.72*ease((t-.84)/.66)+.29*ease((t-1.5)/2.05);
   at(365,77,1,-angle,()=>{
    c.globalAlpha=ignite;
    const g=gradient(c.createLinearGradient(0,0,-295,0),['#fffcd6','#ffe783a3','#ffd78550','#ffdf8e00']);
    path('M0 0L-295 -46Q-306 0 -295 46Z',g);
    path('M0 0L-295 27L-295 9Z',g)
   });
   disk(365,153,47,5,'#66344869');actor('tower',365,90,117,0,clamp(t/.83));
   c.globalAlpha=ignite;halo(365,77,48,'#ffdc41b7');halo(365,77,21,'#ffe56b');dot(365,77,6,'#fffac1');star(365,77,15+sin(5*t)*2,'#fffde5');c.globalAlpha=1;
   for(let j=0;j<10;j++){const a=t*3+j*4;disk(365+sin(a)*6,197+j*3,9+6*cos(a),1,'#ffaf6990')}
  }
  const bx=sunny?172+91*arrive:dusk?186+46*arrive:223,by=(sunny?162:149)+(sunny?38:49)*arrive+wave*1.5;
  const dist=sunny?66+46*arrive:dusk?26+47*arrive:60;
  disk(bx,by+2,dist*.51,4,'#072f526e');
  for(let j=0;j<4;j++){
   const x=bx-dist*.48-j*4+wave*4,y=by+2+j*2;
   disk(x,y,(1+sin(t*6+j))*6+13*arrive,.92,'#fff5d8c7')
  }
  if(sunny)actor('boat',bx,by-dist*.49,dist,sin(t*4.1)*.055-.065,clamp(t/.75));
  else at(bx,by,dist/70,wave*.05,()=>{
    path('M-32 -13L33 -13L22 0H-19Z','#4f2c50');path('M-33 -13H34L30 -8H-28Z','#f06c45');
    rect(-2,-56,2.6,45,'#4f3852');path('M-2 -50Q-8 -28 -29 -17H-2Z','#fffbd4');path('M2 -43Q23 -33 25 -17H2Z','#ffc456');
    path('M-2 -56L-18 -52L-2 -48Z','#ff624e');
    for(const x of [-13,0,13])dot(x,-4,1.8,'#ffed98');
    halo(0,-14,15,'#ffd15292');dot(0,-14,2.8,'#fffaaf')
  });
  disk(bx+6,by,dist*.45,1.35,'#fff3d2');
  if(key)for(let j=0;j<11;j++){
   const a=j*2.4,v=clamp((t-3.04-j*.02)/1.03),d=(16+v*32);
   star(bx+d*sin(a),by-dist*.42+d*cos(a),sin(pi*v)*5.2,'#fffec8')
  }
  if(friend){
   const u=dusk?308:369,v=173+2.5*sin(seconds*4);
   disk(u,210,43,5,'#16304c6b');
   actor(friend,u,v,76,.05*sin(seconds*4),clamp(seconds/.89));disk(u,210,37,1.3,'#bffff1');
   for(let j=0;j<4;j++)star(u+(j%2?47:-44),v+(j<2?-23:17),3+sin(seconds*4+j), '#fffabd')
  }
  disk(77,174,49,6,'#4a2c4b5c');
  actor('cat',76,132-Math.max(0,sin((t-3)*8))*10*ease((t-3)*10)*(1-ease((t-3.45)*2)),103,-.04+.025*wave);
  if(key&&t>3.16){
   const v=ease((t-3.16)*4);at(128,94-11*v,v,-.12,()=>{path('M0 11Q-20 -1 -11 -8Q-6 -12 0 -6Q8 -13 13 -6Q16 0 0 11','#ff6d73','#fffdec',2.1);dot(-7,-4,2.4,'#ffcfb0')})
  }
 }
 return {frame,end}
}

// This opt-in trial is separate from the save and from the legacy general recorder.
const trial30=(()=>{
 const db='ib.light30.trial',day=t=>Math.floor((t+28800000)/86400000);
 function read(){
  try{const a=JSON.parse(IB.browser.storage().getItem(db));return a?.v===1&&['A','B'].includes(a.group)&&Number.isSafeInteger(a.start)?a:null}catch{return null}
 }
 function enroll(){
  if(read())return;
  const group=crypto.getRandomValues(new Uint8Array(1))[0]%2?'B':'A';
  IB.browser.storage().setItem(db,JSON.stringify({v:1,group,start:Date.now()}))
 }
 function clear(){IB.browser.storage().removeItem(db)}
 function update(type,k){
  const a=read();if(!a||a.invalid)return;
  const n=Date.now();if(n<a.start||n<(a.finished||0))return;
  let dirty=false;
  if(type==='invalid'){a.invalid=true;dirty=true}
  if(type==='first'&&!a.finished&&(k==='tower'||k==='boat')){
   a.finished=n;a.work=k;dirty=true
  }
  if(type==='shown'&&a.finished&&!a.shown&&a.work===k){
   a.shown=n;dirty=true
  }
  if(type==='bead'&&a.finished&&a.work===k&&a.elapsed===undefined){
   a.elapsed=n-a.finished;dirty=true
  }
  if((type==='bead'||type==='act')&&!a.d1&&day(n)===day(a.start)+1){a.d1=true;dirty=true}
  if(dirty)try{IB.browser.storage().setItem(db,JSON.stringify(a))}catch{}
 }
 function status(){
  const a=read();if(!a)return null;
  const n=Date.now();
  const result=a.invalid?'已中止':!a.finished?'待完工':a.elapsed!==undefined&&a.elapsed<=60000?'达成':n-a.finished>60000||a.elapsed!==undefined?'未达成':'观察中';
  return {group:a.group,invalid:a.invalid,work:a.work,result,shown:!!a.shown,seconds:a.elapsed===undefined?null:a.elapsed/1000,
   next:a.invalid?'已中止':a.d1?'有':day(n)>day(a.start)+1?'未记录到':'待观察'}
 }
 return {read,enroll,clear,update,status}
})();
const light30=(()=>{
 let raf=0,current=null,pending='';
 let previewed=false;
 const eligible=()=>!previewed&&s.i===1&&!s.place&&!s.playing&&!Object.keys(s.drafts||{}).length;
 const valid=k=>k==='tower'||k==='boat';
 const subtitle=k=>k==='tower'?'灯塔亮起，小船回家了':'乘着海风，西瓜小船出发了';
 const name=k=>k==='tower'?'灯火归航':'西瓜号启航';
 const storyId=()=>past(1)?.place;
 function stop(){cancelAnimationFrame(raf);raf=0;current=null}
 function render(canvas,k,friend,auto,onEnd){
  stop();
  const movie=coast30(canvas,k,s.seed,friend);
  current=canvas;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',(k?subtitle(k):'傍晚的橘子港，橘猫船长在岸边等候')+(friend?'，遇见了'+guides[friend][0]:''));
  let then=performance.now(),last=-100;
  function finish(){
   if(current!==canvas)return;
   movie.frame(movie.end);canvas.dataset.phase='still';stop();if(onEnd)onEnd()
  }
  if(!auto||reduce.matches||document.hidden){finish();return}
  canvas.dataset.phase='playing';movie.frame(0);
  function step(now){
   if(current!==canvas)return;
   if(!canvas.isConnected||canvas.closest('[hidden]')||canvas.closest('dialog:not([open])')){stop();return}
   if(document.hidden||reduce.matches||now-then>=movie.end*1000){finish();return}
   if(now-last>=32){movie.frame((now-then)/1000);last=now}
   raf=requestAnimationFrame(step)
  }
  raf=requestAnimationFrame(step);
  return finish
 }
 function still(k){
  const cv=cv8(1440);cv.height=816;const m=coast30(cv,k,s.seed);m.frame(m.end);return cv
 }
 function mail(k){
  if(!valid(k)||storyId()!==k)return;
  const cv=cv8(1500);cv.height=1120;
  const c=cv.getContext('2d');
  c.fillStyle='#fff7de';c.fillRect(0,0,1500,1120);
  c.drawImage(still(k),30,30);
  const blue='#194561',orange='#db6546';
  c.fillStyle=blue;c.font='bold 74px sans-serif';c.fillText(name(k),73,955);
  c.fillStyle='#2c717d';c.font='bold 38px sans-serif';
  c.fillText('橘子港    /    '+counts8(grid(k,1,s.seed))+' 颗拼豆    ·    '+subtitle(k),75,1040,1010);
  c.translate(1306,979);c.rotate(-.086);c.strokeStyle=orange;c.lineWidth=5;c.strokeRect(-132,-77,264,154);
  c.setLineDash([6,5]);c.lineWidth=2;c.strokeRect(-119,-65,238,130);
  c.textAlign='center';c.fillStyle=orange;c.font='bold 38px sans-serif';c.fillText('岛 屿 拼 豆',0,0);
  c.font='bold 27px sans-serif';c.fillText('首 航  ·  01',0,43);
  show('首航明信片','<img id="mail30" class="vPicture" alt="我的首航明信片"><div class="actions"><button class="dialogbtn" id="share30">分享图片</button><a class="cta" download id="save30">保存图片</a></div><p class="foot8">可长按图片保存。没有系统分享时会下载图片。</p>');
  q('mail30').src=cv.toDataURL('image/png');offerPrint(q('save30'),q('mail30'),name(k)+'.png');
  q('share30').onclick=()=>journal20.share(cv,name(k))
 }
 function watch(k,preview=false){
  if(preview)previewed=true;
  if(!preview&&trial30.status()?.result==='观察中'){mail(k);return}
  if(!valid(k))return;
  const allowed=!preview&&storyId()===k;
  show((allowed?'首航回忆':'故事预览')+' · '+name(k),'<div id="movie30"><canvas width="1200" height="680" id="film30"></canvas><p></p><div class="actions"></div></div>');
  const wrap=q('movie30'),screen=q('film30'),bar=wrap.querySelector('.actions');
  wrap.querySelector('p').textContent=allowed?subtitle(k):'预览不会改变进度。拼好风景就能收藏这段回忆。';
  const play=button('dialogbtn','跳过',()=>{});play.id='skip30';
  function replay(){
   play.textContent='跳过';
   const skip=render(screen,k,null,true,()=>{play.textContent=reduce.matches?'已定格':'再看一次';play.disabled=reduce.matches;play.onclick=replay});
   if(skip)play.onclick=skip
  }
  const next=button('cta',allowed?'保存明信片':k==='tower'?'看西瓜小船':'看灯塔',()=>{
   if(allowed)mail(k);else watch(k==='tower'?'boat':'tower',true)
  });
  next.id='next30';bar.append(play,next);replay();
  if(!allowed)wrap.append(button('vQuiet','返回航线',closeDialog))
 }
 function onWin(t){
  if(!t.post&&s.i===1&&!s.friend&&valid(t.key)&&s.place===t.key){
   pending=t.key;trial30.update('first',t.key)
  }else if(!t.post&&s.i===1&&s.friend&&s.friend===t.key)pending='friend'
 }
 function route(photo){
  stop();
  const k=s.place,first=pending===k&&!!k,celebrateFriend=!!s.friend&&pending==='friend';pending='';
  if(s.i!==1||k&&!valid(k))return;
  const canvas=photo.querySelector('canvas'),label=photo.querySelector('.vLocation');
  const data=trial30.read(),trial=data?.invalid?null:data,auto=(first&&trial?.group!=='A')||celebrateFriend;
  photo.classList.add('coast30');
  if(s.friend)photo.classList.add('crew30');
  label.innerHTML=glyphs.pin+'<b>橘子港</b>';canvas.width=1200;canvas.height=680;
  {
   const b=button('scene30','',()=>watch(k||'tower',!k));b.id='story30';b.hidden=!k&&!!trial;
   b.setAttribute('aria-label',k?'首航回忆与明信片':'预览两段首航故事');
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M5 3L17 10L5 17Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'+(k?'首航回忆':'看故事');
   label.append(b)
  }
  // The second pair of choices is immediately usable, even during the vignette.
  const skip=render(canvas,k,s.friend,auto,()=>{q('jump30')?.remove()});
  if(skip){
   const b=button('scene30','跳过动画',skip);b.id='jump30';label.append(b)
  }
  if(first)trial30.update(reduce.matches||document.hidden?'invalid':'shown',k)
 }
 function memory(box){
  const k=storyId();
  if(valid(k))box.append(button('memory30','首航回忆　·　'+name(k)+'　 ›',()=>watch(k)))
 }
 function controls(box){
  function refresh(){
   const a=trial30.status();
   box.replaceChildren();
   if(!a&&(!eligible()||reduce.matches))return;
   const info=a?.invalid?'已中止。本机恢复了备份或无法正常展示动画，旧记录不能用于比较。':a?('本机 '+(a.group+' 组')+' · '+(a.work?name(a.work)+(a.shown?'':'（未见结果页）'):'待首幅完成')+'。60 秒内拼伙伴，'+a.result+(a.seconds!==null?'（'+a.seconds.toFixed(1)+' 秒）':'')+'。次日落豆或摆块，'+a.next+'。'):'随机展示定格或动画。仅本机记录分组、首幅类型与时间、结果页展示、伙伴首次落豆用时和次日操作。不上传，不含照片，不进入备份。';
   const b=button('soft20',a?'退出并清空对照记录':'自愿参加首航对照测试',()=>{
    try{if(a)trial30.clear();else trial30.enroll();refresh();const btn=q('story30');if(btn&&!s.place)btn.hidden=!!trial30.read()}
    catch{box.append(element('p','','当前浏览器无法更改本机记录。'))}
   });b.id='trial30';
   box.append(element('h4','','首航体验测试 · 可选'),element('p','',info),b)
  }
  refresh()
 }
 function beadEvent(t){
  const second=s.i===1&&s.place&&!s.friend&&!t.extra20&&!t.mosaic&&!t.post&&t.island===1&&t.id==='route-1-1-'+t.key&&choose(s).includes(t.key);
  trial30.update(second?'bead':'act',s.place)
 }
 return {stop,route,memory,controls,beadEvent,onWin}
})();

// Three shared picture logic puzzles per Beijing date. No player ID or answers in invites.


// daily
const tide31=(()=>{
 const {day,today,encode,decode,date}=IB.calendar;
 const gifts=[
  ['金色海星','....Y.... ...YYY... ...YOY... YYYYOOYYY .YYOWOOY. ..OYYOY.. ..YYYOO.. .YY...OY. .Y.....Y.'],
  ['薄荷浪花','...AAAA.. ..ABBBAA. .ABb..AA. ABB...A.. ABb...... ABBb...AA WABBBBBBA .WAAbbbA. ..WWAAA..'],
  ['桃心贝壳','...WWW... .WPWXWPW. WPWXWXWPW PWXWXWXWP .PWXWXWP. .PPWWXPP. ..PPPPX.. ...WXW... ...PPP...'],
  ['漂流瓶','...NNN... ...QCQ... ...WAW... ..WAAAW.. .WAWCCAW. .WACCNBW. .WCCNBBW. .WBBbBBW. ..WWWWW..'],
  ['橘子汽水','......R.. .....R... .WWWWWWW. ..YYWYY.. ..YOYYO.. ..YOYYO.. ..OOQOO.. ..OOQOO.. ...WWW...'],
  ['星星风铃','....Y.... ...YYY... ..YOWOY.. ..YYYYY.. ...YYY... ..M.Y.M.. .MM.G.MM. ...AAA... ....B....'],
  ['彩虹海螺','.....PP.. ....PXP.. ...PWP... ..PWPPP.. .WPYWWPP. PWYYAWXPP PYYAAWPP. .YAAVVV.. ..VVV....']
 ].map(([name,rows],i)=>{
  const str=rows.replaceAll(' ',''),keys=[...new Set(str.replaceAll('.',''))];
  if(str.length!==81||keys.some(k=>!palette[k]))throw Error(name);
  return {id:'tide-'+i,name,art:{n:9,map:[...str].map(c=>keys.indexOf(c)),pal:keys.map(k=>palette[k])}}
 });
 const gift=d=>gifts[d%7];
 const won=()=>s.tide31?.mask|0;
 const collectibles=()=>gifts.filter((_,i)=>(won()>>i)&1);
 const order=o=>typeof o==='string'&&/^[ABC-]{3}$/.test(o)&&[...'ABC'].every(l=>o.indexOf(l)===o.lastIndexOf(l));
 function valid(x){
  if(x===undefined)return true;
  if(!x||x.v!==1||!Number.isInteger(x.mask)||x.mask<0||x.mask>127||!x.games||typeof x.games!=='object'||Array.isArray(x.games)||Object.keys(x.games).length>31)return false;
  return Object.entries(x.games).every(([k,g])=>/^20\d{6}$/.test(k)&&g&&order(g.order)&&Array.isArray(g.past)&&g.past.length<=40&&g.past.every(order)&&['tries','moves'].every(n=>Number.isSafeInteger(g[n])&&g[n]>=0)&&typeof g.peek==='boolean'&&typeof g.won==='boolean')
 }
 function invite(d,idx){
  const {code,query}=IB.calendar.ticket(d,idx);
  const link=IB.browser.publicUrl(query);
  const text=window.IBText('岛屿拼豆 · '+date(d)+'谜画挑战 · 第 '+(idx+1)+' 题（'+(idx+8)+'×'+(idx+8)+'）\n来解同一幅谜画吧！\n题码 '+code);
  const share=text+(link?'\n'+link:'');
  research20.event('dailyShare41');
  show('邀请好友同题','<section class="invite31"><div class="ticket31"><canvas width="280" height="280"></canvas><strong></strong><span></span></div><p></p><textarea readonly aria-label="邀请内容"></textarea><div class="actions"><button class="dialogbtn" id="copy31">复制邀请</button><button class="cta" id="share31">系统分享</button></div><p id="copyMsg31" role="status"></p><button id="backTide31" class="vQuiet">回到题目</button></section>');
  const box=body.querySelector('.invite31'),area=box.querySelector('textarea');
  front8(gift(d).art,null,box.querySelector('canvas'));box.querySelector('strong').textContent=gift(d).name;
  box.querySelector('span').textContent='同题码  '+code+' · 第 '+(idx+1)+' 题';area.value=share;
  box.querySelector('p').textContent=link?'打开链接直达同一题，成绩里不含答案。':'让朋友在「更多 → 输入题码」填入日期和最后一位题号。';
  const copy=async()=>{
   try{await IB.browser.copy(share);q('copyMsg31').textContent='邀请内容已复制'}
   catch{area.focus();area.select();q('copyMsg31').textContent='请长按选中的内容复制'}
  };
  q('copy31').onclick=copy;
  const b=q('share31');
  if(!IB.browser.shareAvailable()){b.textContent='选中内容';b.onclick=()=>{area.focus();area.select()}}
  else b.onclick=async()=>{try{await IB.browser.share({title:window.IBText('岛屿拼豆 · 谜画挑战'),text,...(link?{url:link}:{})})}catch(e){if(e.name!=='AbortError')await copy()}};
  q('backTide31').onclick=()=>open(d,false,idx)
 }
 function enter(warn=''){
  show('输入题码','<section class="invite31"><p>输入日期和题号，例如 '+encode(today())+'-2。也能用旧版的 8 位日期进入最近 31 天的题组。</p><input id="code31" aria-label="好友题码" inputmode="numeric" maxlength="10" placeholder="8 位日期 + 1 位题号"><p role="alert" id="warn31"></p><div class="actions"><button class="dialogbtn" id="today31">玩今日题</button><button id="join31" class="cta">打开同题</button></div></section>');
  q('warn31').textContent=warn;q('today31').onclick=()=>open();
  q('join31').onclick=()=>from(q('code31').value.trim());
  q('code31').onkeydown=e=>{if(e.key==='Enter')q('join31').click()}
 }
 const daily=d=>s.tide41?.days?.[encode(d)];
 const solved=p=>IB.rounds.summary(p).solved;
 function cardState(){
  const b=q('daily31');if(!b)return;
  const d=today(),p=daily(d),n=solved(p);
  b.querySelector('b').textContent='今日同题';
  const pending=IB.rounds.summary(p).pending;
  b.querySelector('small').textContent=n===3?'已集齐 · '+IB.rounds.summary(p).stars+' 星':(pending?'继续第 '+(IB.rounds.select(p)+1)+' 题':'谜画挑战')+' · '+n+'/3';
  front8(gift(d).art,null,b.querySelector('canvas'));
  b.setAttribute('aria-label','今日同题，谜画挑战，'+date(d)+'，已解开 '+n+' 题，共 3 题')
 }
 function week(){
  const end=today();
  show('近七日谜画','<section class="week5"><p>任选一天接着解。往期可练习，纪念品当日领取。</p><div id="weekList5"></div></section>');
  const box=q('weekList5');
  for(let i=0;i<7;i++){
   const d=end-i,p=daily(d),{solved:n,stars,pending}=IB.rounds.summary(p);
   const b=button('','',()=>{closeDialog();open(d)});
   const cv=cv8(126);front8(gift(d).art,null,cv);
   b.append(cv,element('b','',i===0?'今天':date(d)),element('span','',n+' / 3　'+(stars?'★ '+stars:'—')),element('strong','',n===3?'重玩 ›':pending||n?'继续 ›':'去拼 ›'));
   box.append(b)
  }
 }
 function from(code,part,deck){
  const parsed=IB.calendar.invitation(code,part,deck);
  if(parsed.error)enter(parsed.error);
  else open(parsed.d,true,parsed.slot)
 }
 const deckCache=new Map();
 function open(d=today(),invited=false,slot){
  const code=encode(d),prize=gift(d);
  if(decode(code)===null){enter('题码已过期，请换一个日期。');return}
  if(!valid(s.tide31)||!validTide41(s.tide41)){journal20.toast('同题记录异常，已保留。请检查备份。');return}
  challenge12.quitDrag();
  if(!deckCache.has(d))deckCache.set(d,dailySet41(d));
  const deck=deckCache.get(d),p=daily(d)||{last:0,items:[null,null,null]};
  const next=p.items.findIndex(x=>!x?.best);
  const idx=IB.rounds.select(p,slot);
  const {art,level}=deck[idx],g={...challenge12.fresh(art),level,...p.items[idx],past:[...(p.items[idx]?.past||[])]};
  const done=solved(p),nav=j=>open(d,j===idx&&invitation||false,j);
  let root,status;
  const invitation=typeof invited==='object'?invited:(invited?{moved:false}:null);
  function moved(){
   research20.event('move');
   if(!p.items[idx]?.started&&!p.items[idx]?.best)research20.event('dailyStarted41');
   if(invitation&&!invitation.moved){invitation.moved=true;research20.event('dailyInvited41')}
  }
  function locked(){
   if(!root?.isConnected)return true;
   const prior=read(head);
   if(prior&&prior.rev!==s.rev)conflict=true;
   if(conflict||damaged){alertSave();return true}
   if(decode(code)===null){status.textContent='这组题已过期。可返回首页选择今日题。';return true}
   return false
  }
  function write(game){
   if(locked())return false;
   const data=s.tide41??={v:1,days:{}};
   for(const k of Object.keys(data.days))if(decode(k)===null)delete data.days[k];
   const finished=game.finished;
   p.items[idx]=IB.rounds.snapshot(game,!!p.items[idx]?.started);
   p.last=idx;data.days[code]=p;
   if(finished&&d===today()&&!done){
    const db=s.tide31??={v:1,mask:0,games:{}};
    db.mask|=1<<(d%7);s.latest31=prize.id
   }
   commit();
   if(failed||damaged||conflict){alertSave();return false}
   return true
  }
  function restart(){
   const game={...challenge12.fresh(art),best:g.best};
   if(write(game))nav(idx)
  }
  function win(){
   if(locked()||g.finished)return;
   const first=!g.best;
   IB.rounds.complete(g);
   if(write(g)&&first)research20.event('dailySolved41');nav(idx)
  }
  function render(box){
   root=element('div','day41');root.id='dailyHead41';
   const headRow=element('div','dayTitle41'),tabs=element('div','dayTabs41');
   const title=element('b','');title.id='dayName41';title.dataset.code=code;
   title.textContent=(d===today()?'今日同题':'往期同题')+' · '+date(d);
   const byCode=button('dayCode41','题码',()=>enter());byCode.setAttribute('aria-label','输入题码');
   headRow.append(title,byCode,button('','邀请同题',()=>invite(d,idx)));root.append(headRow,tabs);
   deck.forEach(({art:a,level:l},j)=>{
    const item=p.items[j],b=button('','',()=>{if(j!==idx)nav(j)});
    b.setAttribute('aria-pressed',String(idx===j));
    const state=item?.best?'✓ ':item?.past.length?'• ':'';
    b.append(element('b','',state+challenge12.grade(l)),element('span','',a.n+'×'+a.n));
    tabs.append(b)
   });
   status=element('div','dayLine41');status.id='dayLine41';status.setAttribute('role','status');
   status.textContent='谜画挑战 · 已解 '+done+'/3'+(d!==today()?'　往期练习':done?'　★ '+IB.rounds.summary(p).stars+' / 9 · '+prize.name:'　任选一题解锁「'+prize.name+'」');
   root.append(status);box.append(root);
   if(!g.finished)challenge12.play(box,{game:g,locked,moved,write,win,restart});
   else{
    const card=element('div','chWon'),info=element('div','chWinText');
    card.id='chWin';
    info.append(element('div','chStars','★'.repeat(g.best)+'☆'.repeat(3-g.best)),element('h2','',art.name),
     element('p','chExplain','最佳 '+g.best+' 星 · '+(done===3?'三幅谜画全部解开':'本组还剩 '+(3-done)+' 题')));
    info.append(next>=0?button('vPrimary','继续第 '+(next+1)+' 题　→',()=>nav(next)):button('vPrimary','继续无限挑战　→',()=>home('challenge')));
    if(d===today()&&(won()&(1<<(d%7))))info.append(button('chRetry','把'+prize.name+'放上岛',()=>islet20.open(prize.id)));
    info.append(button('chRetry','再拼一次',restart));card.append(challenge12.painted(art,720),info);box.append(card)
   }
   const foot=element('div','dayFoot41'+(d===today()?' today41':''));
   foot.append(button('','返回首页',()=>studioBridge?studioBridge.home():home('route')),button('','近七日',week));
   if(d!==today())foot.append(button('','玩今日题',()=>open()));box.append(foot)
  }
  home('challenge',false,render);
  try{history.replaceState({...history.state,view41:{code,idx,opened:encode(today())}},'')}catch{}
 }
 function album(box){
  const card=element('div','stamps31'),row=element('div','');
  card.append(element('b','','海风纪念品　'+collectibles().length+' / 7'),button('','今日同题 ›',()=>open()),row);
  for(const [i,item] of gifts.entries()){
   const mine=!!(won()&(1<<i)),b=button('','',()=>islet20.open(item.id)),cv=cv8(144);
   b.disabled=!mine;b.setAttribute('aria-label',item.name+(mine?' · 放上岛':' · 未收集'));
   front8(item.art,null,cv);b.append(cv);row.append(b)
  }
  box.append(card)
 }
 function boot(){
  let last=today();
  const tick=()=>{if(last!==today()){last=today();cardState();const t=q('dayName41');if(t&&t.dataset.code!==encode(last)){t.textContent='往期同题 · '+t.dataset.code;q('dayLine41').textContent='今天的题已更新。原题可继续练习，回首页可选新题。'}}};
  document.addEventListener('visibilitychange',tick);window.addEventListener('focus',tick);
  const reset=()=>{tick();setTimeout(reset,(today()+1)*day-28800000-Date.now()+200)};
  reset()
 }
 function resume(){
  const last=history.state?.view41;
  if(!last||last.opened!==encode(today())||decode(last.code)===null||![0,1,2].includes(last.idx)||!validTide41(s.tide41)||!valid(s.tide31))return false;
  open(decode(last.code),false,last.idx);return true
 }
 function info(){
  const d=today(),p=IB.rounds.summary(daily(d));
  return {n:p.solved,pending:p.pending,art:gift(d).art}
 }
 return {info,week,from,open,collectibles,boot,album,cardState,enter,valid,resume}
})();


// lobby

// Keep the existing workbench, saves and endpoints. This module only orders the available actions.
const focus31=(()=>{
 let drawer,more;
 const on=(id,fn,label,css='')=>{const b=button(css,label,fn);if(id)b.id=id;return b};
 function close(){drawer.hidden=true;more.setAttribute('aria-expanded','false')}
 function nav(){
  const nav=dom.querySelector('.vNav'),top=dom.querySelector('.vTop');
  nav.setAttribute('aria-label','主要导航');
  nav.hidden=true;
  const door=element('a','vNavBtn labDoor31');
  door.href='./3d.html';door.setAttribute('aria-label','3D 工坊，立体拼豆与组装');
  nav.append(door);
  drawer=element('div','drawer31');drawer.id='drawer31';drawer.hidden=true;
  more=on('more31',()=>{if(!drawer.hidden){close();return}drawer.hidden=false;more.setAttribute('aria-expanded','true')},'','raised');
  more.setAttribute('aria-label','更多玩法');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls',drawer.id);
  more.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="26" height="26"><path d="M4 7H20M4 12H20M4 17H16" stroke="#194860" fill="none" stroke-width="2.5" stroke-linecap="round"/></svg>';
  top.append(more);dom.append(drawer);
  const panel=element('section','');panel.setAttribute('aria-label','更多玩法');drawer.append(panel);
  const title=element('div','drawerTitle');title.append(element('strong','','更多玩法'),on('',close,'×'));title.lastChild.setAttribute('aria-label','收起更多玩法');panel.append(title);
  const rows=element('div','moreGrid');panel.append(rows);
  for(const [k,title,sub] of [['challenge','谜画挑战','推理填格'],['blocks','拼块','经典 · 接纹路'],['post','海风邮局','收集伙伴来信'],['classic','经典图册','旧关卡与记录']]){
   const b=on('v-'+k,()=>{close();k==='classic'?classics():home(k)},'');
   b.innerHTML=glyphs[k]+'<b>'+title+'</b><small>'+sub+'</small>';rows.append(b)
  }
  const extra=element('div','drawerFoot'),soundBtn=q('vSound');
  soundBtn.className='volume31';soundBtn.setAttribute('aria-label','切换声音');
  extra.append(on('enter31',()=>{close();tide31.enter()},'输入题码'),on('',()=>{close();hub20.journal('drafts')},'全部在拼'),soundBtn);
  panel.append(extra);drawer.onclick=e=>{if(e.target===drawer)close()};
  document.addEventListener('keydown',e=>{if(!drawer.hidden&&e.key==='Escape'){close();more.focus()}});
  tide31.boot()
 }
 function select(page){
  close();
  for(const k of ['challenge','blocks','post'])q('v-'+k).setAttribute('aria-pressed',String(k===page||k==='route'&&page==='gallery'));
 }
 function note(t){
  if(t.mosaic)s.last31={type:'region',key:t.key,segment:t.segment};
  else s.last31={type:t.extra20?'extra':t.post?'post':'route',key:t.key}
 }
 function latest(){
  const a=s.last31;
  if(!a||typeof a.key!=='string')return;
  if(a.type==='region'){
   const g=series11(a.key);if(!g)return;
   const st=summary11(g);if(st.complete||!g.tiles.some(t=>regionRecord11(t).bare.order.length))return;
   const k=g.list[a.segment]&&!st.done.has(a.segment)?a.segment:nextRegion11(g,st);
   if(!Number.isInteger(k)||!g.list[k])return;
   return {title:g.photo?'照片拼豆':g.art.name,sub:(g.span>1?'第 '+(k+1)+' 区 · ':'')+st.n+' / '+g.total,go:()=>playRegion11(g,k,'gallery')}
  }
  if(a.type==='extra'&&Object.hasOwn(s.free20||{},a.key)){
   const old=s.free20[a.key],t=journal20.source(old),r=old.record;
   if(t&&r?.[r.method]?.order?.length)return {title:t.name,sub:'自由作品',go:()=>journal20.resume(a.key)}
  }
  if(a.type==='post'&&cast.includes(a.key)&&s.post[a.key])return {title:guides[a.key][0],sub:'海风邮局',go:()=>play(a.key,true)}
 }
 function choices(opts,photo){
  const keys=choose(s),pin=s.last31?.type==='route'?s.last31.key:null;
  const index=keys.findIndex(k=>k===pin&&s.drafts[k]?.[s.drafts[k].method]?.order?.length);
  if(index>0||index===-1&&(s.drafts[keys[1]]?.[s.drafts[keys[1]].method]?.order?.length||0)>(s.drafts[keys[0]]?.[s.drafts[keys[0]].method]?.order?.length||0))keys.reverse();
  for(const [i,k] of keys.entries()){
   const t=tile(k),r=record(t),a=r[r.method],progress=stat8(t,a),resume=!!a.order.length;
   const b=card(t),pic=b.querySelector('.vSwatch');
   b.classList.add(i?'alt31':'main31');b.replaceChildren(pic);pic.querySelector('small')?.remove();
   const ct=element('span','choiceText31');
   ct.append(element('b','',t.name),element('small','',resume?'已拼 '+progress.ok+' / '+counts8(t)+' 颗':counts8(t)+' 颗 · '+t.pal.length+' 色'));
   if(resume){const bar=element('span','progress31');bar.append(element('i',''));bar.firstChild.style.width=(100*progress.ok/counts8(t))+'%';ct.append(bar)}
   const go=element('strong','go31',resume?'继续拼':i?'拼这幅':s.place?'拼伙伴':'开始拼豆');
   if(!i)go.append(element('span','',' ›'));
   b.append(ct,go);
   if(!resume&&s.place)ct.querySelector('small').textContent=counts8(t)+' 颗 · 去'+guides[k][1];
   if(!s.place&&counts8(t)>115)ct.querySelector('small').textContent=resume?ct.querySelector('small').textContent:counts8(t)+' 颗 · 慢慢拼';
   b.setAttribute('aria-label',[go.textContent,t.name,ct.querySelector('small').textContent].join(' '));
   opts.append(b)
  }
 }
 function link(body10,photo){
  if(journal20.all().length)photo.append(on('loose20',()=>hub20.journal('drafts'),'在拼 '+journal20.all().length+' ›','capsule20'));
  const current=latest();
  if(current){
   const b=on('resume31',current.go,'','carry31');
   b.append(element('b','','续拼 · '+current.title),element('span','',current.sub+'  ›'));body10.prepend(b)
  }
  if(s.place){
   const k=s.friend||s.place,place=on('place31',()=>islet20.open('route-'+k),'把'+(guides[k]||places[k])[0]+'摆到我的海岛  ›','place31');
   body10.append(place);
   if(s.i>1&&photo.querySelector('.vImage'))shine(photo,s)
  }
 }
 function shine(photo,item){
  if(reduce.matches)return;
  const layer=element('div','shine31');layer.setAttribute('aria-hidden','true');
  for(let i=0;i<8;i++){
   const a=element('span','','✦'),theta=i*Math.PI/4;
   a.style.left=(item.friend?58:(item.i%2?79:21))+Math.cos(theta)*13+'%';
   a.style.top=(item.friend?73:38)+Math.sin(theta)*19+'%';a.style.animationDelay=i*.12+'s';layer.append(a)
  }
  photo.append(layer)
 }
 function tools(box){
  const row=element('section','tools31'),d=on('daily31',()=>tide31.open(),'','tool31');
  d.append(cv8(168),element('b',''),element('small',''));row.append(d);row11(row,'route');
  const g=row.lastChild;g.className='tool31';const thumb=cv8(160);front8(originals11['luna-27']?.art||originals11.luna.art,null,thumb);g.replaceChildren(thumb,element('b','','选图拼豆'),element('small','','27×27 · 81×81'));
  box.append(row);tide31.cardState()
 }
 return {nav,select,note,choices,link,tools}
})();

// Local guest voyage. Legacy paper saves stay separate from the voyage data.


// progress
const q=id=>document.getElementById(id);
const prefix='sail.1.',head=prefix+'state',chunk=64;
const read=k=>{try{return JSON.parse(vault9.getItem(k))}catch{return null}};
const load=read(head);
let s,failed=false,conflict=false,damaged=false;
const fresh=()=>({v:1,seed:Math.floor(Math.random()*4294967296),i:1,guide:'cat',place:null,friend:null,
 recent:[],badges:[],drafts:{},post:{},cards:{},stars:0,seals:0,playing:null,method:'bare',screen:'route',rev:0});
const validIsland=z=>z&&Number.isSafeInteger(z.i)&&z.i>0&&Object.hasOwn(guides,z.guide)&&
 (!z.place||Object.hasOwn(places,z.place))&&(!z.friend||z.place&&Object.hasOwn(guides,z.friend))&&Array.isArray(z.badges);
if(load?.v===1&&validIsland(load)&&Array.isArray(load.recent)&&load.recent.every(validIsland)&&Number.isSafeInteger(load.seed)&&load.cards&&load.post&&load.drafts){
 s=load
}else{
 s=fresh();damaged=vault9.getItem(head)!==null
}
let showPage=0;
const records=new Map();
function alertSave(){
 const note=damaged?'未能读取存档，本次仅试玩，原记录已保留。':conflict?'另一窗口已更新航线，请刷新读取新进度。':'还有进度未写入本机，请重试或导出进度。';
 q('cache8').textContent=note;q('cache8').hidden=false;
 if(q('vMsg')){q('vMsg').textContent=note;q('vMsg').hidden=false}
}
function commit(block,extra){
 const prior=read(head);
 if(prior&&prior.rev!==s.rev)conflict=true;
 if(conflict||damaged){alertSave();return}
 if(pending20.has(head)&&vault9.disk20(head)!==pending20.get(head).base){conflict=true;alertSave();return}
 try{
  if(extra)vault9.setItem(extra.key,JSON.stringify(extra.value));
  if(block)vault9.setItem(prefix+'page.'+block.id,JSON.stringify(block.data));
  const rev=s.rev+1;vault9.setItem(head,JSON.stringify({...s,rev}));s.rev=rev
 }catch{if(pending20.has(head))s.rev=read(head)?.rev??s.rev}
 failed=!!pending20.size;
 if(failed)alertSave();else{q('cache8').hidden=true;if(q('vMsg'))q('vMsg').hidden=true}
}
function past(i){
 if(i===s.i)return s;
 const recent=s.recent.find(a=>a.i===i);if(recent)return recent;
 const row=read(prefix+'page.'+Math.floor((i-1)/chunk))?.[(i-1)%chunk];
 if(!Array.isArray(row))return null;
 const item={i,guide:row[0],place:row[1],friend:row[2],badges:row.slice(3)};
 return validIsland(item)&&item.friend?item:null
}
function sail(){
 if(!s.friend||!s.place||s.playing)return;
 const id=Math.floor((s.i-1)/chunk),data=read(prefix+'page.'+id)||[];
 data[(s.i-1)%chunk]=[s.guide,s.place,s.friend,...s.badges];
 advance(s);records.clear();s.screen='route';commit({id,data});home('route',false)
}
function tile(k,post=false){
 const t=grid(k,post?0:s.i,s.seed);
 t.labels=photoLabels8(t.pal);t.voyage=true;t.post=post;t.island=s.i;
 t.id='route-'+(post?'mail':(s.i+'-'+Number(!!s.place)))+'-'+k;
 if(cast.includes(k))t.parts=[['橘子','鼻尖','方巾'],['潜水镜','笑脸','救生衣'],['外鳃','笑脸','信封'],['星夹','耳机','领巾']][cast.indexOf(k)];
 return t
}
function record(t){
 if(t.mosaic)return regionRecord11(t);
 if(!records.has(t.id)){
  const x=t.extra20?s.free20?.[t.key]?.record:(t.post?s.post:s.drafts)[t.key];
  const r={method:x?.method==='trace'&&x.trace?.order?.length?'trace':'bare',trace:sheetFrom8(t,x?.trace,'trace'),bare:sheetFrom8(t,x?.bare,'bare'),medal:0,stamp:-1};
  records.set(t.id,r)
 }
 return records.get(t.id)
}
function persist(t){
 if(t?.mosaic){saveRegion11(t);return}
 if(t?.extra20){if(s.playing?.extra===t.key&&s.free20?.[t.key]){s.free20[t.key].record=record(t);commit()}return}
 if(!t||!t.voyage||!s.playing||s.playing.key!==t.key||s.playing.post!==t.post||s.i!==t.island)return;
 const a=record(t);s.method=a.method;
 (t.post?s.post:s.drafts)[t.key]=a;commit()
}
function play(k,post=false){
 if(post?!cast.includes(k):!choose(s).includes(k))return;
 const t=tile(k,post),r=record(t),z=post?s.post:s.drafts;
 if(dialog.open)closeDialog();
 s.screen=post?'post':'route';s.playing={key:k,post};
 start8(t,z[k]?r.method:'bare');
}
function leave(){
 precision5.cancel();
 challenge12.quitDrag();patches13.cancel();
 if(active8&&target?.voyage){
   finish8();clearTimeout(settle8);
   active8=false;openId='';now8=target=null;
   document.body.classList.remove('show8');q('workshop').hidden=true
 }
 if(dialog.open)closeDialog();
 s.playing=null;
}
function win(t,medal){
 if(t.mosaic)return;
 if(t.extra20){if(s.playing?.extra===t.key){journal20.finishExtra(t);s.playing=null;commit()}return}
 if(!s.playing||s.playing.key!==t.key||s.playing.post!==t.post||s.i!==t.island)return;
 const k=t.key;
 if(cast.includes(k))s.cards[k]=Math.max(s.cards[k]||0,medal);
 if(t.post){delete s.post[k];records.delete(t.id)}
 else{
  if(!choose(s).includes(k))return;
  journal20.archive(k);s.latest31='route-'+k;
  if(s.place)s.friend=k;else{s.place=k;s.visitors=choose(s)}
  if(medal===3)s.stars++;
  s.badges.push(medal);if(s.friend&&errand(s)?.done)s.seals=(s.seals||0)+1;s.drafts={};
  for(const key of records.keys())if(!key.startsWith('route-mail'))records.delete(key)
 }
 journal20.earn(t.post?'mail':'route',k,t.island,t);
 light30.onWin(t);
 s.playing=null;s.screen=t.post?'post':'route';commit()
}
function complete(t){
 if(!active8||target!==t||!win8)return;
 if(t.mosaic){resumeRegion11(t);return}
 if(t.extra20){home('book');hub20.finished(t);return}
 leave();home(t.post?'post':'route');
 if(t.post)portrait(t.key)
}
function hide(){
 light30.stop();
 dom.hidden=true;document.body.classList.remove('inHarbor');
 q('back8').textContent='‹ 选图';q('return8').textContent='主页';
}
function onBoard(t){
 studioBridge?.started();hide();
 q('workshop').classList.toggle('mosaic11',!!t.mosaic);
 q('sample8').setAttribute('aria-label',t.mosaic&&!t.simple?'查看分区进度':'查看参考图纸');
 q('sample8').title=t.mosaic&&!t.simple?'查看分区进度':'点开参考图，再点豆子取色';
 if(!t.voyage&&(s.playing||(!t.daily&&isPic(t)&&s.screen!=='classic'))){s.playing=null;s.screen='classic';commit()}
 if(t.voyage){
   q('back8').textContent=t.extra20?'‹ 在拼':t.simple?'原画':t.mosaic?'‹ 分区':t.post?'‹ 邮局':'‹ 航线';q('return8').textContent=t.photo?'照片':t.mosaic?'图鉴':'回岛';
   if(failed||conflict||damaged)alertSave()
 }
 if(studioBridge)q('return8').textContent='返回';
}


// portfolio
// Read on demand. Tiles link back to the authoritative board in its own mode.
function works(){
 const result=[];
 for(const key of Object.keys(s.large||{})){
  const g=series11(key);if(!g)continue;
  const {complete,started}=record13(key);
  if(started)result.push({id:key,kind:'region',photo:g.photo,art:g.art,done:complete,title:g.art.name,
   run:()=>openSeries11(key,'gallery')})
 }
 for(const post of [false,true])for(const k of post?cast:choose(s)){
  const r=(post?s.post:s.drafts)[k];
  if(!r?.[r.method]?.order?.length)continue;
  const t=tile(k,post);
  result.push({kind:post?'post':'route',id:t.id,title:t.name,art:t,run:()=>play(k,post)})
 }
 for(const [key,row] of journal20.all()){
  const t=journal20.source(row);
  if(t&&row.record?.[row.record.method]?.order?.length)
   result.push({id:key,kind:'extra',art:t,title:t.name,run:()=>journal20.resume(key)})
 }
 return result
}
function exitStudio(){
 light30.stop();focus31.select('route');
 if(active8&&!target?.voyage)back8();
 const playing=!!s.playing;
 leave();
 if(playing)commit();
 if(history.state?.view41)try{const state={...history.state};delete state.view41;history.replaceState(state,'')}catch{}
 dom.hidden=false;document.body.classList.add('inHarbor');
}


// navigation
const sw=(name,html)=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+html+'</svg>';
const glyphs={
 route:sw('route','<path fill="#68ced3" d="M3 15h18l-3 5H7z"/><path fill="#ff935e" d="M5 12h6V3z"/><path fill="#fff1b0" d="M14 5v7h6z"/>'),
 book:sw('book','<path fill="#ffb66b" d="M4 3h15v18H4z"/><path fill="#fff7eb" d="M7 3h13v18H7z"/><circle cx="13.5" cy="11" r="4" fill="#80d6da"/><path d="M11 17h5"/>'),
 post:sw('post','<path fill="#fff9dd" d="M2 5h20v15H2z"/><path d="m2 5 10 9L22 5"/><path fill="#ff7777" stroke="#d14e50" stroke-width="1.25" d="M12 16C3 11 10 7 12 11c2-4 9 0 0 5Z"/>'),
 classic:sw('classic','<rect x="3" y="3" width="8" height="8" rx="3" fill="#ffc54e"/><rect x="14" y="3" width="7" height="8" rx="3" fill="#ea9781"/><rect x="3" y="14" width="8" height="7" rx="3" fill="#85daca"/><rect x="14" y="14" width="7" height="7" rx="3" fill="#bda9fb"/>'),
 flag:sw('flag','<path d="M5 22V3"/><path d="M6 4q4-3 8-1t6 0v10q-3 2-6 0t-8 1" fill="#ff986b"/>'),
 pin:sw('pin','<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13z" fill="#ff8554"/><circle cx="12" cy="9" r="3" fill="white"/>')
};
const dom=q('harbor');
const fmt=n=>String(n).padStart(2,'0');
const element=(tag,css,txt)=>{const el=document.createElement(tag);el.className=css;if(txt!==undefined)el.textContent=txt;return el};
const button=(css,txt,f)=>{const el=element('button',css,txt);el.type='button';el.onclick=f;return el};
const totalCards=()=>cast.reduce((n,k)=>n+Number(!!s.cards[k]),0);
const currentDone=()=>s.i-1+Number(!!s.friend);
function poster(k,css){
 const d=element('div','vPhoto '+css);
 const idx=cast.indexOf(k);
 d.setAttribute('role','img');d.setAttribute('aria-label',guides[k][0]+'原画');
 const sheet=element('img','vCrop');
 sheet.alt='';sheet.src=q('castOriginal').dataset.src;
 sheet.style.left=idx%2?'-100%':'0';sheet.style.top=idx>1?'-100%':'0';d.append(sheet);
 return d
}
function sceneCanvas(item){
 const cv=cv8(1260);cv.height=714;cv.className='vImage';
 scene(cv,item,item.i,s.seed);const task=errand(item);if(item.friend&&task?.done)frank(cv,item,task);return cv
}
function gallery(item){
 const panel=element('div','vPoster'),cv=sceneCanvas(item);
 const tag=element('div','vLocation'+(item.i%2?'':' flipped'));
 tag.innerHTML=glyphs.pin+'<span>第 '+fmt(item.i)+' 座</span>';
 tag.append(element('b','',islandName({...item,seed:s.seed})));panel.append(cv,tag);return panel
}
function dlScene(item,back){
 const title=islandName({...item,seed:s.seed});
 const card=cv8(1340);card.height=948;const c=card.getContext('2d');
 c.fillStyle='#fff9e9';c.fillRect(0,0,1340,948);
 c.drawImage(sceneCanvas(item),40,40);
 c.fillStyle='#0e5266';c.font='bold 62px sans-serif';c.fillText(title,55,841,815);
 c.fillStyle='#54818a';c.font='bold 35px sans-serif';
 c.fillText(guides[item.guide][0]+'  ×  '+places[item.place][0]+'  ×  '+guides[item.friend][0],58,905,875);
 c.save();c.translate(1158,846);c.rotate(-.09);c.strokeStyle='#e77555';c.lineWidth=5;c.strokeRect(-132,-60,264,120);
 c.setLineDash([5,5]);c.lineWidth=2;c.strokeRect(-123,-51,246,102);
 c.textAlign='center';c.fillStyle='#d15b44';c.font='bold 32px sans-serif';c.fillText('岛 屿 拼 豆',0,-8);
 c.font='bold 28px sans-serif';c.fillText('第 '+item.i+' 座',0,32,197);c.restore();
 show('海岛合影','<img id="vPicture" class="vPicture" alt="海岛合影"><div class="actions"><button class="dialogbtn" id="vReturn">返回</button><a class="cta" download id="vDownload">保存合影</a></div><p class="foot8">也可以长按图片保存</p>');
 const img=q('vPicture');img.src=card.toDataURL('image/png');
 offerPrint(q('vDownload'),img,'岛屿拼豆-'+item.i+'-'+title+'.png');q('vReturn').onclick=back||closeDialog;
 hub20.decorate(card,img,title,item)
}
function portrait(k){
 if(!s.cards[k])return;
 const i=cast.indexOf(k),[name,line,role]=letters[i];
 show('来自'+guides[k][1]+'的信','<section id="letterV"></section>');
 const el=q('letterV');
 el.append(poster(k,'vPortrait'),element('h4','',name+' · '+guides[k][0]),element('p','',line),element('small','',role+'　'+medalText8[s.cards[k]]));
 const a=element('div','actions');
 a.append(button('dialogbtn','再拼一幅',()=>play(k,true)),button('cta','收好',closeDialog));el.append(a)
}
function card(t,post=false){
 const k=t.key,r=record(t),a=r[r.method],total=counts8(t),done=stat8(t,a).ok;
 const own=post&&!!s.cards[k];
 const b=button('vTile'+(own?' collected':''),'',()=>{if(own)portrait(k);else play(k,post)});
 b.dataset.key=k;
 const picture=element('div','vSwatch'),cv=cv8(360);
 if(own)picture.append(poster(k,'vUnlocked'));
 else{front8(t,null,cv);picture.append(cv)}
 const tag=own?(s.cards[k]===3?'★ 金星':'已收集'):a.order.length?'继续拼':post?'待收集':total>100?'慢慢拼':'轻松拼';
 picture.append(element('small','vLabel',tag));
 const line=a.order.length&&!own?'已拼 '+done+' / '+total:own?'打开来信':total+' 颗 · '+t.pal.length+' 色';
 const title=element('div','vTileName');
 title.append(element('b','',t.name),element('span','', '›'));
 b.append(picture,title,element('div','vMinor',line));
 if(post&&k==='star'&&!own)title.querySelector('b').textContent='星汐 · 速拼';
 if(!post&&s.place)b.append(element('div','vDest','去'+guides[k][1]));
 return b
}
function route(box){
 const panel=element('div','vRoute'),body10=element('div','vBody');
 const photo=gallery(s);light30.route(photo);panel.append(photo,body10);box.append(panel);
 const task=errand(s);
 const ready=s.friend,stage=ready?2:s.place?1:0;
 const now=s.place?places[s.place][0]+(s.i===1?' · 已收入我的海岛':'已拼好'):guides[s.guide][0]+'带路';
 const cap=element('div','vOverline');
 const mark=element('div','vStep');
 for(let j=0;j<2;j++)mark.append(element('i',stage>j?'done':''));
 mark.append(element('span','',stage+' / 2'));
 const resumeKey=!ready&&choose(s).find(k=>s.drafts[k]?.[s.drafts[k].method]?.order?.length);
 cap.append(element('span','',ready?'两幅集齐 · 合影已收进岛册':resumeKey?'续拼 · '+(guides[resumeKey]||places[resumeKey])[0]:now),mark);body10.append(cap);
 if(!ready){
   body10.append(element('h2','vLead',resumeKey?'接着上次的进度拼':s.place?(s.i===1?'选个伙伴，一起去下一座岛':places[s.place][2]):(s.i===1?'第一幅，点亮灯塔或造艘小船':'先给小岛添一处风景')));
   const opts=element('div','vChoices');
   focus31.choices(opts,photo);
   body10.append(opts);
   if(task){
     const line=task.done?task.title+'条件已达成，合影时盖章':('可选 · '+task.title+'　'+task.request);
     body10.append(button('vWish'+(task.done?' got':''),line,guidebook))
   }
 }else{
   body10.append(element('h2','vLead','遇见了'+guides[ready][0]+'！'));
   const detail=element('div','vSend');
   if(task?.done)detail.append(element('div','vWish got','合影已盖上'+task.title+' · 共获 '+s.seals+' 枚'));
   if(cast.includes(ready)){
    const b=button('vPostStrip','',()=>portrait(ready));
    b.append(poster(ready,'vTiny'),element('span','',letters[cast.indexOf(ready)][0]+'的来信'),element('b','','打开 ›'));detail.append(b)
   }else detail.append(element('p','vQuote','下一站，'+guides[ready][1]+'。它会在岸边等你。'));
   const next=button('vPrimary','跟它去'+guides[ready][1]+'　→',sail);next.id='nextIsland';
   const download=button('vQuiet','查看和保存合影',()=>dlScene(s));download.id='saveIsland';
   detail.append(next,download);body10.append(detail)
 }
 focus31.link(body10,photo);
}
function heading(box,label,info){
 const row=element('div','vTitle');row.append(element('h2','vLead',label),element('span','vSmall',info));box.append(row)
}
function postOffice(box){
 row11(box,'post');
 heading(box,'海风邮局',totalCards()+' / 4 张');
 box.append(element('p','vSub',totalCards()===4?'四封来信已集齐，可以打开合照了。':'在这里或航线上拼好角色，就能打开它的信。'));
 if(totalCards()===4)box.append(button('vAll','查看海风小队合照',()=>{
    show('海风小队','<img id="allCast" class="vPicture" alt="海风小队的四张邮票"><div class="actions"><button id="vCloseAll" class="cta">收好</button></div>');
    q('allCast').src=q('castOriginal').dataset.src;q('vCloseAll').onclick=closeDialog
 }));
 const wrap=element('div','vChoices vMail');for(const k of cast)wrap.append(card(tile(k,true),true));box.append(wrap)
}
function book(box){
 challenge12.banner(box);
 const n=currentDone(),count=n*2+Number(!!s.place&&!s.friend);
 heading(box,'我的岛册',n+' 座岛 · '+count+' 幅 · '+s.stars+' 金星');
 hub20.book(box);light30.memory(box);tide31.album(box);row11(box,'book');
 if(!n){
  box.append(gallery(s),element('p','vSub','拼好风景和伙伴，这里就会收到第一张合影。'),button('vPrimary','回到'+islandName(s),()=>home('route')));return
 }
 showPage=Math.max(0,Math.min(showPage,Math.floor((n-1)/4)));
 box.append(element('div','vBookCount','委托邮戳 '+(s.seals||0)+' 枚　·　点开合影可保存图片'));
 const list=element('div','vPhotos');box.append(list);
 for(let i=n-showPage*4;i>0&&i>n-showPage*4-4;i--){
  const item=past(i);if(!item){list.append(element('p','vSub','暂时无法读取第 '+i+' 座岛'));continue}
  const b=button('vThumb','',()=>dlScene(item));
  b.append(sceneCanvas(item),element('strong','',fmt(i)+' · '+islandName({...item,seed:s.seed})+(item.badges.includes(3)?' ★':'')));list.append(b)
 }
 const paging=element('div','vPaging'),prev=button('vSmall','‹ 较新',()=>{showPage--;home('book')}),next=button('vSmall','更早 ›',()=>{showPage++;home('book')});
 prev.disabled=!showPage;next.disabled=n<=(showPage+1)*4;
 paging.append(prev,element('span','',(showPage+1)+' / '+Math.ceil(n/4)),next);box.append(paging);
 box.append(button('vPrimary','回到当前航线',()=>home('route')))
}
function guidebook(){
 show('无限航线','<section class="vHelp"><p><b>每座岛拼两幅</b>。在橘子港点「看故事」预览首航，两条路线任选其一。完成风景后可点「首航回忆」回看、保存明信片，以后也能在岛册找到。动画中可以跳过或直接选伙伴。每座岛先选一处风景，再选一个伙伴。完成后合影留在岛册，伙伴带你去下一座岛。</p><p>想快点拼就选小图。第二座岛起还有会变换形状的花、蝴蝶、城堡和风筝。熟悉的主题会再出现。</p><p>新图从白板开始，可自由换色或擦掉。按住看图，松开回到原位置。连划能一次放多颗，精点会放大指尖位置，松手放一颗，划出棋盘可取消。点「图纸」查看目标，点「提示」显示无色孔位，再点可收起。不用提示和检查拼完可获得金星。</p><p>点「创作」中的「照片拼豆」，从相册选照片并选择 81×81。全图统一取色，制作后可从任意分区开始。原照片仅用于取景，保存的是简化图纸和进度。</p><p>大图分成 27 × 27 的小区。点「分区」看进度或切换位置，点「放大」精拼 9 × 9。集齐各区自动合成整幅作品。</p><p>同一步的两幅图都可以试。拼好一幅后，另一幅试拼留在「在拼」中，续拼不改变航线。第二座岛起可以接委托，达成条件后合影会加盖专属邮戳。没完成也能出航。</p><p>点「今日同题」挑战三幅中高难度谜画，每天北京时间零点更新。解出任意一幅，即可在海岛摆放今日纪念品。可用题码或分享链接让朋友玩同一题。</p><p>在右上角「☰」中，点「拼块」把不同形状的彩豆拼回图纸局部，过关继续出题。双尺寸图鉴里每幅图都可选 27×27 轻松拼，或 81×81 分区精拼，进度独立保存。</p><p>点「挑战」进入无限谜画。用行列数字推理，解开后收集图章，点「下一关」继续。挑战和航线分开存档。</p><p>在「我的」找系列、材质和岛册，点「我的海岛」布置作品，在「拼块」试接纹路。在「我的」里选择对应存档进行备份或恢复。</p><p>进度保存在当前浏览器。清除浏览器数据可能丢失记录。</p><button type="button" class="textbtn" id="insideOld">打开经典图册</button></section><div class="actions"><button class="cta" id="vOkay">知道了</button></div>');
 q('insideOld').onclick=classics;
 q('vOkay').onclick=closeDialog
}
function classics(){
 studioBridge?.activeBoard();leave();hide();s.screen='classic';commit();
 if(active8)back8();
 hub8(0)
}
function home(page='route',save=true,dailyRender=null){
 light30.stop();if(active8&&!target?.voyage)back8();
 leave();
 s.screen=dailyRender?'route':page;
 q('vSound').innerHTML=q('music').innerHTML;q('vSound').setAttribute('aria-pressed',String(sound));
 if(save)commit();
 dom.hidden=false;document.body.classList.add('inHarbor');dom.scrollTop=0;
 const box=q('vContent');box.replaceChildren();box.className='vSheet v-'+page;
 focus31.select(dailyRender?'route':page);
 if(!dailyRender&&history.state?.view41)try{const state={...history.state};delete state.view41;history.replaceState(state,'')}catch{}
 dom.classList.toggle('isChallenge',page==='challenge');dom.classList.toggle('isPatches',page==='blocks');dom.classList.toggle('isShelf',page==='gallery');
 q('vHelp').setAttribute('aria-label',page==='blocks'?'拼块玩法':page==='challenge'?'挑战玩法':'航线玩法');
 if(dailyRender)dailyRender(box);else if(page==='blocks')patches13.screen();else if(page==='gallery')showShelf13(box);else if(page==='challenge')challenge12.screen();else if(page==='post')postOffice(box);else if(page==='book')book(box);else {route(box);focus31.tools(box)}
 if(failed||damaged||conflict)alertSave();
 studioBridge?.remote(page);
}
function mount(){
 photos14.load();journal20.boot();backup20.boot();
 dom.innerHTML='<div class="vWrap"><div class="vTop"><div class="vBrand"></div><button id="vSound" aria-label="声音" class="raised"></button><button id="vHelp" class="raised" aria-label="航线玩法">'+icon('info')+'</button></div><div id="vMsg" role="alert" hidden></div><section id="vContent" aria-live="polite"></section><div class="vNav" aria-label="航线导航"></div></div>';
 dom.querySelector('.vBrand').append(document.querySelector('header .logo').cloneNode(true),element('span','vEdition','无限航线'));
 const volume=()=>{q('vSound').innerHTML=q('music').innerHTML;q('vSound').setAttribute('aria-pressed',String(sound))};
 volume();q('vSound').onclick=()=>{q('music').click();volume()};q('vHelp').onclick=()=>q('dailyHead41')?challenge12.rules(true):s.screen==='blocks'?patches13.rules():s.screen==='challenge'?challenge12.rules():guidebook();
 glyphs.challenge=challenge12.trophy;glyphs.blocks=patches13.glyph;
 focus31.nav();

 q('back8').onclick=()=>target?.extra20?(home('book'),journal20.open('drafts')):target?.simple?mosaicReference11(target,true):target?.mosaic?regionPanel11(target):target?.voyage?home(target.post?'post':'route'):hub8(!target.daily&&isPic(target)?1:0);
 q('return8').onclick=()=>target?.photo?photos14.back():target?.mosaic?home('gallery'):target?.voyage?home('route'):back8();
 q('open').onclick=()=>active8&&target?.photo?photos14.back():active8&&target?.voyage?home('book'):hub8(active8&&!target.daily&&isPic(target)?1:0);
 q('mystery').onclick=()=>home('challenge');
 dialog.addEventListener('click',e=>{
  const more=e.target.closest('button[data-west13]');if(!more)return;
  const k=more.dataset.west13;
  if(k==='all'){returnShelf13='route';lastRead13='';shelfFilter13='西游';home('gallery')}
  else if(originals11[k]?.series==='西游')artView13(k)
 });
 const a=s.playing;
 const url=new URL(location.href),large=url.searchParams.get('puzzle');
 if(!url.search&&!url.hash&&tide31.resume())return true;
 if(url.searchParams.has('tide')){
  const code=url.searchParams.get('tide'),part=url.searchParams.get('round'),deck=url.searchParams.get('deck');url.searchParams.delete('deck');url.searchParams.delete('tide');url.searchParams.delete('round');try{history.replaceState(null,'',url.href)}catch{}
  home('route',false);tide31.from(code,part,deck);return true
 }
 if(url.searchParams.get('photo')==='1'){
  url.searchParams.delete('photo');try{history.replaceState(null,'',url.href)}catch{}
  home('route');photos14.open();return true
 }
 if(url.hash==='#blocks'||url.searchParams.get('blocks')==='1'||url.searchParams.get('gallery')==='1'){
  const page=url.hash==='#blocks'||url.searchParams.get('blocks')==='1'?'blocks':'gallery';
  url.searchParams.delete('blocks');url.searchParams.delete('gallery');url.hash='';
  try{history.replaceState(null,'',url.href)}catch{}
  home(page);return true
 }
 if(url.hash==='#challenge'||url.searchParams.get('challenge')==='1'){
   url.searchParams.delete('challenge');url.hash='';
   try{history.replaceState(null,'',url.href)}catch{}
   home('challenge');return true
 }
 if(large&&Object.hasOwn(originals11,large)){
  const mini=url.searchParams.get('size')==='27'&&Object.hasOwn(originals11,large+'-27');
  url.searchParams.delete('size');url.searchParams.delete('puzzle');try{history.replaceState(null,'',url.href)}catch{}
  home('gallery',false);openArt13(mini?large+'-27':large);return true
 }
 if(['#flow','#restore','#blocks','#paint','#blank','#creative','#challenge'].includes(location.hash)||url.searchParams.get('me')==='1')return false;
 if(url.searchParams.has('tab')||url.searchParams.get('scenes')==='1'||history.state?.studioTab){
   home('route',false);return true
 }
 if(a?.extra&&journal20.resume(a.extra))return true;
 if(a?.mosaic){
   const g=series11(a.mosaic);
   if(g&&Number.isInteger(a.zone)&&g.list[a.zone]){
    lastRead13=g.root;playRegion11(g,a.zone,['post','book','gallery'].includes(a.origin)?a.origin:'route');
    if(win8)regionPanel11(target);return true
   }
 }
 if(s.screen==='classic'&&last8&&!dialog.open)return false;
 if(a&&!a.mosaic&&(a.post?cast.includes(a.key):choose(s).includes(a.key))){play(a.key,!!a.post);return true}
 home(['challenge','blocks','gallery','book','post'].includes(s.screen)?s.screen:'route',false);return true
}
return {mount,home,works,hide,exitStudio,journal:hub20.journal,daily:tide31,dailyInfo:tide31.info,photos14,journal20,backup20,islet20,weave20,record,persist,win,complete,onBoard,play,grid,choose,zoomRegion11,regionPanel11,mosaicReference11,dotMap11,openSeries11,get state(){return s}}


})():null;
const sceneOriginalURL=location.href;
if(!Voyage10?.mount()&&last8&&!location.hash&&!dialog.open)start8(last8,rec8(last8).method);
if(new URLSearchParams(location.search).get('me')==='1'&&!dialog.open){
 try{history.replaceState(null,'',location.pathname+location.hash)}catch{}
 profile9()
}
if(Voyage10)byId8('fallbackV').hidden=true;
;if(Voyage10){(()=>{
const sceneCSS=":host{position:fixed;display:block;inset:0;z-index:1200;color:#183c50;isolation:isolate;text-align:left;line-height:1.45;letter-spacing:normal;--inkblue:#183c50;--sea:#137674;--dim:#516d79;--sun:#ffcb59;--rim:#cddfdb;--cream:#fffdf7;--float:0 3px 0 #183c5012,0 13px 35px #14384c12;--round:ui-rounded,'Nunito','Avenir Next','PingFang SC','Microsoft Yahei','Noto Sans CJK SC',system-ui,sans-serif;font:600 16px/1.45 var(--round);-webkit-text-size-adjust:100%;color-scheme:light}\n*,*:before,*:after{box-sizing:border-box} :where(h1,h2,p,ol){margin:0} [hidden]{display:none!important}\nsvg{display:block;flex:none} canvas,img{display:block;max-width:100%}\nbutton{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:0;color:inherit;padding:0;cursor:pointer;font:inherit;font-weight:750;letter-spacing:inherit;background:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;transition:background .15s,transform .15s,box-shadow .15s;min-width:0}\nbutton:disabled{cursor:default}button:active:not(:disabled){transform:translateY(2px)}:focus-visible{outline:3px solid #df8030;outline-offset:3px}button:disabled:not(.toggle,.ink){opacity:.52}\n#app{height:100%;width:100%;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;align-items:center;position:relative;\n background:radial-gradient(#233f4810 .85px,transparent 1px) 0 0 / 17px 17px,linear-gradient(156deg,#fff9e9 3%,#faf9ee 50%,var(--tint) 105%);\n padding:calc(18px + env(safe-area-inset-top)) max(24px,env(safe-area-inset-right)) calc(32px + env(safe-area-inset-bottom)) max(24px,env(safe-area-inset-left))}\n#app>*{flex:none}\n#app header{width:min(1080px,100%);height:54px;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:24px}\n.brand,.headerTools,.pager,.caption,.between,.actions,.go,.buttons,.tools,.eyebrow,.pages,.nudge,.ph,.sectionTitle,.back{display:flex;align-items:center;gap:10px}\n.brand{font-size:24px;letter-spacing:-1px;font-weight:950;gap:9px;color:#173f51}\n.brand:lang(zh){letter-spacing:1px}.brand svg{filter:drop-shadow(0 2px white)}\n#app nav{display:flex;position:absolute;top:calc(20px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);gap:3px;background:#ffffffb0;padding:4px;border:1px solid #3259691f;border-radius:40px;box-shadow:0 2px 0 #2349580c}\nnav button{color:#486374;border-radius:25px;height:40px;font-size:14px;padding:0 17px;gap:7px;white-space:nowrap}\nnav button.active{background:var(--inkblue);color:white}nav .active svg{color:#ffd26b}\n.round,.locale,.back{min-height:40px;min-width:40px;border-radius:50%;background:#fffdf6;border:1px solid #c9d9d7;box-shadow:0 2px 0 #183c5014}\n.locale,.back{border-radius:28px;font-size:14px;padding:0 15px}\n.hTitle{font-size:18px}.round:hover,.locale:hover,.back:hover,.secondary:hover{background:#f1faf6}\nmain{position:relative;width:min(100%,1050px);margin:auto 0;animation:come .23s ease-out}\nmain.home,main.play,main.place{display:grid;grid-template-columns:1.13fr 1fr;grid-template-areas:'pic title' 'pic tasks';grid-template-rows:auto 1fr;column-gap:clamp(28px,4.5vw,65px);align-items:center}\n.heading{grid-area:title;display:flex;justify-content:space-between;align-items:center;gap:5px;width:100%;margin-top:5px}\n.eyebrow{font-size:12px;line-height:1.3;letter-spacing:1.2px;font-weight:850;color:var(--tone);gap:9px;font-variant-numeric:tabular-nums}\n.eyebrow i{height:3px;width:3px;border-radius:9px;background:currentColor}.tinyDot{width:13px;height:13px;box-shadow:inset 0 0 0 4px currentColor;border-radius:15px}\nh1,h2,b,strong{font-weight:850}h1{font-size:clamp(30px,3.4vw,42px);letter-spacing:-1.25px;line-height:1.15;margin:8px 0 0;text-wrap:balance}\nh1:lang(zh){letter-spacing:.025em}h2{font-size:18px;line-height:1.35}\np,.intro{font-size:15px;font-weight:550;color:var(--dim);line-height:1.55}\n.paper,.boardBox,.mount{grid-area:pic;position:relative;background:var(--cream);border:1px solid #c9d6d2;box-shadow:0 4px 0 #e0decd,0 17px 36px #0f384919;border-radius:26px;padding:15px;max-width:100%;width:100%;justify-self:center}\n.paper:before,.paper:after{position:absolute;content:'';background:repeating-linear-gradient(90deg,#fad27cf0 0 9px,#ffdf94e8 9px 17px);width:78px;height:22px;transform:rotate(-32deg);top:6px;left:-11px;z-index:2;pointer-events:none;box-shadow:0 1px 1px #b68a4936}\n.paper:after{left:auto;right:-11px;transform:rotate(32deg)}\n.photo{position:relative;overflow:hidden;border-radius:15px;cursor:zoom-in;isolation:isolate;box-shadow:0 0 0 1px #133e4c24}\n#view,#board,#layoutView{width:100%;height:auto;aspect-ratio:1/1}\n.caption,.between,.ph,.sectionTitle{justify-content:space-between}\n.caption{padding:11px 2px 0;min-height:40px;font-size:14px}.toggle{color:var(--tone);font-size:14px;min-height:36px;padding:0 11px;border-radius:25px;background:var(--tint)}\n.actions .round{background:transparent;box-shadow:none;min-height:36px;min-width:36px;border:0}\n.tasks{grid-area:tasks;align-self:stretch;display:flex;flex-direction:column;justify-content:center}\n.intro{margin:7px 0 20px}.counter{font-size:15px;color:var(--dim);font-weight:650}.counter b{font-size:20px;color:var(--tone)}\n.strips{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:8px 0 20px}\n.strips div{height:7px;border-radius:9px;background:#dae2dc;border:1px solid #123f4d08}\n.strips .filled{background:var(--tone)}.strips .started{background:#edb447}\n.parts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}\n.part,.tile,.mode,.storage,.empty{background:#fffef9;border:1.5px solid #d9e2dc;box-shadow:0 3px 0 #153c4a10;position:relative}\n.part{display:flex;flex-direction:column;gap:2px;padding:10px 3px 11px;border-radius:19px;line-height:1.25;transition:.17s}\n.part canvas{width:clamp(57px,min(9vw,10vh),90px);margin-bottom:4px}\n.part b{font-size:clamp(12px,1.1vw,15.5px);letter-spacing:-.15px}.part small,.tile small,.mode small{font-size:12px;color:var(--dim);font-weight:600}\n.part.current{box-shadow:0 0 0 1.5px var(--tone),0 4px 0 #2561682b;background:#fffef8;border-color:var(--tone)}\n.part.collected{background:var(--tint);border-color:#afcec8}\n.part em,.pin{position:absolute;top:7px;right:7px;width:21px;height:21px;background:var(--tone);color:white;border-radius:21px;display:grid;place-items:center}\n.pin{width:9px;height:9px;background:#eba642}\n.go{margin-top:22px;gap:12px}\n.primary,.secondary,.tools button,.rowButton{padding:11px 16px;border-radius:17px;min-height:50px;font-size:16px;gap:9px}\n.primary{background:var(--inkblue);color:white;box-shadow:0 4px 0 #0b2534,0 6px 12px #183c501a;width:100%;font-weight:830}\n.primary svg{color:#ffcf61}.primary:hover{background:#21536a}.secondary,.tools button,.rowButton{background:var(--cream);border:1px solid #b9ceca;box-shadow:0 3px 0 #17394b16;font-size:14px}\n.go .primary{flex:1;width:auto}.go .secondary{white-space:nowrap}.subaction{margin:14px auto 0;color:var(--tone);font-size:14px;min-height:36px}\n#alert,#toast{color:#6b420e;background:#ffefc7;border-radius:12px;font-size:13px;padding:8px 14px;margin-bottom:12px;text-align:center;z-index:4}\n#alert button{text-decoration:underline}#toast{background:#153d51;box-shadow:var(--float);color:white;position:absolute;bottom:calc(75px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:12;max-width:90%;width:max-content;font-size:15px;padding:12px 17px;pointer-events:none}\n.landing{position:absolute;transform:translate(-50%,-50%);animation:land .82s cubic-bezier(.25,.8,.35,1) forwards;pointer-events:none}\n@keyframes land{0%{opacity:.25;transform:translate(-50%,-58%) scale(1.8) rotate(-9deg);filter:drop-shadow(0 6px 6px #162d44aa)}52%{opacity:1;transform:translate(-50%,-50%) scale(1.04);filter:drop-shadow(0 0 9px #ffe97f)}100%{opacity:0}}\n@keyframes come{from{opacity:.65;transform:translateY(4px)}}\n@media(hover:hover){\n .part:hover,.tile:not(:disabled):hover,.mode:hover{transform:translateY(-3px);border-color:var(--tone);box-shadow:0 4px 0 #26575317,0 4px 14px #2854640e}\n nav button:not(.active):hover{background:#fff}\n}\nmain.play,main.place{grid-template-columns:1.16fr 1fr;grid-template-rows:auto auto;align-content:center}\n.boardBox,.mount{padding:10px;border-radius:22px;width:min(100%,max(400px,75svh))}\n#board,#layoutView,#refBig{border-radius:14px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair;background:#f4f3e8;box-shadow:inset 0 2px 5px #16384322}\n#layoutView{cursor:grab}#layoutView:active{cursor:grabbing}\n.pieceHead{grid-area:title;display:flex;align-items:center;justify-content:space-between;align-self:end;gap:18px;width:100%;margin-bottom:20px}\n.headText{flex:1}.headText h1,.positioner h1{font-size:clamp(25px,2.9vw,36px)}\n.meter{height:8px;border-radius:6px;background:#dbe3dd;margin-top:18px;overflow:hidden}\n#fill{background:var(--tone);height:100%;border-radius:inherit;transition:width .2s}\n#count{display:block;font-size:14px;color:var(--tone);margin:5px 0 0}\n.pattern{border:1px solid var(--rim);background:white;box-shadow:var(--float);border-radius:16px;padding:9px;flex-direction:column;gap:5px;font-size:13px}\n.pattern span{display:flex;align-items:center;gap:5px}.pattern canvas{width:clamp(105px,12vw,155px)}\n.tray{grid-area:tasks;align-self:start;min-width:0;width:100%}\n#tip{font-size:14px;color:var(--dim);min-height:26px;line-height:1.35;margin-bottom:4px}\n#paintbox{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));align-items:center;background:white;border:1px solid var(--rim);border-radius:19px;box-shadow:var(--float);padding:14px 7px 9px;gap:4px}\n.ink{flex-direction:column;gap:7px;font-size:15px;color:var(--dim);font-variant-numeric:tabular-nums;position:relative}\n.ink span{background:var(--ink);border-radius:100%;aspect-ratio:1;width:clamp(25px,85%,42px);border:1px solid #11304435;box-shadow:inset 0 -3px #102a4622,0 2px 0 #1d455111;display:grid;place-items:center}\n.ink span:after{content:'';width:31%;aspect-ratio:1;border-radius:50%;background:#143b5199;box-shadow:0 1px #ffffffa3}\n.ink[aria-pressed=true] span{outline:2.5px solid #173d51;outline-offset:2px}\n.ink[aria-pressed=true] small{color:var(--inkblue);font-weight:900}\n.ink[disabled] span{opacity:.3}\n.tools{margin-top:16px;gap:9px}\n.tools button{flex:1;min-height:46px;padding:9px 2px;gap:6px}\n.tools button[aria-pressed=true]{background:var(--tone);color:white}\n#place{margin-top:13px}\n.magnifier{position:absolute;width:100px;pointer-events:none;border:3px solid white;background:var(--cream);box-shadow:0 2px 14px #0c2e4d35;border-radius:14px;overflow:hidden}\n.positioner{grid-column:2;grid-row:1/-1}.positioner p{margin:15px 0 22px;min-height:46px}.positioner .error{color:#a73625}\n.nudge{gap:7px}.nudge button{flex:1;min-width:0;border-radius:12px;min-height:44px}.nudge #reset{flex:1.8;padding:5px;gap:5px}\n#upOne svg{transform:rotate(-90deg)}#downOne svg{transform:rotate(90deg)}\n.map,.album,.more{width:min(100%,955px)}\n.sectionTitle{margin:0 0 22px}.sectionTitle h1{margin:0 0 6px;font-size:32px}.sectionTitle>b{font-size:20px;color:var(--tone);white-space:nowrap}\n.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:19px}\n.tile{padding:10px 10px 15px;display:grid;grid-template-columns:minmax(0,1fr) 24px;gap:12px;border-radius:20px;text-align:left;color:var(--tone)}\n.tile canvas,.loopIcon{width:100%;aspect-ratio:1/1;grid-column:1/-1;border-radius:12px}\n.loopIcon{display:grid;place-items:center;background:repeating-linear-gradient(-45deg,var(--tint) 0 15px,#fff9e7 15px 30px);color:var(--tone)}\n.labelBlock{display:grid;gap:3px;padding-left:5px;color:var(--inkblue);line-height:1.25;min-width:0;overflow-wrap:anywhere}\n.tile.selected{border-color:var(--tone);box-shadow:0 0 0 1.5px var(--tone)}\n.pages{justify-content:center;margin:18px auto;gap:20px;font-size:14px}\n.empty,.storage{margin-top:24px;border-radius:20px;padding:20px}\n.storage p,.empty p{margin:6px 0 16px;font-size:14px}.empty{text-align:center;padding:32px 15px}\n.empty>svg{margin:0 auto 12px;color:var(--tone)}.empty .primary{max-width:230px}\n.buttons .secondary{min-height:42px;padding:8px 13px}\n.gameList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}\n.mode{border-radius:20px;padding:20px;gap:12px;text-align:left}.mode .labelBlock{flex:1}.gameIcon{background:var(--tint);border-radius:14px;color:var(--tone);padding:13px}\n.mode:nth-child(2n) .gameIcon{background:#ffe9b6;color:#9e5a19}\ndialog{border:1px solid #ddd9c8;color:inherit;background:var(--cream);width:min(430px,94vw);max-width:none;max-height:90svh;padding:20px;border-radius:25px;margin:auto;box-shadow:0 22px 65px #162e4859;text-align:center;overscroll-behavior:contain}\ndialog::backdrop{background:#112c43a1;backdrop-filter:blur(5px)}\ndialog.large,dialog.patternModal{width:min(94vw,74svh,700px)}\ndialog[open]{animation:come .18s ease-out}\n.ph{margin-bottom:14px;text-align:left}.ph h2{font-size:19px}.ph .round{flex-shrink:0}\ndialog p{margin:12px 0 15px;font-size:14px}\n.steps{list-style:none;padding:2px 0 20px;text-align:left;font-size:14px;font-weight:550}\n.steps li{display:flex;gap:16px;margin:11px 0}.steps b{color:var(--sea);font-size:17px}\n.rowButton{width:100%;margin:6px 0;justify-content:space-between;border-radius:13px}\n#sticker{width:57%;margin:auto}\n#enlarged,#refBig,.result,.reward canvas{width:100%;border-radius:12px}\n#enlarged+.primary{margin-top:12px}\n.result{-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default}\n.reward{position:relative;width:82%;margin:0 auto 28px}.medal{position:absolute;right:-11px;bottom:-18px;display:grid;place-items:center;background:#ffcb4b;border:5px solid white;width:62px;height:62px;border-radius:50%;box-shadow:var(--float);transform:rotate(12deg)}\n.medal svg{fill:#ffffea;stroke:#a94a15}\n@media(min-width:851px) and (max-width:990px){nav button{font-size:13px;padding:0 10px;gap:4px}#app nav{left:53%}.brand{font-size:20px}.part canvas{width:64px}.go .primary{font-size:15px}}\n@media(min-width:851px) and (max-height:755px){#app header{margin-bottom:15px}.paper{max-width:calc(100svh - 177px);min-width:390px}.part canvas{width:clamp(47px,9svh,69px)}.part{padding-block:7px}.strips{margin-bottom:12px}.intro{margin-bottom:10px}.go{margin-top:16px}.heading h1{font-size:32px}.heading{margin-top:0}}\n@media(max-width:850px){\n  #app{--bottom:65px;padding:calc(8px + env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) calc(var(--bottom) + 18px + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}\n  #app[data-view=play],#app[data-view=place]{--bottom:2px}\n  #app header{max-width:590px;height:47px;margin-bottom:10px} .brand{font-size:20px;gap:7px}.brand svg{width:37px;height:auto}\n  #app nav{position:fixed;top:auto;bottom:0;left:0;transform:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-radius:20px 20px 0 0;background:#fffef8;width:100%;gap:1px;padding:6px max(10px,env(safe-area-inset-right)) calc(5px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));border:1px solid var(--rim);border-bottom:0;box-shadow:0 -5px 24px #183a490a;z-index:3}\n  nav button{font-size:12px;height:51px;flex-direction:column;padding:0 4px;gap:3px;background:none;line-height:1.2}\n  nav button.active{background:var(--tint);color:var(--tone);border-radius:17px}nav .active svg{color:var(--tone)}\n  .round,.locale,.back{min-width:38px;min-height:38px}.locale,.back{padding:0 13px;font-size:13px}\n  .headerTools,.pager,.actions{gap:7px}.hTitle{font-size:15px}\n  main{max-width:590px}\n  main.home,main.play,main.place{display:flex;flex-direction:column;gap:clamp(9px,1.65svh,19px);max-width:490px;justify-content:center}\n  main.home{--art:min(100%,max(244px,calc(100svh - 487px)),420px)}\n  .heading{margin:0}.eyebrow{font-size:10px;gap:7px}.tinyDot{width:10px;height:10px;box-shadow:inset 0 0 0 3px currentColor}\n  h1,.headText h1,.positioner h1{font-size:clamp(23px,6vw,30px);margin-top:4px}\n  h2{font-size:16px}\n  .paper{width:var(--art);padding:8px 8px 4px;border-radius:18px;box-shadow:0 3px 0 #dfdece,0 8px 25px #14374612}\n  .paper:before,.paper:after{width:48px;height:15px;left:-8px;top:3px}.paper:after{left:auto;right:-8px}\n  .photo{border-radius:11px}.caption{padding:4px 0 0;min-height:35px}.toggle{min-height:31px;gap:6px;font-size:12px;padding:0 10px}.actions .round{min-height:32px;min-width:33px}\n  .intro{display:none}.tasks{width:100%}\n  .tasks .between h2{font-size:15px}.counter,.counter b{font-size:14px}\n  .strips{margin:5px 0 11px;gap:4px}.strips div{height:5px}\n  .parts{gap:9px 10px}.part{border-radius:14px;padding:7px 2px;gap:1px}\n  .part canvas{width:clamp(40px,min(13vw,6.1svh),67px);margin:0 0 2px}\n  .part b{font-size:clamp(12px,3.36vw,15px)}.part:lang(en) b{font-size:clamp(11px,3vw,14px)}\n  .part small{font-size:11px}.part em{width:17px;height:17px;top:4px;right:4px}\n  .go{margin-top:14px;gap:9px}.primary,.secondary{font-size:15px;padding:10px 11px;min-height:47px;border-radius:14px;gap:6px}.secondary{font-size:14px}\n  .home .subaction{margin-top:9px}\n  main.play{max-width:min(100%,max(380px,calc(100svh - 334px)),545px)}\n  .pieceHead{order:-1;gap:14px;margin:0}.headText{width:auto;flex:1}\n  .meter{margin-top:9px;height:6px}#count{font-size:12px;margin-top:3px}\n  .pattern{flex-direction:row-reverse;gap:6px;padding:5px 6px;border-radius:12px}\n  .pattern canvas{width:clamp(72px,11.3svh,109px)}.pattern span{font-size:11px;flex-direction:column;gap:3px}\n  .boardBox,.mount{min-width:0;width:100%;padding:7px;border-radius:16px}#board,#layoutView{border-radius:11px}\n  #tip{margin:0 0 6px;font-size:13px;min-height:18px;line-height:1.34;text-align:center}\n  #paintbox{padding:12px 6px 6px;border-radius:15px;gap:3px}.ink{font-size:14px;gap:6px}\n  .tools{margin-top:12px;gap:9px}.tools button{font-size:13px;padding-block:8px;min-height:44px;border-radius:13px}\n  .positioner{width:100%}.positioner p{margin:7px 0 12px;font-size:14px;min-height:0}\n  .sectionTitle{margin-bottom:16px}.sectionTitle h1{font-size:25px}.sectionTitle p{font-size:13px}.sectionTitle>b{font-size:17px}\n  .tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}\n  .tile{padding:7px 7px 12px;border-radius:15px;grid-template-columns:minmax(0,1fr) 17px;gap:8px}\n  .tile svg:not(.loopIcon svg){width:17px}.tile b{font-size:14px}.labelBlock{padding-left:2px}.tile small{font-size:11px}\n  .storage{padding:15px}.storage p{font-size:13px}\n  .gameList{grid-template-columns:1fr;gap:11px}.mode{padding:12px 14px;border-radius:16px;font-size:15px}.gameIcon{padding:9px}\n  dialog{padding:15px}.steps{font-size:14px}.ph h2{font-size:17px}\n}\n@media(max-width:850px) and (max-height:795px){\n #app header{margin:0 0 6px;height:42px}main.home,main.play{gap:10px}\n .part{padding-block:5px}.part canvas{width:clamp(39px,5.8svh,46px)}.parts{gap:8px}\n .strips{margin:4px 0 8px}.home .go{margin-top:11px}.home .primary{min-height:43px}\n main.home{--art:min(100%,max(232px,calc(100svh - 448px)),380px)}\n}\n@media(max-width:850px) and (max-height:700px){\n #app{--bottom:57px;padding-top:calc(4px + env(safe-area-inset-top))}\n #app nav button{height:45px}.intro{display:none}\n .tasks .strips{display:none}.tasks .between{margin-bottom:6px}\n .pattern canvas{width:65px}#paintbox{padding-top:10px}\n main.home{--art:min(100%,max(209px,calc(100svh - 415px)),360px)}\n .paper .caption{min-height:27px}.paper .toggle,.actions .round{min-height:28px}.part b{font-size:12px}\n}\n@media(max-width:360px){\n #app{padding-inline:11px}.brand{font-size:17px}.brand svg{width:31px}\n .round,.locale,.back{min-width:34px;min-height:35px}\n .locale,.back{padding-inline:9px}.part:lang(en) b{font-size:10.5px}\n h1,.headText h1{font-size:21px}.heading .eyebrow{font-size:10px}\n .pattern canvas{width:65px}.pattern span{font-size:10px}\n .nudge{gap:4px}.nudge #reset{font-size:12px}.positioner p{font-size:13px}\n .tile b{font-size:12px}.tile{gap:6px}.tile small{font-size:10px}\n #tip{font-size:12px}.go .primary,.go .secondary{font-size:13px}\n}\n@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}.landing{display:none}}\n/* Leave the primary action reachable even if the browser has a short viewport. */\n@media(max-width:850px){\n .tasks{position:relative}.tasks .between{margin-bottom:9px}.tasks .strips{display:grid;position:absolute;left:93px;right:50px;top:8px;margin:0}\n .home .part{padding-block:5px}.home .parts{row-gap:8px}\n .home .part canvas{width:clamp(39px,min(13vw,5.8svh),62px)}\n main.home{--art:min(100%,max(210px,calc(100svh - 541px - env(safe-area-inset-top) - env(safe-area-inset-bottom))),418px)}\n .map,.album,.more{margin:4px 0 auto}\n}\n@media(max-width:850px) and (max-height:795px){\n main.home{--art:min(100%,max(207px,calc(100svh - 506px - env(safe-area-inset-top) - env(safe-area-inset-bottom))),380px)}\n}\n@media(max-width:850px) and (max-height:700px) {\n .home .part small{display:none}.home .part .pin{width:6px;height:6px}.home .part.collected small{display:none}\n main.home{--art:min(100%,max(173px,calc(100svh - 448px - env(safe-area-inset-top) - env(safe-area-inset-bottom))),360px)}\n .home .part canvas{width:38px}.home .part{padding-block:4px}.home .tasks .between{margin-bottom:7px}\n}\n@media(max-height:600px) and (min-width:600px) {\n #app{padding:5px max(10px,env(safe-area-inset-right)) 12px max(10px,env(safe-area-inset-left))}\n #app header{height:38px;max-width:950px;margin:0 0 9px}\n #app nav{position:absolute;top:3px;bottom:auto;left:51%;transform:translateX(-50%);max-width:370px;width:auto;display:flex;border:1px solid #3259691f;padding:3px;gap:1px;border-radius:30px}\n #app nav button{flex-direction:row;font-size:11px;gap:3px;height:32px;padding:0 9px}\n nav button svg{width:16px;height:16px}\n .brand{font-size:16px;gap:5px}.brand svg{width:30px}.headerTools{gap:4px}.locale,.round,.back{min-height:32px;min-width:32px}\n main.home,main.play,main.place{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:'pic title' 'pic tasks';grid-template-rows:auto 1fr;max-width:850px;column-gap:20px;row-gap:6px;align-items:center}\n main.play,main.place{grid-template-rows:auto auto}\n main.home .paper{min-width:0;width:min(100%,max(235px,calc(100svh - 101px)));padding:6px 6px 2px;border-radius:14px}\n .heading{margin:0}.home h1,.headText h1,.positioner h1{font-size:22px;margin-top:2px}\n .intro,.home .part small,.heading .eyebrow{display:none}.tasks{align-self:start}\n .home .between{margin:0 0 6px}.home .parts{gap:7px}.home .part canvas{width:clamp(28px,10.3svh,55px);margin-bottom:1px}\n .home .part{padding:4px 0}.home .part b{font-size:11px}.go{gap:7px;margin-top:9px}\n .primary,.secondary,.go .primary,.go .secondary{padding:7px 8px;min-height:37px;font-size:13px;border-radius:12px}\n .subaction{font-size:12px;margin-top:4px;min-height:28px}\n .boardBox,.mount{min-width:0;width:min(100%,max(242px,calc(100svh - 69px)));padding:6px}\n .pieceHead{margin:0}.pattern canvas{width:77px}.pattern{padding:3px;gap:4px;flex-direction:row-reverse}\n #tip{margin:4px 0}#paintbox{padding:9px 5px 3px}.tools{margin-top:7px;gap:6px}.tools button{min-height:33px;padding:5px 1px}\n .positioner{grid-row:1/3;grid-column:2}\n .paper .caption{padding:0;min-height:30px}.paper .actions .round,.toggle{min-height:28px}\n}\n@media(max-height:600px) and (min-width:600px) and (max-width:729px){nav button svg,.brand svg{display:none}}\n@media(max-height:600px) and (min-width:600px) and (max-width:850px){.map,.album,.more{max-width:100%}.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}}\n\n#touchText{color:var(--dim);font-size:12px;font-weight:600;white-space:nowrap}\n.part.chosen{background:var(--tint);border-color:var(--tone)}\n.context{font-size:13px;color:var(--sea);padding:7px 13px;border-radius:30px;background:#ddf0e7;margin-top:12px}\n#inScene{width:100%;border-radius:14px}\n@media(min-width:851px){.map{width:min(100%,955px,max(631px,calc((100svh - 333px)*1.5)))}}\n@media(max-width:850px){#touchText{font-size:11px}}\n@media(max-width:850px) and (max-height:750px){#touchText{display:none}}\n@media(max-width:850px) and (max-height:830px){.caption{gap:2px}#touchText{font-size:10px}}\n.result{max-height:51svh;object-fit:contain}.large .context{margin:10px 0 0}.large p{margin-block:9px}\n\n/* The style menu previews the current world and never writes a play record. */\n#surface{gap:5px;padding:0 12px;white-space:nowrap;color:#154d5d}\n.surfaceBox{width:min(760px,96vw)}\n.surfaceOptions,.switchSurface{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}\n.option{padding:6px 6px 13px;border:1px solid var(--rim);border-radius:16px;display:flex;flex-direction:column;align-items:center;gap:6px;background:white;color:#21475a}\n.option canvas{border-radius:11px;width:100%;margin-bottom:4px}\n.option span{font-size:13px;color:#546673;font-weight:600}\n.option.on{box-shadow:0 0 0 2px var(--sea);background:#edf9f4}\n.surfaceBox p{margin:20px 0 3px}\n.switchSurface{padding:4px;gap:5px;border-radius:28px;background:#e6efec;margin:13px auto 0;max-width:320px;font-size:14px}\n.switchSurface button{min-height:33px;border-radius:23px;color:var(--dim)}\n.switchSurface [aria-pressed=true]{color:white;background:var(--inkblue)}\n.switchSurface+.primary{margin-top:11px}\n#variations.remixTile{opacity:1}.remixTile:disabled .loopIcon canvas{filter:saturate(.68)}\n.loopIcon{position:relative;isolation:isolate;overflow:hidden}\n#skyTile{position:absolute;inset:0;height:100%;width:100%;object-fit:cover;z-index:-1}\n.loopIcon>svg{color:white;filter:drop-shadow(0 1px 5px #274f8a);stroke-width:2;width:29%;height:29%}\n@media(min-width:851px) and (max-width:1010px){#app nav{left:49%}.headerTools{gap:5px}#surface{padding:0 9px}.brand{font-size:19px}.brand svg{width:34px}}\n@media(max-width:850px){#surface{font-size:12px;padding:0 10px;gap:4px}.brand{font-size:19px}.brand svg{width:35px}}\n@media(max-width:402px){.surfaceOptions{gap:10px}.option{gap:3px}.option span{font-size:11px}.brand{gap:6px}.headerTools{gap:6px}.brand:lang(en){font-size:18px}.brand:lang(zh){letter-spacing:0}}\n@media(max-width:365px){#surface svg:first-child{display:none}.brand svg{width:29px}.brand:lang(en){font-size:16px}.locale{padding-inline:9px}.headerTools{gap:4px}}\n@media(max-height:600px) and (min-width:600px) and (max-width:980px){.headerTools{gap:3px}.headerTools .locale{padding:0 7px}.brand{font-size:16px}#surface svg:first-child{display:none}#app nav{left:48%}}\n@media(max-height:600px) and (min-width:600px) and (max-width:698px){#app header .brand{font-size:14px}#app header .brand svg{display:none}#app nav{left:46%}#app nav button{padding-inline:6px}}\n\n#loupe{width:100%;aspect-ratio:1;overflow:hidden;border-radius:14px;touch-action:none;user-select:none;-webkit-user-select:none;isolation:isolate}\n#loupe canvas{pointer-events:none;transform-origin:0 0;width:100%;border-radius:0;will-change:transform}\n.zoomRow{display:flex;align-items:center;gap:9px;justify-content:space-between;margin-top:8px;color:var(--dim)}\n.zoomRow small{font-size:12px}\n#zoomStep{min-height:33px;padding-inline:12px;min-width:58px;font-variant-numeric:tabular-nums}\n.artModal .switchSurface{margin-top:7px}\n#app header #surface{white-space:nowrap}\n#app header .brand{flex-shrink:0}\n@media(max-width:355px){.headerTools button#surface{font-size:11px;padding-inline:7px}#app header .brand{font-size:16px}}\n@media(min-width:851px){dialog.artModal{width:min(94vw,calc(84svh - 108px),850px);min-width:330px}}\n@media(max-width:850px) and (orientation:landscape){dialog.artModal{width:max(265px,69svh)}}\n\n\n@media(max-width:540px){\n .surfaceOptions{grid-template-columns:1fr;gap:8px}\n .surfaceOptions .option{display:grid;grid-template-columns:min(26vw,103px) 1fr;grid-template-rows:1fr 1fr;column-gap:14px;row-gap:4px;text-align:left;padding:6px}\n .surfaceOptions .option canvas{grid-row:1/3;grid-column:1;margin:0}\n .surfaceOptions .option b{align-self:end}\n .surfaceOptions .option span{align-self:start;font-size:12px}\n .surfaceBox p{margin-top:12px;font-size:13px}\n}\n/* The remix action spans the map after its two rows of complete worlds. */\n#variations.remixTile{grid-column:1/-1;grid-template-columns:clamp(72px,15vw,128px) 1fr 24px;align-items:center;padding:9px}\n#variations .loopIcon{grid-column:1;aspect-ratio:1.62}\n#variations .loopIcon>svg{width:50%;height:54%}\n/* The studio lives above the old screens, with the same navigation dock\n   on every browsing surface. Gameplay keeps the full viewport. */\n:host{--deep:#123c4f;--sea:#007969;--mint:#dbf1ea;--pale:#f1f6f4;--inkblue:var(--deep);--glass:#fffffff2;--dim:#486573;--rim:#d6e5e1;--foot:calc(70px + env(safe-area-inset-bottom))}\n:host([data-remote]){pointer-events:none}\n#app[data-view=remote]{background:transparent;padding:0;overflow:hidden}\n#app[data-view=remote]>:not(nav){display:none!important}\n#app[data-view=remote]>nav{pointer-events:auto}\n#app:not([data-view=play],[data-view=place],[data-view=remote]){\n padding:calc(14px + env(safe-area-inset-top)) max(24px,env(safe-area-inset-right)) calc(var(--foot) + 21px) max(24px,env(safe-area-inset-left));\n background:radial-gradient(ellipse at 10% 90%,var(--tint),transparent 52%),linear-gradient(138deg,#faf9f3,#f8fcfa 63%,#f6f4ec)\n}\n#app nav:not([hidden]){\n position:fixed;inset:auto 0 0;transform:none;max-width:none;width:100%;height:var(--foot);margin:0;\n background:var(--glass);border:0;border-top:1px solid var(--rim);border-radius:0;box-shadow:0 -7px 30px #173e5006;\n display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:center;gap:2px;\n padding:4px max(env(safe-area-inset-right),calc((100vw - 740px)/2),8px) calc(4px + env(safe-area-inset-bottom)) max(env(safe-area-inset-left),calc((100vw - 740px)/2),8px);\n z-index:9;backdrop-filter:blur(15px)\n}\n#app nav:not([hidden]) button{font-size:15px;line-height:1;flex-direction:row;gap:9px;height:48px;border-radius:17px;padding:0 7px;letter-spacing:.02em;color:#58747d}\n#app nav:not([hidden]) button.active{color:var(--sea);background:var(--mint);font-weight:850}\n#app nav:not([hidden]) svg{width:23px;height:23px;display:block;color:inherit}\n#app:not([data-view=play],[data-view=place]) header{margin:0 auto 14px;max-width:1050px;height:47px}\n#app header .brand{letter-spacing:0;font-weight:900;font-size:22px}\n#app header .brand:lang(en){letter-spacing:-.65px}\n.brandBeads{display:inline-flex;gap:3px;align-items:center;--size:14px}\n.brandBeads i{width:var(--size);height:var(--size);border-radius:50%;background:radial-gradient(circle,white 0 17%,transparent 20%),var(--sea)}\n.brandBeads i+i{background-color:#ffb53f}.brandBeads i:last-child{background-color:#ee7452}\n#settings,#app header #surface{height:39px;min-height:39px;font-size:14px;gap:6px;white-space:nowrap}\n#app header #surface{background:var(--mint);border:none;color:#006e60;box-shadow:none;padding:0 14px}\n#app header #surface svg:first-child{display:none}\n#settings{padding:0 4px;color:var(--dim);font-weight:700}\n.settings .rowButton{justify-content:start;gap:14px;background:white;border:1px solid var(--rim);box-shadow:none;min-height:54px}\n.settings .rowButton b{margin-left:auto;color:var(--sea)}\n.settings p,.picker p{margin-bottom:0}\n.textlink{min-height:42px;gap:4px;color:var(--sea);font-size:15px;white-space:nowrap}\n#app main.home{grid-template-columns:minmax(0,1.24fr) minmax(0,1fr);grid-template-rows:min-content min-content;\n gap:0 clamp(34px,5vw,74px);align-items:center;align-content:center;max-width:1050px;--art:min(100%,max(292px,calc(100dvh - var(--foot) - 123px)))}\n.home .heading{margin:0 0 16px;align-items:flex-end;align-self:end}\n.home h1{margin:10px 0 0;text-wrap:balance}\n.home .eyebrow{color:var(--sea)}\n.home .frame{grid-area:pic;isolation:isolate;position:relative;width:var(--art);justify-self:center;min-width:0;align-self:center}\n.home .photo{border-radius:25px;box-shadow:0 18px 40px -15px #12384b3b,0 0 0 1px #163e5112;background:var(--tint)}\n.frame .tag,.frame #expand,.frame #toggle{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;background:#123b50e8;color:white;font-size:14px;font-weight:750;box-shadow:0 2px 12px #13223920;border:0;border-radius:30px;backdrop-filter:blur(6px)}\n.frame .tag{top:14px;left:14px;padding:7px 15px;pointer-events:none}\n.frame #expand{top:13px;right:13px;min-width:37px;min-height:37px;background:#123b50ad}\n.frame #toggle{bottom:14px;right:14px;background:#fffffff2;color:#075e56;padding:0 19px;min-height:37px}\n.home .blurb{font-weight:550;font-size:16px;margin:0 0 26px}\n.home .tasks{align-self:start;display:flex;gap:0;justify-content:start}\n#app .home .between{margin:0;min-height:44px}\n.home .between h2{font-size:18px;letter-spacing:.01em}\n#app .home .strips{position:static;display:grid;gap:5px;margin:3px 0 0}\n.home .strips div{border:none;background:#dfebe7;height:7px}\n.home .strips .filled{background:var(--sea)}.home .strips .started{background:#ffb642}\n.upcoming{display:flex;align-items:center;gap:13px;min-width:0;min-height:100px;font-weight:620;font-size:16px;color:var(--dim);line-height:1.35}\n.upcoming canvas{width:72px;flex-shrink:0}.upcoming span{flex:1;min-width:0;overflow-wrap:anywhere}.upcoming svg{color:var(--sea)}\n#download{font-size:14px;flex:none}\n#go,.primary{border:0;background:#096460;box-shadow:0 3px 7px #143d4c10;color:white}\n#go{font-size:20px;min-height:60px;letter-spacing:.02em;line-height:1.2}\n#go:hover,.primary:hover{background:#00514e}\n#carry{text-align:center}#resumeLast{max-width:100%;overflow:hidden;white-space:normal;font-size:14px;overflow-wrap:anywhere}\n.picker{width:min(94vw,510px);padding:21px;background:#fffefb}\n.picker .go{margin-top:16px}.picker .go>*{flex:1}\n.picker .part{gap:6px;justify-content:start;box-shadow:none;background:#f7faf7;border-color:var(--rim)}\n.picker .part canvas{width:min(18vw,90px)}\n.picker .part.current{border-color:var(--sea);box-shadow:0 0 0 1px var(--sea);background:white}\n.picker .part.collected{background:var(--mint)}\n.picker .part b{flex:1;display:flex;align-items:center}\n.picker .part b:lang(en){font-size:13px}\n.picker .part small{font-size:12px}\n.picker .subaction{color:var(--sea)}\n/* Secondary destinations use artwork drawn from the actual pattern library. */\n#app main:is(.create,.games,.mine,.album){max-width:790px;margin:18px auto auto}\n.sectionTitle h1{font-size:30px;margin:0}\n.sectionTitle{margin-bottom:18px}\nmain:is(.create,.games,.mine)>h2{margin:28px 0 13px}\n.feature{width:100%;border-radius:24px;position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;text-align:left;justify-content:space-between;gap:8px;padding:25px clamp(24px,5vw,50px);background:linear-gradient(120deg,#cfeee6,#b0e9dd);min-height:196px}\n.feature>span:first-child{display:flex;flex-direction:column;align-items:flex-start;gap:7px;max-width:60%}\n.feature b{font-size:25px;font-weight:900;letter-spacing:.01em;line-height:1.15}\n.feature small{font-weight:600;line-height:1.45;font-size:15px}\n.feature strong{font-size:15px;display:flex;justify-content:center;align-items:center;gap:6px;border-radius:14px;background:#07675e;color:white;padding:11px 18px;margin-top:14px}\n.samples{position:relative;width:39%;height:130px;max-width:266px}\n.samples canvas{position:absolute;border-radius:16%;padding:6px;background:white;aspect-ratio:1;top:0;width:min(63%,140px);box-shadow:0 4px 12px #213b4323;left:3%;transform:rotate(-11deg)}\n.samples #pupDots{transform:rotate(12deg);right:4%;left:auto;top:6px}\n.feature.daily{background:linear-gradient(120deg,#ffedc6,#ffdd99)}\n.feature.daily strong{background:#85451d}\n.samples.gift:before,.samples.gift:after{content:'✦';color:#fffef7;position:absolute;top:0;right:5%;font-size:32px}\n.samples.gift:after{top:auto;bottom:0;left:0;right:auto}\n.samples.gift canvas{left:50%;transform:translateX(-50%) rotate(9deg);width:min(88%,132px);padding:9px}\n.lineLinks{display:flex;gap:20px;align-items:center;justify-content:space-evenly;padding:6px 0;color:var(--sea);font-size:14px}\n.lineLinks button{flex:1;min-height:42px;gap:4px}\n.lineLinks button+button{position:relative}\n.lineLinks button+button:before{content:'';position:absolute;height:17px;background:#cfddda;width:1px;left:-10px}\n.mode,.tile,.storage,.empty{box-shadow:none;border:1px solid var(--rim);background:#fff}\n.mode{border-radius:17px;gap:8px;padding:15px;min-height:83px}\n.mode .gameIcon{border-radius:14px;padding:12px;background:var(--mint);color:var(--sea)}\n.mode:nth-child(2n) .gameIcon{background:#ffedd6;color:#99512b}\n.mode:nth-child(3n) .gameIcon{background:#e7e9fc;color:#5752aa}\n.mode:nth-child(4n) .gameIcon{background:#fce3e2;color:#a64f60}\n.mode .labelBlock{gap:5px}.mode b{font-size:17px}.mode small{font-size:13px;font-weight:500}\n.mode>svg{color:#739598}\n.localNote{text-align:center;margin:26px 0 5px;font-size:13px}\n.categories{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:4px;border-radius:17px;background:#e6f1ed}\n.categories button{min-height:41px;color:var(--dim);border-radius:14px;font-size:15px}\n.categories [aria-pressed=true]{color:var(--sea);background:white;box-shadow:0 1px 5px #28445814}\n#portfolio{margin-top:9px}#portfolio .between{justify-content:start;gap:17px}\n#portfolio .between button{font-size:14px;min-height:43px}\n#portfolio .between .textlink{margin-left:auto;font-size:13px}\n#portfolio [aria-pressed=true]{color:var(--sea)}\n#portfolio .between [aria-pressed=true]:not(:disabled){text-decoration:underline;text-underline-offset:5px}\n#portfolio .newWork{width:100%;border-radius:14px;border:1px dashed #96bfb4;color:var(--sea);font-size:15px;background:#f4fcf8;min-height:85px}\n#portfolio .rail{display:flex;gap:12px;overflow:auto;padding:4px 3px 10px;scroll-snap-type:x proximity}\n.work{align-items:flex-start;flex:none;scroll-snap-align:start;flex-direction:column;width:146px;gap:4px;font-size:15px;text-align:left}\n.work canvas{width:100%;border-radius:15px;background:#e8f4ef;aspect-ratio:1}\n.work b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:100%}\n.work small{font-size:12px;color:var(--dim)}\n#portfolio .gameList{margin-top:15px}\n@media(hover:hover){\n .textlink:hover,#settings:hover{color:#00493f}\n #app nav:not([hidden]) button:not(.active):hover{background:#eef7f4}\n .feature:hover .samples{scale:1.025}\n}\n@media(max-width:850px){\n :host{--foot:calc(65px + env(safe-area-inset-bottom))}\n #app:not([data-view=play],[data-view=place],[data-view=remote]){\n  background:linear-gradient(167deg,#fffefb 0%,#fff 52%,#f8fbf8 100%);padding:calc(10px + env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) calc(var(--foot) + 16px) max(20px,env(safe-area-inset-left))}\n #app:not([data-view=play],[data-view=place]) header{height:44px;margin:0 auto 10px;max-width:530px}\n #app nav:not([hidden]) button{height:54px;flex-direction:column;font-size:12px;gap:5px}\n #app nav:not([hidden]) button.active{color:var(--sea);background:none}\n #app header .brand{font-size:20px;gap:8px}.brandBeads{--size:12px}\n #settings,#app header #surface{font-size:13px;height:38px;min-height:38px}\n #app header #surface{padding-inline:12px}\n #app main.home{display:flex;flex-direction:column;gap:0;max-width:530px;justify-content:center;--extra:0px;--art:min(100%,max(210px,calc(100dvh - var(--foot) - 316px - var(--extra) - env(safe-area-inset-top))))}\n #app main.home.hasCarry{--extra:45px}\n .home .heading{margin:0 0 clamp(10px,2dvh,22px);align-items:center}\n .home h1{font-size:clamp(23px,6.7vw,32px);margin:0}\n .home .eyebrow,.home .blurb{display:none}\n .textlink{font-size:15px}\n .home .frame{align-self:center}\n .home .photo{border-radius:19px;box-shadow:0 0 0 1px #173d5312,0 9px 24px #203d4f09}\n .frame .tag{left:12px;top:12px;font-size:13px;padding:6px 13px}\n .frame #toggle,.frame #expand{font-size:14px;min-height:35px}\n .frame #expand{top:10px;right:10px;min-width:35px}\n .frame #toggle{bottom:11px;right:11px;padding:0 16px}\n .home .tasks{margin-top:10px}\n .home .between h2{font-size:17px}\n #app .home .strips{margin-top:2px}.home .strips div{height:6px}\n .upcoming{min-height:clamp(55px,7.5dvh,76px);font-size:15px;gap:10px}\n .upcoming canvas{width:40px}\n #download{font-size:13px;gap:4px}\n #go{font-size:19px;min-height:55px;border-radius:17px}\n #app main:is(.create,.games,.mine,.album){margin-top:10px;max-width:580px}\n .sectionTitle h1{font-size:26px}.sectionTitle{margin-bottom:16px}\n main:is(.create,.games,.mine)>h2{font-size:18px;margin:18px 0 12px}\n .gameList{grid-template-columns:1fr;gap:10px}\n .mode{min-height:74px;padding:12px;border-radius:16px;gap:7px}\n .mode .gameIcon{padding:10px}.mode b{font-size:16px}.mode small{font-size:13px}\n .slim .mode{min-height:66px;padding:10px}.slim .gameIcon{padding:9px}\n .feature{min-height:164px;padding:21px 19px;border-radius:20px}\n .feature b{font-size:22px}.feature small{font-size:13px}\n .feature strong{font-size:14px;margin-top:9px;padding:10px 13px}\n .samples{height:min(22vw,115px)}.samples canvas{padding:4px;left:-5%;border-radius:12px}\n .samples #pupDots{right:0;top:13px}\n .samples.gift canvas{top:50%;transform:translate(-50%,-50%) rotate(9deg);width:min(80%,114px)}\n .samples.gift:before,.samples.gift:after{font-size:18px;right:-5px}\n .lineLinks{padding:3px 0}\n .localNote{margin-top:18px}\n .work{width:35%}.work b{font-size:14px}\n}\n@media(max-width:380px){\n #app:not([data-view=play],[data-view=place],[data-view=remote]){padding-inline:max(13px,env(safe-area-inset-left))}\n #app header .brand{font-size:17px;gap:6px}.brandBeads{--size:10px}\n #settings,#app header #surface{font-size:12px;gap:3px}#settings svg{display:none}\n .home .between h2{font-size:16px}\n .upcoming canvas{width:32px}.upcoming{font-size:14px;gap:6px}\n .picker{padding:15px}.picker .part b:lang(en){font-size:11.5px}.picker .part small{font-size:10px}\n .feature{padding:18px 14px}.feature b{font-size:20px}\n .mode small{font-size:12px}\n #portfolio .between{gap:10px}#portfolio .between button,#portfolio .between .textlink{font-size:12px}\n .categories button{font-size:13px}\n}\n@media(max-height:735px) and (max-width:850px){\n :host{--foot:calc(58px + env(safe-area-inset-bottom))}\n #app nav:not([hidden]) button{height:48px;gap:3px}\n #app:not([data-view=play],[data-view=place]) header{height:39px;margin-bottom:6px}\n #app main.home{--art:min(100%,max(175px,calc(100dvh - var(--foot) - 270px - var(--extra) - env(safe-area-inset-top))))}\n .home .heading{margin-bottom:7px}.home h1{font-size:23px}\n .home .tasks{margin-top:2px}\n .upcoming{min-height:49px;font-size:14px}\n .upcoming canvas{width:31px}\n #go{min-height:49px;font-size:17px}\n}\n@media(max-height:600px) and (min-width:600px){\n :host{--foot:calc(45px + env(safe-area-inset-bottom))}\n #app:not([data-view=play],[data-view=place],[data-view=remote]){padding-top:calc(4px + env(safe-area-inset-top));padding-bottom:calc(var(--foot) + 7px)}\n #app:not([data-view=play],[data-view=place]) header{max-width:970px;height:36px;margin:0 auto 5px}\n #app nav:not([hidden]) button{height:35px;flex-direction:row;font-size:13px;gap:5px}\n #app nav:not([hidden]) svg{width:19px;height:19px}\n #app main.home{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:min-content min-content;gap:0 20px;max-width:900px;--art:min(100%,max(210px,calc(100dvh - var(--foot) - 66px)))}\n .home .heading{margin:0;align-items:center}\n .home .eyebrow,.home .blurb{display:none}\n .home .heading h1{margin:0;font-size:22px}\n .home .between h2{font-size:15px}\n .textlink{font-size:13px;min-height:37px}\n .home .tasks{margin:0}\n .upcoming{font-size:13px;min-height:52px;gap:6px}\n .upcoming canvas{width:32px}\n #go{font-size:16px;min-height:44px}\n #resumeLast{font-size:12px;min-height:30px}\n .gameList{grid-template-columns:1fr 1fr}\n #app main:is(.create,.games,.mine,.album){max-width:900px}\n}\n\n@media(min-width:851px) and (min-height:601px){\n #app main.home{grid-template-rows:1fr 1.6fr}\n .home .tasks{margin-top:0}\n}\n@media(min-width:361px) and (max-width:850px) and (min-height:780px){\n main.games .gameList{gap:8px}\n main.games .mode{min-height:68px;padding-block:9px}\n}\n";
const worlds = [];
function registerWorld(world) {
if(worlds.some(w => w.id === world.id) || world.parts.length !== 6) throw Error('Invalid stage');
for (const part of world.parts) {
const h = part.rows.length, w = part.rows[0].length, n = Math.max(h,w);
const ox = Math.floor((n-w)/2), oy = Math.floor((n-h)/2);
const v = Array(n*n).fill('.'), cells = [];
part.rows.forEach((row,y) => {
if (row.length !== w) throw Error('Uneven pattern ' + part.name);
[...row].forEach((key,x) => {
if(key === '.') return;
if(!world.palette[key]) throw Error('Unknown ink ' + key);
v[(oy+y)*n+x+ox] = key;
cells.push([part.x+x, part.y+y, key]);
});
});
const inks = [...new Set(v.filter(k=>k!=='.'))];
Object.assign(part,{n,v,inks,cells,total:cells.length});
}
worlds.push(world);
}
function seedOf(trip) {return trip === 0 ? 0 : (trip%2147483646 * 48271)%2147483646 + 1}
function tripOrder(trip) {
const a=[0,1,2,3,4,5];
if (!trip) return a;
let s=seedOf(trip);
for(let i=5;i>0;i--){s=s*16807%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}
return a;
}
function screenIndex(i,n,trip) {
return trip%2 ? i + n-1-2*(i%n) : i;
}
function flipX(x,trip){return trip%2 ? 80-x : x}
function boxOf(part,trip,offset) {
const w=part.rows[0].length, h=part.rows.length;
return {x:(trip%2 ? 81-part.x-w : part.x)+offset[0],y:part.y+offset[1],w,h};
}
function legalLayout(world,trip,offsets) {
const taken = new Set();
for(let i=0;i<world.parts.length;i++){
const [dx,dy]=offsets[i];
for(const [x,y] of world.parts[i].cells){
const xx=flipX(x,trip)+dx,yy=y+dy,key=yy*81+xx;
if(xx<0||xx>=81||yy<0||yy>=81||taken.has(key))return false;
taken.add(key);
}
}
return true;
}
function validScene(id,trip,record) {
return record.offsets.every(([x,y],i)=>record.placed[i]||(!x&&!y)) &&
legalLayout(worlds.find(w=>w.id===id),trip,record.offsets);
}
function nextPiece(world,record) {
const {order,placed,marks}=record;
return order.find(i=>!placed[i] && marks[i].length===world.parts[i].total)
?? order.find(i=>!placed[i] && marks[i].length)
?? order.find(i=>!placed[i]) ?? -1;
}
function recolor(hex,turn) {
if(!turn) return hex;
const rgb = hex.slice(1).match(/../g).map(x=>parseInt(x,16));
const hi=Math.max(...rgb),lo=Math.min(...rgb),d=hi-lo;
if (d<20 || hi<88) return hex;
const [r,g,b]=rgb;
const h0=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d;
const h=(h0+turn/60+12)%6,m=lo+d*(1-Math.abs(h%2-1));
const out=[[hi,m,lo],[m,hi,lo],[lo,hi,m],[lo,m,hi],[m,lo,hi],[hi,lo,m]][Math.floor(h)];
return '#'+out.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
}
function colorsFor(world,trip) {
const turn=trip ? (trip%360 * 137.508)%310+25 : 0;
return Object.fromEntries(Object.entries(world.palette).map(([k,v])=>[k,recolor(v,turn)]));
}
function traceCells(a,b,n,visit) {
const x=a%n,y=Math.floor(a/n),dx=b%n-x,dy=Math.floor(b/n)-y,m=Math.max(Math.abs(dx),Math.abs(dy),1);
for(let i=1;i<=m;i++) visit((y+Math.round(dy*i/m))*n+x+Math.round(dx*i/m));
}
function partAt(world,trip,record,preview,j){
if(j<0)return -1;
let best=9,found=-1;
for(let i=0;i<world.parts.length;i++){
if(!preview&&!record.placed[i])continue;
const [dx,dy]=record.offsets[i];
for(const [x,y] of world.parts[i].cells){
const d=(flipX(x,trip)+dx-j%81)**2+(y+dy-Math.floor(j/81))**2;
if(d<best){best=d;found=i;if(!d)return i}
}
}
return found;
}

;
(()=>{
const palette={
k:'#24344e',w:'#fff9ec',c:'#ffe19b',g:'#11a590',t:'#7be5ce',d:'#196460',
y:'#ffb527',o:'#f97327',r:'#d83e39',f:'#ff7160',p:'#ff92b9',m:'#d83b79',
b:'#5e89aa',n:'#883c28'
};
function part(zh,en,x,y,border,rows){
const n=Math.max(...rows.map(s=>s.length));
return {name:[zh,en],x,y,border,rows:rows.map(s=>s.padEnd(n,'.'))};
}
registerWorld({
id:'lotus',name:['云阙莲池','Lotus Sanctuary'],
tag:['一朵莲花，唤醒云海上的仙宫。','Wake the palace in the clouds, one bloom at a time.'],
tone:'#0d6867',paper:'#dcf2ea',palette,
parts:[
part('映日莲花','Lotus',49,60,'#82335a',[
'........m........',
'....m..mpm..m....',
'....pm.mpw.mpm...',
'.m..pwpwpwpwp..m.',
'.mpppwpwwwpwpppm.',
'..mpwwyyyyywwpm..',
'mppmpwycycywpmppm',
'.mwpmpwwwwwpmpwm.',
'..mppmmpppmmppm..',
'...gggmmmmmggg...',
'.dggttgggggttgggd',
'..ddggggdggggdd..',
'.....ddddddd.....'
]),
part('云中仙鹤','Red-crowned Crane',57,6,'#313954',[
'............k......',
'..........kwk....k.',
'.....w...kwbk..kwk.',
'.....ww.kkwwkkwwk..',
'......wwbwwwbwwk...',
'...rr.bwwwwwwwk....',
'yykwwk.wwwwwwk.....',
'...kkk.wwwwbk......',
'.....kkwwwwkk......',
'......kkwwwbkkk....',
'........bkkk..kkk..',
'............kk...kk',
'..............kkkk.'
]),
part('流苏宫灯','Silk Lantern',8,9,'#813541',[
'.....y.....',
'...nyyyn...',
'..ryyyyyr..',
'.rfyfyfyfr.',
'rryffyffyrr',
'rfyocycoyfr',
'rfyccwccyfr',
'rfyocycoyfr',
'rryffyffyrr',
'.rryfyfyrr.',
'..rryyyrr..',
'...nyyyn...',
'.....r.....',
'....yyy....',
'....frf....',
'....rrr....'
]),
part('碧瓦画舫','Jade Barge',51,38,'#592d34',[
'.........y.........',
'......dgggggd......',
'....dggggtggggd....',
'.y.dgtgggtgggtgd.y.',
'..ddgggggggggggdd..',
'...yyyyyyyyyyyyy...',
'....rccrcccrccr....',
'....ryyryyyryyr....',
'n...ryyryyyryyr...n',
'yn.nnnnnnnnnnnnn.ny',
'.nyyyyyyyyyyyyyyyn.',
'..nrrrrrrrrrrrrrn..',
'...nnnnnnnnnnnnn...'
]),
part('跃水金鲤','Golden Koi',20,55,'#953536',[
'.........r..r.....',
'........rorro.....',
'.......royyyoo....',
'......royccyyyo...',
'.....roycyywkyyr..',
'.....oycyyykkyoor.',
'r....oyyoyycccyy..',
'or..royoyowwwc....',
'.yr.oyyyorrw......',
'.ooroyyorro.......',
'..rooycr.r........',
'...rrr............',
'..roor............',
'.royyr............',
'.rr.rr............'
]),
part('小玉龙','Jade Dragon',6,30,'#15565a',[
'...y.y....y.y.....',
'...yyy....yyy.....',
'..wcoyywwwwow.....',
'wwwttggtttttww....',
'.wttgtttwwwttg....',
'wwggtttwkwktttww..',
'.wgtgttwkkktttgtg.',
'wwgttttwwwttttttg.',
'wtwtccctttcykkky..',
'.wwwwwwcccrrrww...',
'wwwggtttwwccc.....',
'.wggtttccw........',
'..wgggtgccw.......',
'..wggggtcccw......',
'....wggtgccw......',
'..w..wggtccw..ww..',
'.wtwwtgtttcwwwttw.',
'wwttttwwwtttttwww.',
'...wwww..wwww.....'
])
],
background(seed){
return Array.from({length:81},(_,y)=>Array.from({length:81},(_,x)=>{
if(y>45)return ['#168985','#53beb0','#88d2c2','#4fa8a5'][(Math.floor(x/9)+y*5+seed)%4];
const d=Math.abs(x-40);
if(y>29+d*.48&&d<22)return x%13<3?'#deefee':'#497864';
if(y>11&&y<31&&d<y*.68)return (y-11)%6<3?'#176259':(x%4?'#ffcc70':'#aa4826');
if(y>27+9*Math.sin(x*.22))return '#739899';
return y>20?'#ffdfc1':'#99d6ef';
}));
}
});
})();

;
registerWorld({
"id": "harbor",
"name": [
"橘子港",
"Tangerine Bay"
],
"tag": [
"给落日下的海湾，添一艘小船。",
"Set sail into a tangerine sunset."
],
"tone": "#126d70",
"paper": "#e2f6f2",
"palette": {
"D": "#173c54",
"C": "#fff2cf",
"W": "#fffefa",
"Y": "#ffcf48",
"O": "#ff982e",
"o": "#e96c24",
"R": "#ff6049",
"r": "#d94147",
"P": "#ff93ab",
"p": "#ff5884",
"B": "#2ba6dc",
"b": "#22619d",
"A": "#91e4ee",
"G": "#65c447",
"g": "#16876a",
"M": "#46d8b5",
"V": "#8c77de",
"v": "#cab5fb",
"N": "#ab5a36",
"n": "#dd9054",
"H": "#532f35",
"T": "#2db7ac",
"t": "#126871",
"F": "#ffcab8",
"X": "#ffafc0",
"K": "#303352",
"L": "#9588c5",
"Q": "#ffdc9a",
"U": "#65cde8"
},
"parts": [
{
"name": [
"西瓜帆船",
"Melon Boat"
],
"rows": [
".......RRRR...",
".......NR.....",
".....W.N.Y....",
"....WW.N.YY...",
"...WWW.N.YWY..",
"..WWWC.N.YYWY.",
".WWWWC.N.YYYWY",
"CCCCCC.N.CCCCC",
".......N......",
"RRDRRRRRDRRRDR",
"CRRRDRRRRRDRRC",
".GCCCCCCCCCCG.",
"..ggGGGGGGgg..",
"....gggggg...."
],
"x": 33,
"y": 40,
"border": "#62393b"
},
{
"name": [
"红顶灯塔",
"Lighthouse"
],
"rows": [
".......R.......",
"......RRR......",
".....RRRRr.....",
"....RRRrrrr....",
".....DYYYD.....",
"..YYYDYWYDYYY..",
".....DYYYD.....",
"...DDDDDDDDD...",
".....WWWWC.....",
".....RRRRr.....",
"....RRRRRrr....",
"....WWWDWCC....",
"....WWWWWCC....",
"...RRRRRRrrr...",
"...WWCDDDWCC...",
"...WWWDDYWCC...",
"..DDDDDDDDDDD.."
],
"x": 10,
"y": 23,
"border": "#5b384a"
},
{
"name": [
"喷水鲸鱼",
"Blue Whale"
],
"rows": [
"....A.A..........",
"...A.A.A.........",
".....A...........",
"...AAAAA.........",
".AABBBBBBB....A.A",
"ABWBBBBBBBB...BBB",
"BBDDBBBBBBBB...B.",
"BBDDBBBBBBBBBBBb.",
"BBPPBBBBbbBbBBB..",
"WWWCCCCBBBBbbB...",
".WWWWWWWWCCC.....",
"...AAAAAAA......."
],
"x": 54,
"y": 48,
"border": "#144978"
},
{
"name": [
"招潮小蟹",
"Little Crab"
],
"rows": [
"RR.R.......R.RR",
"RPRR..W.W..RRPR",
".Rr..WD.DW..rR.",
"..rRRRRRRRRRr..",
"...RRPPPRRRR...",
".RRRPRRRRRPRRR.",
"R..RRRrDrRRR..R",
"..RrrRRRRRrrR..",
".R..rrrrrrr..R.",
"...rr.....rr..."
],
"x": 20,
"y": 67,
"border": "#a73930"
},
{
"name": [
"热气球",
"Balloon"
],
"rows": [
"....rrrrr....",
"..RRYRRRYRr..",
".RWYYRRRYYRr.",
".RWYWRRRWYYr.",
"RWYYWRRRWYYRr",
"RRYYWRRRWYYRr",
"RRYYWRRRWYYRr",
".RYYWRRRWYYr.",
".rRYYRRRYYrr.",
"..rrYYRYYrr..",
"...rrYYYrr...",
"....bbbbb....",
"....N...N....",
"....nnnnn....",
"....NnNnN....",
".....NNN....."
],
"x": 52,
"y": 7,
"border": "#873545"
},
{
"name": [
"椰子树",
"Coconut Palm"
],
"rows": [
".........GGG..",
"...GGG..GGGGg.",
"..GGggGGGG..g.",
".Gg..GGgGGGg..",
"....GgnNggGGGg",
"..GGgNnN.Gg.gg",
"..Gg..NN..gg.g",
".Gg...Nn...g..",
".g....nN......",
"......Nn......",
".....nN.......",
".....nN.......",
"....nN........",
"....Nn......G.",
"..GGNn.g..GG..",
".GGGNnGGGgg..."
],
"x": 64,
"y": 25,
"border": "#205342"
}
]
,
background(variant){
let mat=Array.from({length:81},()=>Array(81));let seed=(variant%2147483600)+23;function rand(){return (seed=seed*16807%2147483647)/2147483647}
for(let y=0;y<81;y++)for(let x=0;x<81;x++){
let k=['#509fce','#71c4de','#97d9de','#ffcf9c','#ffa780','#ff8969'][Math.min(5,Math.floor((y+rand()*1.4)/6.8))];
if((x-37)**2+(y-31)**2<77)k='#fff0a4';
if(y>36+2*Math.sin(x*.17)+1.5*Math.sin(x*.3))k='#917599';
if(y>36+4*Math.sin(x*.23+.7))k='#4b6984';
if(y>=40){k=['#316d94','#3185a5','#2498ad','#42b5b3','#7cd4c2'][Math.min(4,Math.floor((y-40)/5))];if(rand()<.028)k='#b2e6db';if(Math.abs(x-37)<(57-y)*rand()&&rand()<.56)k=y%2?'#ffb575':'#ffe59c'}
if(y>=62+3*Math.sin(x*.092)){k=y<64+3*Math.sin(x*.092)?'#fff9df':rand()<.09?'#edb66d':'#ffda96'}
for(let [a,b,r] of [[14,43,16],[74,44,14]])if(((x-a)/r)**2+((y-b)/5)**2<1)k=y<42?'#508769':y<45?'#37576a':'#283f57';
mat[y][x]=k}
function put(x,y,k){if(mat[y]&&x>=0&&x<81)mat[y][x]=k}
for(let [x,y] of [[6,13],[22,7],[66,18]])for(let i=0;i<12;i++)for(let j=0;j<1+Math.round(2*Math.sin(i*.29)+Math.sin(i*.9));j++)put(x+i,y-j,'#fff4dc');
for(let [x,y] of [[29,18],[36,13],[45,21]])[0,1,2,3,4].forEach(i=>put(x+i,y+[0,0,1,0,0][i],'#37576a'));
for(let h=0;h<4;h++)for(let x=0;x<5;x++)put(42+h*8+x,69+h,'#fcf1cd');
return mat;
}
});

;
(() => {
function landscape(seed) {
let s = (Number(seed) >>> 0) % 2147483646 + 1;
const random = () => (s = (s * 48271) % 2147483647) / 2147483647;
const n = limit => Math.floor(random() * limit);
const grid = Array.from({length:81}, () => Array(81));
function put(x, y, color) {
if (grid[y] && x >= 0 && x < 81) grid[y][x] = color;
}
function stripe(x, y, width, color) {
for (let i=0;i<width;i++) put(x+i,y,color);
}
function oval(cx,cy,rx,ry,color) {
for(let y=-ry;y<=ry;y++) {
const dx = Math.round(rx*Math.sqrt(1-y*y/(ry*ry)));
stripe(cx-dx,cy+y,1+2*dx,color);
}
}
function spark(x,y,rim,center) {
stripe(x-1,y,3,rim); put(x,y-1,rim); put(x,y+1,rim); put(x,y,center);
}
return {grid,n,put,stripe,oval,spark};
}

registerWorld({
id:'forest', name:['萤火森林','Firefly Grove'],
tag:['点亮篝火，等萤火虫飞来。','Light a fire and watch for fireflies.'],
tone:'#126354', paper:'#e0f4e7',
palette:{
k:'#392842', b:'#773a3e', t:'#b66a46', a:'#ffae47',
y:'#ffdd4d', h:'#fffaef', p:'#ff86a2', f:'#f95851',
o:'#ff782c', l:'#6096fe', u:'#9aefff', v:'#854ada'
},
parts:[
{name:['星星','Star'],x:34,y:5,rows:[
'.....b.....',
'....byb....',
'.bbbbybbbb.',
'byhyyyyyyyb',
'.bykyyykyb.',
'..bpyyypb..',
'..bayyyab..',
'..byaayab..',
'..byb.bab..',
'..bb...bb..'
]},
{name:['猫头鹰','Owl'],x:12,y:18,rows:[
'k.........k',
'kbk.....kbk',
'ktbkkkkkbtk',
'kattattttbk',
'khhhhahhhhk',
'khkkhhhkkhk',
'khkkhyhkkhk',
'kphhayahhpk',
'kbtaahaatbk',
'kbhthththbk',
'kbhhhahhhbk',
'.kbhahahbk.',
'..kkkkkkk..',
'..aya.aya..'
]},
{name:['蓝蝴蝶','Blue butterfly'],x:54,y:20,rows:[
'kk...k...k...kk',
'klkk..k.k..kklk',
'kuuhk..k..khuuk',
'kluulkkkkkluulk',
'kvluhvkkkvhulvk',
'.kvllvkkkvllvk.',
'..kkkkkkkkkkk..',
'.klupukkkupulk.',
'.khuvkkkkkvuhk.',
'..klk..k..klk..',
'..kk.......kk..'
]},
{name:['斑点蘑菇','Toadstool'],x:58,y:49,rows:[
'....bbbbb....',
'..bbffhhhbb..',
'.bfppfhhhffb.',
'.bhhffpffffb.',
'bhhhfffffhhhb',
'bffhhfffffffb',
'bffhhfffpfffb',
'.bbbbbbbbbbb.',
'...btaaaab...',
'...bkhhhkb...',
'...bphhhpb...',
'...bahhhhb...',
'....bbbbb....'
]},
{name:['小狐狸','Fox'],x:12,y:54,rows:[
'..k.......k......',
'..kk.....kk......',
'..kok...kok......',
'..kpakkkapk......',
'.kaooooooook.....',
'.koakoookotk...kk',
'.khpooooophk..khk',
'..khhhkhhhk..khhk',
'...khhhhhk..khhok',
'....kohhok..kooak',
'...koohhookkoook.',
'...ktohhkotookk..',
'...ktkhhktkttk...',
'...kkkkkkkkkk....'
]},
{name:['篝火','Campfire'],x:37,y:61,rows:[
'......b.......',
'.....bfb......',
'.....bofb.....',
'....bfoob..b..',
'..b.booofbbfb.',
'.bfbfoyyofoob.',
'.bfooyhyyoofb.',
'.bfyyhhhyyofb.',
'..bfyhhhyofb..',
'...bbbyybbb...',
'kkkttkkkkttkkk',
'katbbttttbbtak',
'kkkkbbttbbkkkk',
'...kkkkkkkk...'
]}
],
background(seed) {
const {grid,n,put,stripe,spark} = landscape(seed);
const sky = ['#25325e','#294676','#365b90','#3287a0','#47b5bb','#81d3c3','#f1dca9'];
for(let y=0;y<=44;y++) {
for(let x=0;x<81;x++) put(x,y,sky[Math.min(6,Math.floor((y+n(2))/6))]);
}
for(let i=0;i<55;i++) put(n(81),n(31),i%4?'#87c4dd':'#fff5bd');
for(const [x,y] of [[24,7],[49,17],[32,21],[58,10],[70,5]]) {
spark(x+n(3),y+n(3),'#86c8e8','#fffde0');
}
const moonX = 38+n(5);
for(let y=-7;y<=7;y++) for(let x=-7;x<=7;x++) {
if(x*x+y*y<=45 && (x-3)**2+(y+3)**2>40)
put(moonX+x,25+y,'#ffeaa5');
}
function pine(x,base,h,r,color,edge) {
for(let dy=0;dy<h;dy++) {
const y = base-h+dy;
const f = dy/h;
const half = Math.floor(r*(.21+f*.85)*(.55+.5*((f*3)%1)));
stripe(x-half,y,1+2*half,color);
if(half>0 && n(4)!==0) put(x+(x<40?half:-half),y,edge);
}
}
for(let x=0;x<81;x++) {
const top = Math.floor(35+4*Math.sin(x*.16+1.3));
for(let y=top;y<=44;y++) put(x,y,'#4e9ca0');
}
for(let x=0;x<83;x+=3) pine(x,45,5+n(7),4,'#317980','#338589');
for(let y=44;y<64;y++) {
stripe(0,y,81,['#53c2ba','#388ba0','#377396','#31577d'][Math.floor((y-44)/5)]);
for(let i=0;i<6;i++) stripe(n(78),y,1+n(5),i%3?'#49abac':'#7be0cd');
}
for(let y=44;y<62;y+=2){
stripe(moonX-3+n(4),y,2+n(6),y<54?'#dbebb4':'#6ccfc0');
put(moonX+n(12)-6,y+1,'#c2edbc');
}
for(const [x,b,h,r] of [[20,46,25,10],[6,47,40,13],[69,47,34,11],[60,46,22,8],[3,48,26,16],[80,48,48,13]]) {
pine(x,b,h,r,'#226166','#277571');
}
for(let x=0;x<81;x++) {
const bank = Math.floor(16-10*Math.cos(x*.1)+4*Math.sin(x*.18));
for(let y=42;y<60;y++) {
if(Math.min(x,80-x)<bank+Math.sin(y*.9)*5 && y<=47) put(x,y,y<46?'#214d57':'#193e53');
}
}
for(const [x,b,h,r] of [[-1,52,57,15],[80,51,41,16],[17,48,14,9],[68,49,18,9]]) {
pine(x,b,h,r,'#163f52','#205461');
}
for(let x=0;x<26;x++) {
const y = Math.round(31.7+(Math.max(0,14-x)**2)/34);
for(let i=0;i<1+Math.floor((26-x)/8);i++) put(x,y+i,i===0?'#ac7557':'#443650');
}
for(let x=0;x<81;x++) {
const edge = Math.floor(56-7*Math.cos(x*.078)+1.8*Math.sin(x*.15));
for(let y=edge;y<=80;y++) {
let c = ['#69c78c','#459d76','#287662','#20585a'][Math.min(3,Math.floor((y-edge+n(2))/4))];
const radius = ((x-44)/23)**2+((y-74)/9)**2;
if(radius<1)c=radius<.5?'#db9857':'#9c7654';
put(x,y,c);
}
}
for(let i=0;i<80;i++) {
const x=n(81),y=59+n(22);
if(Math.abs(x-44)<22 && y>=64)continue;
stripe(x,y,2,'#449a73'); put(x+1,y-1,i%4?'#64b987':'#ffb6a6');
}
for(let i=0;i<22;i++){
const x=n(79)+1,y=32+n(40);
if(n(3)===0) spark(x,y,'#a4cc71','#fff6a3'); else put(x,y,'#fff98a');
}
return grid;
}
});

registerWorld({
id:'moon', name:['月球驿站','Moon Outpost'],
tag:['插上旗帜，和星际来客打个招呼。','Plant a flag and wave to a visitor.'],
tone:'#503b92', paper:'#eee9ff',
palette:{
k:'#272045', a:'#524576', g:'#969ccd', w:'#fff9ed',
y:'#ffe454', o:'#ff9a38', r:'#f34e51', t:'#54e1e8',
b:'#4075dc', l:'#acfb66', h:'#beefff'
},
parts:[
{name:['月球旗','Moon flag'],x:10,y:43,rows:[
'.y.........',
'.wbbtbb....',
'.wbbybbbbbb',
'.wbyyybbbtb',
'.wbbybbbbtb',
'.wbbbbbbtbb',
'.w.....bbbb',
'.w.........',
'.w.........',
'.w.........',
'.g.........',
'gwg........'
]},
{name:['火箭','Rocket'],x:10,y:9,rows:[
'......k......',
'.....krk.....',
'....krrrk....',
'...krrrrrk...',
'...kwwwwgk...',
'...kwkkkgk...',
'...kkwtbkk...',
'...kktbbkk...',
'...kwkkkgk...',
'..kwwwwgggk..',
'.krwwwwgggrk.',
'krrwwwwwggrrk',
'krkrrrrrrrkrk',
'kk.kkkkkkk.kk',
'....oyyyo....',
'....oyyyo....',
'.....oyo.....',
'......o......'
]},
{name:['人造卫星','Satellite'],x:38,y:2,rows:[
'........y........',
'........w........',
'......wwwww......',
'.......gwg.......',
'kkkkkk.kkk.kkkkkk',
'kbtbtkkwwwkktbtbk',
'kggggkwyyywkggggk',
'kbtbtkwyyywktbtbk',
'kggggkkwwwkkggggk',
'kkkkkk.kkk.kkkkkk',
'.......rrr.......',
'........k........'
]},
{name:['飞碟','Flying saucer'],x:57,y:19,rows:[
'......kkkkk......',
'.....khhtttk.....',
'....khllllltk....',
'....ktlklkltk....',
'....ktllllltk....',
'..kkktttttttkkk..',
'.kwwwwwwwwwwwggk.',
'kgyyggyyggyyggyyk',
'kgggggggggggggggk',
'.kkkaaaaaaaaakkk.',
'....kkkkkkkkk....',
'.......ttt.......'
]},
{name:['宇航员','Astronaut'],x:30,y:43,rows:[
'...kkkkkk....',
'..kwwwwwwk...',
'.kwkkkkkkwk..',
'.kwkhhttkwk..',
'.kwkhtbbkwk..',
'.kwkbbbbkgkkw',
'..kwwwwggk.kw',
'...krrrrkkkwk',
'..kwwwwwwggk.',
'.kwkwkyrkwkk.',
'kwkkwwwwgk...',
'kk.kgggggk...',
'...kwgkgwk...',
'..kwwkkkwwk..',
'..kkkkkkkkk..'
]},
{name:['月球车','Moon rover'],x:52,y:57,rows:[
'............y....',
'...kkkk.....w....',
'..kwwwwk....w....',
'.kwkttbk....w....',
'.kwktbbk....g....',
'.kkwwwwkkkkkkk...',
'kwwwggggggggwwkk.',
'kyywrrwrrwrrwwyk.',
'.kkkkkkkkkkkkkkk.',
'kkgkk.kkgkk.kkgkk',
'kgagk.kgagk.kgagk',
'kkgkk.kkgkk.kkgkk',
'.kkk...kkk...kkk.'
]}
],
background(seed) {
const {grid,n,stripe,put,oval,spark} = landscape(seed);
const sky = ['#161934','#242657','#302e6b','#4c3886','#704b98','#ae629a','#ec8da1'];
for(let y=0;y<=50;y++) {
for(let x=0;x<81;x++) {
put(x,y,sky[Math.max(0,Math.min(6,Math.floor((y-.1*x+n(2))/6.4)))]);
}
}
for(let i=0;i<100;i++) {
const x=n(81),y=n(42);
put(x,y,i%4?'#897ec6':'#fff2ce');
}
for(const [x,y] of [[5,18],[21,5],[27,21],[70,12],[57,3],[49,33],[12,34]]) {
spark(x+n(4),y+n(3),'#caa3ed','#fff5d8');
}
for(const [x,y] of [[24,14],[56,38]]) {
const shift = n(4);
for(let i=1;i<9;i++)stripe(x+i+shift,y-Math.round(i*.6),2,i<5?'#ffeacb':'#c593d2');
spark(x+shift,y,'#ffcba2','#fffce0');
}
const cx=38+n(4), cy=26;
const ring = face => {
for(let x=-18;x<=18;x++) {
const y=Math.round(face*4.5*Math.sqrt(1-(x/18)**2)-.38*x);
put(cx+x,cy+y,'#ffcd79'); put(cx+x,cy+y-1,'#fff5bc');
}
};
ring(-1);
for(let y=-10;y<=10;y++) for(let x=-10;x<=10;x++) {
if(x*x+y*y>103)continue;
const zone=Math.round(y+x*.38+Math.sin(x*.33));
let color = zone<-7?'#effff4':zone<-3?'#92f0ea':zone===-2?'#80cee6':
zone<2?'#53b7ed':zone<6?'#4894df':'#5261be';
if((x+2)**2+(y+1)**2>96)color='#6054ac';
put(cx+x,cy+y,color);
}
ring(1);
for(let x=0;x<81;x++){
const high = Math.floor(41+2*Math.sin(.37*x)+2*Math.sin(.18*x+1));
const near = Math.floor(45+Math.sin(.23*x)+2*Math.sin(.31*x));
const edge = Math.floor(49+3*Math.sin(.12*x));
for(let y=high;y<81;y++) {
const c = y<near?'#7864a5':y<edge?'#554d84':
y<edge+2?'#ffe7e1':y<edge+7?'#d0bfdb':y<edge+15?'#b6aed8':'#a599c8';
put(x,y,c);
}
}
for (let i=0;i<55;i++) {
const x=n(81),y=54+n(27);
stripe(x,y,1+n(3),i%3===0?'#ebd8df':'#9085b7');
}
for(const [x,y,r,h] of [[3,57,5,1],[23,60,4,1],[6,71,10,4],[41,76,6,2],[50,54,5,1],[69,52,3,1],[80,62,7,3],[73,81,10,4]]) {
oval(x,y+1,r+1,h+1,'#d3c4dc'); oval(x,y,r,h,'#67598e');
if(h>1) oval(x-1,y+1,r-2,h-1,'#8879a9');
}
for(let i=0;i<7;i++) {
const x=28-Math.round(i*1.2),y=62+i*2;
stripe(x+(i%2?3:0),y,2,'#796e9b');
}
return grid;
}
});
})();

;
(() => {
function canvas81(seed, bands) {
let s = ((seed >>> 0) + 71) % 2147483647 || 1;
const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
const pick = n => Math.floor(rand() * n);
const px = Array.from({length:81}, (_,y) =>
Array.from({length:81}, () => bands.find(([limit]) => y + rand() * 0.68 < limit)[1]));
function dot(x,y,color) {
x = Math.round(x); y = Math.round(y);
if (x >= 0 && x < 81 && y >= 0 && y < 81) px[y][x] = color;
}
function box(x,y,w,h,color) {
for (let i=0;i<h;i++) for (let j=0;j<w;j++) dot(x+j,y+i,color);
}
function oval(x,y,a,b,color) {
for (let dy=-b;dy<=b;dy++) for(let dx=-a;dx<=a;dx++)
if (dx*dx/(a*a) + dy*dy/(b*b) <= 1.06) dot(x+dx,y+dy,color);
}
function line(x,y,u,v,color) {
const n = Math.max(Math.abs(x-u),Math.abs(y-v),1);
for (let i=0;i<=n;i++) dot(x+(u-x)*i/n,y+(v-y)*i/n,color);
}
function ridge(points,base,color) {
for(let i=1;i<points.length;i++){
const [a,b] = points[i-1], [u,v] = points[i];
for(let x=a;x<=u;x++) line(x,Math.round(b+(x-a)*(v-b)/(u-a)),x,base,color);
}
}
return {px, rand, pick, dot, box, oval, line, ridge};
}

registerWorld({
id:'snow',
name:['雪夜小镇','Snowfall Village'],
tag:['点一盏灯，等初雪落下','Light a lamp for the first snow'],
tone:'#374178', paper:'#e3ecff',
palette:{
W:'#fffdf5', I:'#b4d9ff', Y:'#ffda52', V:'#fff5ab', O:'#ff963a',
A:'#2d2947', B:'#365377', K:'#92393d', R:'#f6424e', P:'#ff9192',
G:'#208564', T:'#145458', L:'#64c47e', N:'#b15c42'
},
parts:[
{border:'#97516f',name:['弯月','Crescent Moon'], x:54, y:5, rows:[
'....VVVV...',
'..VVVYV....',
'.VVYY......',
'.VYYV......',
'VVYYV......',
'VYYYV......',
'VYYYYV....V',
'.VYYYYVVVVY',
'.VYYYYYYYY.',
'..VYYYYYY..',
'....YYY....'
]},
{border:'#7b304c',name:['红丝带礼物','Ribbon Gift'], x:59, y:63, rows:[
'..RR...RR..',
'.R..R.R..R.',
'.R..RRR..R.',
'..KKRRRKK..',
'VVYYYRRYYYO',
'YYYYYRRYYYO',
'.OOOORROOO.',
'.YVYYRRYYO.',
'.YYYYRRYYO.',
'.YYYYRKYYO.',
'.OOOOKKOOO.'
]},
{border:'#273156',name:['暖光路灯','Street Lamp'], x:52, y:40, rows:[
'.....A.....',
'....AAA....',
'...WIIII...',
'..WWWWIII..',
'AAAAAAAAAAA',
'..AYVVVYA..',
'..AOWWWOA..',
'..AOWWWOA..',
'...AYYYA...',
'...AAAAA...',
'....BAB....',
'.....B.....',
'.....A.....',
'.....A.....',
'.....A.....',
'....BAB....',
'...AAAAA...'
]},
{border:'#173a51',name:['星顶松树','Starry Fir'], x:11, y:30, rows:[
'.......Y.......',
'.....YYYYY.....',
'......YYY......',
'.....Y.G.Y.....',
'......LGT......',
'.....LGGTT.....',
'....WGGYRGT....',
'...WWIIGGTTT...',
'.....GGLLT.....',
'....LLGGTTT....',
'...LGRGGGYGT...',
'..LGGGWWGGGTT..',
'.WWWIWWWWIGTTT.',
'....GGGGTGT....',
'...LLGYGGRGT...',
'..LGGGGGYGTTT..',
'.WGGGRGGYGGTTT.',
'WWWWWIGGTTTTTTT',
'......NNN......'
]},
{border:'#49466b',name:['围巾雪人','Snowman'], x:11, y:55, rows:[
'.....AAAAA.....',
'.....BBAAA.....',
'.....RRRRR.....',
'...AAAAAAAAA...',
'....WWWWIII....',
'...WWAWWAWWI...',
'...WWWWOOOII...',
'....PWWWWPI....',
'...KRRRRRRRK...',
'.AA.KKRRKKK.AA.',
'..AAWWRRWWIAA..',
'...WWWRRWWII...',
'...WWWRRAWWI...',
'..WWWWWWWWWII..',
'..WWWWWWAWWII..',
'...WWWWWWWWI...',
'....IIIIIII....'
]},
{border:'#52334d',name:['壁炉木屋','Hearth Cottage'], x:32, y:36, rows:[
'...........WWW.',
'.......W...KKK.',
'......WWW..KRK.',
'.....WWRWW.KRK.',
'....WWRRRWWKRK.',
'...WWRRYRRWWKK.',
'..WWRRYYYRRWWK.',
'.WWRRRRRRRRRWW.',
'WWKKKKKKKKKKKWW',
'.KNNNKKNNNNNNK.',
'.KYYVNNAAANYYK.',
'.KVYYNNAOANYVK.',
'.KKNNNNAOANNKK.',
'..KKKKKAAAKKK..'
]}
],
background(seed) {
const {px,pick,dot,box,line,ridge,oval} = canvas81(seed,[
[5.5,'#222854'],[11.4,'#303673'],[16.4,'#484c91'],[21.55,'#7161a5'],
[25.35,'#9d75b3'],[29.45,'#d788b1'],[34.4,'#faacb3'],[81,'#ffe1be']
]);
for(let i=0;i<46;i++) dot(pick(81),pick(25),i%4?'#989dcf':'#faeefb');
for(const [x,y] of [[8,9],[33,6],[46,18],[73,13],[21,19]]) {
line(x-1,y,x+1,y,'#ffd586'); line(x,y-1,x,y+1,'#ffd586'); dot(x,y,'#fffadc');
}
const tail=pick(7);
line(19+tail,10,27+tail,6,'#7e93d3');line(16+tail,12,20+tail,10,'#b7dff2');
box(15+tail,12,2,1,'#fafffa');
ridge([[0,32],[8,26],[18,34],[23,30],[30,33],[42,23],[53,33],[57,31],[60,32],[69,25],[80,32]],45,'#7473af');
ridge([[29,34],[42,23],[47,28],[40,28],[35,34]],34,'#606198');
ridge([[37,27],[42,23],[47,27]],27,'#e7dcfe');
line(39,27,35,30,'#e7dcfe');line(40,27,39,29,'#e7dcfe');line(45,27,47,29,'#b0aedd');
ridge([[2,30],[8,26],[12,30]],30,'#ffd1d1');ridge([[65,28],[69,25],[74,28]],28,'#ebd8f2');
ridge([[0,34],[7,32],[14,36],[22,38],[30,35],[43,39],[60,33],[67,36],[75,31],[80,33]],46,'#485689');
function pine(x,b,h,c,snow) {
for (let i=0;i<h;i++) {
const w = Math.floor(i*0.27) - (i===Math.floor(h/2)||i===Math.floor(h*0.75)?1:0);
box(x-w,b-h+i,1+2*w,1,c);
if (snow && i%5===3) box(x-w,b-h+i,w+1,1,'#a4bfee');
}
box(x-1,b-1,2,3,c);
}
for(let x=0;x<82;x+=3) pine(x,46,6+pick(6),'#344577',false);
function chalet(x,y,w,c) {
box(x-w,y-w,w*2+1,w+2,c);
for(let i=0;i<=w+1;i++) {
box(x-i,y-w*2+i-1,2*i+1,1,c);
dot(x-i,y-w*2+i-1,'#e8eaff');dot(x+i,y-w*2+i-1,'#b6cdfc');
}
box(x-w+1,y-w+1,2,2,'#ffca81');box(x+w-2,y-w+1,2,2,'#ffdf8f');
dot(x,y-w-1,'#ffd97e');
}
chalet(7,44,4,'#815377'); chalet(27,43,4,'#795279'); chalet(55,43,5,'#75496e');chalet(66,44,4,'#9c4661');
for(let x=0;x<=80;x++) {
const b=Math.round(44+1.3*Math.sin(x*.22));
line(x,b,x,80,'#bbc9fe'); line(x,b,x,b+1,'#faeeff');
const h=Math.round(50+1.6*Math.cos(.16*x+1));
line(x,h,x,80,'#94ace4');line(x,h,x,h+2,'#e5edff');
line(x,Math.round(57+2*Math.sin(x*.13)),x,80,'#d2ddff');
line(x,Math.round(68+3*Math.sin(x*.2)),x,80,'#b0c6f4');
}
for(let y=50;y<81;y++) {
const mid=Math.round(40+8*Math.sin((y-50)*.22));
const w=Math.round(2+(y-50)*.31);
box(mid-w-1,y,2*w+3,1,'#fff0e9');box(mid-w,y,2*w+1,1,y<59?'#ffe1bd':'#f0cfda');
if(y%3===1) box(mid+pick(4)-3,y,2,1,'#d3abc5');
}
for(const [x,y,h] of [[2,54,23],[8,53,15],[74,52,23],[79,56,20],[68,51,11]]) pine(x,y,h,'#27436b',true);
for(let i=0;i<18;i++) box(pick(81),55+pick(26),2+pick(3),1,'#e9f2ff');
for(const [x,y,w] of [[18,49,9],[39,50,10],[57,57,5],[18,72,10],[64,74,8]]) oval(x,y,w,1,'#879bd8');
for(let i=0;i<44;i++) dot(pick(81),14+pick(38),'#fffbfc');
return px;
}
});

registerWorld({
id:'sakura',
name:['樱花列车','Sakura Express'],
tag:['穿过花雨，沿湖而行','Ride the lakeshore through a shower of petals'],
tone:'#84405d', paper:'#ffedf0',
palette:{
K:'#3a2844', B:'#323f61', A:'#829aca', W:'#fffaf0', Y:'#ffdb71',
R:'#ef4643', D:'#b6293c', O:'#fc7738', C:'#ffd6b9', 
F:'#ffe1f1', P:'#ff7299', V:'#df4073', T:'#0d5962', G:'#159783',
L:'#66ceab', I:'#72cded'
},
parts:[
{border:'#303052',name:['归燕','Swallow'],x:18,y:9,rows:[
'.......B.......',
'......BB.......',
'.....BBB.......',
'....BBB........',
'....BAA...BBB..',
'BB.BBAA..BWBBY.',
'..BBBBAABRRKK..',
'...BBBWCCWW....',
'..BBBBWWW......',
'.BB..BAB.......',
'B.....BBB......',
'........BB.....'
]},
{border:'#673650',name:['祈愿灯笼','Paper Lantern'],x:63,y:11,rows:[
'.....K.....',
'...KYYYK...',
'..DDRRRDD..',
'.DRPPRRRRD.',
'DRPRRRRRRDD',
'DRPRRYYRRRD',
'DRRYYYYYYRD',
'DRRRRYYRRDD',
'.DRRYYYYDD.',
'..DDRRRDD..',
'...KKYKK...',
'.....Y.....',
'....RRR....',
'....R.R....'
]},
{border:'#543248',name:['湖畔鸟居','Lakeside Gate'],x:5,y:27,rows:[
'K...............K',
'KKKKKKKKKKKKKKKKK',
'.DRRRRRRRRRRRRRD.',
'...RD..KYK..RD...',
'...RR..KKK..RR...',
'.DKRRRRRRRRRRRKD.',
'...RD.......RD...',
'...RD.......RD...',
'...RD.......RD...',
'...RD.......RD...',
'..KKKK.....KKKK..',
'..KKKK.....KKKK..'
]},
{border:'#8e4854',name:['红白锦鲤','Koi Carp'],x:14,y:66,rows:[
'.....WW..........',
'.....WWC.......W.',
'...WWWRRRWW...WW.',
'.WRRRWWRRRRWWWWW.',
'WROWCWWWRRRWWW...',
'RKKWWWOWWWWWRRCW.',
'WWWRRROOORW...CCW',
'.CWWORRWW......WC',
'...CCWWW.........',
'.....CWW.........',
'......CW.........'
]},
{border:'#a93766',name:['八重樱','Cherry Blossom'],x:59,y:64,rows:[
'.....PP.PP.....',
'....PFFPFFP....',
'....PFFFFFP....',
'.PPP.PFFFP.PPP.',
'PFFFPFPPPFPPFFP',
'PFFFFPVYVPFFFFP',
'.PFFPVYOYVPFFP.',
'PFFFPVYYVVPFFFP',
'.PPPPFPVPPPPPP.',
'...PFFPVPFFP...',
'..PFFFPVPFFFP..',
'..PFFFP.PFFFP..',
'..PPFP...PFPP..',
'....P.....P....'
]},
{border:'#213549',name:['薄荷电车','Mint Tram'],x:32,y:45,rows:[
'.......BBB........',
'......B...B.......',
'.......BBB........',
'..BBBBBBBBBBBBBB..',
'..WWWBBBYBBBWWWW..',
'.TTTTTTTTTTTTTTTT.',
'TIWITIWTTIWITIWTTT',
'TWIITWIITWIITWIITL',
'GWWWLWWWWWWWWLWWWG',
'YGGGLGGGGGGGGLGGGY',
'..TTTTTTTTTTTTTT..',
'..BBB........BBB..'
]}
],
background(seed) {
const {px,rand,pick,dot,box,line,ridge,oval} = canvas81(seed,[
[4.5,'#6ebddd'],[10.4,'#90d1e5'],[15.4,'#b3dfdf'],[20.6,'#ffe1c5'],
[27.4,'#ffc0a9'],[32.2,'#eca0aa'],[82,'#c6b2dd']
]);
oval(51,19,7,7,'#fff5bf');
for(const [x,y] of [[8,19],[27,14],[46,7],[55,23],[1,26]]) {
const k=x+pick(5)-2;
box(k-3,y,16,1,'#fff8e7');box(k,y-1,8,1,'#fff8e7');box(k+2,y-2,4,1,'#fff8e7');
}
ridge([[0,33],[18,31],[27,27],[35,20],[40,20],[48,27],[58,31],[80,34]],39,'#7e89bd');
ridge([[29,31],[36,21],[40,20],[48,27],[58,31]],31,'#ac9ecd');
ridge([[31,24],[35,20],[40,20],[45,24]],24,'#fff8f7');
for (const [x,y] of [[32,24],[34,24],[37,23],[39,24],[41,23],[44,24]])
line(x,y,x+Math.sign(x-37)*2,y+pick(4),'#fff1ec');
ridge([[0,29],[6,31],[21,36],[30,32],[40,35],[48,34],[57,30],[61,31],[73,27],[80,29]],40,'#667a99');
ridge([[0,33],[16,35],[20,33],[27,36],[35,37],[50,35],[55,36],[65,32],[80,31]],40,'#346879');
for(let y=37;y<81;y++){
const water=['#71c2c8','#56b4c2','#4c9fad','#36859b','#326f89'][Math.min(4,Math.floor((y-37)/9))];
box(0,y,81,1,water);
for(let i=0;i<4;i++)box(pick(81),y,1+pick(4),1,y<57?'#95dbd5':'#62b7b6');
box(48+pick(3),y,1+pick(7),1,y%2?'#ffdfb6':'#f7b5ac');
}
for(let x=0;x<27;x++){
const y=Math.round(41-x*.12+1.1*Math.sin(x*.28));
line(x,37,x,y,'#3f596e');line(x,36,x,37,'#75a272');dot(x,y+1,'#417c85');
}
for (let x=3;x<81;x+=19) {
box(x,59,4,7,'#69425d');box(x,60,1,6,'#a75d57');
line(x-4,59,x,63,'#563b54');line(x+7,59,x+3,63,'#563b54');
box(x-1,65,6,1,'#463d59');box(x-2,66,8,1,'#28627a');
for(let y=67;y<78;y++)box(x+pick(4)-1,y,2+pick(3),1,'#3c627b');
}
box(0,57,81,1,'#362c49');box(0,58,81,1,'#d38b71');box(0,59,81,1,'#643653');
for(let x=0;x<81;x+=3)dot(x,58,'#a65059');
for(const x of [20,59]) {
box(x,42,1,15,'#42445d');box(x-2,43,5,1,'#42445d');line(x,49,x+3,45,'#42445d');
}
line(0,44,80,44,'#42445d');
const bloom=(cx,cy,w,h)=>{
oval(cx,cy,w,h,'#ee84a3');
oval(cx-1,cy-1,w-1,h-1,'#ffacbb');
for(let i=0;i<w;i++)dot(cx+pick(w+1)-w/2,cy-pick(h),'#ffe0e2');
};
for(let x=3;x<80;x+=5) {
if(x>20 && x<55)continue;
const y=x<20?34:35-Math.floor((x-55)/7);
box(x,y-3,1,4,'#654052');bloom(x,y-4,3,3);
}
for(let b=0;b<3;b++) {
line(80,14+b,70,6+b,'#593449');line(70,6+b,54,3+b,'#593449');
line(0,16+b,10,6+b,'#593449');line(10,6+b,22,2+b,'#593449');
}
line(68,5,68,11,'#593449');
for(const [x,y] of [[1,7],[7,4],[13,1],[21,0],[48,0],[54,0],[64,1],[74,3],[80,7]])
bloom(x,y,7,4);
for(let i=0;i<26;i++) {
const x=pick(81),y=8+pick(47);
dot(x,y,rand()<.5?'#ffb2bf':'#f78dac');
}
for(let j=0;j<4;j++) {
line(80,69+j,60,78+j,'#4a3651');line(0,68+j,12,80+j,'#4a3651');
}
for(const [x,y] of [[0,66],[4,73],[9,79],[75,78],[80,67]])bloom(x,y,5,4);
for(const [x,y] of [[54,76],[75,65],[13,79],[72,73]]) {
line(x-2,y+1,x+2,y-1,'#2c6c61');line(x-2,y+2,x+2,y,'#69ac66');
line(x-1,y+2,x+2,y+1,'#3d956d');
}
for(const [x,y] of [[8,71],[35,69],[28,76],[44,78],[53,72],[55,68]]) {
box(x,y,2,1,'#ffb2bf');dot(x+2,y-1,'#ffe0e2');
}
return px;
}
});
})();

;
function createSceneLedger(worlds, storage, validateLayout) {
const key = 'ib.scenes.v2', priorKey = 'ib.scenes.v1', legacyKey = 'island.port.study.2';
const catalog = new Map(worlds.map(w => [w.id, w]));
const has = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const validTrip = v => Number.isSafeInteger(v) && v >= 0;
function check(ok) {
if (!ok) throw new Error('Invalid scene backup');
}
function fields(v, names) {
check(object(v) && Object.keys(v).length === names.length && names.every(k => has(v, k)));
}
function array(v, length) {
check(Array.isArray(v) && v.length === length);
for (let i = 0; i < length; i++) check(has(v, i));
return v;
}
function slot(id, index) {
check(catalog.has(id) && validTrip(index));
return id + '/' + index;
}
function blank(id) {
const parts = catalog.get(id).parts;
return {
marks: parts.map(() => []),
placed: parts.map(() => false),
offsets: parts.map(() => [0, 0]),
order: parts.map((_, i) => i)
};
}
function record(id, input) {
fields(input, ['marks', 'placed', 'offsets', 'order']);
const parts = catalog.get(id).parts, count = parts.length;
const marks = array(input.marks, count).map((indices, i) => {
const part = parts[i];
check(Array.isArray(indices) && indices.length <= part.total);
const seen = new Set();
for (const j of indices) {
check(Number.isInteger(j) && j >= 0 && j < part.v.length && part.v[j] !== '.' && !seen.has(j));
seen.add(j);
}
return [...seen]; // Insertion order is the player's undo history.
});
const placed = array(input.placed, count).map((on, i) => {
check(typeof on === 'boolean' && (!on || marks[i].length === parts[i].total));
return on;
});
const offsets = array(input.offsets, count).map(xy => array(xy, 2).map(n => {
check(Number.isInteger(n) && Math.abs(n) <= 80);
return n;
}));
const order = array(input.order, count);
check(new Set(order).size === count && order.every(i => Number.isInteger(i) && i >= 0 && i < count));
return {marks, placed, offsets, order: [...order]};
}
function normalize(input) {
fields(input, ['version', 'active', 'trip', 'records']);
const {version, active, trip} = input;
check(version === 1 && object(input.records) && has(input.records, slot(active, trip)));
const records = {};
for (const k of Object.keys(input.records)) {
const [id, s] = k.split('/');
const index = Number(s);
check(slot(id, index) === k);
records[k] = record(id, input.records[k]);
if (validateLayout) check(validateLayout(id, index, records[k]) !== false);
}
return {version, active, trip, records};
}
function parse(text) {
check(typeof text === 'string');
return normalize(JSON.parse(text));
}
let data = {version: 1, active: worlds[0].id, trip: 0, records: {}};
let status = storage ? 'ok' : 'memory', snapshot = null;
function get(id, index = 0) {
const name = slot(id, index);
if (!has(data.records, name)) data.records[name] = blank(id);
return data.records[name];
}
function finished(id, index = 0) {
const name = slot(id, index);
return has(data.records, name) && data.records[name].placed.every(Boolean);
}
function exportText() {
return JSON.stringify(data);
}
function write(text) {
if (!storage) return false;
try {
if (storage.getItem(key) !== snapshot) {
status = 'conflict';
return false;
}
if (text !== snapshot) storage.setItem(key, text);
snapshot = text;
status = 'ok';
return true;
} catch (_) {
status = 'memory';
return false;
}
}
function save() {
if (status === 'corrupt' || status === 'conflict') return false;
return write(exportText());
}
function replace(input) {
const next = normalize(input);
const saved = write(JSON.stringify(next));
if (status !== 'conflict') data = next;
return saved;
}
function load() {
get(data.active);
if (!storage) return;
let old = null, prior = null;
try {
snapshot = storage.getItem(key);
if (snapshot === null) prior = storage.getItem(priorKey);
if (snapshot === null && prior === null) old = storage.getItem(legacyKey);
} catch (_) {
status = 'memory';
return;
}
try {
if (snapshot !== null) data = parse(snapshot);
else if (prior !== null) {
data = parse(prior);
save();
} else if (old !== null) {
const parts = catalog.get('harbor').parts;
const legacy = blank('harbor');
legacy.marks = array(JSON.parse(old), parts.length);
legacy.placed = legacy.marks.map((a, i) => Array.isArray(a) && a.length === parts[i].total);
data.records[slot('harbor', 0)] = record('harbor', legacy);
data.active = 'harbor';
if (save()) status = 'migrated';
}
} catch (_) {
status = 'corrupt';
}
}
load();
return {
get data() { return data; },
get status() { return status; },
save, exportText, parse, replace, get, finished
};
}

;
function freshCanvas(size) {
const c=document.createElement('canvas');
c.width=c.height=size;return c;
}
function circle(c,x,y,r,fill) {
c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
}
function ring(c,x,y,r,w,ink) {
c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function mixHex(a,b,k) {
let out='#';
for(let j=1;j<7;j+=2){
const x=parseInt(a.slice(j,j+2),16),y=parseInt(b.slice(j,j+2),16);
out+=Math.round(x+(y-x)*k).toString(16).padStart(2,'0');
}
return out;
}
function grade(g,stops){for(const [p,k] of stops)g.addColorStop(p,k);return g}
const glazes=new Map();
function stamp(ink,loose){
const key=ink+Number(loose);
if(glazes.has(key))return glazes.get(key);
const tile=freshCanvas(loose?112:60),c=tile.getContext('2d');
c.scale(tile.width/100,tile.width/100);
const tint=k=>mixHex(ink,'#fffdf1',k),shade=k=>mixHex(ink,'#170f30',k);
const band=(x,y,r,lo,hi,w,color)=>{
c.lineWidth=w;c.strokeStyle=color;c.lineCap='round';c.beginPath();c.arc(x,y,r,lo,hi);c.stroke();
};
const t=loose?1:.86,d=loose?2.3:.3;
if(loose){
circle(c,51,53,47,'#26344125');
circle(c,50,51.5,47,shade(.46));
circle(c,50,50.5,46.5,shade(.24));
}else {
c.fillStyle=shade(.37);c.fillRect(0,0,100,100);
c.fillStyle=ink;c.beginPath();c.roundRect(0,0,100,99,13);c.fill();
}
const face=grade(c.createLinearGradient(29,1,66,97),[
[0,tint(.53*t)],[.08,tint(.24*t)],[.23,tint(.065*t)],[.51,ink],
[.78,shade(.07*t)],[.94,shade(.29*t)],[1,tint(.1*t)]
]);
circle(c,50,50-d,loose?46:47,face);
ring(c,50,50-d,loose?46:47,loose?1.3:2.5,loose?shade(.25):shade(.2));
band(50,50-d,40,3.62,4.73,loose?4:3.5,loose?'#fffefa9e':'#fffce77d');
if(loose){
band(50,50-d,41,.62,1.64,2,'#fffbd17c');
circle(c,21,25,3.7,'#ffffffbd');
}
const center=loose?47.6:49.1,inner=loose?15:13.2;
const cut=grade(c.createLinearGradient(47,center-inner,54,center+inner),[
[0,shade(.96)],[.48,shade(.75)],[1,shade(.28)]
]);
circle(c,50,center+1,inner+2,tint(.34));
circle(c,50,center,inner,cut);
if(loose)band(50,center,inner+2,.95,2.15,1.8,'#ffffff8c');
if(glazes.size>=180)glazes.delete(glazes.keys().next().value);
glazes.set(key,tile);return tile;
}
function beadPen(ctx,x,y,z,ink,dense=false) {
ctx.drawImage(stamp(ink,!dense),x-z*.5,y-z*.5,z,z);
}
function drawPiece(cv,part,inks,trip,pad=.35,base=false,filter=null) {
const c=cv.getContext('2d'),n=part.n,z=cv.width/(n+pad*2);
c.clearRect(0,0,cv.width,cv.height);
const eachCell=fn=>part.v.forEach((k,j)=>{
const i=screenIndex(j,n,trip);
fn(k,(pad+i%n+.5)*z,(pad+Math.floor(i/n)+.5)*z,i);
});
c.save();c.imageSmoothingQuality='high';
if(!base){
c.beginPath();
eachCell((k,x,y)=>{if(k!=='.')c.roundRect(x-z*.565,y-z*.535,z*1.13,z*1.15,z*.4)});
c.fillStyle=part.border||'#272141';c.fill();
eachCell((k,x,y)=>{if(k!=='.'){c.fillStyle=mixHex(inks[k],'#241336',.15);c.fillRect(x-z*.47,y-z*.47,z*.94,z*.94)}});
}
eachCell((k,x,y,i)=>{
if(base)peg(c,x,y,z,i,n);
if(k==='.')return;
if(filter&&k!==filter)c.globalAlpha=.13;
beadPen(c,x,y,z,inks[k],!base);c.globalAlpha=1;
});
c.restore();
}
function peg(ctx,x,y,z,i,n){
const major=(i%n+1)%5===0&&(Math.floor(i/n)+1)%5===0;
const r=z*(major?.123:.088);
circle(ctx,x,y+z*.045,r+.35,'#93a5a65f');
circle(ctx,x,y,r,'#adbbba');
circle(ctx,x,y-z*.018,r*.83,'#e3e9df');
circle(ctx,x-r*.22,y-r*.56,r*.38,'#fffef9');
}
function xyCell(e,canvas,n) {
const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*n/r.width),
y=Math.floor((e.clientY-r.top)*n/r.height);
return x<0||x>=n||y<0||y>=n?-1:y*n+x;
}

;
const realms={lotus:[0,0],harbor:[0,1],forest:[1,0],sakura:[1,1],snow:[2,0],moon:[2,1],sky:[0,0]};
const artWaiters=new Map(),groundCache=new Map(),motifCache=new Map(),textures=new Map();
const plates=[],players=[];
let sheetState='pending',finishStyle='art';
try{const s=localStorage.getItem('ib.scene.surface');if(['craft','beads'].includes(s))finishStyle=s}catch{}
function loadPlate(src,table,i,w,h){
return new Promise(resolve=>{
const img=new Image();
img.onload=()=>{
try{
if(img.naturalWidth!==w||img.naturalHeight!==h)throw Error('Unexpected sheet size');
const probe=freshCanvas(2).getContext('2d');probe.drawImage(img,0,0,2,2);
probe.getImageData(0,0,1,1);table[i]=img;
}catch{}
resolve();
};
img.onerror=()=>resolve();img.src=src;
});
}
const artAvailable=Promise.all([
...['./realm-lotus.webp','./realm-grove.webp','./realm-moon.webp'].map((s,i)=>loadPlate(s,plates,i,1774,887)),
...['./stars-lotus.webp','./stars-grove.webp','./stars-moon.webp'].map((s,i)=>loadPlate(s,players,i,1448,1086))
]).then(()=>{
sheetState='ready';groundCache.clear();
const waiting=Array.from(artWaiters);artWaiters.clear();
for(const [canvas,again] of waiting)if(canvas.isConnected)again();
});
function keep(map,key,cv,max){
if(map.size>=max)map.delete(map.keys().next().value);
map.set(key,cv);return cv;
}
function paintAtlas(c,id){
const [s,col]=realms[id],sheet=plates[s],left=887*col+2;
const slice=(sy,sh,y,h)=>c.drawImage(sheet,left,sy,883,sh,0,y,81,h);
c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
if(id==='moon'){
c.fillStyle='#171639';c.fillRect(0,0,81,81);
slice(0,555,9,42.35);slice(554,333,51.23,29.77);
c.fillStyle=grade(c.createLinearGradient(0,0,0,15),[[0,'#0c0e31'],[.6,'#121744'],[1,'#21174e00']]);
c.fillRect(0,0,81,15);
}else if(id==='sakura'){
slice(0,605,0,56.95);slice(604,283,56.8,24.2);
}else if(id==='harbor'){
slice(0,430,0,39.6);slice(429,143,39.47,21.52);slice(571,316,60.86,20.14);
}else if(id==='snow'){
slice(0,534,0,38.8);slice(533,354,38.68,42.32);
}else if(id==='forest'){
slice(0,610,0,51);slice(609,278,50.88,30.12);
}else slice(0,887,0,81);
c.restore();
}

function backdrop(world,trip){
const id=world.id,tag=id+'/'+trip;
if(groundCache.has(tag))return groundCache.get(tag);
const canvas=freshCanvas(891),c=canvas.getContext('2d');
c.scale(11,11);
if(trip%2){c.translate(81,0);c.scale(-1,1)}
if(plates[realms[id][0]])paintAtlas(c,id);
else if(id==='sky'){
c.fillStyle='#7593d5';c.fillRect(0,0,81,81);
}else {
const data=world.background(seedOf(trip));
data.forEach((row,y)=>row.forEach((k,x)=>{c.fillStyle=k;c.fillRect(x,y,1,1)}));
}
if(trip){
const tones=[['#137eae','#fb9b7a'],['#d98151','#f6da80'],['#464395','#f1a7cb'],['#35557a','#70d7b8'],['#532863','#fb8c72']];
const [top,base]=tones[(trip-1)%tones.length];
c.fillStyle=grade(c.createLinearGradient(0,0,60,80),[[0,top+'53'],[1,base+'28']]);
c.fillRect(0,0,81,81);
}
if(id!=='sky')skyDetails(c,id,trip);
return keep(groundCache,tag,canvas,5);
}
function remixCover(cv){
if(sheetState==='pending')artWaiters.set(cv,()=>remixCover(cv));
cv.getContext('2d').drawImage(backdrop({id:'sky'},0),0,0,cv.width,cv.height);
}
function relief(z){
if(textures.has(z))return textures.get(z);
const large=freshCanvas(96),c=large.getContext('2d');
const g=c.createLinearGradient(23,0,68,96);
grade(g,[[0,'#ffffff28'],[.23,'#ffffff00'],[.66,'#2a1c3700'],[1,'#20143839']]);
circle(c,48,48,46,g);
ring(c,48,48,46,3,'#23183e22');
c.beginPath();c.arc(48,48,39,3.67,4.9);c.strokeStyle='#ffffee63';c.lineCap='round';c.lineWidth=4;c.stroke();
circle(c,48,49,14,'#fff8df5a');circle(c,48,47,12,'#14142b7e');
const tile=freshCanvas(z),t=tile.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(large,0,0,z,z);
return keep(textures,z,tile,10);
}
const sceneryPlane=freshCanvas(891),samples=freshCanvas(81);
function composeGround(cv,world,trip,record,show,surface){
const c=cv.getContext('2d'),z=cv.width/81,plane=sceneryPlane.getContext('2d');
plane.drawImage(backdrop(world,trip),0,0);
plane.save();plane.scale(11,11);
if(surface==='art'&&players[realms[world.id][0]]) cinemaGround(plane,world,trip,record,show);
else atmosphere(plane,world,trip,record,show);
plane.restore();c.save();
if(surface==='beads'){
const q=samples.getContext('2d',{willReadFrequently:true});
q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
q.drawImage(sceneryPlane,0,0,81,81);
q.imageSmoothingEnabled=false;q.globalAlpha=.48;q.drawImage(sceneryPlane,0,0,81,81);q.globalAlpha=1;
const a=q.getImageData(0,0,81,81),u=a.data,copy=u.slice();
for(let y=1;y<80;y++)for(let x=1;x<80;x++){
for(let j=(y*81+x)*4,k=j+3;j<k;j++){
const mid=copy[j],avg=(copy[j-4]+copy[j+4]+copy[j-324]+copy[j+324])*.25;
u[j]=mid+Math.max(-28,Math.min(28,(mid-avg)*.6))+(mid-117)*.046;
}
}
q.putImageData(a,0,0);
c.imageSmoothingEnabled=false;c.drawImage(samples,0,0,cv.width,cv.height);
c.fillStyle=c.createPattern(relief(z),'repeat');c.fillRect(0,0,cv.width,cv.height);
}else{
c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(sceneryPlane,0,0,cv.width,cv.height);
}
c.restore();
}
function motif(world,i,trip,inks){
const key=world.id+'/'+i+'/'+trip;if(motifCache.has(key))return motifCache.get(key);
const p=world.parts[i],w=p.rows[0].length,h=p.rows.length,s=20;
const cv=freshCanvas((w+2)*s);cv.height=(h+2)*s;
const c=cv.getContext('2d'),rim=p.border||'#302449';
const cells=p.cells.map(([x,y,k])=>[trip%2?w-(x-p.x):x-p.x+1,y-p.y+1,k]);
c.imageSmoothingQuality='high';
function layer(d,yShift,color){
c.fillStyle=color;c.beginPath();
for(const [x,y] of cells)c.roundRect(s*(x-d),s*(y-d+yShift),s*(1+d*2),s*(1+d*2),s*(d+.25));
c.fill();
}
const rimWidth=p.border?.28:.12;
layer(rimWidth+.085,.085,'#1b173586');
layer(rimWidth+.055,-.045,'#fff4d7b3');
layer(rimWidth,.026,rim);
for(const [x,y,k] of cells)c.drawImage(stamp(inks[k],false),s*x,s*y,s,s);
c.globalCompositeOperation='source-atop';
c.fillStyle=grade(c.createLinearGradient(.3*s,.32*s,w*s,(h+1)*s),[
[0,'#fff8d856'],[.28,'#fff6d500'],[.53,'#fddfc600'],[1,'#2d174532']
]);
c.fillRect(0,0,cv.width,cv.height);
return keep(motifCache,key,cv,24);
}
function picture(cv,world,trip,record,preview=false,focus=-1,allowed=true,surface=finishStyle) {
if(sheetState==='pending')artWaiters.set(cv,()=>picture(cv,world,trip,record,preview,focus,allowed,surface));
const z=cv.width/81,c=cv.getContext('2d'),inks=colorsFor(world,trip);
const show=i=>preview||!!record?.placed[i]||focus===i;
composeGround(cv,world,trip,record,show,surface);
const cinematic=surface==='art'&&players[realms[world.id][0]];
const draw=i=>{
if(cinematic){
const [dx,dy]=record?.offsets[i]||[0,0],p=world.parts[i];
c.save();c.scale(z,z);
if(trip%2){c.translate(81,0);c.scale(-1,1)}
c.translate(p.x+(trip%2?-dx:dx),p.y+dy);
paintActor(c,world,i,trip);c.restore();
return;
}
const p=world.parts[i],b=boxOf(p,trip,record?.offsets[i]||[0,0]),image=motif(world,i,trip,inks);
c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
c.shadowColor='#180c357d';c.shadowOffsetY=.49*z;c.shadowOffsetX=.14*z;c.shadowBlur=.64*z;
c.drawImage(image,(b.x-1)*z,(b.y-1)*z,(b.w+2)*z,(b.h+2)*z);
c.restore();
};
const order=[0,1,2,3,4,5].filter(i=>show(i)&&i!==focus);
if(cinematic){
const bottom=i=>world.parts[i].y+world.parts[i].rows.length+(record?.offsets[i]?.[1]||0);
order.sort((a,b)=>bottom(a)-bottom(b));
}
for(const i of order)draw(i);
if(focus!==-1)draw(focus);
c.save();c.scale(z,z);if(cinematic)cinemaLight(c,world,trip,record,show);
else reflections(c,world,trip,record,show,surface);c.restore();
if(focus!==-1){
const b=boxOf(world.parts[focus],trip,record.offsets[focus]);
for(const [w,color] of [[.89,'#16344ab5'],[.53,allowed?'white':'#ff4639']]){
c.strokeStyle=color;c.lineWidth=w*z;c.strokeRect((b.x-1)*z,(b.y-1)*z,(b.w+2)*z,(b.h+2)*z);
}
}
return cv;
}

;
function painter(c){
function spot(x,y,w,h,k){
c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function glow(x,y,w,h,k,a=.7){
c.save();c.translate(x,y);c.scale(w,h);
c.globalAlpha*=a;
c.fillStyle=grade(c.createRadialGradient(0,0,0,0,0,1),[[0,k],[.25,k+'b6'],[.66,k+'39'],[1,k+'00']]);
c.fillRect(-1,-1,2,2);c.restore();
}
function path(pts,k,w=0){
c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
if(w){c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.strokeStyle=k;c.stroke()}
else{c.closePath();c.fillStyle=k;c.fill()}
}
function sparkle(x,y,r,k='#fffdd6'){
path([x,y-r,x+r*.17,y-r*.18,x+r*.8,y,x+r*.17,y+r*.14,x,y+r,x-r*.16,y+r*.15,x-r*.8,y,x-r*.16,y-r*.17],k);
}
function ripples(x,y,w,h,k='#fffde4'){
for(const [u,v,a,b] of [[1,1,.08,1.53],[1,1,1.78,3.42],[.76,.76,.56,2.31],[1.17,1.17,3.64,5.8]]){
c.beginPath();c.ellipse(x,y,w*u,h*v,0,a,b);
c.strokeStyle=k;c.lineWidth=.17;c.stroke();
}
}
function shade(x,y,w,h,k='#130d39'){
glow(x,y,w,h,k,.56);spot(x,y,w*.65,h*.41,k+'55');
}
return {spot,glow,path,sparkle,ripples,shade};
}
function pseudo(seed){
let r=seed%2147483646+1;return ()=>((r=r*16807%2147483647)/2147483647);
}
function skyDetails(c,id,t){
const {spot,path,glow,sparkle}=painter(c),rnd=pseudo(107+seedOf(t));
if(id==='lotus'){
glow(79,4,18,17,'#ffecd5',.24);
for(let i=0;i<21;i++){
const x=rnd()*81,y=49+rnd()*30;
sparkle(x,y,.11+rnd()*.26,'#ffefd4ca');
}
}
if(id==='harbor'){
glow(40.5,38,10,9,'#ffbf58',.29);
for(let j=0;j<15;j++){
const y=42+rnd()*19,x=41+(rnd()-.5)*(y-32);
sparkle(x,y,.27+rnd()*.55);
}
}
if(id==='snow'){
path([34,6,29,8.7,18,14,21,12],'#d8ffff51');
path([14,16,17.5,14.1,32,6.9],'#c3f5ff9f',.16);glow(14,16,2,2,'#bfeaef',.74);sparkle(14,16,1,'#ffffff');
for(let j=0;j<50;j++){const x=rnd()*81,y=rnd()*48,r=.05+rnd()*.16;spot(x,y,r,r,'#fffdfae8')}
}
if(id==='moon'){
for(let j=0;j<123;j++){
const x=rnd()*81,y=rnd()*14,r=rnd()*.18;
spot(x,y,r,r,'#deedffb9');if(j%20===0)sparkle(x,y,.75);
}
glow(41,48.6,7,2.4,'#ffb768',.65);
}
if(id==='sakura'){
for(let j=0;j<18;j++){
const x=rnd()*81,y=rnd()*64;
c.save();c.translate(x,y);c.rotate(rnd()*3.14);
spot(0,0,.56,.22,'#fe91bc');spot(-.09,-.07,.45,.14,'#ffdeeb');c.restore();
}
}
if(id==='forest'){
for(let i=0;i<24;i++){
const x=rnd()*80,y=14+rnd()*54,s=.35+rnd()*.7;
glow(x,y,1.7*s,1.7*s,'#eeff6d',.43);spot(x,y,s*.2,s*.2,'#ffffae');
}
}
}
function attached(c,w,t,r,show,fn){
c.save();
if(t%2){c.translate(81,0);c.scale(-1,1)}
for(let i=0;i<6;i++)if(show(i)){
const p=w.parts[i],[dx,dy]=r?.offsets[i]||[0,0];
c.save();c.translate(p.x+(t%2?-dx:dx),p.y+dy);
fn(i,p,pseudo(seedOf(t)+i*2759+307));c.restore();
}
c.restore();
}
function atmosphere(c,w,t,r,show){
const {spot,path,glow,sparkle,ripples,shade}=painter(c);
function sprig(x,y,radius,rand,flower=false){
const colors=flower?['#773358','#b94278','#ec709e','#ffafc2','#ffdecc']:['#174350','#215a55','#4f8b48','#8fb637','#ffe17a'];
for(let j=0;j<5;j++){
for(let k=0;k<9-j;k++){
spot(x+(rand()-.5)*radius*(2.5-j*.3),y-(j*.26+rand()*.29)*radius,radius*(rand()*.3+.16),radius*(rand()*.24+.12),colors[j]);
}
}
}
function shore(x,y,half){
const rand=pseudo(930+Math.round(x*half));c.save();c.translate(x,y);c.scale(half/9,1);
shade(0,3,11,1.7,'#163551');
path([-10,3,-7,.1,-2,-1.6,2,-2,8,-.1,10,3],'#373750');
for(let j=0;j<24;j++){
const a=(rand()-.5)*17,b=1.7+rand()*.67,v=1+rand()*1.2,ht=(9-Math.abs(a))*.28+rand()*1.3;
path([a-v,3.2,a-v*.73,b-ht*.7,a,b-ht,a+v*.66,b-ht*.86,a+v,3.25],j%2?'#3e3958':'#66405a');
path([a-v*.73,b-ht*.7,a,b-ht,a+v*.66,b-ht*.86,a+v*.2,b-ht*.62,a-.3,b-ht*.44,a-.6,b+.3],j%3?'#925962':'#b86a5f');
path([a,b-ht,a+v*.45,b-ht*.89],'#ffbc84',.23);
}
for(let j=0;j<15;j++){
const a=rand()*18-9;spot(a,3,rand()*1.3+.1,rand()*.5+.16,j%2?'#32324c':'#4d3c5b');
if(Math.abs(a)>2.5)sprig(a,Math.abs(a)*.36-1.6,.6+rand()*.85,rand);
}
for(let j=0;j<19;j++){
const a=rand()*22-11,b=3.08+rand()*1.4;
path([a,b,a+rand()*2.6,b-.12],j%2?'#d5f7f7cc':'#22557cbc',.1+rand()*.14);
}
c.restore();
}
function shimmer(x,y,width,h,k,rnd){
for(let j=0;j<15;j++){
const t=j/15,u=x+(rnd()-.5)*width*.45;
spot(u,y+t*h,width*(.62-t*.47)*(.53+rnd()*.6),.13+rnd()*.125,k);
}
}
attached(c,w,t,r,show,(i,p,rnd)=>{
if(w.id==='lotus'){
const x=p.rows[0].length/2,y=p.rows.length;
if(i===2){path([x,.7,x,-11],'#793417',.16);glow(x,y*.38,8,8,'#ff8712',.55)}
if(i!==1&&i!==2){
shade(x,y-.2,8,1,'#145454');ripples(x,y-.1,9,1.12,'#ffefc7cb');
shimmer(x,y,9,4,'#31585866',rnd);
}
}
if(w.id==='harbor'){
if(i===0){
shimmer(7,14,10,4,'#a9454878',rnd);ripples(7,13.15,9.1,1.22,'#fff7e5d9');
shade(7,13.5,7.5,.87,'#42204b');
path([-3.5,12.2,0,12.66,2,13.66,7,14.3,13,13.4,18,12.1],'#fff8e2d1',.35);
}
if(i===1){
shore(7.5,16.9,11.2);
glow(7,5.6,8,5,'#ffb23e',.63);
path([7.5,5.5,26,1.4,25,8.4],'#ffefb73c');
path([7.5,5.5,-8,3,-7,8.6],'#fff5a931');
shimmer(7.5,20.8,12,4.6,'#21396142',rnd);
}
if(i===2){
glow(5,1,5,4,'#9affff',.56);
shade(8,11.2,8.2,1,'#133f62');ripples(7,11.48,9.5,1.28,'#f1fff7ed');
for(const [x,y,s] of [[-.7,8.4,.42],[-1.8,7,.27],[14,10,.61],[16,9.7,.4],[17,8,.29],[4,-1,.4],[8,.2,.28]]){
spot(x,y,s*.88,s*1.36,'#8beff5');spot(x-.07,y-.2,s*.6,s*.76,'#ffffff');
}
}
if(i===3){shade(7.6,9.75,8.8,1.28,'#9b4847')}
if(i===5)shore(6,15.3,10);
}
if(w.id==='forest'){
if(i===0)glow(5.5,5.5,12,12,'#fff15f',.48);
if(i===1){
path([-13,14.6,-2,15.1,3,14,9,13.8,17,14.4,11,15,2,15.6,-4,19,-14,21],'#391f38');
for(let j=0;j<22;j++){
const x=rnd()*13-13;path([x,15.35+rnd()*1.43,x+rnd()*3,15.1+rnd()*1.2],'#643e39',.21);
}
path([-13,16,-2,15.2,4,13.6,18,14.3,8,14.8,1,14.5,-5,17.3],'#ad6041');
path([-12,14.5,-5,15,-1,13.6,5,13.9,13,13.8,17,14.36,7,14.22,-3,15.55],'#7ab535');
for(let j=0;j<15;j++){
const x=rnd()*24-9;if(x>1&&x<11)continue;
sprig(x,14.28+rnd(),.38+rnd()*.82,rnd);
}
}
if(i===2)glow(7.5,5,10,8,'#83e5fa',.4);
if(i===3||i===4)shade(p.rows[0].length*.5,p.rows.length-.15,8.7,1.22,'#221237');
if(i===5){
glow(7,11,19,10,'#f46d23',.63);shade(7,13,9,1.85);
glow(7,4,10,12,'#ff9d17',.54);
for(let j=0;j<11;j++){const x=2+rnd()*10,y=-rnd()*8;glow(x,y,.77,.77,'#ff9029',.72);sparkle(x,y,.35,'#ffd582')}
}
}
if(w.id==='sakura'){
if(i===1){
path([5.5,.5,5.5,-6.3],'#583543',.34);
path([4.9,-.5,6,-.5,6,.28,5,.2],'#fbcb83');
glow(5.5,6.5,8,8,'#ff947a',.49);
}
if(i===2){
path([-7,12.1,16,11.3,20,13,21,15.9,11,17,-8,16.6],'#474160');
path([-7,11.5,16,11.45,20,12.6,-7,13.1],'#61905d');
for(let row=0;row<5;row++)for(let x=-7+row%2;x<20;x+=1.92){
c.fillStyle=['#7f637f','#665b81','#675071','#9b7982'][Math.floor(rnd()*4)];
c.fillRect(x,12.9+row*.63,1.72,.5);
}
for(let j=0;j<7;j++){
c.fillStyle=j%2?'#614c6d':'#d6a7a1';c.fillRect(5.7-j*.25,12+j*.66,5.6+j*.5,.66);
}
for(let j=0;j<19;j++){
const x=rnd()<.5?rnd()*8-6.5:15+rnd()*6;
sprig(x,12+rnd()*3,.6+rnd()*1.4,rnd,j%3===0);
}
const z=16.3;
shimmer(4,z,2.9,5.3,'#84285464',rnd);shimmer(13,z,2.9,5.3,'#84285464',rnd);
ripples(4,z,3.8,.67,'#e2fafaca');ripples(13,z,3.8,.67,'#e2fafaca');
}
if(i===3){
shade(9,8.9,10,2.5,'#1b4283');
ripples(7.5,6,11.7,5,'#fff6f0d6');
for(const [x,y,s] of [[-.92,4,.58],[-2.34,2.2,.38],[-1,1,.2]]){
ring(c,x,y,s,.13,'#e9fff8');spot(x-.1,y-.13,.14,.14,'#fffbe7');
}
}
if(i===4){
for(const [x,y,a] of [[3,11,.6],[9,12,-1],[15,8,-.7],[15,13,.3]]){
c.save();c.translate(x,y);c.rotate(a);path([-6,0,-1,-2,4,-1.8,6,0,1,2,-1,2],'#096864');
path([-5,0,4,-1.8,6,0,-1,.7],'#66ac70');path([-5,0,4,0],'#c1cb69',.18);c.restore();
}
}
if(i===5){
const shift=r?.offsets[i]||[0,0];
if(Math.abs(shift[1])<=1){
path([-90,0,96,0],'#463952c7',.16);
for(let x=-45;x<=72;x+=36){
path([x,11.5,x,-3,x+5,-3,x+5,0],'#49385f',.44);
path([x,.8,x+4,-3],'#7c5072',.26);
}
}
shade(9,11.8,11,.85);glow(.4,9.2,5,2,'#ffce65',.65);
shimmer(8.7,15,14,5,'#15487952',rnd);
}
}
if(w.id==='snow'){
const x=p.rows[0].length/2,y=p.rows.length;
if(i===0)glow(4,6,13,13,'#ffdb85',.47);
if(i>0){
shade(x,y-.3,i===2?4:8,1.2,'#513784');
spot(x+1,y,6,.27,'#bac4ee8e');
}
if(i===2){
glow(x,7,10,11,'#ffa746',.84);
glow(x,17,12,4.2,'#ffcb79',.87);glow(x,17,4,1.4,'#fff8bd',.72);
}
if(i===3)glow(7.5,2.6,7,7,'#ffe485',.61);
if(i===5){
glow(7.5,14,13,4,'#ffa96d',.82);
for(let j=0;j<9;j++){
const u=j/9;spot(12.6+Math.sin(u*6)*1.2,.5-8*u,.85+u*1.8,.7+u*.82,'#fff7eb30');
}
for(let j=0;j<16;j++){
const x=6.5+3.5*Math.sin(j*.38)-j*.46+(j%2?.67:-.67),y=15.5+1.08*j;
spot(x,y+.19,.55,.36,'#fff1fcad');spot(x,y,.57,.37,'#75639e88');
}
}
}
if(w.id==='moon'){
if(i===0||i===4||i===5)shade(p.rows[0].length*.5,p.rows.length-.15,8,1.22,'#392268');
if(i===1){
path([4.6,14,6.5,23.5,8.4,14],'#ff8546af');glow(6.5,16,6,10,'#ff6c47',.61);
path([5.7,15,6.5,21,7.3,15],'#fffad6');
}
if(i===3){
path([5,10,-.4,24.5,17,24.5,12,10],'#73ffec26');
glow(8.5,11,8,6,'#52ffed',.58);
}
if(i===4)for(let j=0;j<11;j++){
const x=1.7-j*1.35+(j%2?.82:-.82),y=15.2+j*1.74;
spot(x,y+.2,.76,.46,'#e9d5ef');spot(x,y,.74,.4,'#6a528a');
}
if(i===5)for(let j=0;j<18;j++)for(const d of [0,1.65]){
const x=-j*1.15,y=10.8+j*.48+d;path([x-.12,y,x+.32,y+.46],'#6c549887',.36);
}
}
});
}
function reflections(c,w,t,r,show,style){
const {spot,path,glow,sparkle}=painter(c);
const clear=style!=='beads';
function shine(x,y,rad,k='#ffee99'){
if(clear)glow(x,y,rad,rad,k,.61);
sparkle(x,y,clear?.93:.52,'#ffffed');
}
attached(c,w,t,r,show,(i,p,rnd)=>{
if(w.id==='harbor'){
if(i===1)shine(7.5,5.5,3.8);
if(i===2){spot(3.1,6.74,.25,.25,'white');shine(4.5,.55,1.7,'#86faff')}
if(i===4)shine(2.57,3.35,1.35,'#ffe8d1');
}else if(w.id==='forest'){
if(i===0)shine(3,3,1.65);
if(i===1){spot(2.98,5.6,.32,.32,'white');spot(7.91,5.6,.32,.32,'white')}
if(i===2){sparkle(2.3,3.35,.78);sparkle(12.83,3.5,.66)}
if(i===5)shine(6.2,7,4.6,'#ffb847');
}else if(w.id==='sakura'){
if(i===1)shine(5.5,6.5,3.1);
if(i===3)spot(1.6,5.38,.23,.23,'white');
if(i===4)shine(7.4,6.8,1.9);
if(i===5){shine(.66,9.45,2.5);shine(17.5,9.5,1.8)}
}else if(w.id==='snow'){
if(i===0)shine(.8,4.5,2);
if(i===2)shine(5.5,7,5.3);
if(i===3){shine(7.5,2.1,3.4);sparkle(5.56,10.5,.57);sparkle(10.5,14.3,.59)}
if(i===5){shine(3,11,2.17);shine(11.8,11,2.17)}
}else if(w.id==='moon'){
if(i===0)shine(4.5,3.5,1.1);
if(i===1)shine(6.56,15.7,2.4);
if(i===2)shine(8.5,.67,1.35);
if(i===3)shine(8.5,11.4,2.9,'#78fffa');
if(i===4)shine(4.53,3.51,1.4,'#9beaff');
if(i===5)shine(1.7,7.6,2.3);
}
});
}

;
const cuts={
lotus:[
[9,60,348,288,17.5,14.3],[358,10,364,336,17,14.3],[778,6,250,352,10.8,15.7],
[1077,74,368,239,19,12.4],[28,378,292,343,12,14.4],[394,362,318,358,16.3,18.2]
],
harbor:[
[737,367,332,352,13,14.5],[1111,359,316,360,15.8,17.9],[14,736,343,309,14.7,13],
[365,756,355,300,12.2,10.2],[772,721,266,354,12.1,16],[1105,720,333,354,15.6,17]
],
forest:[
[20,23,340,317,9,8.4],[391,5,325,350,13.8,15.3],[725,61,361,272,14,10.5],
[1100,10,332,340,12.8,12.8],[27,358,315,350,14.9,16.4],[371,369,344,343,14.5,14.5]
],
sakura:[
[734,368,342,335,12.6,11.6],[1134,360,271,359,10.8,14.5],[6,739,351,331,14.4,13.6],
[358,733,355,330,13.7,12.2],[731,730,342,337,14.2,14.1],[1086,739,352,319,15.7,12.6]
],
snow:[
[43,25,301,328,9.9,10.7],[395,25,308,322,10.1,10.4],[822,2,184,354,8.9,17.4],
[1110,1,310,352,15,18.1],[23,359,323,362,15.1,17.2],[359,382,371,321,16.7,14.4]
],
moon:[
[784,370,300,343,10.8,12.1],[1140,362,250,348,12.1,17.6],[9,754,354,258,16.6,12],
[365,785,380,230,17,10.8],[782,722,243,342,11,15.7],[1069,742,375,306,16.1,13]
]
};
const actorCache=new Map();
function actor(w,i,t){
const key=w.id+'|'+i+'|'+t;
if(actorCache.has(key))return actorCache.get(key);
const [sx,sy,sw,sh,width,h]=cuts[w.id][i],p=w.parts[i];
const image=freshCanvas(sw);image.height=sh;
const c=image.getContext('2d');
if(t&&'filter' in c)c.filter='hue-rotate('+((t%360*137.508)%310+25)+'deg)';
c.drawImage(players[realms[w.id][0]],sx,sy,sw,sh,0,0,sw,sh);
const lift=w.id==='sakura'?(i===2?.62:i===5?.44:0):w.id==='snow'&&i===4?.57:0;
return keep(actorCache,key,{image,x:(p.rows[0].length-width)/2,y:p.rows.length-h+lift,width,h},18);
}
function actorAt(w,t,r,showAll,j){
let index=-1,deepest=-Infinity;
for(let i=0;i<6;i++){
if(!showAll&&!r.placed[i])continue;
const p=w.parts[i],a=actor(w,i,t),[dx,dy]=r.offsets[i];
const u=(flipX(j%81-dx,t)+.5-p.x-a.x)/a.width;
const v=(Math.floor(j/81)+.5-p.y-dy-a.y)/a.h;
if(u<0||v<0||u>=1||v>=1)continue;
if(!a.mask){
const q=freshCanvas(48).getContext('2d',{willReadFrequently:true});
q.drawImage(a.image,0,0,48,48);a.mask=q.getImageData(0,0,48,48).data;
}
const bottom=p.y+dy+p.rows.length;
if(bottom>=deepest&&a.mask[4*(Math.floor(v*48)*48+Math.floor(u*48))+3]>24){
index=i;deepest=bottom;
}
}
return index;
}
function paintActor(c,w,i,t){
const a=actor(w,i,t);
c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
c.drawImage(a.image,a.x,a.y,a.width,a.h);
}
function waterMirror(c,a,alpha,k){
const y=a.y+a.h-.18,dy=.225;
const im=a.image,scale=im.height/(a.h*.68);
c.save();
for(let j=0;j<44;j++){
const bottom=im.height-1-j*dy*scale;
if(bottom<1)break;
const sh=Math.min(bottom,dy*scale);
c.globalAlpha=alpha*(1-j/44)**1.48*(.7+.28*Math.cos(j*2.2));
const dx=(.11+.021*j)*(Math.sin(.64*j+k)+Math.sin(2.57*j));
c.drawImage(im,0,bottom-sh,im.width,sh,a.x+dx,y+j*dy,a.width,dy+.046);
}
c.restore();
}
function cinemaGround(c,w,t,r,show){
const {spot,path,glow,sparkle,ripples,shade}=painter(c);
attached(c,w,t,r,show,(i,p,rand)=>{
const a=actor(w,i,t),x=p.rows[0].length/2,y=p.rows.length;
function onWater(alpha,width=a.width*.54){
waterMirror(c,a,alpha,i);
shade(x,y-.25,width,.65,'#14334b');
for(let j=0;j<28;j++){
const s=rand()*6.283,len=rand()*.71+.26,R=width*(.76+rand()*.35);
const u=x+Math.cos(s)*R,v=y-.29+Math.sin(s)*R*.11;
spot(u,v,len,.026+rand()*.049,'#fff9e5a0');
}
}
function hanging(n){
path([x,.9,x,-n],'#78502e',.146);
glow(x,y*.43,10,9,'#ff8c28',.42);
}
function grounded(color='#19224c',width=a.width*.6){
shade(x,y-.25,width,1.32,color);
glow(x-1.7,y,width*1.6,1.82,color,.24);
}
if(w.id==='lotus'){
if(i===0){onWater(.42);glow(x,y-4,12,9,'#ffaf82',.19)}
if(i===2)hanging(12);
if(i===3)onWater(.57);
if(i===4){
waterMirror(c,a,.21,i);
ripples(x-2,y,6.7,.98,'#f3ffffbe');
shade(x-2,y,6.2,1.34,'#164059');
}
if(i===5){onWater(.51);glow(x,y-5,13,11,'#69ffff',.21)}
}
if(w.id==='harbor'){
if([0,1,2,5].includes(i))onWater(i===0?.34:.2);
if(i===1){
glow(x,5,10,7,'#ffb237',.62);
const beam=grade(c.createLinearGradient(x,5,30,5),[[0,'#fff59b7e'],[1,'#fff8c500']]);
path([x,5,30,.6,30,7.1],beam);
}
if(i===3){
glow(x,y-.44,8,1.32,'#7d3320',.71);spot(x,y-.51,4.8,.49,'#8b372c50');
}
}
if(w.id==='forest'){
if(i===0)glow(x,y/2,15,14,'#fff9a0',.58);
if(i===1){
c.beginPath();c.moveTo(-17,16);c.bezierCurveTo(-12,11,-6,17,2,12);
c.lineCap='round';c.strokeStyle='#241b1c';c.lineWidth=1.8;c.stroke();
c.strokeStyle='#644329';c.lineWidth=1.08;c.stroke();
c.strokeStyle='#bed276';c.lineWidth=.27;c.translate(0,-.64);c.stroke();
}
if(i===2)glow(x,5,9,7,'#65edff',.25);
if(i>=3){
grounded('#16171d');
glow(x,y-.4,a.width*.56,.7,'#141204',.66);
}
if(i===5){
glow(x,y-1,16,7,'#ff8f12',.76);glow(x,6,11,13,'#fa7424',.58);
for(let j=0;j<16;j++){
const u=2+rand()*10,v=4-rand()*11;glow(u,v,.73,.93,'#ff7a2f',.67);
spot(u,v,.111,.166,'#ffe08d');
}
}
}
if(w.id==='sakura'){
if(i===1)hanging(9);
if(i===2){
if(players[0]){
c.save();c.beginPath();c.moveTo(-1.2,y-.5);
c.lineTo(3,y-1.25);c.lineTo(15.5,y-1.1);c.lineTo(17.8,y+1.55);
c.lineTo(12.2,y+2.47);c.lineTo(4.4,y+2.05);c.lineTo(-1.2,y+3);c.closePath();c.clip();
c.drawImage(players[0],1121,629,294,79,-1.3,y-1.76,19.3,5.2);c.restore();
}
glow(x,y+1.15,10.2,2.55,'#24323a',.48);
glow(x+3,y+1.85,12,1.8,'#688f3e',.53);
}
if(i===3){waterMirror(c,a,.19,i);ripples(x,y-4.6,9,3.9,'#e7ffffa0');shade(x,y-1,7,1)}
if(i===4)onWater(.3);
if(i===5){shade(x,y+.32,7.9,.63);glow(2,y-3,4,2,'#ffdf90',.38)}
}
if(w.id==='snow'){
if(i===0)glow(x,6,14,13,'#ffdc94',.39);
if(i>0)grounded('#383665',i===2?4:a.width*.58);
if(i===2||i===5){
glow(x,y-.25,13,4.6,'#ffb74a',.83);glow(x,y-.14,6,1.42,'#ffeaac',.75);
if(i===2)glow(x,5,12,11,'#ffb44a',.62);
if(i===5)for(let j=0;j<19;j++){
const u=x+Math.sin(j*.39)*2.3-j*.34+(j%2?.54:-.54);
spot(u,y+1+j*1.4,.48,.36,'#837ba755');spot(u,y+1.14+j*1.4,.39,.19,'#f3f7ffaa');
}
}
}
if(w.id==='moon'){
if([0,4,5].includes(i))grounded('#363659');
if(i===1){
glow(x,y+1.9,4.7,9,'#ff882c',.95);
path([x-1.83,y-.9,x,y+10,x+1.83,y-.9],'#ff8d3ec2');
path([x-.99,y-.7,x,y+6.2,x+.99,y-.7],'#fff7cf');
}
if(i===3)glow(x,y,7,6,'#6ddcff',.63);
if(i===4)for(let j=0;j<12;j++){
spot(x-j*1.62+(j%2?.72:-.72),y+1.75*j,.5,.45,'#46437466');
}
if(i===5)for(let j=0;j<15;j++)for(const d of [0,2]){
const u=1-j*1.17,v=y+j*.47+d-.64;path([u,v,u+.5,v+.48],'#50447170',.28);
}
}
});
}
function cinemaLight(c,w,t,r,show){
const {glow,spot,sparkle}=painter(c);
attached(c,w,t,r,show,(i,p,rand)=>{
const x=p.rows[0].length*.5,y=p.rows.length;
if(w.id==='lotus'){
if(i===0||i===3){
glow(x,y/2,6,3,'#ffb955',.17);
sparkle(x+.75,y*.36,.41,'#fff9e5');
}
if(i===2)glow(x,y*.42,3,3,'#ffae4b',.31);
if(i===4||i===5)for(let j=0;j<22;j++){
const a=-1+rand()*2,b=rand()*4.2* Math.abs(a);
const u=x+a*9,v=y-1-b,sz=.05+rand()*.13;
spot(u,v,sz,sz*1.3,'#f4ffffbf');if(j%6===0)sparkle(u,v,.42);
}
}
if(w.id==='sakura'&&i===2){
for(let j=0;j<80;j++){
const xx=1+rand()*15,yy=y+.84-rand()*1.6*Math.abs(xx-8.5)/8;
const rad=.064+rand()*.23;
const k=['#fbcbddc9','#719456bb','#eb94b4cd','#ffd6debc','#385f2bbb'][j%5];
if(Math.abs(xx-8.5)>3)spot(xx,yy,rad*1.7,rad,k);
}
}
if(w.id==='harbor'&&i===1)glow(x,5,4,4,'#ffce74',.56);
if(w.id==='forest'&&i===5)glow(x,7,6,5,'#ffaf3e',.39);
if(w.id==='snow'&&i===2)glow(x,5,5,5,'#ffcb68',.51);
if(w.id==='moon'&&i===1)glow(x,y,3,4,'#ffb038',.81);
});
}


;
const paths={
home:'<rect x="2.5" y="3" width="19" height="18" rx="4"/><circle cx="15.8" cy="8.3" r="2"/><path d="m3 16 5-5 7 7M12 15l3-3 6 6"/>',
map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15"/>',
book:'<rect x="5" y="3" width="15.5" height="18" rx="3"/><path d="M3 7h4m-4 5h4m-4 5h4"/><path d="m14 7 1 3 3 .9-2.5 1.9.3 3.2-2.6-1.8-2.9 1.3.9-3-1.9-2.4 3.2-.3Z" stroke-width="1.55"/>',
games:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 6.5h7M17.5 3v7"/>',
right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
left:'<path d="M20 12H4m7 7-7-7 7-7"/>',
next:'<path d="M9 5l7 7-7 7"/>',prev:'<path d="M15 5l-7 7 7 7"/>',
help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9.3a2.8 2.8 0 1 1 4.5 2.2Q12 12.6 12 13.6m0 3h.01" stroke-width="2.3"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',
save:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>',
hint:'<path d="M9 16c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8ZM9.5 19h5m-4 3h3"/>',
locate:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
undo:'<path d="M4 9h11a5.5 5.5 0 0 1 0 11h-4M9 4 4 9l5 5"/>',
check:'<path d="m5 12 5 5L20 7" stroke-width="2.6"/>',
eye:'<path d="M1.7 12Q12-3.7 22.3 12 12 27.7 1.7 12Z"/><circle cx="12" cy="12" r="3"/>',
expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
plus:'<path d="M5 12h14M12 5v14"/>',
redo:'<path d="M20 5v6h-6M20 11A8 8 0 1 0 19 16"/>',
zoom:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
star:'<path d="m12 2 2.9 6.8L22 10l-5.3 4.9 1.5 7-6.2-3.7L5.8 22l1.5-7L2 10l7.1-1.2Z"/>',
loop:'<path d="M12 12C7.5 5 2 5.6 2 12s5.5 7 10 0 10-6.4 10 0-5.5 7-10 0Z"/>',
piece:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',
lang:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M3 12h18"/>'
};
function icon(k,s=20){
return '<svg width="'+s+'" height="'+s+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
}
const emblem='<svg viewBox="0 0 50 46" width="46" height="43" aria-hidden="true"><g stroke="#173e51" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="34" cy="13" r="9" fill="#ffc956"/><path d="M21 30V4L5 26h16" fill="#ff865e"/><path d="M26 12v14h14Z" fill="#fff"/><path d="M4 30h41l-6 9H11Z" fill="#54c7bb"/><path d="M3 40q5 4 11 0 5 4 11 0 6 4 11 0 5 4 10 1" stroke="#227f88" fill="#cdf5ec"/></g><circle cx="23" cy="34" r="2" fill="#173e51"/></svg>';
Object.assign(paths,{
house:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
pen:'<path d="m3 21 5-1 13-13-4-4L4 16zM14 6l4 4M3 21l4-4"/>',
dice:'<rect x="3" y="3" width="18" height="18" rx="5"/><path stroke-width="3.4" d="M8 8h.01M12 12h.01M16 16h.01"/>',
person:'<circle cx="12" cy="7.5" r="4.2"/><path d="M4 21v-1c0-8 16-8 16 0v1"/>',
gear:'<path d="M9 4 10 2h4l1 2 3 1 2 0 2 4-2 2v2l2 2-2 4h-3l-2 1-1 2h-4l-1-2-2-1H4l-2-4 2-2v-2L2 9l2-4h2z"/><circle cx="12" cy="12" r="3.5"/>',
sound:'<path d="M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8m3-11q6 7 0 14"/>',
cube:'<path d="m12 2 10 5v10l-10 5-10-5V7zm0 20V12L2 7m10 5 10-5m-5 2.5-10-5"/>',
mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
sail:'<path d="M12 2v13H3zM16 6l5 9h-5zM2 18h20l-4 4H6z"/>',
camera:'<path d="M8 6l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2z"/><circle cx="12" cy="13" r="4"/>',
award:'<circle cx="12" cy="9" r="7"/><path d="M6 14 4 22l6-2 2-4 2 4 6 2-2-8"/>'
});

;
function saveSurface(style){
finishStyle=style;
try{localStorage.setItem('ib.scene.surface',style)}catch{}
if($('#surface'))$('#surface').innerHTML=surfaceTitle();
}
const surfaceTitle=()=>icon(finishStyle==='art'?'home':'piece',16)+
(finishStyle==='art'?T('国漫','Story'):finishStyle==='craft'?T('手作','Craft'):T('全拼豆','Beads'))+
'<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 4 6 8 10 4"/></svg>';
function surfaceDialog(){
pop(T('场景画风','Scene finish'),
'<div class="surfaceOptions">'+['art','craft','beads'].map((s,i)=>button('pick-'+s,
cv('compare'+i,486,label(world.name))+'<b>'+T(['国漫入画','手作拼豆','全拼豆'][i],['Story','Handmade','All beads'][i])+'</b>'+
'<span>'+T(['入画后化为立体形象','保留亲手拼的豆子','铺满整幅风景'][i],['3D artwork','Your beads','81 × 81 grid'][i])+'</span>','option'+(s===finishStyle?' on':''))).join('')+
'</div><p>'+T('切换画风不改变拼图与进度。保存时使用所选画风。','The same pieces and progress carry over. Images use the selected finish.')+'</p>','surfaceBox');
for(const [i,s] of ['art','craft','beads'].entries()){
picture($('#compare'+i),world,trip,record,true,-1,true,s);
click('pick-'+s,()=>{saveSurface(s);closePop();({home:redrawHome,map,album})[page]()});
}
}
function zoomPicture(full){
pop(label(world.name)+' · '+(full?T('成品预览','Preview'):T('我的进度','My scene')),
'<div id="loupe" tabindex="0" aria-label="'+T('轻点放大，拖动查看','Tap to zoom, drag to pan')+'">'+cv('enlarged',1458,label(world.name))+'</div>'+
'<div class="zoomRow"><small>'+T('轻点或双指放大，拖动查看','Tap or pinch to zoom. Drag to pan.')+'</small>'+button('zoomStep','1×','locale',T('切换倍率','Change zoom'))+'</div>'+'<div class="switchSurface">'+button('toArt',T('国漫','Story'))+button('toCraft',T('手作','Craft'))+button('toBeads',T('全拼豆','All beads'))+'</div>'+
(full||!placed(record)?'':button('export',icon('save')+T('保存作品','Save artwork'),'primary')),'large artModal');
magnifier();
function update(){
picture($('#enlarged'),world,trip,record,full);picture($('#view'),world,trip,record,full);
$('#toArt').setAttribute('aria-pressed',String(finishStyle==='art'));
$('#toCraft').setAttribute('aria-pressed',String(finishStyle==='craft'));
$('#toBeads').setAttribute('aria-pressed',String(finishStyle==='beads'));
}
click('toArt',()=>{saveSurface('art');update()});click('toCraft',()=>{saveSurface('craft');update()});click('toBeads',()=>{saveSurface('beads');update()});
if($('#export'))click('export',()=>exportPic(-1));
update();
}
function magnifier(){
const box=$('#loupe'),cv=$('#enlarged'),button=$('#zoomStep');
const points=new Map();
let scale=1,x=0,y=0,tap=null;
const width=()=>box.getBoundingClientRect().width;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pos=e=>{const b=box.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
function draw(){
x=clamp(x,1-scale,0);y=clamp(y,1-scale,0);
cv.style.transform='translate('+(100*x)+'%,'+(100*y)+'%) scale('+scale+')';
box.style.cursor=scale===1?'zoom-in':'grab';
button.textContent=(Math.round(scale*10)/10)+'×';
}
function moveTo(s,p=[.5,.5],target=p){
const next=clamp(s,1,4),r=next/scale;
x=target[0]-(p[0]-x)*r;y=target[1]-(p[1]-y)*r;
scale=next;draw();
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const center=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
box.onpointerdown=e=>{
if(e.button!==0||points.size===2)return;
e.preventDefault();box.setPointerCapture(e.pointerId);
points.set(e.pointerId,pos(e));tap=points.size===1?pos(e):null;
};
box.onpointermove=e=>{
const p=points.get(e.pointerId);if(!p)return;
const goal=pos(e);points.set(e.pointerId,goal);
if(tap&&distance(tap,goal)*width()>5)tap=null;
if(points.size===1)moveTo(scale,p,goal);
else{
const other=[...points.entries()].find(([k])=>k!==e.pointerId)[1];
moveTo(scale*distance(other,goal)/Math.max(.01,distance(other,p)),center(other,p),center(other,goal));
}
};
box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
if(!points.delete(e.pointerId))return;
if(tap&&e.type==='pointerup')moveTo(scale>1?1:2.6,tap,[.5,.5]);
tap=null;
};
box.addEventListener('wheel',e=>{
e.preventDefault();moveTo(scale*Math.exp(-e.deltaY*.0025),pos(e));
},{passive:false});
button.onclick=()=>moveTo(scale<1.9?2:scale<3.9?4:1);
box.onkeydown=e=>{
const keys={ArrowLeft:[.14,0],ArrowRight:[-.14,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]};
if(keys[e.key]){x+=keys[e.key][0];y+=keys[e.key][1];draw()}
else if(['+','=','Enter'].includes(e.key))moveTo(scale*1.5);
else if(e.key==='-')moveTo(scale/1.5);
else if(e.key==='0')moveTo(1);else return;
e.preventDefault();
};
draw();
}

;
const hub=document.createElement('div');
hub.id='sceneHouse';hub.hidden=true;
document.body.append(hub);
const ui=hub.attachShadow({mode:'open'});
ui.innerHTML='<style>'+sceneCSS+'</style><div id="app"><header></header><section id="alert" hidden></section><main></main><nav></nav></div><dialog></dialog><div role="status" id="toast" hidden></div>';
const $=q=>ui.querySelector(q), main=$('main'), mod=$('dialog'), app=$('#app');
const lang=()=>document.documentElement.lang.startsWith('zh')?0:1;
const T=(zh,en)=>lang()?en:zh, label=pair=>pair[lang()], pad=v=>String(v).padStart(2,'0');
const button=(id,html,cls='',a='')=>'<button type="button" id="'+id+'" class="'+cls+'"'+(a?' aria-label="'+a+'" title="'+a+'"':'')+'>'+html+'</button>';
const click=(id,fn)=>{$('#'+id).onclick=fn};
const cv=(id,size,alt='',attrs='')=>'<canvas id="'+id+'" width="'+size+'" height="'+size+'" aria-label="'+alt+'" '+attrs+'></canvas>';
const round=(id,k,alt)=>button(id,icon(k),'round',alt);
let storage=null;
try{storage=window.localStorage}catch{}
const ledger=createSceneLedger(worlds,storage,validScene);
const list=['harbor','forest','sakura','snow','moon','lotus'].map(id=>worlds.find(w=>w.id===id));
let world,record,trip,inks,page='home',pieceId=-1,preview=false,albumPage=0,toastTimer,drawMode=null;
const stored=(id,t=0)=>ledger.data.records[id+'/'+t];
const placed=r=>r?.placed.filter(Boolean).length||0;
const beads=r=>r?r.marks.reduce((n,a)=>n+a.length,0):0;
const worldTitle=(w,t)=>label(w.name)+(t?' · '+T('变奏 ','Remix ')+t:'');
const stampNo=(w,t)=>t?T('变奏 ','REMIX ')+pad(t):T('场景 ','SCENE ')+pad(list.indexOf(w)+1);
const number=n=>n+T(' 颗',' beads');
function notice(msg,ms=2100) {
const t=$('#toast');clearTimeout(toastTimer);t.textContent=msg;t.hidden=false;
toastTimer=setTimeout(()=>{t.hidden=true},ms);
}
function updateAlert(){
const a=$('#alert'), on={
memory:T('本机未能保存，请先导出进度。','Temporary session. Export before leaving.'),
conflict:T('其他窗口修改了存档。请先导出，再刷新。','Another tab saved. Export before reloading.'),
corrupt:T('旧档异常，已保留原件。请导出本次进度。','Unreadable save kept intact. Export this session.')
}[ledger.status];
a.hidden=!on;
if(on){a.textContent=on+' ';a.append(Object.assign(document.createElement('button'),{textContent:T('备份','Backup'),onclick:backup}))}
}
function commit(){const ok=ledger.save();updateAlert();return ok}
function bindRecord(id,t) {
world=list.find(w=>w.id===id);trip=t;
const fresh=!stored(id,t);
record=ledger.get(id,t);
if(fresh)record.order=tripOrder(t);

inks=colorsFor(world,trip);
app.style.setProperty('--tint',world.paper);
app.style.setProperty('--tone',world.tone);
preview=placed(record)===0;
}
function selectWorld(w,t=0) {
bindRecord(w.id,t);home();
}
function resumeLedger(){
const item=recentScene();
if(item){const [id,t]=item.id.split('/');bindRecord(id,+t)}
else bindRecord(ledger.data.active,ledger.data.trip);
home(-1,true);
if(ledger.status==='migrated')notice(T('已接续旧海港进度','Harbor progress restored'));
}
function closePop(){if(mod.open)mod.close();mod.innerHTML=''}
function pop(title,body,cls='') {
closePop();mod.className=cls;
mod.innerHTML='<div class="ph"><h2 id="popupTitle">'+title+'</h2>'+round('shut','close',T('关闭','Close'))+'</div>'+body;
mod.setAttribute('aria-labelledby','popupTitle');click('shut',closePop);
mod.showModal();mod.scrollTop=0;
}
mod.addEventListener('click',e=>{
const r=mod.getBoundingClientRect();
if(e.target===mod&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closePop();
});
function help() {
pop(T('场景拼豆怎么玩','Making a scene'),
'<ol class="steps">'+[
T('点成品预览中的物件，或在「选物件」里任选一件。拼板从白板开始，点小图可查看大图或取色。','Pick any of six patterns. Start blank. Tap the reference to inspect it or pick a color.'),
T('选豆后点按或连划。放错不会扣分。需要时点「提示」找一格，或用「同色」标出当前色的位置。','Tap or drag to bead. Mistakes cost nothing. Hint shows a single spot. Guide marks all spots of the selected color.'),
T('拼好后放进场景。直接确认即可使用推荐位置，也能拖动或用方向键微调。未拼物件的位置会留出来。','Place each motif in the scene. Accept the suggested spot, drag or use arrows. Future motifs have reserved space.'),
T('国漫画风下，拼好的物件会变成立体形象。右上角可切换为手作拼豆。六件入画即可收藏，在「我的」可备份场景进度。','Story turns each finished piece into a 3D illustration. Switch to Craft to see your beads. Place all six, then back up your scenes in Me.')
].map((s,i)=>'<li><b>'+pad(i+1)+'</b><span>'+s+'</span></li>').join('')+'</ol>'+button('gotIt',T('知道了','Got it'),'primary'));
click('gotIt',closePop);
}
function celebrate(i) {
const p=world.parts[i],b=boxOf(p,trip,record.offsets[i]);
const item=freshCanvas(360);
drawPiece(item,p,inks,trip,0);
item.className='landing';item.style.left=(b.x+b.w/2)/.81+'%';item.style.top=(b.y+b.h/2)/.81+'%';
item.style.width=p.n/.81+'%';$('#photo').append(item);
setTimeout(()=>item.remove(),900);
}
function showPart(i){
const p=world.parts[i];
pop(label(p.name),cv('sticker',540,label(p.name))+
'<p>'+number(p.total)+' · '+p.inks.length+T(' 色',' colors')+'</p><div class="go">'+button('rearrange',icon('move')+T('调整位置','Move'),'primary')+
button('print',icon('save')+T('保存小图','Save PNG'),'secondary')+'</div>');
drawPiece($('#sticker'),p,inks,trip);
click('rearrange',()=>arrange(i));click('print',()=>exportPic(i));
}

;
const memoryKey='ib.studio.recent.1';
let recent=[];
function loadRecent(){
try{
const a=JSON.parse(storage?.getItem(memoryKey)||'[]');
if(Array.isArray(a))recent=a.filter(m=>m&&typeof m.id==='string'&&typeof m.kind==='string').slice(0,64);
}catch{}
}
loadRecent();
function remember(entry){
const others=recent.filter(x=>x.kind!==entry.kind||x.id!==entry.id||x.i!==entry.i);
recent=[entry,...others].slice(0,64);
try{storage?.setItem(memoryKey,JSON.stringify(recent))}catch{}
}
function edited(i){
Object.assign(ledger.data,{active:world.id,trip});
if(commit()||ledger.status==='memory')remember({kind:'scene',id:world.id+'/'+trip,i});
}
function forgetScenes(){
recent=recent.filter(x=>x.kind!=='scene');
try{storage?.setItem(memoryKey,JSON.stringify(recent))}catch{}
}
function recentScene(){
for(const m of recent){
if(m.kind!=='scene')continue;
const r=ledger.data.records[m.id];
if(r?.marks?.[m.i]?.length)return m;
}
}
function preferred(){
const key=world.id+'/'+trip;
const m=recent.find(x=>x.kind==='scene'&&x.id===key&&Number.isInteger(x.i)&&record.marks[x.i]?.length&&!record.placed[x.i]);
return m?.i??nextPiece(world,record);
}
const sections=()=>[
['home','house',T('首页','Home'),()=>resumeLedger()],
['create','pen',T('创作','Create'),create],
['games','dice',T('玩法','Play'),games],
['mine','person',T('我的','Me'),mine]
];
function navBar(active){
const nav=$('nav'),items=sections();
nav.setAttribute('aria-label',T('主导航','Main menu'));
nav.innerHTML=items.map(([key,k,title])=>button('nav-'+key,icon(k,23)+title,key===active?'active':'')).join('');
items.forEach(([key,,,fn])=>{
if(key===active)$('#nav-'+key).setAttribute('aria-current','page');
click('nav-'+key,()=>{if(page==='remote')return returnTo(key);fn()});
});
}
function settings(){
const row=(key,k,name,val)=>button(key,icon(k,19)+'<span>'+name+'</span><b>'+val+'</b>','rowButton');
pop(T('设置','Settings'),
row('lang','lang',T('语言','Language'),T('English','简体中文'))+
row('volume','sound',T('拼板音效','Board sounds'),'')+
row('help','help',T('场景玩法说明','How to play'),icon('next',18))+
'<p>'+T('进度保存在本机浏览器，可在「我的」里备份。','Progress stays in this browser. Find backups in Me.')+'</p>','settings');
const volume=()=>{
$('#volume b').textContent=sound?T('开启','On'):T('关闭','Off');
$('#volume').setAttribute('aria-pressed',String(sound));
};
volume();click('volume',()=>{byId8('vSound').click();volume()});click('help',help);
click('lang',()=>{byId8('ibLang').click();({home:redrawHome,create,games,mine,map,album})[page]()});
}
function shell(view,backFn=null){
closePop();drawMode=null;page=view;
const h=$('header'),nav=$('nav');
app.dataset.view=view;app.lang=T('zh-CN','en');
nav.hidden=!!backFn;
main.className=view;main.replaceChildren();app.scrollTop=0;
if(backFn){
h.innerHTML=button('back',icon('left')+T('场景','Scene'),'back')+'<b class="hTitle">'+label(world.name)+'</b>'+
'<div class="headerTools">'+button('lang',T('EN','中文'),'locale',T('切换到英语','Switch to Chinese'))+round('help','help',T('玩法说明','How to play'))+'</div>';
click('help',help);click('back',()=>{drawMode?.flush?.();backFn()});
click('lang',()=>{
drawMode?.flush?.();byId8('ibLang').click();
if(view==='play')play(pieceId);else arrange(pieceId,drawMode.offsets);
});
nav.innerHTML='';
}else{
h.innerHTML='<div class="brand"><i class="brandBeads" aria-hidden="true"><i></i><i></i><i></i></i>'+T('岛屿拼豆','Island Beads')+'</div>'+
'<div class="headerTools">'+(['home','map','album'].includes(view)?button('surface',surfaceTitle(),'locale',T('切换场景画风','Change scene finish')):'')+
button('settings',icon('gear',18)+T('设置','Settings'),'plain')+'</div>';
click('settings',settings);
if($('#surface'))click('surface',surfaceDialog);
navBar(({map:'home',album:'mine'})[view]||view);
}
updateAlert();
}
function openPart(i){
closePop();
if(record.placed[i])showPart(i);
else if(record.marks[i].length===world.parts[i].total)arrange(i);
else play(i);
}
function picker(){
const next=preferred(),n=placed(record);
pop(T('选物件','Choose a motif')+' · '+n+'/6',
'<div class="parts">'+record.order.map(i=>{
const p=world.parts[i],m=record.marks[i].length,on=record.placed[i];
return button('part'+i,cv('mini'+i,204,label(p.name))+'<b>'+label(p.name)+'</b><small>'+
(on?T('已入画','Placed'):m===p.total?T('待入画','Ready'):m?m+' / '+p.total:number(p.total))+'</small>'+
(on?'<em>'+icon('check',14)+'</em>':m?'<span class="pin"></span>':''),'part'+(on?' collected':'')+(next===i?' current':''));
}).join('')+'</div>'+
(n?'<div class="go">'+button('layout',icon('move',18)+T('布置','Arrange'),'secondary')+button('saveNow',icon('save',18)+T('保存作品','Save art'),'secondary')+'</div>':'')+
(n===6?button('remix',icon('loop')+T('再拼一版 · 无限变奏','Make a remix'),'subaction'):'')+
'<p>'+T('任选一件开拼，拼好后放进场景。','Pick any motif, then place it in the scene.')+'</p>','picker');
for(let i=0;i<6;i++){
drawPiece($('#mini'+i),world.parts[i],inks,trip);click('part'+i,()=>openPart(i));
}
if(n){click('layout',()=>arrange(record.placed.indexOf(true)));click('saveNow',()=>exportPic(-1))}
if(n===6)click('remix',()=>remix(world));
}
let useLast=false;
function redrawHome(){home(-1,useLast)}
function home(added=-1,preferRecent=false){
useLast=preferRecent;
shell('home');
const n=placed(record),next=preferred(),done=n===6,all=done&&list.every(w=>ledger.finished(w.id));
if(done)preview=false;
const p=world.parts[next],m=done?0:record.marks[next].length;
const name=done?'':label(p.name);
const title=world.id==='lotus'&&next===0?T('莲花','Lotus'):name;
const ready=!done&&m===p.total;
const nextText=done?(all?T('再拼一版','Make a remix'):T('换一幅场景','Next scene')):ready?T('放入场景','Place in scene'):
m?T('继续拼','Resume ')+title:n?T('拼下一件','Make next motif'):T('开始拼','Make ')+title;
const detail=done?T('整景已收藏','Scene collected')+' · '+number(beads(record)):name+' · '+
(m?T('已拼 ','')+m+' / '+number(p.total):number(p.total)+' · '+p.inks.length+T(' 色',' colors'));
main.innerHTML='<section class="heading"><div><div class="eyebrow">'+stampNo(world,trip)+'<i></i>81 × 81</div><h1>'+worldTitle(world,trip)+'</h1></div>'+
button('nav-map',T('换场景','Scenes')+icon('next',16),'textlink')+'</section>'+
'<section class="frame"><div class="photo" id="photo">'+cv('view',972,label(world.name))+'</div>'+
'<span class="tag" id="viewTag"></span>'+round('expand','expand',T('查看大图','Enlarge'))+
(done?'':button('toggle','','toggle'))+'</section>'+
'<section class="tasks"><p class="blurb">'+label(world.tag)+'</p>'+
'<div class="between"><h2>'+T('已入画 ','')+n+' / 6'+T(' 件',' placed')+'</h2>'+
button('choose',T('选物件','Motifs')+icon('next',16),'textlink')+'</div>'+
'<div class="strips" aria-hidden="true">'+record.order.map(i=>'<div class="'+(record.placed[i]?'filled':record.marks[i].length?'started':'')+'"></div>').join('')+'</div>'+
'<div class="upcoming">'+(done?icon('star',24):cv('upNext',180,name))+'<span>'+detail+'</span>'+
(n?button('download',icon('save',17)+T('保存','Save'),'textlink',T('保存我的作品','Save my artwork')):'')+'</div>'+
button('go',nextText,'primary')+'<div id="carry"></div></section>';
if(!done)drawPiece($('#upNext'),p,inks,trip,.1);
click('choose',picker);click('nav-map',map);
function refresh(){
picture($('#view'),world,trip,record,preview);
$('#viewTag').textContent=done?T('已收藏','Collected'):preview?T('成品预览','Preview'):T('我的进度','My scene');
if(n)$('#download').hidden=preview;
if(!done){
$('#toggle').textContent=preview?T('看进度','My scene'):T('看成品','Preview');
$('#toggle').setAttribute('aria-pressed',String(preview));
}
}
refresh();if(!done)click('toggle',()=>{preview=!preview;refresh()});
click('expand',()=>zoomPicture(preview));
const pick=e=>{
const j=xyCell(e,$('#view'),81);
if(finishStyle==='art'&&players[realms[world.id][0]]&&j>=0){
const k=actorAt(world,trip,record,preview,j);
if(k!==-1)return k;
}
return partAt(world,trip,record,preview,j);
};
$('#photo').onclick=e=>{const i=pick(e);if(i>=0)openPart(i);else zoomPicture(preview)};
$('#photo').onpointermove=e=>{if(e.pointerType==='mouse')$('#photo').style.cursor=pick(e)<0?'zoom-in':'pointer'};
if(added>=0)celebrate(added);
if(n)click('download',()=>exportPic(-1));
click('go',()=>{
if(!done)return openPart(next);
if(all)return remix(world);
const idx=list.indexOf(world);
selectWorld(list.slice(idx+1).concat(list.slice(0,idx+1)).find(x=>!ledger.finished(x.id)));
});
carryOver(preferRecent&&!ready&&!done);
}

;
function play(i) {
const p=world.parts[i], marks=record.marks[i], n=p.n;
if(record.placed[i])return showPart(i);
if(marks.length===p.total)return arrange(i);
pieceId=i;shell('play',()=>home());
const used=new Set(marks), history=[], amount=()=>marks.length;
const keys=p.inks.slice().sort((a,b)=>p.v.filter(x=>x===b).length-p.v.filter(x=>x===a).length);
const left=k=>p.v.reduce((v,t,j)=>v+Number(k===t&&!used.has(j)),0);
const free=()=>keys.find(k=>left(k)>0);
let ink=free(),guide=false,hint=-1,wrong=-1,cursor=-1,stroke=null,errTimer;
main.innerHTML='<div class="boardBox">'+cv('board',1064,T('白板，方向键移动，空格放豆','Blank board. Use arrows and space to place a bead.'),'tabindex="0"')+
'<div class="magnifier" hidden>'+cv('lens',220,'')+'</div></div>'+
'<div class="pieceHead"><div class="headText"><div class="eyebrow">'+n+' × '+n+' <i></i> '+keys.length+T(' 色',' colors')+'</div><h1>'+label(p.name)+'</h1>'+
'<div class="meter"><div id="fill"></div></div><strong id="count"></strong></div>'+
button('pattern',cv('reference',320,label(p.name))+'<span>'+icon('zoom',15)+T('图纸','Pattern')+'</span>','pattern')+'</div>'+
'<div class="tray"><div id="tip" role="status"></div><div id="paintbox">'+keys.map((k,j)=>
button('ink'+j,'<span style="--ink:'+inks[k]+'"></span><small></small>','ink',T('豆色 ','Color ')+(j+1))).join('')+
'</div><div class="tools">'+button('undo',icon('undo')+T('撤销','Undo'))+button('hint',icon('hint')+T('提示','Hint'))+
button('guide',icon('locate')+T('同色','Guide'))+'</div>'+
button('place',T('放入场景','Place in scene')+icon('right'),'primary')+'</div>';
const board=$('#board'),ctx=board.getContext('2d'),z=board.width/n,base=freshCanvas(board.width);
const bg=base.getContext('2d'),box=$('.magnifier'),lens=$('#lens');
for(let j=0;j<n*n;j++)peg(bg,(j%n+.5)*z,(Math.floor(j/n)+.5)*z,z,j,n);
drawPiece($('#reference'),p,inks,trip,.3);
const toGrid=j=>screenIndex(j,n,trip);
function render(){
ctx.clearRect(0,0,board.width,board.height);ctx.drawImage(base,0,0);
for(let a=0;a<n*n;a++){
const j=toGrid(a),k=p.v[j],x=(a%n+.5)*z,y=(Math.floor(a/n)+.5)*z;
if(used.has(j))beadPen(ctx,x,y,z,inks[k]);
else if(j===hint||guide&&k===ink){
if(j===hint)ring(ctx,x,y,.49*z,.055*z,'#da7831');
ring(ctx,x,y,.315*z,.063*z,'#496378');
}
if(j===wrong){ctx.strokeStyle='#e35b44';ctx.lineWidth=.09*z;ctx.beginPath();
for(const s of [-1,1]){ctx.moveTo(x-z*.19,y-s*z*.19);ctx.lineTo(x+z*.19,y+s*z*.19)}ctx.stroke()}
if(cursor===a){ctx.lineWidth=.06*z;ctx.strokeStyle='#075f80';ctx.strokeRect(x-.46*z,y-.46*z,.92*z,.92*z)}
}
}
function update(msg=''){
const done=amount()===p.total;
$('#count').textContent=amount()+' / '+number(p.total);
$('#fill').style.width=amount()/p.total*100+'%';
$('#tip').textContent=msg||(done?T('拼好了，带它去画里吧！','Ready to join the scene!'):guide?T('沿空心圈点按或连划','Tap or swipe along the rings'):hint!==-1?T('双圈处可以放一颗','Place one at the double ring'):T('选豆后点按或连划，点小图看图纸','Tap or drag to bead. Tap the pattern to zoom.'));
$('#undo').disabled=!amount();$('#hint').disabled=$('#guide').disabled=done;
$('#guide').setAttribute('aria-pressed',String(guide));$('#place').hidden=!done;
$('#paintbox').hidden=done;
keys.forEach((k,j)=>{
const b=$('#ink'+j),v=left(k);
b.disabled=!v;b.setAttribute('aria-pressed',String(k===ink&&!!v));b.querySelector('small').textContent=v||'✓';
b.title=inks[k]+' · '+number(v);
});
render();
}
function choose(k) {
if(!left(k))return;
ink=k;wrong=-1;hint=-1;update();
}
keys.forEach((k,j)=>click('ink'+j,()=>choose(k)));
$('#paintbox').style.setProperty('--n',keys.length);
click('pattern',()=>{
pop(label(p.name),cv('refBig',1024,label(p.name))+
button('inContext',icon('locate',16)+T('在整幅画里看','Find in scene'),'context')+'<p id="refNote">'+T('点图中的豆取色，返回白板。','Pick a bead to use its color on the board.')+'</p>'+
'<div class="go">'+button('isolate',T('只看选色','Selected color'),'secondary')+button('returnBoard',T('继续拼','Back'),'primary')+'</div>','patternModal');
const big=$('#refBig');let filter=false;
const refresh=()=>{drawPiece(big,p,inks,trip,0,true,filter?ink:null);$('#isolate').textContent=filter?T('看全部','All colors'):T('只看选色','Selected color')};
refresh();click('isolate',()=>{filter=!filter;refresh()});click('returnBoard',closePop);
click('inContext',()=>{
pop(label(p.name)+' · '+label(world.name),cv('inScene',972,label(world.name))+
'<p>'+T('白框标出这件作品在成品里的位置。','The frame marks this motif in the finished scene.')+'</p>'+
'<div class="go">'+button('patternAgain',T('回图纸','Pattern'),'secondary')+button('keepWorking',T('继续拼','Back to board'),'primary')+'</div>','patternModal');
picture($('#inScene'),world,trip,record,true,i);
click('patternAgain',()=>$('#pattern').click());click('keepWorking',closePop);
});
big.onclick=e=>{
const a=xyCell(e,big,n);
if(a<0)return;
const k=p.v[toGrid(a)];
if(k==='.'||filter&&ink!==k)return;
if(left(k)){choose(k);closePop()}
else $('#refNote').textContent=T('这种颜色已拼完','All beads in this color are in place.');
};
});
click('hint',()=>{
if(!left(ink))ink=free();
const matches=p.v.map((k,j)=>k===ink&&!used.has(j)?j:-1).filter(j=>j!==-1);
hint=matches[(matches.indexOf(hint)+1)%matches.length];wrong=-1;update();
});
click('guide',()=>{guide=!guide;wrong=-1;hint=-1;update()});
click('place',()=>arrange(i));
click('undo',()=>{
if(stroke||!amount())return;
const count=history.pop()||1;
for(let j=0;j<count;j++){const last=marks.pop();used.delete(last);ink=p.v[last]}
hint=wrong=-1;edited(i);update();
});
function attempt(a){
if(a<0||a>=n*n)return;
const j=toGrid(a);
if(used.has(j))return;
if(p.v[j]!==ink){if(!stroke.count)wrong=j;return}
used.add(j);marks.push(j);stroke.count++;wrong=-1;
if(hint===j)hint=-1;
}
function finish(){
if(!stroke)return;
const count=stroke.count;stroke=null;box.hidden=true;
if(count){
history.push(count);edited(i);wrong=-1;
if(!left(ink)&&amount()<p.total){ink=free();hint=-1;update(T('这一色拼完了，已切换下一色','Color complete. Next color selected.'))}
else update();
}else if(wrong!==-1){
update(T('这里放不了这颗，试试别处或点提示','Try another spot or tap Hint.'));
clearTimeout(errTimer);errTimer=setTimeout(()=>{wrong=-1;if(board.isConnected&&!stroke)render()},680);
}
}
function magnify(e,a){
if(e.pointerType==='mouse'||a<0)return;
const x=a%n,y=Math.floor(a/n),c=lens.getContext('2d');
box.hidden=false;box.style.left=x<n/2?'auto':'2%';box.style.right=x<n/2?'2%':'auto';
box.style.top=y<n/2?'auto':'2%';box.style.bottom=y<n/2?'2%':'auto';
c.clearRect(0,0,220,220);c.drawImage(board,(x-2)*z,(y-2)*z,5*z,5*z,0,0,220,220);ring(c,110,110,22,2,'#20547b');
}
board.onpointerdown=e=>{
if(stroke||e.button!==0||amount()===p.total)return;
e.preventDefault();cursor=-1;wrong=-1;
const a=xyCell(e,board,n);if(a<0)return;
board.setPointerCapture(e.pointerId);stroke={id:e.pointerId,last:a,count:0};
attempt(a);render();magnify(e,a);
};
board.onpointermove=e=>{
if(!stroke||e.pointerId!==stroke.id)return;
const a=xyCell(e,board,n);if(a===stroke.last)return;
if(a>=0){
if(stroke.last>=0)traceCells(stroke.last,a,n,attempt);else attempt(a);
render();magnify(e,a);
}else box.hidden=true;
stroke.last=a;
};
board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{if(e.pointerId===stroke?.id)finish()};
board.onkeydown=e=>{
if(stroke)return;
const arrows={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n};
if(e.key in arrows){
e.preventDefault();cursor=cursor===-1?0:Math.min(n*n-1,Math.max(0,cursor+arrows[e.key]));render();
}else if((e.key===' '||e.key==='Enter')&&!e.repeat){
e.preventDefault();cursor=Math.max(0,cursor);stroke={count:0};attempt(cursor);finish();
}
};
board.onblur=()=>{cursor=-1;render()};
drawMode={flush:finish};
update();
}

;
function arrange(i,offsets=record.offsets) {
const p=world.parts[i],adding=!record.placed[i];
if(record.marks[i].length!==p.total)return play(i);
pieceId=i;shell('place',()=>home());
const draft=drawMode={...record,offsets:offsets.map(xy=>xy.slice())};
let ok=true,drag=null;
main.innerHTML='<section class="mount">'+cv('layoutView',972,T('拖动物件调整位置','Drag the motif to position it'),'tabindex="0"')+'</section>'+
'<section class="positioner"><div class="eyebrow">'+icon('move',17)+T('布置场景','ARRANGE')+'</div><h1>'+label(p.name)+'</h1>'+
'<p id="where" role="status"></p><div class="nudge">'+
['left','up','down','right'].map((k,j)=>round(k+'One',j===1||j===2?'right':k,[T('左','Left'),T('上','Up'),T('下','Down'),T('右','Right')][j])).join('')+
button('reset',icon('redo',17)+T('归位','Reset'),'secondary')+'</div><div class="go">'+
button('apply',icon('check')+(adding?T('确认入画','Add to scene'):T('保存位置','Save position')),'primary')+
button('cancel',T('取消','Cancel'),'secondary')+'</div></section>';
const canvas=$('#layoutView'),pos=draft.offsets[i];
function render(){
ok=legalLayout(world,trip,draft.offsets);
picture(canvas,world,trip,draft,false,i,ok);
$('#where').classList.toggle('error',!ok);
$('#where').textContent=ok?T('直接确认，或拖到喜欢的位置。方向键可微调。','Use this spot or drag to another. Arrows move one bead.') :
T('这里会挡住其他作品或预留位置，请换个地方。','Another piece needs this space. Move it or reset.');
$('#apply').disabled=!ok;
}
function move(dx,dy) {
const b=boxOf(p,trip,[0,0]);
pos[0]=Math.min(81-b.w-b.x,Math.max(-b.x,dx));
pos[1]=Math.min(81-b.h-b.y,Math.max(-b.y,dy));
render();
}
const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
function nudge(k){const d=dirs[k];move(pos[0]+d[0],pos[1]+d[1])}
for(const d of Object.keys(dirs))click(d+'One',()=>nudge(d));
canvas.onkeydown=e=>{const d=e.key.slice(5).toLowerCase();if(dirs[d]){e.preventDefault();nudge(d)}};
canvas.onpointerdown=e=>{
if(drag||e.button!==0)return;
e.preventDefault();
const j=xyCell(e,canvas,81),x=j%81,y=Math.floor(j/81);
if(j<0)return;
const b=boxOf(p,trip,pos);
const near=x>=b.x-2&&x<=b.x+b.w+1&&y>=b.y-2&&y<=b.y+b.h+1;
if(!near)move(pos[0]+x-b.x-Math.floor(b.w/2),pos[1]+y-b.y-Math.floor(b.h/2));
drag={id:e.pointerId,x,y,from:pos.slice()};canvas.setPointerCapture(drag.id);
};
canvas.onpointermove=e=>{
if(e.pointerId!==drag?.id)return;
const j=xyCell(e,canvas,81);
if(j>=0)move(drag.from[0]+j%81-drag.x,drag.from[1]+Math.floor(j/81)-drag.y);
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
click('reset',()=>{move(0,0);if(!ok)move(...record.offsets[i])});
click('cancel',()=>home());
click('apply',()=>{
if(!ok)return;
record.offsets=draft.offsets;record.placed[i]=true;
edited(i);preview=false;home(i);
if(adding&&placed(record)===6)certificate();
else notice(label(p.name)+(adding?T('已入画',' placed'):T('已移动',' moved'))+'  ·  '+placed(record)+' / 6');
});
render();
}
function certificate() {
const total=beads(record);
pop(T('整景完成','Scene complete'),'<div class="reward">'+cv('prize',729,label(world.name))+
'<div class="medal">'+icon('star',29)+'</div></div><h2>'+worldTitle(world,trip)+'</h2>'+
'<p>'+number(total)+' · '+T('已收入作品集','Saved to your album')+'</p>'+
'<div class="go">'+button('savePrize',icon('save',17)+T('保存图片','Save PNG'),'secondary')+button('nextPrize',(list.every(w=>ledger.finished(w.id))?T('再拼一版','Make a remix'):T('下一幅','Next scene'))+icon('right',18),'primary')+'</div>','certificate');
picture($('#prize'),world,trip,record);
click('savePrize',()=>exportPic(-1));click('nextPrize',()=>{closePop();$('#go').click()});
}

;
function linkFile(url,name){
const a=document.createElement('a');a.href=url;a.download=name;
ui.append(a);a.click();a.remove();
}
async function exportPic(i){
if(sheetState==='pending'){
const from=world,which=trip;
await artAvailable;
if(world!==from||trip!==which||hub.hidden)return;
}
const scene=i<0;
if(scene?!placed(record):!record.placed[i])return;
const canvas=freshCanvas(scene?1458:768);
if(scene)picture(canvas,world,trip,record);
else drawPiece(canvas,world.parts[i],inks,trip,.6);
const earned=scene&&placed(record)===6;
const url=canvas.toDataURL('image/png'),name='Island-Beads-'+world.id+'-'+trip+(scene?'-scene':'-piece-'+(i+1))+'.png';
pop(scene?worldTitle(world,trip):label(world.parts[i].name),'<img class="result" alt="'+T('我的作品','My artwork')+'">'+
(earned?button('format',icon('book',17)+T('生成纪念明信片','Make a postcard'),'context'):'')+'<p>'+
T('也可以长按图片保存','You can also touch and hold the image to save it.')+'</p>'+
button('png',icon('save')+T('下载 PNG','Download PNG'),'primary'),'large');
$('.result').src=url;
let card=false,stamp;
if(earned)click('format',()=>{
card=!card;
if(card&&!stamp)stamp=postcard(canvas).toDataURL();
$('.result').src=card?stamp:url;
$('#format').textContent=card?T('切回方图','Square image'):T('生成纪念明信片','Make a postcard');
});
click('png',()=>linkFile(card?stamp:url,card?name.replace('scene.png','postcard.png'):name));
}
function backup() {
const blob=new Blob([ledger.exportText()],{type:'application/json'}),url=URL.createObjectURL(blob);
linkFile(url,'Island-Beads-scenes-'+Date.now()+'.json');setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function restore(file) {
if(!file)return;
try{
if(file.size>16*1024*1024)throw Error('Oversized');
const data=ledger.parse(await file.text());
if(page!=='album'||hub.hidden)return;
const incoming=Object.values(data.records).reduce((n,r)=>n+beads(r),0);
const existing=Object.values(ledger.data.records).reduce((n,r)=>n+beads(r),0);
pop(T('导入场景进度','Restore scenes'),'<p>'+T('本机已有 ','Local progress · ')+number(existing)+'<br>'+T('备份包含 ','Backup · ')+number(incoming)+'</p><p>'+
T('确认后会替换本机全部场景记录。其他玩法不受影响。建议先导出一份。','This replaces all scene progress on this device. Other modes are unaffected. Export a copy first.')+
'</p>'+button('firstBackup',icon('save')+T('导出本机进度','Export local progress'),'subaction')+'<div class="go">'+button('keep',T('取消','Cancel'),'secondary')+
button('restoreNow',T('确认替换','Replace'),'primary')+'</div>');
click('firstBackup',backup);click('keep',closePop);
click('restoreNow',()=>{
const ok=ledger.replace(data);
closePop();updateAlert();
if(ledger.status==='conflict'){notice(T('存档冲突，未导入。','Conflict. Nothing imported.'));return}
forgetScenes();resumeLedger();notice(ok?T('场景进度已恢复','Progress restored'):T('仅在本次打开时生效','Restored for this session only'));
});
}catch{notice(T('备份无效，原进度未更改。','Invalid backup. Your progress was not changed.'),3400)}
}
function tiles(entries,showFull,prefix){
const box=$('#tiles');
box.innerHTML=entries.map(({w,t,r},j)=>{
const total=placed(r),current=w===world&&trip===t;
const sub=total===6?T('已收藏','Collected'):beads(r)>0?T('续拼 ','Resume · ')+total+' / 6':T('开始拼','Start');
return button(prefix+j,cv('art'+j,405,label(w.name))+'<div class="labelBlock"><b>'+worldTitle(w,t)+'</b><small>'+
(current?T('当前 · ','Here · '):'')+sub+'</small></div>'+icon(total===6?'star':'next',20),'tile'+(current?' selected':''));
}).join('');
entries.forEach(({w,t,r},j)=>{
picture($('#art'+j),w,t,r,showFull||!placed(r));
click(prefix+j,()=>selectWorld(w,t));
});
}
function remix(w) {
let t=1;
while(ledger.finished(w.id,t))t++;
selectWorld(w,t);
}
function map(){
shell('map');
const earned=list.filter(w=>ledger.finished(w.id));
main.innerHTML='<div class="sectionTitle"><div><h1>'+T('换场景','Scenes')+'</h1><p>'+
T('六幅风景，随时切换，进度分开保存。','Six scenes, each with its own progress.')+'</p></div><b>'+earned.length+' / '+list.length+'</b></div>'+
'<div class="tiles" id="tiles"></div>';
tiles(list.map(w=>({w,t:0,r:stored(w.id)})),true,'world');
$('#tiles').insertAdjacentHTML('beforeend',button('variations','<div class="loopIcon">'+cv('skyTile',405,T('云海天宫','Cloud palace'))+icon('loop',48)+'</div><div class="labelBlock"><b>'+T('无限变奏','Endless remixes')+'</b><small>'+
(earned.length?T('新配色与镜像','Colors & reflections'):T('完成一幅后开启','Finish one scene'))+'</small></div>'+icon('next'),'tile remixTile'));
remixCover($('#skyTile'));
$('#variations').disabled=!earned.length;
click('variations',()=>{
pop(T('无限变奏','Endless remixes'),'<p>'+T('用原有图案尝试新配色和镜像构图。已开拼的版本会优先续玩。','Revisit a pattern with new colors and mirrored layouts. Unfinished remixes resume first.')+'</p>'+
list.map((w,j)=>button('mix'+j,label(w.name)+icon('right',18),'rowButton')).join(''));
list.forEach((w,j)=>click('mix'+j,()=>remix(w)));
});
}
function album(){
shell('album');
const entries=sceneEntries();
const total=entries.filter(x=>placed(x.r)===6).length,nn=entries.reduce((v,x)=>v+beads(x.r),0);
const maxPage=Math.max(0,Math.ceil(entries.length/6)-1);
albumPage=Math.max(0,Math.min(maxPage,albumPage));
main.innerHTML='<div class="sectionTitle"><div><h1>'+T('场景作品集','Scene album')+'</h1><p>'+T('已收藏 ','Collected · ')+total+T(' 幅',' scenes')+'　·　'+number(nn)+'</p></div>'+
round('backup','save',T('导出场景进度','Back up scenes'))+'</div>'+
(entries.length?'<div class="tiles" id="tiles"></div>':'<div class="empty">'+icon('book',44)+'<p>'+T('落下第一颗豆，就会在这里留下进度。','Place your first bead to start your collection.')+'</p>'+
button('begin',T('去拼一件','Make a motif')+icon('right'),'primary')+'</div>')+
(maxPage?'<div class="pages">'+round('earlier','prev',T('上一页','Previous page'))+(albumPage+1)+' / '+(maxPage+1)+round('later','next',T('下一页','Next page'))+'</div>':'')+
'<section class="storage"><b>'+T('场景存档','Scene backup')+'</b><p>'+
T('进度只保存在当前浏览器。换设备前导出 JSON，仅包含场景拼豆。','Local to this browser. Export JSON before switching devices. Only scene progress is included.')+
'</p><div class="buttons">'+button('backupJSON',icon('save',17)+T('导出进度','Export'),'secondary')+button('readJSON',icon('upload',17)+T('导入进度','Import'),'secondary')+
'<input type="file" accept=".json,application/json" id="openJSON" hidden></div></section>';
if(entries.length)tiles(entries.slice(6*albumPage,6*albumPage+6),false,'item');
else click('begin',()=>resumeLedger());
if(maxPage){
$('#earlier').disabled=!albumPage;$('#later').disabled=albumPage===maxPage;
click('earlier',()=>{albumPage--;album()});click('later',()=>{albumPage++;album()});
}
click('backup',backup);click('backupJSON',backup);click('readJSON',()=>$('#openJSON').click());
$('#openJSON').onchange=e=>{const f=e.target.files[0];e.target.value='';restore(f)};
}
function postcard(scene) {
const out=freshCanvas(1548);out.height=1848;
const c=out.getContext('2d');c.fillStyle='#fffaf0';c.fillRect(0,0,out.width,out.height);
c.drawImage(scene,45,45);
c.textAlign='left';c.fillStyle=world.tone;c.font='bold 37px sans-serif';
c.fillText(stampNo(world,trip)+'     /     81 × 81',58,1580,980);
c.font='bold 96px sans-serif';c.fillStyle='#193c50';c.fillText(label(world.name),54,1691,975);
c.fillStyle='#4b6472';c.font='bold 38px sans-serif';
c.fillText(T('岛屿拼豆','Island Beads')+'   ·   '+number(beads(record)),58,1780,975);
c.save();c.translate(1352,1674);c.rotate(.079);
c.fillStyle=world.paper;c.fillRect(-113,-124,226,248);
c.setLineDash([8,9]);c.strokeStyle=world.tone;c.lineWidth=4;
c.strokeRect(-118,-129,236,258);
const ink=freshCanvas(360);const emblem=world.parts[{harbor:1,snow:4,sakura:5,forest:4,moon:1,lotus:5}[world.id]];
drawPiece(ink,emblem,inks,trip,0);
c.drawImage(ink,-91,-99,182,182);
c.font='bold 24px sans-serif';c.textAlign='center';c.fillStyle=world.tone;c.fillText('6  /  6',0,111);
c.restore();
c.save();c.translate(1162,1690);c.rotate(-.17);
c.strokeStyle='#c7634e';c.lineWidth=5;c.globalAlpha=.75;
for(let j=0;j<3;j++){
c.beginPath();c.moveTo(-103,j*24);c.bezierCurveTo(-26,j*24-55,60,j*24+40,154,j*24);c.stroke();
}
c.restore();return out;
}

;
const rightArrow=()=>icon('next',18);
function actionCard(id,k,name,note='',cls=''){
return button('mode-'+id,'<span class="gameIcon">'+icon(k,25)+'</span><span class="labelBlock"><b>'+name+'</b>'+(note?'<small>'+note+'</small>':'')+'</span>'+rightArrow(),'mode '+cls);
}
function connectActions(){
for(const b of main.querySelectorAll('[id^="mode-"]'))if(!b.onclick)b.onclick=()=>launch(b.id.slice(5));
}
const pageTitle=t=>'<div class="sectionTitle"><h1>'+t+'</h1></div>';
function create(){
shell('create');
main.innerHTML=pageTitle(T('创作','Create'))+
button('mode-photo','<span><b>'+T('照片拼豆','Photo beads')+'</b><small>'+T('把喜欢的照片变成图纸','Make a pattern from a photo')+'</small><strong>'+icon('camera',18)+T('选照片','Choose photo')+'</strong></span>'+
'<span class="samples">'+cv('pup',300,'')+cv('pupDots',288,'')+'</span>','feature camera')+
'<div class="lineLinks">'+button('example',T('试试示例','Try a sample')+rightArrow())+
button('mode-papers',T('我的图纸','My patterns')+rightArrow())+'</div>'+
'<h2>'+T('从图纸或白板开始','Patterns & blank boards')+'</h2><div class="gameList">'+
actionCard('gallery','home',T('选图拼豆','Pattern gallery'),T('27×27 轻松拼 · 81×81 九分区','27×27 or 81×81 in nine zones'))+
actionCard('creative','pen',T('自由创作','Free drawing'),T('三块白板，随手画，随时存','Draw on three saved boards'))+
actionCard('classic','book',T('经典图册','Classic album'),T('主题岛 · 跟图填豆 · 白板起拼','Themes · Guided or blank'))+
actionCard('originals','piece',T('原图册','Originals'),T('经典关卡和明信片','Classic levels and postcards'))+
'</div><p class="localNote">'+T('照片只在本机转换，保存的是拼豆图纸。','Photos stay on your device. Only the pattern is saved.')+'</p>';
const art=example8(),sample=freshCanvas(105),c=sample.getContext('2d');
$('#pup').getContext('2d').drawImage(art,0,0,300,300);c.drawImage(art,0,0,105,105);
front8(sample8(c.getImageData(0,0,105,105).data,21,8,true,true),null,$('#pupDots'));
click('example',()=>cropDialog8(art));connectActions();
}
function games(){
shell('games');
const d=Voyage10.dailyInfo();
main.innerHTML=pageTitle(T('玩法','Play'))+
button('mode-daily','<span><b>'+T('今日同题','Daily puzzle')+'</b><small>'+T('谜画挑战 · 已解 ','Picture logic · ')+d.n+' / 3</small><strong>'+
(d.n===3?T('回顾今日','Review today'):d.n||d.pending?T('继续挑战','Continue'):T('开始挑战','Play now'))+icon('right',17)+'</strong></span>'+
'<span class="samples gift">'+cv('prizeArt',270,T('今日纪念品','Daily keepsake'))+'</span>','feature daily')+
'<div class="lineLinks">'+button('mode-code',T('输入题码','Enter code')+rightArrow())+
button('mode-week',T('近七日','Past week')+rightArrow())+'</div>'+
'<h2>'+T('无限挑战与搭建','Endless puzzles & building')+'</h2><div class="gameList">'+
actionCard('challenge','locate',T('谜画挑战','Picture logic'),T('用行列线索找出隐藏图案','Reveal pictures with clues'))+
actionCard('route','sail',T('无限航线','Endless voyage'),T('造岛、遇见伙伴、收藏合影','Build islands and meet friends'))+
actionCard('blocks','games',T('经典拼块','Tile puzzles'),T('移动拼块，接好纹路','Connect the patterns'))+
actionCard('lab','cube',T('3D 立体工坊','3D Studio'),T('六档难度 · 自由搭建','Six levels of difficulty · Free build'))+
actionCard('post','mail',T('海风邮局','Sea mail'),T('收集伙伴来信','Collect letters from friends'))+'</div>';
front8(d.art,null,$('#prizeArt'));connectActions();
}
let category='scenes',shelf='working';
const categories=()=>[['scenes',T('场景','Scenes')],['single',T('单图','Patterns')],['photos',T('照片','Photos')],['bricks','3D']];
function mine(){
shell('mine');
main.innerHTML=pageTitle(T('我的作品','My work'))+
'<div class="categories">'+categories().map(([id,title])=>button('cat-'+id,title)).join('')+'</div>'+
'<div id="portfolio"></div><h2>'+T('收藏与成长','Collections & rewards')+'</h2><div class="gameList slim">'+
actionCard('book','book',T('我的岛册','Voyage album'),T('海岛合影和挑战记录','Island snapshots & challenges'))+
actionCard('isle','sail',T('我的海岛','My island'),T('布置装饰与纪念品','Decorate with keepsakes'))+
actionCard('journal','award',T('系列与成就','Collections & titles'),T('图鉴、等级、称号和豆子材质','Sets, levels and bead finishes'))+
actionCard('profile','person',T('经典档案','Classic profile'),T('头像、每日印章与背包','Avatar, stamps and badges'))+'</div>'+
'<h2>'+T('存档与设置','Saves & settings')+'</h2><div class="gameList slim">'+
actionCard('archive','save',T('场景备份','Scene backup'),T('六幅场景、变奏与布置','Scenes, remixes and layouts'))+
actionCard('backup','save',T('其他拼豆备份','Other bead saves'),T('含航线、照片和挑战，不含场景及 3D','Voyage, photos & puzzles. Excludes scenes and 3D.'))+
actionCard('settings','gear',T('设置','Settings'),T('语言、音效与玩法说明','Language, sound and help'))+
'</div><p class="localNote">'+T('进度留在当前浏览器。3D 工坊独立存档。','Saved in this browser. 3D Studio saves separately.')+'</p>';
categories().forEach(([key])=>click('cat-'+key,()=>{category=key;portfolio()}));
portfolio();connectActions();
}
function sceneEntries(){
const recentRank=k=>{const i=recent.findIndex(x=>x.kind==='scene'&&x.id===k);return i>=0?i:100};
return Object.entries(ledger.data.records).filter(([,r])=>beads(r)).map(([key,r])=>{
const [id,t]=key.split('/');return {w:list.find(w=>w.id===id),t:+t,r,rank:recentRank(key)};
}).sort((a,b)=>a.rank-b.rank||b.t-a.t||list.indexOf(a.w)-list.indexOf(b.w));
}
function otherWorks(){
const base=Voyage10.works();
for(const t of all8()){
const r=rec8(t),a=r[r.method],done=complete8(t);
if(!done&&!a.order.length&&!r.trace.order.length&&!r.bare.order.length)continue;
base.push({id:t.id,kind:'paper',photo:custom8.includes(t),art:t,done,title:t.name,
run:()=>done?display8(t,true):start8(t,a.order.length?r.method:r.bare.order.length?'bare':'trace')});
}
drafts.forEach((d,i)=>{
if(d.order.length)base.push({id:String(i),kind:'free',title:T('自由画板 ','Free board ')+(i+1),
art:{map:d.cells,n:15,pal:freePalette},run:()=>{draftId=i;openDrawing()}});
});
for(let i=0;i<patterns.length;i++){
if(!acquired(i))continue;
for(const kind of ['blank','paint']){
const guide=kind==='paint';
const played=guide?pages[i].strokes.flat().length:sheets[i].order.length;
if(!played)continue;
const done=guide?played===patterns[i].slots.length:sheetStatus(i).done;
base.push({kind,id:String(i),title:patterns[i].name,sub:guide?T('跟图填豆','Guided'):T('白板起拼','Blank board'),
done,draw:c=>artwork(c.getContext('2d'),patterns[i],8,8,c.width-16,0),
run:()=>{journey=false;level=i;switchPlay(kind);if(done)postcard(i)}});
}
}
return base;
}
function portfolio(){
for(const [k] of categories())$('#cat-'+k).setAttribute('aria-pressed',String(category===k));
const box=$('#portfolio'),sc=category==='scenes',lab=category==='bricks',pic=category==='photos';
if(lab){
const build=recent.find(x=>x.kind==='build'&&validBuild(x.id));
box.innerHTML='<div class="gameList">'+actionCard('lab','cube',T('继续搭建','Keep building'),T('航线进度与自由草稿','Stages and free drafts'))+
actionCard('rack','award',T('3D 作品架','3D collection'),T('回看已完成的模型','Revisit finished models'))+'</div>';
connectActions();if(build)$('#mode-lab').onclick=()=>workshop(false,build.id);return;
}
const list=sc?sceneEntries().map(({w,t,r})=>({title:worldTitle(w,t),done:placed(r)===6,run:()=>selectWorld(w,t),
sub:placed(r)+' / 6 · '+number(beads(r)),draw:c=>picture(c,w,t,r,!placed(r))})):
otherWorks().filter(x=>!!x.photo===pic);
const complete=list.filter(x=>x.done),ongoing=list.filter(x=>!x.done);
if(!(shelf==='working'?ongoing:complete).length&&list.length)shelf=ongoing.length?'working':'done';
const show=shelf==='working'?ongoing:complete;
const more=sc?'collection':pic?'papers':'drafts';
const labelMore=sc?T('场景作品集','Scene album'):pic?T('我的图纸','My patterns'):T('航线草稿','Voyage drafts');
box.innerHTML='<div class="between">'+button('working',T('在拼 ','In progress ')+ongoing.length)+button('done',T('已完成 ','Finished ')+complete.length)+
button('mode-'+more,labelMore+rightArrow(),'textlink')+'</div>'+
(list.length?'<div class="rail">'+show.map((x,i)=>button('work'+i,cv('workArt'+i,270,'')+'<b></b><small></small>','work')).join('')+'</div>':
button('newWork',icon('plus',21)+(sc?T('去拼第一件场景物件','Make your first motif'):pic?T('制作照片图纸','Make a photo pattern'):T('去选一张图纸','Pick a pattern')),'newWork'))+
(!sc&&!pic?button('mode-wall',T('经典作品墙','Classic collection')+rightArrow(),'textlink'):'');
for(const [id,a] of [['working',ongoing],['done',complete]]){
const b=$('#'+id);b.disabled=!a.length;b.setAttribute('aria-pressed',String(id===shelf));
b.onclick=()=>{shelf=id;portfolio()};
}
if(!list.length)click('newWork',()=>sc?resumeLedger():launch(pic?'photo':'gallery'));
show.forEach((x,i)=>{
const b=$('#work'+i),c=$('#workArt'+i);
b.querySelector('b').textContent=window.IBText(x.title);
b.querySelector('small').textContent=x.sub||x.art.n+' × '+x.art.n;
if(x.draw)x.draw(c);else front8(x.art,null,c,-1,-1,x.kind==='free');
b.onclick=x.run;
});
connectActions();
}
function carryOver(primary){
const latest=recent[0],m=recentScene();
let fn,title,art;
if(latest?.kind==='build'){
const target=validBuild(latest.id);
if(target){title=target;fn=()=>workshop(false,latest.id)}
}else if(latest&&latest.kind!=='scene'){
art=otherWorks().find(x=>x.kind===latest.kind&&x.id===latest.id&&!x.done);
if(art){title=window.IBText(art.title);fn=art.run}
}
if(fn&&primary){
const go=$('#go'),start=go.onclick;
const thumb=$('#upNext');
thumb.setAttribute('aria-label',title);
if(art?.kind==='free')thumb.outerHTML=icon('pen',25);
else if(art?.draw)art.draw(thumb);
else if(art)front8(art.art,null,thumb);
else thumb.outerHTML=icon('cube',27);
$('.upcoming span').textContent=T('上次在做 · ','Last project · ')+title;
go.textContent=art?T('继续拼','Resume project'):T('继续搭建','Continue building');
go.onclick=fn;
title=label(world.name);fn=start;
}else primary=false;
if(!fn&&m&&m.id!==world.id+'/'+trip&&placed(ledger.data.records[m.id])<6){
const [id,t]=m.id.split('/'),w=list.find(x=>x.id===id);
title=worldTitle(w,+t);fn=()=>{bindRecord(id,+t);openPart(preferred())};
}
if(!fn)return;
const b=document.createElement('button');b.type='button';b.id='resumeLast';b.className='textlink';
b.textContent=(primary?T('拼这幅场景 · ','Make this scene · '):T('接着上次 · ','Resume · '))+title+' ›';b.onclick=fn;
$('#carry').append(b);main.classList.add('hasCarry');
}

function validBuild(id){
try{
const save=JSON.parse(storage.getItem('ib.bricks.v4.1'));
if(id==='free'&&save.free?.length)return T('3D 自由搭建','Free build');
if(/^(?:[0-9]|1[01])$/.test(id)&&save.runs?.[id]?.arr?.length)return T('3D 立体工坊','3D Studio');
}catch{}
}

;
const original=byId8('harbor');
const originalNav=original.querySelector('.vNav');
originalNav.hidden=true;
const site=new URL(sceneOriginalURL);
let origin='games',lastRemote='',prevScreen='',onReturn=null;

function showAt(key){
hub.hidden=false;original.inert=true;document.body.classList.add('withScenes');
hub.removeAttribute('data-remote');
if(!world)bindRecord(ledger.data.active,ledger.data.trip);
(sections().find(x=>x[0]===key)||sections()[0])[3]();
}
function returnTo(key=origin){
Voyage10.exitStudio();lastRemote=prevScreen='';onReturn=null;showAt(key);
}
function activeBoard(){
if(!hub.hidden&&page!=='remote'){
origin=page==='album'?'mine':page==='map'?'home':page;
onReturn=null;
}
closePop();hub.hidden=true;original.inert=false;document.body.classList.remove('withScenes');

}
function showRemote(key){
if(!hub.hidden&&page!=='remote'){
origin=page==='album'?'mine':page==='map'?'home':page;
prevScreen='';lastRemote='';
}
if(lastRemote!==key){prevScreen=lastRemote;lastRemote=key}
activeBoard();
const focus=['blocks','challenge'].includes(key);
page='remote';drawMode=null;
original.classList.toggle('immersive',focus);
if(!focus){
hub.hidden=false;hub.setAttribute('data-remote','');
app.dataset.view='remote';app.lang=T('zh-CN','en');
$('nav').hidden=false;navBar(key==='book'?'mine':key==='gallery'?'create':'games');
}
const text={blocks:T('经典拼块','Tile puzzles'),challenge:byId8('dailyHead41')?T('今日同题','Daily puzzle'):T('谜画挑战','Picture logic'),book:T('我的岛册','Voyage album'),route:T('无限航线','Endless voyage'),post:T('海风邮局','Sea mail')};
byId8('studioBack').hidden=key==='gallery';
byId8('studioBack').innerHTML=icon('prev',17)+(text[key]||T('返回','Back'));
const b=byId8('shelfBack');
if(b&&prevScreen!=='route'&&prevScreen!=='post'&&prevScreen!=='book')b.onclick=()=>returnTo();
}
function openDrawing(){
activeBoard();Voyage10.hide();switchPlay('creative');
}
function workshop(rack,build=''){
const door=originalNav.querySelector('.labDoor31');
const from=page==='mine'?'mine':page==='home'?'home':'games';
door.dataset.rack=rack?'yes':'no';door.dataset.build=build;
const u=new URL(door.href);
if(!door.onclick){
u.searchParams.set('from',from);u.searchParams.set('v','compass1');
if(build)u.searchParams.set('build',build);else u.searchParams.delete('build');
if(rack)u.searchParams.set('rack','1');else u.searchParams.delete('rack');
door.href=u.href;
try{history.replaceState({...history.state,studioTab:from},'')}catch{}
}
door.click();
}
function launch(k){
const modal={
photo:newPhoto8,papers:()=>hub8(1),classic:()=>hub8(0),wall:()=>hub8(2),
originals:openGallery,
creative:openDrawing,settings,collection:()=>{albumPage=0;album()},archive:()=>{albumPage=0;album()},
lab:()=>workshop(false),rack:()=>workshop(true),profile:profile9,
journal:()=>Voyage10.journal('sets'),drafts:()=>Voyage10.journal('drafts'),
isle:()=>Voyage10.islet20.open(),backup:()=>Voyage10.backup20.open(),
daily:()=>Voyage10.daily.open(),code:()=>Voyage10.daily.enter(),week:()=>Voyage10.daily.week()
};
if(modal[k])return modal[k]();
if(['route','post','book','challenge','blocks','gallery'].includes(k))Voyage10.home(k,false);
}
studioBridge={
remote:showRemote,activeBoard,
afterBuild(){
loadRecent();
if(page==='home')resumeLedger();
if(page==='mine')mine();
},
bead(t){
const kind=!t.voyage?'paper':t.mosaic?'region':t.extra20?'extra':t.post?'post':'route';
remember({kind,id:t.mosaic||t.extra20?t.key:t.id});
},
classic(){
if(!hub.hidden){activeBoard();Voyage10.hide()}
},
desk:(index,kind)=>remember({kind,id:String(index)}),
free:i=>remember({kind:'free',id:String(i)}),
home:()=>returnTo('home'),
started(){
const remote=page==='remote'&&!original.hidden;
if(remote)onReturn=lastRemote;
activeBoard();
}
};
const back=document.createElement('button');
back.id='studioBack';back.type='button';back.onclick=()=>returnTo();
original.querySelector('.vTop').prepend(back);
const classicExit=byId8('world8');
classicExit.innerHTML=icon('prev',18)+'<span>返回</span>';
classicExit.onclick=()=>{if(gesture)endStroke();returnTo()};
const exitBoard=byId8('return8'),defaultExit=exitBoard.onclick;
exitBoard.onclick=()=>{
if(!active8)return defaultExit();
if(onReturn&&['route','gallery','post','book'].includes(onReturn)){
const to=onReturn;onReturn=null;
Voyage10.home(to);return;
}
returnTo();
};
document.addEventListener('DOMContentLoaded',()=>{
byId8('ibLang')?.addEventListener('click',()=>{if(page==='remote')showRemote(lastRemote)});
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!hub.hidden)drawMode?.flush?.()});
window.addEventListener('pagehide',()=>{if(!hub.hidden)drawMode?.flush?.()});
ui.addEventListener('keydown',event=>{
event.stopPropagation();
if(event.key==='Escape'&&!mod.open){
if($('#back')&&page!=='remote')$('#back').click();
else if(page==='remote')returnTo();
else if(page==='album')mine();else if(page!=='home')resumeLedger();
}
});
const explicit=site.searchParams.get('tab');
const goDefault=!site.hash&&!['photo','tide','me','blocks','challenge','gallery','puzzle'].some(k=>site.searchParams.has(k));
const tab=explicit||history.state?.studioTab;
if(tab){
try{const state={...history.state};delete state.studioTab;const u=new URL(location.href);u.searchParams.delete('tab');history.replaceState(state,'',u.href)}catch{}
}
if(!dialog.open&&!original.hidden&&(site.searchParams.get('scenes')==='1'||goDefault&&!history.state?.view41)){
if(tab==='mine')category='bricks';
showAt(tab||'home');
}else if(!original.hidden){
const key=byId8('dailyHead41')?'challenge':Voyage10.state.screen;
origin=site.searchParams.has('photo')||key==='gallery'?'create':key==='book'?'mine':'games';
showRemote(key);
}else{
origin=target?.photo||target?.mosaic||!target?.voyage?'create':'games';
if(active8)exitBoard.textContent=window.IBText('返回');
}

})();}

})();

})();