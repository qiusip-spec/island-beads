(()=>{
'use strict';
const pressCSS=":host{all:initial;font-family:system-ui,-apple-system,sans-serif;color:#154c49}\n*{box-sizing:border-box}\ndialog{background:#fffcf3;color:#154c49;border:2px solid white;border-radius:28px;box-shadow:0 22px 90px #08252355;padding:20px;width:min(94vw,440px);max-width:none;max-height:96dvh;overscroll-behavior:contain;font:600 14px/1.4 system-ui,sans-serif}\ndialog::backdrop{background:#0f343580;backdrop-filter:blur(7px)}\nheader,nav,footer,.row{display:flex;align-items:center;gap:7px}\nheader{margin-bottom:12px}\nheader div{flex:1;min-width:0}\nh2{font-size:21px;margin:0;letter-spacing:.02em}\nsmall{display:block;color:#58736c;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\nbutton{font:inherit;color:inherit;background:#fff;border:1px solid #c8dbd4;border-radius:14px;min-height:43px;padding:5px 7px;flex:1;cursor:pointer;touch-action:manipulation;box-shadow:0 2px 0 #154c4912}\nbutton:active{transform:translateY(1px)}\nbutton:focus-visible{outline:3px solid #eab75b}\n#pressClose{flex:0 0 40px;min-height:40px;font-size:22px;border-radius:50%;background:#f3f1e7;border:0}\nnav{margin-bottom:12px}\nnav span{flex:1;text-align:center;font-size:12px;color:#617b73;background:#f0f0e7;padding:6px 0;border-radius:9px}\nnav .here,button[aria-pressed=true]{color:#06594f;background:#d2f2e5;border-color:#429e8e}\nnav .here{box-shadow:inset 0 -2px #269b85}\ncanvas{display:block;width:100%;height:auto;touch-action:none;border-radius:20px;cursor:grab;user-select:none;-webkit-touch-callout:none}\ncanvas:active{cursor:grabbing}\np{margin:12px 0;text-align:center;color:#456660;font-size:13px}\nb{font-size:14px;color:#0e655e}\nprogress{width:100%;height:9px;border:0;border-radius:10px;background:#e4ece4;accent-color:#f3ac43;overflow:hidden}\nprogress::-webkit-progress-bar{background:#e4ece4}\nprogress::-webkit-progress-value{background:linear-gradient(90deg,#ffc66b,#ef9552);border-radius:10px}\n.main{background:#076960;color:white;border-color:#076960;font-size:16px;min-height:47px}\nfooter,.row+.row{margin-top:10px}\n#pressSave{background:#f7e9ce;border-color:#ecd6b1;color:#774c27}\n[hidden]{display:none!important}\n@media(max-height:720px) and (orientation:portrait){\ndialog{padding:12px;font-size:13px}header,nav{margin-bottom:6px}canvas{max-width:calc(94dvh - 278px);margin:auto}p{margin:7px 0}footer,.row+.row{margin-top:6px}button,.main{min-height:38px;font-size:13px}h2{font-size:18px}}\n@media(min-width:760px),(orientation:landscape) and (max-height:560px){\ndialog[open]{display:grid;grid-template-columns:min(49vw,76dvh,500px) minmax(0,1fr);gap:0 24px;width:min(95vw,880px,calc(76dvh + 400px));align-items:center;grid-template-rows:1fr auto 1.6fr}\ncanvas{grid-column:1;grid-row:1/4}header,nav,section{grid-column:2}header{align-self:end}section{align-self:start}h2{font-size:26px}}\n@media(orientation:landscape) and (max-height:410px){\ndialog[open]{padding:10px;column-gap:12px;font-size:12px}h2{font-size:18px}header,nav{margin-bottom:4px}button,.main{min-height:35px;font-size:12px}footer,.row+.row,p{margin:6px 0}}\n#pressDone:disabled{opacity:.48;cursor:default}\n";
// One local-height model for all views: a rounded, hollow pellet spreads into
// adjoining pellets as it melts. The colour and occupancy of every cell stay fixed.
function createFusedSurface(n,cells){
  const tiles=[],palette=new Map(),masks=new Uint8Array(n*n),indices=[];
  for(let i=0;i<n*n;i++){
    const css=cells[i];
    if(!css)continue;
    if(!palette.has(css))palette.set(css,0);
    tiles[i]=css;indices.push(i);
    masks[i]=(i%n&&cells[i-1]?1:0)|(i%n<n-1&&cells[i+1]?2:0)|
      (cells[i-n]?4:0)|(cells[i+n]?8:0);
  }
  let side=0,buffer,previous,colours,steps;
  const clamp=x=>x<0?0:x>1?1:x;
  // Cache neutral lighting, independent of the number of colours in a photograph.
  // Each texel stores pigment strength, reflected light and coverage respectively.
  const cache=new Map();
  // On a 560 px board an 81-cell row alternates 6 and 7 px tiles. Never
  // drop the central sample to resize a tile. Average premultiplied coverage
  // over the actual pixel footprint, including tiny subpixel holes.
  function sample(src,z,w,h){
    const out=new Uint8ClampedArray(3*w*h);
    for(let y=0,d=0;y<h;y++)for(let x=0;x<w;x++,d+=3){
      const a=z*x,b=z*y;
      let alpha=0,ink=0,light=0;
      for(let sy=Math.floor(b/h);sy*h<b+z;sy++){
        const dy=Math.min((sy+1)*h,b+z)-Math.max(sy*h,b);
        for(let sx=Math.floor(a/w);sx*w<a+z;sx++){
          const u=3*(sy*z+sx);
          const area=(Math.min((sx+1)*w,a+z)-Math.max(sx*w,a))*dy*src[u+2];
          alpha+=area;ink+=src[u]*area;light+=src[u+1]*area;
        }
      }
      if(alpha){out[d]=ink/alpha;out[d+1]=light/alpha;out[d+2]=alpha/(z*z)}
    }
    return out;
  }
  function memo(key,data){
    if(cache.size>=Math.max(64,Math.floor(5e6/(3*side*side))))cache.delete(cache.keys().next().value);
    cache.set(key,data);
    return data;
  }
  function lighting(mask,step,w,h){
    const key=(step*16+mask)*4+(w<side?1:0)+(h<side?2:0);
    if(cache.has(key))return cache.get(key);
    if(w<side||h<side)return memo(key,sample(lighting(mask,step,side,side),side,w,h));
    const a=step/steps,soft=1-a,join=Math.min(1,a*2.72);
    const z=side*(side<12?3:side<20?2:1),data=new Uint8ClampedArray(3*z*z);
    const depth=(.085-.05*a)*(mask&8?1-join:1);
    const bore=.182*Math.pow(soft,.57);
    for(let j=0,u=0;j<z;j++){
      const y=(j+.5)/z-.5+depth*.5,Y=Math.abs(y),ey=mask&(y<0?4:8);
      for(let i=0;i<z;i++,u+=3){
        const x=(i+.5)/z-.5,X=Math.abs(x),ex=mask&(x<0?1:2);
        const rx=.5-.028*(ex?1-join:soft),ry=.5-depth*.5-.028*(ey?1-join:soft);
        const round=Math.min(rx,ry)*(ex||ey?soft*soft:1-.18*a);
        const dx=X-rx+round,dy=Y-ry+round;
        const kx=Math.max(0,dx),ky=Math.max(0,dy);
        const d=round-Math.sqrt(kx*kx+ky*ky)-Math.min(Math.max(dx,dy),0);
        const under=dy-Math.min(depth,y);
        const extent=y<=0?d:round-Math.sqrt(kx*kx+Math.max(0,under)**2)-Math.min(Math.max(dx,under),0);
        const outer=clamp(.5+extent*z);
        if(!outer)continue;
        const rad=Math.sqrt(x*x+y*y),hm=rad-bore;
        let alpha=outer;
        // A narrow cylindrical wall is visible through a real, transparent bore.
        if(bore>0)alpha*=clamp(.5+(rad-bore*.67)*z);
        if(!alpha)continue;
        const lit=(-x*.52-y*.85)/Math.max(.01,rad);
        const edge=ex?(ey?1:clamp(.5+(dx-dy)*7)):(ey?clamp(.5+(dy-dx)*7):0);
        const relief=.95-edge*.92*(1-soft*soft);
        const lip=clamp(1-Math.abs(d-.042)/.056);
        const bevel=clamp(1-d/.13);
        const gloss=.06+.94*soft;
        let light=gloss*(.04+.41*clamp(-x*.58-y*.95));
        let shade=gloss*.34*clamp(x*.5+y);
        light+=relief*(.49*lip*Math.max(0,lit)**4+.12*bevel*clamp(lit));
        shade+=relief*(.29*bevel*clamp(-lit)+.27*clamp(1-d/.022));
        const gleam=clamp(1-((x+.27)**2/.005+(y+.225)**2/.003));
        light+=.38*gleam*gloss;
        if(d*z<.5&&depth&&y>0){
          const wall=clamp(.5-d*z);
          shade+=(.38+.12*clamp(-x)+.18*clamp(-d/.07)-shade)*wall;
          light+=(.025-light)*wall;
        }
        if(bore>0&&hm<.035){
          const wall=clamp(.5-hm*z);
          const rim=clamp(1-Math.abs(hm-.014)/.02);
          light=light*(1-wall)+.30*rim*clamp(-lit);
          shade=shade*(1-wall)+wall*(.70+.2*lit)+.16*rim*clamp(lit);
        }
        light=clamp(light);
        data[u]=255*(1-clamp(shade))*(1-light);
        data[u+1]=255*light;
        data[u+2]=255*alpha;
      }
    }
    return memo(key,z===side?data:sample(data,z,side,side));
  }
  function draw(canvas,heat,level=1){
    const size=canvas.width,c=canvas.getContext('2d');
    if(!colours){
      c.save();
      for(const css of palette.keys()){
        c.fillStyle=css;
        let hex=c.fillStyle;
        if(!/^#[0-9a-f]{6}$/i.test(hex)){
          c.clearRect(0,0,1,1);c.fillRect(0,0,1,1);
          palette.set(css,c.getImageData(0,0,1,1).data);
        }else{
          const k=parseInt(hex.slice(1),16);
          palette.set(css,[k>>16,(k>>8)&255,k&255,255]);
        }
      }
      c.restore();
      colours=tiles.map(css=>palette.get(css));
    }
    if(!buffer||buffer.width!==size){
      side=Math.ceil(size/n);steps=side>60?48:32;
      cache.clear();
      buffer=c.createImageData(size,size);
      previous=new Int16Array(n*n).fill(-1);
    }
    const pix=buffer.data,limit=[.39,.8,1][level]??.8;
    for(let k=0;k<indices.length;k++){
      const i=indices[k],a=clamp((typeof heat==='number'?heat:heat?.[i])||0);
      const step=Math.round(limit*a*steps);
      if(previous[i]===step)continue;
      previous[i]=step;
      const col=i%n,row=(i-col)/n;
      const l=Math.round(size*col/n),t=Math.round(size*row/n);
      const w=Math.round(size*(col+1)/n)-l,h=Math.round(size*(row+1)/n)-t;
      if(!w||!h)continue;
      const pattern=lighting(step?masks[i]:0,step,w,h),rgb=colours[i];
      for(let y=0;y<h;y++){
        let p=((t+y)*size+l)*4;
        for(let x=0;x<w;x++,p+=4){
          const u=3*(y*w+x);
          const f=pattern[u]/255,g=pattern[u+1]/255,s=1-f-g;
          pix[p]=rgb[0]*f+255*g+21*s;
          pix[p+1]=rgb[1]*f+254*g+20*s;
          pix[p+2]=rgb[2]*f+248*g+44*s;
          pix[p+3]=pattern[u+2]*rgb[3]/255;
        }
      }
    }
    c.putImageData(buffer,0,0);
  }
  return {draw};
}

const tile=s=>Object.assign(document.createElement('canvas'),{width:s,height:s});
function openPress(o){
 if(document.getElementById('pressRoot'))return false;
 const {n,cells}=o,idx=[];
 cells.forEach((v,i)=>{if(v)idx.push(i)});
 if(!idx.length)return false;
 const T=(a,b)=>document.documentElement.lang.startsWith('zh')?a:b;
 const host=document.createElement('div');host.id='pressRoot';
 const root=host.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
 const btn=(id,txt,c='')=>'<button type="button" id="press'+id+'" class="'+c+'">'+txt+'</button>';
 root.innerHTML=`<style>${pressCSS}</style><dialog id="pressModal" aria-labelledby="title" data-step="heat">
 <header><div><h2 id="title">${T('熨烫工坊','Ironing studio')}</h2><small id="name"></small></div>${btn('Close','×')}</header>
 <nav>${[T('熨烫','Iron'),T('揭纸','Peel'),T('成品','Finish')].map((x,i)=>'<span>'+(i+1)+' · '+x+'</span>').join('')}</nav>
 <canvas width="720" height="720" id="pressBoard"></canvas>
 <section><div id="heat"><div class="row"><progress id="meter" max="100" value="0"></progress><b id="pressPercent">0%</b></div>
 <p id="tip"></p><footer>${btn('Auto',T('一键熨烫','Auto iron'),'main')}</footer></div>
 <div id="peel"><p>${T('轻轻往上滑，揭开熨烫纸','Swipe up to lift the paper')}</p><footer>${btn('Peel',T('揭开熨烫纸','Peel the paper'),'main')}</footer></div>
 <div id="result"><p id="view"></p>
 <div class="row">${[T('轻熨','Light'),T('标准','Classic'),T('全熔','Flat')].map((x,i)=>'<button id="finish'+i+'">'+x+'</button>').join('')}</div>
 <div class="row">${btn('Compare',T('看原豆','Original'))}${btn('Flip',T('翻面','Flip'))}${btn('Retry',T('重熨','Retry'))}</div>
 <footer>${btn('Save',T('保存图片','Save PNG'))}${btn('Done','','main')}</footer></div>
 </section></dialog>`;
 const modal=$('pressModal'),board=$('pressBoard'),ctx=board.getContext('2d'),surface=createFusedSurface(n,cells);
 $('name').textContent=o.name+'  ·  '+n+' × '+n;
 $('pressClose').ariaLabel=T('关闭','Close');
 $('pressDone').textContent=o.doneLabel||T('完成','Done');
 if(o.quickLabel){
  const quick=document.createElement('button');
  quick.id='pressQuick';quick.textContent=o.quickLabel;
  quick.onclick=()=>{level=1;close(true)};
  $('pressAuto').before(quick);
  $('pressClose').ariaLabel=o.quickLabel;
 }
 document.body.append(host);
 const heat=new Float32Array(n*n),face=tile(n*Math.round(810/n)),work=tile(n*Math.round(540/n)),bg=tile(720);
 let stage,level=o.level??1,raw=false,back=false,yaw=0,pitch=0,fold=0,progress=0,task='',frame=0,start=0,pointer=null,last,origin,iron,closed=false;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function box(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 const base=bg.getContext('2d'),g=base.createLinearGradient(0,0,580,720);
 g.addColorStop(0,'#d6eee6');g.addColorStop(1,'#a2cecb');base.fillStyle=g;base.fillRect(0,0,720,720);
 for(let i=0;i<720;i+=24)for(let j=0;j<720;j+=24)circle(base,i,j,1.5,'#ffffff60');
 function plate(){
  ctx.save();ctx.shadowColor='#17484e47';ctx.shadowBlur=18;ctx.shadowOffsetY=10;
  box(ctx,23,23,674,674,32,'#fdfcf2');ctx.restore();
  box(ctx,29,29,662,662,27,'#e2e8dc');
  const u=624/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=48+u*(i+.5),y=48+u*(j+.5),r=u*.115;
   circle(ctx,x,y+r*.43,r,'#95a9a7');circle(ctx,x,y,r,'#fff');
  }
 }
 const mat=tile(720);ctx.drawImage(bg,0,0);plate();mat.getContext('2d').drawImage(board,0,0);
 function drawIron(x,y){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.54);
  ctx.lineWidth=9;ctx.strokeStyle='#557675';ctx.beginPath();ctx.moveTo(0,82);ctx.bezierCurveTo(-12,180,180,110,108,800);ctx.stroke();
  function sole(w,h,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-h);ctx.bezierCurveTo(w*.86,-h*.65,w,h*.4,w,h*.81);
   ctx.bezierCurveTo(w,h*1.07,-w,h*1.07,-w,h*.81);ctx.bezierCurveTo(-w,h*.4,-w*.86,-h*.65,0,-h);ctx.fill()
  }
  ctx.shadowColor='#24424688';ctx.shadowBlur=18;ctx.shadowOffsetY=10;
  sole(72,108,'#506569');ctx.shadowColor='transparent';ctx.translate(0,-6);sole(70,104,'#fff9e6');sole(64,96,'#12877e');sole(59,92,'#39bfaa');
  for(let i=-1;i<=1;i++)circle(ctx,i*13,-46+Math.abs(i)*6,4,'#106458');
  box(ctx,-28,-31,56,110,24,'#087369');box(ctx,-24,-37,48,108,22,'#fff1cf');box(ctx,-20,-36,40,98,18,'#fffdf3');
  circle(ctx,0,-12,11,'#dd8e39');circle(ctx,0,-14,9,'#ffc35d');
  for(let j=0;j<3;j++)box(ctx,-10,25+j*8,20,3,2,'#d8d7ca');
  ctx.restore()
 }
 function paper(){
  const s=1370-1370*fold;
  ctx.save();ctx.beginPath();ctx.moveTo(16,16);ctx.lineTo(s-16,16);ctx.lineTo(16,s-16);ctx.closePath();ctx.clip();
  box(ctx,16,16,688,688,22,'rgba(255,252,234,'+(stage==='heat'?.25:.48)+')');
  for(let i=26;i<700;i+=6)box(ctx,24,i,672,1,0,'#ffffff20');
  ctx.restore();
  if(stage==='peel'&&s>32){
   ctx.save();ctx.beginPath();ctx.rect(16,16,688,688);ctx.clip();
   ctx.translate(s/2,s/2);ctx.rotate(-Math.PI/4);
   const f=ctx.createLinearGradient(0,-60,0,7);f.addColorStop(0,'#fff8de00');f.addColorStop(.65,'#fff9e6');f.addColorStop(.93,'#fff');f.addColorStop(1,'#bfaf87');
   ctx.fillStyle=f;ctx.fillRect(-520,-60,1040,67);ctx.restore();
   if(fold===0){box(ctx,602,602,92,92,46,'#ffca66');ctx.fillStyle='#704723';ctx.font='bold 54px system-ui';ctx.fillText('↖',624,665)}
  }
 }
 function paint(){
  ctx.drawImage(stage==='result'?bg:mat,0,0);
  if(stage==='result'){
   ctx.save();ctx.translate(360,360);
   const a=yaw+(back?Math.PI:0),k=Math.sin(a),s=Math.sin(pitch);
   ctx.transform(Math.cos(a),s*k,0,Math.cos(pitch),0,0);
   ctx.shadowColor='#18393455';ctx.shadowOffsetY=18;ctx.shadowBlur=26;ctx.drawImage(face,-307,-307,614,614);ctx.shadowColor='transparent';
   if(Math.abs(k)+Math.abs(s)>.01)for(let d=1;d<=15;d++)ctx.drawImage(face,-307+k*d,-307-s*d,614,614);
   ctx.restore();return
  }
  if(stage==='heat')surface.draw(work,heat,level);
  ctx.drawImage(stage==='heat'?work:face,48,48,624,624);paper();
  if(stage==='heat'){
   if(progress>=75)for(const i of idx)if(heat[i]<.99)circle(ctx,48+(i%n+.5)*624/n,48+(Math.floor(i/n)+.5)*624/n,Math.min(7,160/n),'#ff9534');
   drawIron(...(iron||[589,557]));
  }
 }
 function show(next){
  stage=modal.dataset.step=next;
  ['heat','peel','result'].forEach((s,i)=>{$(s).hidden=s!==next;root.querySelectorAll('nav span')[i].classList.toggle('here',next===s)});
  board.ariaLabel=$(next).querySelector('p').textContent;
 }
 function reset(){
  heat.fill(0);raw=back=false;fold=yaw=pitch=progress=0;iron=null;task='';pointer=null;
  $('tip').textContent=T('用手指来回滑动，熨平每一颗豆子','Rub the iron across all the beads');
  $('pressAuto').disabled=false;$('pressPeel').disabled=false;show('heat');update()
 }
 function update(){
  let sum=0;for(const i of idx)sum+=heat[i];
  progress=sum>=idx.length*.992?100:Math.floor(100*sum/idx.length);
  $('meter').value=progress;$('pressPercent').textContent=progress+'%';
  if(progress===100){task='';pointer=null;surface.draw(face,1,level);show('peel')}
  else if(progress>=75&&!task)$('tip').textContent=T('再熨一下橙色小点的位置','Glide over the orange dots');
  paint()
 }
 function stroke(a,b,amount){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
  for(const i of idx){
   const x=48+(i%n+.5)*624/n-a[0],y=48+(Math.floor(i/n)+.5)*624/n-a[1],t=Math.max(0,Math.min(1,(x*dx+y*dy)/(len||1)));
   const rr=(x-t*dx)**2+(y-t*dy)**2;
   if(rr<18225)heat[i]=Math.min(1,heat[i]+amount*Math.min(1,2-rr/9113))
  }
  iron=b
 }
 function result(){
  task='';pointer=null;surface.draw(face,raw?0:1,level);
  for(let j=0;j<3;j++)$('finish'+j).setAttribute('aria-pressed',String(!raw&&j===level));
  $('pressCompare').setAttribute('aria-pressed',String(raw));$('pressFlip').setAttribute('aria-pressed',String(back));
  $('pressDone').disabled=raw;$('pressCompare').textContent=raw?T('看成品','Fused'):T('看原豆','Original');
  $('view').textContent=(raw?(back?T('原豆背面','Original back'):T('原豆','Original')):back?T('背面','Back'):T('正面','Front'))+T(' · 拖动旋转，轻点翻面',' · Drag to rotate, tap to flip');
  show('result');paint()
 }
 let tick=0,from=0;
 function animate(now){
  frame=0;if(closed)return;
  const dt=Math.min(70,now-tick);tick=now;
  if(task==='iron'){
   const t=calm?1:Math.min(1,(now-start)/1650),r=Math.min(3,Math.floor(t*4)),v=t*4-r;
   const pt=[84+552*(r%2?1-v:v),120+160*r];
   stroke(iron||pt,pt,.42);for(const i of idx)heat[i]=Math.max(heat[i],Math.min(1,Math.max(0,t*4-Math.floor(i/n)*3/(n-1))));
   update()
  }else if(task==='lift'){
   fold=calm?1:Math.min(1,from+(now-start)/650);
   if(fold===1)result();else paint()
  }else if(pointer!==null&&stage==='heat'){stroke(last,last,dt/300);update()}
  if(task||(pointer!==null&&stage==='heat'))schedule()
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(animate)}
 function run(name){if(task)return;pointer=null;task=name;from=fold;tick=start=performance.now();iron=null;schedule()}
 const coord=e=>{const r=board.getBoundingClientRect();return [(e.clientX-r.left)*720/r.width,(e.clientY-r.top)*720/r.height]};
 board.onpointerdown=e=>{
  if(task||pointer!==null||e.button!==0)return;
  pointer=e.pointerId;board.setPointerCapture(pointer);origin=last=coord(e);
  if(stage==='heat'){tick=performance.now();stroke(last,last,.2);schedule()}
 };
 board.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  const pt=coord(e),dx=pt[0]-last[0],dy=pt[1]-last[1];
  if(stage==='heat')stroke(last,pt,Math.min(1,Math.hypot(dx,dy)/115));
  else if(stage==='peel'){fold=Math.min(1,Math.hypot(pt[0]-origin[0],pt[1]-origin[1])/600);paint()}
  else{yaw=Math.max(-1.21,Math.min(1.21,yaw+dx/218));pitch=Math.max(-1,Math.min(1,pitch-dy/250));paint()}
  last=pt
 };
 function end(e){
  if(pointer!==e.pointerId)return;pointer=null;
  if(stage==='heat'){iron=null;update()}
  else if(stage==='result'&&e.type==='pointerup'&&Math.hypot(last[0]-origin[0],last[1]-origin[1])<8){$('pressFlip').click()}
  else if(stage==='peel'){if(fold>.12&&e.type==='pointerup')run('lift');else{fold=0;paint()}}
 }
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=end;
 $('pressAuto').onclick=()=>{$('pressAuto').disabled=true;run('iron')};
 $('pressPeel').onclick=()=>{$('pressPeel').disabled=true;run('lift')};
 for(let j=0;j<3;j++)$('finish'+j).onclick=()=>{level=j;raw=false;result()};
 $('pressCompare').onclick=()=>{raw=!raw;result()};
 $('pressFlip').onclick=()=>{back=!back;yaw=pitch=0;result()};
 $('pressRetry').onclick=reset;
 function output(orig,mirror){
  const img=tile(1458);surface.draw(img,orig?0:1,level);
  if(!mirror)return img;
  const out=tile(1458),c=out.getContext('2d');c.translate(1458,0);c.scale(-1,1);c.drawImage(img,0,0);return out
 }
 $('pressSave').onclick=()=>{
  const a=document.createElement('a');a.download='Island-Beads-'+(raw?'original':level)+(back?'-back':'')+'.png';
  a.href=output(raw,back).toDataURL('image/png');root.append(a);a.click();a.remove()
 };
 function close(ok){
  if(closed)return;closed=true;cancelAnimationFrame(frame);modal.close();host.remove();
  if(ok)o.onDone?.(level,o.levelOnly?null:output(false,false));else o.onClose?.()
 }
 modal.oncancel=e=>{e.preventDefault();close(false)};
 modal.onkeydown=e=>e.stopPropagation();
 $('pressClose').onclick=()=>close(false);$('pressDone').onclick=()=>close(true);
 reset();modal.showModal()
}
window.openPress=openPress;openPress.surface=createFusedSurface;

})();