const contacts=[
 ['初亏','月球的边缘刚刚碰到日面，第一道缺口即将出现。'],
 ['食既','最后一线阳光从月缘的山谷间透出，太阳即将被完全遮住。'],
 ['食甚','月球遮住了整个光球，日冕像银白色的羽毛向外延伸。'],
 ['生光','阳光从月球另一侧探出，亮点和日冕连成一枚钻石环。'],
 ['复圆','月球的边缘离开日面，太阳恢复圆形。']
];
const timings=[-13.5,-2.5,0,2.5,13.5];
let restoreMotion=null,occult,solarTime=-15.65,shadowMix=0,solarSeek=null,eclipseState=null,solarKey='';
function eclipseActive(){return requested===0&&wantTab==='eclipse'}
function eclipseToggle(){
 if(eclipseActive()){choose(-1);return}
 const prior=paused;
 choose(0);restoreMotion=prior;solarTime=-15.65;solarSeek=null;solarKey='';
 setTab('eclipse');
 if(paused)setPaused(false);afterEclipse();
}
function afterEclipse(){
 const on=eclipseActive();
 if(!on&&restoreMotion!==null){
  const before=restoreMotion;restoreMotion=null;solarSeek=null;
  if(paused!==before)setPaused(before);
 }
 document.body.classList.toggle('eclipsing',on);
 $('eclipse').setAttribute('aria-pressed',String(on));
 $('eTitle').textContent=on?'结束日食':'日全食';
 $('eclipse').setAttribute('aria-label',on?'结束日全食演示':'日全食演示');
 $('eclipse').title=on?'结束日全食演示（E）':'观看日全食（E）';
}
function jumpContact(i){
 const to=timings[i];if(!eclipseActive()||!Number.isFinite(to))return;
 solarSeek={at:solarTime,to,k:0};setPaused(true);
}
function initEclipse(){
 $('eclipse').onclick=eclipseToggle;
 $('events').innerHTML=contacts.map(([name,description],i)=>'<button data-contact="'+i+'" title="'+description+'"><span></span>'+name+'</button>').join('');
 for(const el of $('events').children)el.onclick=()=>jumpContact(+el.dataset.contact);
 $('resumeEclipse').onclick=()=>setPaused(!paused);
 afterEclipse();
}
function eclipseAdvance(dt,move){
 const on=eclipseActive()&&current===0;
 const old=shadowMix;shadowMix=clamp(shadowMix+(on?1:-1)*dt*1.88);
 if(old!==shadowMix)dirty=true;
 if(!on){solarSeek=null;return}
 if(solarSeek){
  const s=solarSeek;s.k=clamp(s.k+dt*1.56);solarTime=mix(s.at,s.to,ease(s.k));if(s.k===1)solarSeek=null;
  dirty=true;
 }else if(flight>=.985){
  solarTime+=move;if(solarTime>17)solarTime-=34;
 }
}
function eclipseLayout(a){
 eclipseState=null;
 if(shadowMix===0||current!==0||a<=.0001)return;
 const p=display[0],u=ease(shadowMix),b=u*ease((a-.28)/.72);
 const cubic=(2.039375/13.5-.039375/2.5)/176;
 const off=solarTime*(.039375/2.5+cubic*(solarTime*solarTime-6.25));
 const total=1.-ease((abs(off)-.046)/.31);
 p.eclipse=b;p.total=total;
 eclipseState={p,off,b,total};
}
function eclipsePaint(){
 if(!eclipseState||eclipseState.b<.001)return;
 const {p,off,total,b}=eclipseState;
 const s=occult;gl.useProgram(s.p);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures.moon);
 gl.uniform2f(s.screen,W,H);gl.uniform2f(s.center,p.x,p.y);gl.uniform2f(s.extent,p.r*4.55,p.r*4.55);
 gl.uniform1f(s.radius,p.r);gl.uniform1f(s.opacity,b);gl.uniform1f(s.offset,off);gl.uniform1f(s.totality,total);gl.uniform1f(s.clockT,elapsed%5000);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function eclipseCaption(a){
 const e=$('eclipseInfo'),show=eclipseActive()&&current===0&&a>.66&&!clean;
 e.hidden=!show;
 if(!show)return;
 e.style.opacity=String(ease((a-.66)/.34)*ease(shadowMix));
 let i=solarTime<-13.5?0:solarTime<-2.5?(solarTime<-8?0:1):solarTime<2.5?2:solarTime<13.5?(solarTime<8?3:4):4;
 let title=contacts[i][0],description=contacts[i][1];
 if(solarTime<-13.87){title='即将开始';description='从地球看，月球将从太阳前方经过。点选下方五个时刻，可以停下来细看。'}
 else if(solarTime>-13.1&&solarTime<-3.67){title='偏食';description='月球正缓缓移过日面，可见的太阳逐渐变成一弯月牙。'}
 else if(solarTime>3.67&&solarTime<13.1){title='偏食';description='全食已经结束，阳光越来越亮，日冕又隐没在光芒中。'}
 else if(solarTime>13.9){title='复圆';description='太阳重现全貌。接下来将循环演示这次日全食。'}
 else if(abs(solarTime)>1.95&&abs(solarTime)<3.68){i=solarTime<0?1:3;[title,description]=contacts[i]}
 const progress=solarTime<-2.5?clamp((solarTime+13.5)/11)*.25:solarTime>2.5?.75+clamp((solarTime-2.5)/11)*.25:.5+solarTime*.1;
 $('eLine').style.transform='scaleX('+progress+')';
 const key=title+description+paused+i;
 if(solarKey===key)return;
 solarKey=key;$('eStatus').textContent=title;$('eDesc').textContent=description;
 for(const [j,node]of [...$('events').children].entries())node.setAttribute('aria-pressed',String(i===j));
 $('resumeEclipse').innerHTML=icon(paused?'play':'pause');
 $('resumeEclipse').title=paused?'继续演示':'定格观察';$('resumeEclipse').setAttribute('aria-label',$('resumeEclipse').title);
}