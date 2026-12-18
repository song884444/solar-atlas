const open=require('./browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const [b,p]=await open(1600,900);
 const errors=[];
 try{
 p.on('pageerror',err=>errors.push(err.message));
 await p.addStyleTag({content:'*{transition:none!important}'});
 const a=await p.evaluate(()=>{
  const t=testAtlas,$=s=>document.querySelector(s),step=dt=>{t.renderStep(dt);return t.data()};
  function ok(s,txt){if(!s)throw Error(txt+' '+JSON.stringify([t.data().current,t.data().tab,t.data().flight]))}
  let d=step(0),checks=0;
  for(const k of d.display)ok(t.targetAt(k.x,k.y)===k.i,'hit point '+k.i);
  const check=(id,tab)=>{
   let d=t.data(),e=$('#detail');
   ok(d.current===id&&d.requested===id&&d.tab===tab&&d.flight===1&&d.err===0,'wrong state '+id+tab);
   ok(!e.inert&&$('#title').textContent===t.worlds[id].cn&&$('#text').textContent.length>24,'text/heading');
   ok(!$('#layers').hidden===(tab==='core')&&!$('#compare').hidden===(tab==='size'),'layer/size');
   ok(!$('#gauge').hidden===(tab==='feature'&&id===9),'moon gauge');
   ok($('#facts').children.length===4&&$('#layers').children.length===5,'facts');
   ok(d.display.every(k=>Number.isFinite(k.x+k.y+k.r+k.z+k.alpha)),'non-finite');
   checks++;
  };
  let pairs=0;
  for(let i=0;i<10;i++){
   $('[data-planet="'+i+'"]').click();step(2.33);check(i,'info');
   for(const m of ['feature','core','size']){
    $('[data-tab="'+m+'"]').click();d=step(2.1);check(i,m);
    if(m==='feature'){
     ok(t.worlds[i].act===1&&t.worlds[i].specialTime>0,'feature active');
     if(i===9){
      for(let j=0;j<8;j++){
       $('[data-phase="'+j+'"]').click();step(.6);
       const j1=t.phaser(t.worlds[9]);
       ok(Math.abs(Math.sin(Math.PI*(j1-j/8)))<.00001,'phase '+j);
       step(1.25);ok(t.phaser(t.worlds[9])===j1,'phase stable');
      }
      $('[data-phase="-1"]').click();step(.5);ok(t.data().phaseLock===-1,'moon resume');
     }
    }
    if(m==='core')ok(t.worlds[i].reveal===1,'core open');
    if(m==='size'){
     const seen=new Set();
     for(let j=0;j<9;j++){
      const ref=t.reference[i],u=d.display[i],v=d.display[ref];seen.add(ref);
      ok(ref!==i&&Math.abs(v.r/u.r-t.km[ref]/t.km[i])<1e-8&&v.alpha===1&&u.alpha===1,'pair '+i+ref);
      ok(t.targetAt(u.x,u.y)===i&&t.targetAt(v.x,v.y)===ref,'pair hit');
      ok(!$('#rules').hidden&&$('#pickCompare b').textContent===t.worlds[ref].cn,'ref title');
      ok(u.x+u.r<v.x-v.r&&v.x+v.r<innerWidth*.615&&u.x-u.r>0,'circle overlap');
      pairs++;$('#refNext').click();d=step(.8);
     }
     ok(seen.size===9,'not all references');
    }
   }
  }
  t.choose(-1);step(1.1);
  $('#pause').click();d=step(.4);const saved=d.elapsed,positions=d.layout.map(x=>x.x);
  d=step(8);ok(saved===d.elapsed&&d.paused&&positions.every((x,i)=>x===d.layout[i].x),'paused');
  t.choose(3);step(1.5);t.setTab('size');step(1.3);check(3,'size');
  t.nativeAction('reference');d=step(1);ok(d.paused&&d.elapsed===saved,'paused transition');
  t.nativeAction('eclipse');d=step(2.45);ok(!d.paused&&d.tab==='eclipse','eclipse from paused');
  for(let j=0;j<5;j++){t.nativeAction('contact|'+j);d=step(1);ok(d.paused&&d.solarTime===[-13.5,-2.5,0,2.5,13.5][j]&&d.err===0,'contact '+j)}
  t.choose(-1);d=step(1);ok(d.paused,'restore pause');
  $('#pause').click();$('#eclipse').click();d=step(2);const initial=d.solarTime;d=step(34);ok(Math.abs(d.solarTime-initial)<.00001,'loop');
  t.nativeAction('contact|2');step(.9);t.nativeAction('eclipse');d=step(1.2);ok(!d.paused&&d.current===-1,'return to motion');
  $('#tour').click();const tours=new Set(),effects=new Set();
  for(let n=0;n<210;n++){
    d=step(1);ok(d.cinematic&&!d.err,'cinema');if(d.flight===1){tours.add(d.current);if(d.tab==='feature')effects.add(d.current)}
    if(tours.size===10&&effects.size===10&&d.current===0)break;
  }
  ok(tours.size===10&&effects.size===10,'tour incomplete');
  t.choose(-1);d=step(1.1);ok(!d.cinematic,'tour cancel');
  t.reset();step(.1);t.state.kepler=true;let angle=t.worlds[3].angle;
  d=step(183);ok(Math.abs(t.worlds[3].angle-angle)<.0000001,'sidereal earth');
  t.reset();step(.1);
  return {checks,pairs,tours:tours.size,effects:effects.size,lunar:8,contacts:5};
 });
 console.log('Interactions:',a);
 for(const [x,y]of [[.1,.16],[.5,.8]])await p.mouse.move(1600*x,900*y);
 await p.mouse.move(470,148);await p.mouse.down();await p.mouse.move(605,190,{steps:10});await p.mouse.up();
 let q=await p.evaluate(()=>testAtlas.camera);
 assert(Math.abs(q.rotation)>.1&&q.inclination!==1);
 await p.click('#home');await p.evaluate(()=>testAtlas.renderStep(.2));
 await p.keyboard.press('Digit3');await p.evaluate(()=>testAtlas.renderStep(1.25));
 assert.equal((await p.evaluate(()=>testAtlas.data())).current,3);
 await p.mouse.move(525,470);await p.mouse.down();await p.mouse.move(785,490,{steps:12});await p.mouse.up();
 assert(Math.abs(await p.evaluate(()=>testAtlas.worlds[3].offset))>.05);
 await p.keyboard.press('KeyH');await p.evaluate(()=>testAtlas.renderStep(1));
 assert(await p.evaluate(()=>testAtlas.data().clean));
 await p.mouse.click(1350,400);await p.evaluate(()=>testAtlas.renderStep(1));
 assert(!await p.evaluate(()=>testAtlas.data().clean));
 await p.keyboard.press('Escape');await p.evaluate(()=>testAtlas.renderStep(1));
 assert.equal(await p.evaluate(()=>testAtlas.data().current),-1);
 await p.keyboard.press('KeyE');await p.evaluate(()=>testAtlas.renderStep(1.5));await p.click('[data-contact="2"]');await p.evaluate(()=>testAtlas.renderStep(1));
 assert.equal(await p.evaluate(()=>testAtlas.data().solarTime),0);
 await p.keyboard.press('Escape');await p.evaluate(()=>testAtlas.renderStep(1.1));
 await p.click('#prefs');await p.click('[data-quality="1"]');await p.click('[data-k="trails"]');await p.click('#dismiss');
 assert.equal(await p.evaluate(()=>testAtlas.state.quality),1);
 await p.click('#speed');assert.equal(await p.evaluate(()=>testAtlas.state.rate),2);
 assert.equal(errors.length,0);
 console.log('Input: PASS. Errors:',errors);
 }finally{await b.close()}
 const [b2,live]=await open(1280,720,false);
 try{
 const outside=[];
 live.on('request',r=>{if(r.url().startsWith('http'))outside.push(r.url())});
 await live.click('#prefs');await live.click('[data-k="labels"]');await live.click('[data-k="kepler"]');await live.click('[data-quality="2"]');await live.click('#dismiss');await live.click('#speed');
 await live.reload();await live.waitForFunction(()=>window.ready);
 const settings=await live.evaluate(()=>JSON.parse(localStorage.getItem('solar-atlas-preview-v1')));
 assert.deepEqual(settings,{trails:true,labels:false,rate:2,quality:2,kepler:true});
 await live.click('#prefs');await live.click('#reset');await live.click('[data-planet="5"]');
 await live.waitForFunction(()=>document.getElementById('detail').style.opacity==='1');
 await live.click('[data-tab="size"]');await live.waitForFunction(()=>document.getElementById('rules').style.opacity==='1');
 await live.click('#refNext');await live.click('#home');await live.waitForFunction(()=>document.getElementById('detail').inert);
 console.log('Live settings persistence and local-only rendering:',settings,outside.length);assert.equal(outside.length,0);
 }finally{await b2.close()}
})().catch(e=>{console.error(e);process.exitCode=1})