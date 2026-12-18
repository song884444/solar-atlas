let last=0,deadline=0,sleeping=false,pendingFrame=0;
function scheduleFrame(){if(!manual&&!covered&&!sleeping&&!pendingFrame)pendingFrame=requestAnimationFrame(tick)}
function syncHost(){
 if(!desktop)return;
 host.postMessage(['state',paused?1:0,cinematic?1:0,clean?1:0,state.labels?1:0,state.trails?1:0,requested,state.rate,current===requested?tab:wantTab].join('|'));
}
function nativeAction(data){
 if(typeof data!=='string')return;
 dirty=true;
 const [cmd,arg,y]=data.split('|');
 switch(cmd){
  case 'over':case 'tap':{
   if(!window.ready)return;
   const px=Number(arg)*W,py=Number(y)*H;
   if(px<0||py<0||px>W||py>H||!Number.isFinite(px+py))return;
   awaken(px,py);
   const el=document.elementFromPoint(px,py);
   if(cmd==='over'){onMove(px,py,el);return}
   lastInput=now;const button=el?.closest?.('button');
   if(clean)toggleClean(false);
   else if(button)button.click();
   else if(el===canvas||el===help)skyClick(px,py);
   else if(!menu.hidden&&!menu.contains(el))closePopups();
   break;
  }
  case 'leave':releaseHover();break;
  case 'goto':choose(Number(arg));break;
  case 'tab':stopTour();if(clean)toggleClean(false);closePopups();setTab(arg);break;
  case 'eclipse':eclipseToggle();break;
  case 'contact':jumpContact(+arg);break;
  case 'reference':if(clean)toggleClean(false);changeReference(1);break;
  case 'help':if(clean)toggleClean(false);lastInput=now;idle=false;toggleVisible();if(help.hidden)$('about').click();else closePopups();break;
  case 'pause':setPaused(!paused);break;
  case 'speed':changeSpeed();break;
  case 'clean':toggleClean();break;
  case 'labels':case 'trails':state[cmd]=!state[cmd];refresh();save();syncHost();break;
  case 'reset':reset();break;case 'tour':toggleTour();break;
  case 'hidden':covered=true;last=0;break;
  case 'visible':covered=false;last=deadline=0;scheduleFrame();break;
  case 'status':host.postMessage(['check',frames,current,requested,flight.toFixed(2),tab,paused?1:0,gl.getError(),idle?1:0].join('|'));break;
 }
}
function tick(stamp){
 pendingFrame=0;
 if(sleeping||covered){last=deadline=0;return}
 if(stamp+.45>=deadline){
  const dt=last?clamp((stamp-last)*.001,0,.10):1/60;last=stamp;
  const hz=drag&&state.quality!==1?60:state.quality===1?20:desktop?30:40;
  deadline=max(stamp-390/hz,deadline)+1000/hz;
  const prev=flight,clean0=cleanMix,pair0=pairMix,swapping=!!swap;
  const animating=paused&&worlds.some(w=>(w.act>0&&w.act<1)||(w.reveal>0&&w.reveal<1));
  step(dt);
  const motion=pair0!==pairMix||swapping||animating||prev!==flight||cleanMix!==clean0||abs(camera.zoom-camera.wantZoom)>.00002||worlds.some(w=>(w.act>0&&w.act<1)||(w.reveal>0&&w.reveal<1)||abs(w.velocity||0)>.0001);
  if(!paused||motion||dirty){draw();dirty=false}
  else if((desktop&&!idle&&current<0&&requested<0&&now-lastInput>4.85&&menu.hidden&&help.hidden)||($('hint').style.opacity==='1'&&now>=showHintUntil))updateOverlay(ease(flight));
 }
 scheduleFrame()
}
function renderStep(dt=0){
 const n=max(1,Math.ceil(dt*60-.00001));
 for(let i=0;i<n;i++)step(dt/n);
 draw();
}
function fail(e){
 if(window.failed)return;
 window.failed=true;console.error(e.stack||String(e));
 $('loading').style.opacity=1;$('loading').hidden=false;
 $('loading').querySelector('span').textContent='请在支持 WebGL 2 的 Edge 或 Chrome 中启用图形加速';
 if(desktop)host.postMessage('error');
}
async function launch(){
 await initGL();
 setupControls();attachInput();
 addEventListener('resize',()=>{fit();dirty=true;draw()});
 if(!desktop)document.addEventListener('visibilitychange',()=>{sleeping=document.hidden;last=deadline=0;scheduleFrame()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();sleeping=true});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 if(desktop)host.addEventListener('message',e=>nativeAction(e.data));
 draw();
 window.ready=true;
 if(desktop){host.postMessage('ready');syncHost()}
 if(manual){
  $('loading').hidden=true;
  window.testAtlas={worlds,renderStep,choose,setTab,nativeAction,phaser,draw,reset,targetAt,orient,toggleClean,state,camera,reference,km,changeReference,
   data:()=>({W,H,dt:now,solarTime,phaseLock,shadowMix,eclipseState,elapsed,frames,current,requested,flight,tab,paused,clean,cinematic,travelTime,hover,err:gl.getError(),layout,display,labels:tags.map(t=>[t.px,t.py,t.w,t.h,t.visible])})};
 }else{
  $('loading').style.opacity=0;
  setTimeout(()=>$('loading').hidden=true,500);
  scheduleFrame()
 }
}
launch().catch(fail);
