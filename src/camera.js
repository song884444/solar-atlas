const camera={cx:0,cy:0,roll:0,rotation:0,inclination:1,zoom:1,wantZoom:1};
let layout=[],display=[],current=-1,requested=-1,flight=0,hover=-1,tab='info',cleanMix=0;
let cinematic=false,travelTime=0;
const fullView=()=>current>=0&&flight>.99;
function landmark(id){
 const w=worlds[id],c=cleanMix,avail=desktop?H*.957:H;
 const flat=portrait;
 let x=flat?W*.5:W*.327,y=flat?avail*.263:avail*.471;
 const expand=id===5?w.act*.12:0;
 let r=flat?min(W*.358,avail*.171):min(W*.228,avail*.323);
 const hero=min(W*.405,avail*.397);
 if(id===6){
  r=flat?min(W*.207,avail*.127):min(W*.134,avail*.247);
 }else if(id===7)r=flat?min(W*.246,avail*.104):min(W*.19,avail*.196);
 if(id===0)r*=.89;
 if(w.reveal>.0001&&(id===6||id===7)){
  r=mix(r,flat?min(W*.348,avail*.168):min(W*.221,avail*.313),ease(w.reveal));
 }
 r=mix(r,hero*(id===6?.528:id===7?.548:id===0?.927:1.),c);
 if(id===0&&shadowMix>0){
  const b=ease(shadowMix);
  x=mix(x,W*.5,b);y=mix(y,avail*(flat?.386:.397),b);
  r=mix(r,min(W*.30,avail*.214),b);
  if(c>0)r=mix(r,min(W*.325,avail*.259),b*c);
 }
 return {x:mix(x,W*.5,c),y:mix(y,avail*.50,c),r:r*(1+expand)};
}
function draw(){
 layout=makeScene();display=[];
 const s=layout[current]||layout[0],a=ease(flight),fade=1.-ease(a*1.82);
 const target=current>=0?landmark(current):layout[0];
 const pan=ease(a*1.15),anchorX=mix(s.x,target.x,pan),anchorY=mix(s.y,target.y,pan);
 const zoom=1.+7.*a*a;
 for(const pt of layout){
  const exact=pt.i===current;
  const r=exact?mix(pt.r,target.r,a**1.34):pt.r*zoom;
  display.push({...pt,x:anchorX+(pt.x-s.x)*zoom,y:anchorY+(pt.y-s.y)*zoom,r,alpha:exact?1:fade,expanded:exact?a:0});
 }
 arrangePair(a);eclipseLayout(a);
 paintBackdrop(display[0],zoom,a,a*(1.-cleanMix)*(1.-ease(shadowMix)));
 const sorted=display.slice().sort((a,b)=>a.z-b.z);
 for(const p of sorted)drawWorld(p,display[0]);
 eclipsePaint();gl.disable(gl.BLEND);frames++;updateOverlay(a);
}
function travel(dt){
 if(current<0&&requested>=0){current=requested;flight=0;preparePanel(current)}
 if(current===requested&&current>=0)flight=min(1,flight+dt/1.22);
 else if(current>=0){
  flight=max(0,flight-dt/.87);
  if(flight<=0){current=-1;restorePanel()}
 }
 cleanMix=clamp(cleanMix+dt*(clean?1:-1)*1.65);
 if(abs(camera.zoom-camera.wantZoom)>.00001)camera.zoom=damp(camera.zoom,camera.wantZoom,7.5,dt);
}
function step(dt){
 now+=dt;travel(dt);stepCompare(dt);
 const spinDelta=paused?0:dt*state.rate;
 eclipseAdvance(dt,spinDelta);
 elapsed+=spinDelta;clock+=spinDelta*(state.kepler?.43:1);
 for(const w of worlds){
  if(w.id){
   const seconds=state.kepler?183*w.period/worlds[3].period:w.pace;
   w.angle=(w.angle-turn*spinDelta/seconds+turn)%turn;
  }
  const close=w.id===current&&requested===current;
  const lit=close&&tab==='feature';
  w.act=clamp(w.act+(lit?dt/1.55:-dt/.93));
  w.reveal=clamp(w.reveal+(close&&tab==='core'?dt/.88:-dt/.50));
  if(!lit&&w.act===0)w.specialTime=0;
  else if(lit&&w.id===9)phaseAdvance(w,dt,spinDelta);
  else if(lit)w.specialTime=(w.specialTime||0)+spinDelta;
  if(w.id===8)w.extraWeather=(w.extraWeather||0)+w.act*spinDelta*2.65;
  const speed=w.id===9&&current!==9?0:w.id===5||w.id===9?1.-w.act:1.;
  w.spinT-=spinDelta/w.spin*speed;
  if(!drag&&close){
   w.offset+=w.velocity*dt||0;w.velocity=(w.velocity||0)*exp(-dt*3.25);
   if(lit||tab==='core'){w.elevation=damp(w.elevation,0,4.2,dt)}
  }
 }
 advanceTour(dt);
}
