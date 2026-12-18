function nearRing(x,y,p){
 const q=worlds[p.i],ang=q.tilt*rad;
 const u=x*cos(ang)-y*sin(ang),v=(x*sin(ang)+y*cos(ang))/sin(q.pitch*rad);
 return hypot(u,v)<(p.i===6?2.37:2.21)*p.r+3;
}
function targetAt(x,y){
 if(requested>=0||current>=0){
  if(!fullView())return -1;
  const p=display[current],dx=x-p.x,dy=y-p.y;
  if(tab==='size'&&pair&&pair.m>.6){
   const b=pair.q;
   if(hypot(x-b.x,y-b.y)<max(b.r+5,16))return b.i;
   return hypot(dx,dy)<max(p.r+5,16)?p.i:-1;
  }
  return hypot(dx,dy)<p.r+5||((p.i===6||p.i===7)&&nearRing(dx,dy,p))?p.i:-1
 }
 let selected=-1,best=Infinity;
 for(const p of display){
  const dx=x-p.x,dy=y-p.y,dist=hypot(dx,dy);
  const r=max(p.r+5,17);
  if(dist<r||((p.i===6||p.i===7)&&nearRing(dx,dy,p))){
   const score=(dist<p.r?(-2.-p.z/2000.):dist/r);
   if(score<best){selected=p.i;best=score}
  }
 }
 if(best<0)return selected;
 for(let i=0;i<tags.length;i++){
  const tag=tags[i];
  if(!tag.visible)continue;
  if(abs(tag.px-x)<tag.w*.5+5&&abs(tag.py-y)<tag.h*.5+4)return i;
 }
 return selected;
}
function labelSky(a){
 const occupied=[],s=clamp(min(.0092*W,.0169*H),portrait?11:12,22);
 const limit=(desktop&&idle?H-54:H-max(85,H*.12));
 if(a>.4||clean){
  if(!$('labels').hidden)$('labels').hidden=true;
  for(const t of tags)t.visible=false;
  return
 }
 if($('labels').hidden)$('labels').hidden=false;
 $('labels').style.opacity=String(1.-ease(a/.4));
 // Place the most constrained names first, with hysteresis to stop labels
 // flickering between positions as projected trajectories cross.
 for(const id of [3,9,5,6,0,1,2,4,7,8]){
  const p=display[id],q=tags[id],hot=hover===id;
  if((!state.labels&&!hot)||p.y<0||p.x<0||p.x>W||p.y>H){
   q.el.hidden=true;q.visible=false;continue;
  }
  const w=(worlds[id].cn.length*1.13+.12)*s,h=1.45*s;
  let pref=id===9?-1:1;
  const m=p.r+6+h/2,dy=id===6?m*1.27:id===7?m*1.72:m;
  const dx=p.r+9+w/2;
  const positions=[[0,pref*dy],[0,-pref*dy],[dx,0],[-dx,0],[dx,pref*m*.61],[-dx,pref*m*.61],[dx,-pref*m*.61],[-dx,-pref*m*.61],[0,pref*(dy+22)]];
  let score=1e9,px=0,py=0,best=0;
  for(let dir=0;dir<positions.length;dir++){
   const x=p.x+positions[dir][0],y=p.y+positions[dir][1];
   if(x<w/2+5||x>W-w/2-5||y<h/2+5||y>H-h/2-4)continue;
   let penalty=dir*2.6+(q.dir===dir?-2.05:0);
   if(y>limit)penalty+=120;
   if(!idle&&(y<88&&(x<W*.22||x>W*.70)))penalty+=130;
   if(abs(x-W*.5)<146&&abs(y-(H-H*.137))<18&&now<showHintUntil)penalty+=43;
   for(const [ax,ay,aw,ah] of occupied)if(abs(ax-x)<(w+aw)/2+4&&abs(ay-y)<(h+ah)/2+4)penalty+=250;
   for(const b of display){
    const u=abs(x-b.x),v=abs(y-b.y);
    if(hypot(max(0,u-w/2),max(0,v-h/2))<b.r+3)penalty+=310;
    if((b.i===6||b.i===7)&&nearRing(x-b.x,y-b.y,b))penalty+=116;
   }
   if(penalty<score){score=penalty;px=x;py=y;best=dir}
   if(penalty<=0)break
  }
  q.dir=best;q.px=px;q.py=py;q.w=w;q.h=h;
  q.visible=score<200||hot;
  if(!q.visible){q.el.hidden=true;continue}
  occupied.push([px,py,w,h]);
  if(q.el.hidden)q.el.hidden=false;
  q.el.classList.toggle('hot',hot);
  q.el.style.transform='translate3d('+Math.round(px)+'px,'+Math.round(py)+'px,0) translate(-50%,-50%)';
 }
}
function toggleVisible(){
 const off=clean||idle;
 if(document.body.classList.contains('off')!==off){
  document.body.classList.toggle('off',off);
  $('shell').inert=off;
 }
}
function updateOverlay(a){
 const quietIdle=desktop&&requested<0&&current<0&&menu.hidden&&help.hidden&&now-lastInput>4.85;
 idle=quietIdle;toggleVisible();
 if(mouse&&requested<0&&current<0&&!drag&&!clean){
  hover=targetAt(mouse.x,mouse.y);canvas.style.cursor=hover>=0?'pointer':'grab';
 }
 labelSky(a);drawRules();trackStorm(a);
 eclipseCaption(a);
 const focus=a>.55&&current>=0&&tab!=='eclipse'&&shadowMix<.32;
 if(detail.inert===focus)detail.inert=!focus;
 if(detail.getAttribute('aria-hidden')!==String(!focus))detail.setAttribute('aria-hidden',String(!focus));
 if(focus){
  let visibility=ease((a-.55)/.45);
  detail.style.opacity=String(visibility);
  detail.style.translate=((1-visibility)*25).toFixed(1)+'px 0';
  if(current===9&&tab==='feature')phaseCaption();
 }
 let hint=now<showHintUntil&&!cinematic&&!clean&&tab!=='size'&&tab!=='eclipse'&&((requested<0&&current<0)||(requested===current&&a>.98));
 if(hint&&current<0){
  for(let p of display)if(abs(p.x-W*.5)<p.r+174&&p.y>H*.783)hint=false;
 }
 $('hint').style.opacity=hint?'1':'0';
 const annotation=$('annotation');
 const axis=current===7&&tab==='feature'&&a>.95&&!clean;
 annotation.hidden=!axis;
 if(axis){
  const b=display[7],len=b.r*3.48;
  annotation.style.width=len+'px';
  annotation.style.transform='translate3d('+(b.x-len*.5)+'px,'+(b.y-9)+'px,0) rotate(-7.77deg)';
  annotation.querySelector('span').textContent='自转轴';
 }
 const marker=$('marker'),highlight=hover>=0&&current<0&&!clean;
 marker.hidden=!highlight;
 if(highlight){
  const p=display[hover],r=max(16,p.r)+7;
  marker.style.width=marker.style.height=2*r+'px';marker.style.transform='translate3d('+(p.x-r)+'px,'+(p.y-r)+'px,0)';
 }
 if(cinematic)$('track').style.transform='scaleX('+(travelTime/(current===9?24:15))+')';
}
function awaken(x,y){
 if(clean)return;
 if(!desktop||y<H*.125||y>H*.78||current>=0||!idle||!menu.hidden||!help.hidden){
  lastInput=now;idle=false;toggleVisible();
 }
}
function releaseHover(){
 mouse=null;hover=-1;canvas.style.cursor=fullView()?'grab':'default';
 if(overButton){overButton.classList.remove('over');overButton=null}
 dirty=true
}
function onMove(x,y,target){
 awaken(x,y);dirty=true;
 const b=target?.closest?.('button');
 if(overButton!==b){
  if(overButton)overButton.classList.remove('over');
  overButton=b;if(b)b.classList.add('over')
 }
 if(drag&&!desktop){
  const dx=x-drag.x,dy=y-drag.y;
  if(hypot(dx,dy)>4)drag.moved=true;
  if(!drag.moved)return;
  canvas.style.cursor='grabbing';hover=-1;mouse=null;stopTour();
  if(requested<0){
   camera.inclination=clamp(drag.baseY+dy/max(245,H*.45),.48,1.71);
   camera.rotation=drag.baseX+dx/max(120,W*.176);
  }else if(fullView()){
   if(tab==='eclipse')return;
   const w=worlds[current],r=max(52,display[current].r);
   if(tab==='size'&&drag.target!==current)return;
   if(tab==='feature'&&(current===5||current===9))setTab('info');
   const tick=performance.now();
   w.offset=drag.baseX-dx/(turn*r);
   w.elevation=clamp(drag.baseY+dy/r,-1.23,1.23);
   const inertia=-(x-drag.previous)/max(12,tick-drag.time)*1000/(turn*r);
   w.velocity=clamp(mix(w.velocity||0,inertia,.45),-.43,.43);
   drag.previous=x;drag.time=tick;
  }
  return;
 }
 if(current<0&&requested<0&&!clean){
  mouse=target===canvas?{x,y}:null;
  hover=b&&b.dataset.planet!==undefined?+b.dataset.planet:(mouse?targetAt(x,y):-1);
  canvas.style.cursor=hover>=0?'pointer':'grab';
 }else canvas.style.cursor=fullView()?'grab':'default';
}
function skyClick(x,y,known){
 if(clean){toggleClean(false);return}
 if(!menu.hidden||!help.hidden){closePopups();return}
 const id=known??targetAt(x,y);
 if(eclipseActive()&&fullView()){if(id===0)setPaused(!paused);else choose(-1);return}
 if(requested<0&&current<0&&id>=0)choose(id);
 else if(current>=0||requested>=0){
  if(id<0)choose(-1);
  else if(fullView()&&tab==='size'&&id!==current){reference[id]=current;choose(id);setTab('size')}
  else if(fullView()){stopTour();setTab(tab==='feature'?'info':'feature')}
 }
}
function attachInput(){
 if(desktop)return;
 document.addEventListener('pointermove',e=>onMove(e.clientX,e.clientY,e.target));
 document.addEventListener('pointerleave',releaseHover);
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  if(!menu.hidden||!help.hidden){closePopups();return}
  const x=e.clientX,y=e.clientY,w=worlds[current];
  canvas.setPointerCapture(e.pointerId);
  drag={x,y,id:e.pointerId,previous:x,time:performance.now(),target:targetAt(x,y),moved:false,baseX:w?w.offset:camera.rotation,baseY:w?w.elevation:camera.inclination};
  if(w)w.velocity=0;
 });
 canvas.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const prev=drag;drag=null;
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  if(current>=0&&performance.now()-prev.time>75)worlds[current].velocity=0;
  if(!prev.moved)skyClick(e.clientX,e.clientY,prev.target);
  onMove(e.clientX,e.clientY,canvas);
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null});
 canvas.addEventListener('pointercancel',()=>{drag=null});
 canvas.addEventListener('wheel',e=>{
  if(current>=0||!menu.hidden||!help.hidden)return;
  e.preventDefault();camera.wantZoom=clamp(camera.wantZoom*exp(-clamp(e.deltaY,-150,150)*.00155),.66,2.28);dirty=true
 },{passive:false});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Escape'){back();return}
  if(!help.hidden){
   if(e.code==='Tab'){e.preventDefault();$('dismissHelp').focus()}return;
  }
  if(e.target.tagName==='BUTTON'&&(e.code==='Enter'||(e.code==='Space'&&e.target.matches(':focus-visible'))))return;
  let hit=true;
  switch(e.code){
   case 'Space':setPaused(!paused);break;case 'ArrowLeft':advanceBy(-1);break;case 'ArrowRight':advanceBy(1);break;
   case 'KeyE':eclipseToggle();break;case 'KeyF':toggleFull();break;case 'KeyT':toggleTour();break;case 'KeyH':toggleClean();break;
   case 'KeyL':state.labels=!state.labels;refresh();save();break;case 'KeyO':state.trails=!state.trails;refresh();save();break;
   case 'Home':choose(-1);break;
   default:if(/^Digit[0-9]$/.test(e.code))choose(+e.code.slice(-1));else hit=false;
  }
  if(hit)e.preventDefault();
 });
}
