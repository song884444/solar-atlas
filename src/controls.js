const defaults={trails:true,labels:true,rate:1,quality:0,kepler:false};
const storeKey=desktop?'solar-atlas-desk-v1':'solar-atlas-preview-v1';
const rates=[.25,1,2,4];
const state={...defaults};
if(!manual)try{
 const saved=JSON.parse(localStorage.getItem(storeKey));
 if(saved){for(const k of ['trails','labels','kepler'])if(typeof saved[k]==='boolean')state[k]=saved[k];
 if(rates.includes(saved.rate))state.rate=saved.rate;
 if([0,1,2].includes(saved.quality))state.quality=saved.quality}
}catch{}
function save(){if(!manual)try{localStorage.setItem(storeKey,JSON.stringify(state))}catch{}}
let paused=false,covered=false,clean=false,drag=null,idle=false,lastInput=0,showHintUntil=desktop?4.5:8,dirty=true;
let overButton=null,mouse=null,wantTab='info';
const iconPics=/*icons*/{};
const svgPaths={
 play:'<path d="M7 4 20 12 7 20Z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3.2"/>',
 motion:'<path d="M7.4 4.6v14.8L20 12Z" fill="currentColor" stroke="none"/>',
 quiet:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="3"/>',
 tour:'<path d="M10 3a9.2 9.2 0 1 0 5 0"/><path d="M10 8.5 16 12 10 15.5Z" fill="currentColor" stroke-width="1"/><path d="m15 1.7-1.1 2.2 2 1.4"/>',
 sliders:'<path d="M3 7h6m4 0h8M3 17h9m4 0h5"/><circle cx="11" cy="7" r="2.3"/><circle cx="14" cy="17" r="2.3"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 shrink:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 reset:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
 click:'<path d="m5 3 14 10-6.8.6L9.5 20Z"/><path d="m13.3 14.3 4 6.1"/>'
};
function icon(which){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+svgPaths[which]+'</svg>'}
const all=sel=>[...document.querySelectorAll(sel)];
const tags=[],rail=[],detail=$('detail'),menu=$('menu'),help=$('help');
let noteTimer;
function message(text,ms=1800){
 $('notice').textContent=text;$('notice').classList.add('on');clearTimeout(noteTimer);
 noteTimer=setTimeout(()=>$('notice').classList.remove('on'),ms);
}
function choose(id,automatic=false){
 if(id<-1||id>=worlds.length||!Number.isInteger(id))return;
 if(!automatic){stopTour();clean=false;lastInput=now}
 drag=null;dirty=true;hover=-1;mouse=null;closePopups();
 if(requested===id&&id>=0&&!automatic){
  if(tab!=='info'||wantTab!=='info')setTab('info');else{afterEclipse();syncHost()}
  return;
 }
 requested=id;wantTab='info';afterEclipse();
 if(current===id)setTab('info');
 document.body.classList.toggle('focus',id>=0);
 for(const [i,el]of rail.entries())el.setAttribute('aria-current',String(i===id));
 showHintUntil=now+(desktop?3.8:5.4);
 refresh();syncHost()
}
function advanceBy(n){
 const next=order.indexOf(requested<0?current:requested);
 choose(order[(next<0?(n>0?0:order.length-1):next+n+order.length)%order.length]);
}
function restorePanel(){
 detail.inert=true;detail.setAttribute('aria-hidden','true');
 if(requested<0){tab='info';refresh()}
}
function preparePanel(id){
 if(id<0)return;
 const w=worlds[id];detail.style.setProperty('--tone',w.color);
 $('group').textContent=w.type;$('latin').textContent=w.en;$('title').textContent=w.cn;
 $('eventName').textContent=w.effect;
 let html='';for(let j=0;j<w.facts.length;j+=3){
  const [k,a,b]=w.facts.slice(j,j+3);
  html+='<div><dt>'+k+'</dt><dd>'+a.replace(/^约 /,'<em>约</em>')+'<small>'+b+'</small></dd></div>';
 }
 $('facts').innerHTML=html;
 $('layers').innerHTML=w.layers.map((s,i)=>'<div><i style="--paint:#'+w.palette[i]+'"></i>'+s+'</div>').join('')+'<p>由内向外排列，层厚与色彩为示意。'+(id===5||id===6||id===7||id===8?'深部结构仍在研究中。':'')+'</p>';
 const j=order.indexOf(id);
 $('prev').lastElementChild.textContent=worlds[order[(j+order.length-1)%order.length]].cn;
 $('next').firstElementChild.textContent=worlds[order[(j+1)%order.length]].cn;
 applyTab(wantTab);syncHost()
}
function applyTab(value){
 if(current<0)return;
 tab=value;
 const w=worlds[current];
 if(current!==9||value!=='feature'){phaseLock=-1;phaseTween=null;phaseLast=''}
 $('text').textContent=tab==='feature'?w.note:tab==='core'?w.interior:w.summary;
 $('facts').hidden=tab==='core'||tab==='size';
 $('compare').hidden=tab!=='size';
 if(tab==='size')compareText();
 $('layers').hidden=tab!=='core';
 $('gauge').hidden=!(current===9&&tab==='feature');
 for(const el of all('[data-tab]'))el.setAttribute('aria-pressed',String(el.dataset.tab===tab));
 detail.scrollTop=0;dirty=true;
}
function setTab(value){
 if(!['info','feature','core','size','eclipse'].includes(value)||requested<0||(value==='eclipse'&&requested!==0))return;
 wantTab=value;afterEclipse();
 if(requested===current)applyTab(value);
 syncHost()
}
function stopTour(){
 if(cinematic){cinematic=false;travelTime=0;$('trackWrap').hidden=true;refresh();syncHost()}
}
function toggleTour(){
 if(cinematic){stopTour();return}
 if(paused)setPaused(false);
 closePopups();cinematic=true;travelTime=0;restoreMotion=null;
 if(requested<0)choose(0,true);
 else setTab('info');
 $('trackWrap').hidden=clean;
 refresh();syncHost()
}
function advanceTour(dt){
 if(!cinematic||paused||!fullView()||requested!==current||!menu.hidden||!help.hidden)return;
 const t0=travelTime;travelTime+=dt;
 if(t0<5.6&&travelTime>=5.6)setTab('feature');
 if(travelTime>=(current===9?24:15)){
  travelTime=0;choose(order[(order.indexOf(current)+1)%order.length],true);
 }
}
function setPaused(value){
 paused=value;dirty=true;refresh();syncHost()
}
function changeSpeed(){
 state.rate=rates[(rates.indexOf(state.rate)+1)%rates.length];
 if(paused)setPaused(false);
 refresh();save();syncHost();
}
function toggleClean(value=!clean){
 clean=value;hover=-1;mouse=null;closePopups();lastInput=now;dirty=true;
 $('trackWrap').hidden=clean||!cinematic;refresh();syncHost();
 if(clean)message(desktop?'单击空白处可恢复界面':'单击空白处或按 H 可恢复界面',2100);else $('notice').classList.remove('on')
}
function setMenu(value){
 menu.hidden=!value;$('prefs').setAttribute('aria-expanded',String(value));
 if(value){help.hidden=true;lastInput=now;hover=-1;mouse=null;refresh()}
}
function closePopups(){setMenu(false);help.hidden=true;dirty=true}
function toggleFull(){
 if(desktop)return;
 (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>message('请用浏览器的全屏功能'));
}
function refresh(){
 const t=paused?'继续运动':'暂停运动';
 if($('pause').getAttribute('aria-label')!==t)$('pause').innerHTML=icon(paused?'play':'pause');
 $('pause').title=desktop?t:t+'（空格）';$('pause').setAttribute('aria-label',t);
 $('tour').setAttribute('aria-pressed',String(cinematic));$('tourTitle').textContent=cinematic?'停止巡游':'自动巡游';
 $('tour').setAttribute('aria-label',$('tourTitle').textContent);
 $('speed').textContent=state.rate+'×';
 $('speed').setAttribute('aria-label','当前速度 '+state.rate+' 倍，点击切换');
 const blank=document.fullscreenElement;
 if($('full').getAttribute('aria-label')!==(blank?'退出全屏':'全屏'))$('full').innerHTML=icon(blank?'shrink':'full');$('full').setAttribute('aria-label',blank?'退出全屏':'全屏');
 $('full').title=blank?'退出全屏（F）':'全屏（F）';
 $('gesture').textContent=desktop?(requested>=0?'选择介绍或演示，点空白返回全景':'点击天体探索，移到屏幕底部选择天体'):(requested>=0?'拖动查看另一面  ·  点击空白返回全景':'点击天体探索  ·  拖动改变视角');
 $('scale').textContent=state.kepler?'公转按周期比运行，距离与大小为示意':'轨道、大小与速度按观赏比例呈现';
 $('clocknote').textContent=state.kepler?'1× 下地球约 183 秒绕日一周，其他公转周期按比例换算。':'默认加快外行星的相对公转，便于观察远处的变化。';
 $('qualitynote').textContent=['均衡模式兼顾画质和流畅度。','节能模式降低渲染分辨率和帧率。','高清模式按屏幕分辨率绘制，最高支持 4K。'][state.quality];
 for(const el of all('[data-k]'))el.setAttribute('aria-checked',String(state[el.dataset.k]));
 for(const el of all('[data-quality]'))el.setAttribute('aria-pressed',String(+el.dataset.quality===state.quality));
 dirty=true;
}
function reset(){
 stopTour();setPaused(false);Object.assign(state,defaults);save();clean=false;
 camera.roll=0;camera.rotation=0;camera.inclination=1;camera.zoom=camera.wantZoom=1;elapsed=clock=0;
 for(const w of worlds){w.angle=w.phase||0;w.offset=w.spinT=w.velocity=w.elevation=w.extraWeather=w.act=w.specialTime=w.reveal=0}
 phaseLock=-1;phaseTween=null;phaseLast='';
 restoreMotion=null;shadowMix=0;solarTime=-15.65;solarSeek=null;solarKey='';
 pair=null;pairMix=0;swap=null;
 for(const w of worlds)reference[w.id]=w.id===3?9:3;
 requested=current=-1;flight=0;restorePanel();choose(-1);fit();message('已恢复默认设置')
}
function back(){
 if(!help.hidden||!menu.hidden){closePopups();return}
 if(clean)toggleClean(false);else if(requested>=0||cinematic)choose(-1);
}
function setupControls(){
 if(desktop)document.body.classList.add('desktop');
 $('guide').textContent=desktop?'单击未被桌面图标遮住的天体。将鼠标移到屏幕上沿或下沿调出工具。若图标挡住目标，可从托盘菜单选择天体或打开互动预览。':
 '点击天体或下方的缩略图。拖动全景改变倾角，滚轮缩放，近景中拖动球体可旋转。按空格暂停，方向键切换，H 隐藏界面，T 自动巡游，E 演示日全食，F 全屏，Esc 返回。';
 for(const s of all('[data-i]'))s.innerHTML=icon(s.dataset.i);
 initPhases();initEclipse();
 for(const id of order){
  let w=worlds[id],el=document.createElement('button');
  el.dataset.planet=id;el.innerHTML='<img draggable="false" alt="" src="'+iconPics[id]+'"><span>'+w.cn+'</span>';
  el.style.setProperty('--glint',w.color);el.onclick=()=>choose(id);el.setAttribute('aria-label',w.cn);
  rail[id]=el;$('rail').append(el);
  let tag=document.createElement('div');tag.className='label';tag.textContent=w.cn;tag.hidden=true;
  $('labels').append(tag);tags[id]={el:tag,px:0,py:0,visible:false};
 }
 $('pause').onclick=()=>setPaused(!paused);$('home').onclick=()=>{if(requested>=0||current>=0)choose(-1);else{camera.inclination=camera.zoom=camera.wantZoom=1;camera.rotation=0;dirty=true}};
 $('speed').onclick=changeSpeed;$('tour').onclick=toggleTour;$('quiet').onclick=()=>toggleClean();
 $('full').onclick=toggleFull;document.addEventListener('fullscreenchange',refresh);
 $('prefs').onclick=()=>setMenu(menu.hidden);$('dismiss').onclick=closePopups;
 $('prev').onclick=()=>advanceBy(-1);$('next').onclick=()=>advanceBy(1);
 $('refPrev').onclick=()=>changeReference(-1);$('refNext').onclick=()=>changeReference(1);
 $('reset').onclick=reset;
 for(const b of all('[data-tab]'))b.onclick=()=>{stopTour();setTab(b.dataset.tab)};
 for(const b of all('[data-k]'))b.onclick=()=>{
  const k=b.dataset.k;state[k]=!state[k];save();refresh();syncHost()
 };
 for(const b of all('[data-quality]'))b.onclick=()=>{state.quality=+b.dataset.quality;fit();save();refresh()};
 $('about').onclick=()=>{setMenu(false);help.hidden=false;$('dismissHelp').focus({preventScroll:true})};
 $('dismissHelp').onclick=()=>{help.hidden=true;lastInput=now;if(!desktop)$('about').focus({preventScroll:true})};
 help.addEventListener('click',e=>{if(e.target===help)closePopups()});
 document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!$('prefs').contains(e.target))setMenu(false)},true);
 refresh()
}
