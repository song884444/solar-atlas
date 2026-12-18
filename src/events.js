// The eight positions on the synodic cycle can be pinned independently
// of the playback control. A pinned phase remains fixed until released.
const phases=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'];
let phaseLock=-1,phaseLast='',phaseTween=null;
function phaser(w){return (((w.specialTime||0)/18+.15)%1+1)%1}
function phaseIcon(i){
 const x=cos(i*turn/8),side=i<=4?1:0;
 const path=i===0?'':i===4?'<circle cx="12" cy="12" r="9.4" fill="currentColor"/>':
   '<path fill="currentColor" stroke="none" d="M12 2.6 A9.4 9.4 0 0 '+side+' 12 21.4 A'+(9.4*abs(x)).toFixed(3)+' 9.4 0 0 '+(x<0?side:1-side)+' 12 2.6 Z"/>';
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.4" fill="#111c2b" stroke-width=".98"/>'+path+'</svg>';
}
function initPhases(){
 $('phaseRow').innerHTML=phases.map((name,i)=>'<button title="'+name+'" aria-label="'+name+'" data-phase="'+i+'">'+phaseIcon(i)+'</button>').join('')+
  '<button data-phase="-1" title="连续演示" aria-label="连续演示">'+icon('play')+'</button>';
 for(const b of all('[data-phase]'))b.onclick=()=>selectPhase(+b.dataset.phase);
}
function selectPhase(p){
 if(current!==9||tab!=='feature')return;
 stopTour();
 const w=worlds[9],u=phaser(w);
 if(p===-1||phaseLock===p){
  phaseLock=-1;phaseTween=null;if(paused)setPaused(false);
 }else{
  const d=((p/8-u+1.5)%1)-.5;
  phaseTween={from:w.specialTime||0,delta:d*18,t:0};phaseLock=p;
 }
 phaseLast='';dirty=true;
}
function phaseAdvance(w,dt,duration){
 if(phaseLock<0){w.specialTime=(w.specialTime||0)+duration;return}
 if(!phaseTween)return;
 phaseTween.t=clamp(phaseTween.t+dt*2.15);
 w.specialTime=phaseTween.from+ease(phaseTween.t)*phaseTween.delta;
 if(phaseTween.t===1)phaseTween=null;
 dirty=true;
}
function phaseCaption(){
 const u=phaser(worlds[9]),i=Math.round(u*8)%8;
 const label=phases[i]+'  ·  '+Math.round((1.-cos(u*turn))*50)+'%';
 const key=label+'|'+phaseLock;
 if(phaseLast===key)return;
 phaseLast=key;$('gaugeCaption').textContent=label;
 for(const el of $('phaseRow').children){
  const id=+el.dataset.phase;
  el.setAttribute('aria-pressed',String(phaseLock===id));
  el.classList.toggle('at',id===i);
 }
}
function trackStorm(a){
 const tag=$('storm');
 const j=worlds[5];
 const visible=current===5&&tab==='feature'&&a>.98&&j.act>.86&&!clean;
 if(!visible){if(!tag.hidden)tag.hidden=true;return}
 const p=display[5],o=orient(p,display[0]);
 // Invert the shader's map coordinates for this texture's Great Red Spot.
 const v=PI*(.5-314/512),lat=sin(v);
 const shift=(.9+.6*sin((elapsed%5000)*.10))*(.0026*sin(51*lat)+.0025*cos(93*lat+.37));
 const u=turn*(375/1024-o.lon-shift);
 const x=sin(u)*cos(v),y=lat*j.squash,z=cos(u)*cos(v);
 const h=cos(o.pitch)*y-sin(o.pitch)*z;
 const cx=p.x+p.r*(cos(o.tilt)*x-sin(o.tilt)*h),cy=p.y-p.r*(sin(o.tilt)*x+cos(o.tilt)*h);
 tag.hidden=false;tag.style.left=cx+'px';tag.style.top=cy+'px';
 tag.style.width=(p.r*.222)+'px';tag.style.height=(p.r*.133)+'px';
 tag.style.setProperty('--lead',p.r*(portrait?.51:.77)+'px');
 tag.style.opacity=String(ease((j.act-.86)/.14));
}