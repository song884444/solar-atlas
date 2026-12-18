// NASA Planetary Fact Sheet volumetric mean radii in km. The comparison treats each as a sphere of
// equivalent volume and excludes rings; the orbit sketch uses visual radii.
const km=[695700,2439.7,6051.8,6371,3389.5,69911,58232,25362,24622,1737.4];
const reference=worlds.map(w=>w.id===3?9:3);
let pair=null,pairMix=0,swap=null;
const kmText=i=>Math.round(2*km[i]).toLocaleString('en-US')+' 千米';
function ratioDigits(x){
 const s=x.toPrecision(3);
 return Number(s).toLocaleString('zh-CN',{maximumSignificantDigits:3,maximumFractionDigits:6});
}
function compareText(){
 const id=current,b=reference[id],aName=worlds[id].cn,bName=worlds[b].cn;
 const n=km[id]/km[b],v=n*10;
 const scale=v>=1000?1000:v>=10?10:1,measure=ratioDigits(v/scale)+' '+(scale===1000?'米':scale===10?'厘米':'毫米');
 $('text').innerHTML='假如把'+bName+'缩成直径 <nobr>1 厘米</nobr>的珠子，'+aName+'的直径约为 <nobr>'+measure+'</nobr>。两个球体按同一比例绘制，省略光环，间距仅作示意。';
 $('ratio').textContent=ratioDigits(n)+' ×';
 $('pairUnit').textContent=bName+'平均直径';
 $('pickCompare').querySelector('b').innerHTML='<img alt="" src="'+iconPics[b]+'">'+bName;
 for(const [i,key]of [id,b].entries()){
  $('rules').children[i].querySelector('span').innerHTML=worlds[key].cn+'<small>'+kmText(key)+'</small>';
 }
}
function changeReference(sign){
 if(current<0||tab!=='size')return;
 const old=reference[current];
 let b=old;
 do{b=order[(order.indexOf(b)+sign+10)%10]}while(b===current);
 swap={from:pair?.ratio||km[old]/km[current],progress:0};
 reference[current]=b;compareText();dirty=true;
}
function arrangePair(a){
 pair=null;
 if(pairMix<=0||current<0||a<=.001)return;
 const m=ease(pairMix)*ease((a-.55)/.45),p=display[current],id=current,i=reference[id],q=display[i];
 if(m<=.0001)return;
 const narrow=portrait;
 const norm=km[i]/km[id];
 const ratio=swap?exp(mix(Math.log(swap.from),Math.log(norm),ease(swap.progress))):norm;
 const gap=min(W*(narrow?.124:.089),H*.225);
 const centerX=mix(narrow?W*.5:W*.319,W*.5,cleanMix);
 const centerY=mix(narrow?H*.227:H*(desktop?.409:.426),H*.49,cleanMix);
 const room=mix(narrow?W*.878:W*.482,W*.85,cleanMix);
 const cap=mix(narrow?min(H*.131,H*.187-41):min(H*.257,H*(desktop?.356:.412)-82),H*.393,cleanMix);
 const ra=max(.06,min((room-gap)*.5/(1+ratio),max(14,cap)/max(1,ratio)));
 const rb=ratio*ra;
 const x1=centerX-rb-gap/2,x2=centerX+ra+gap/2;
 p.x=mix(p.x,x1,m);p.r=mix(p.r,ra,m);p.y=mix(p.y,centerY,m);
 const show=ease((m-.27)/.73);
 q.x=mix(x2+gap*.2,x2,show);q.y=centerY;q.r=rb;q.alpha=show;q.expanded=1;
 p.compare=m;q.compare=1;
 pair={p,q,ratio,m};
}
function drawRules(){
 const r=$('rules');
 const draw=pair&&pair.m>.60&&!clean&&tab==='size';
 r.hidden=!draw;
 if(!draw)return;
 const {p,q,m}=pair;
 r.style.opacity=String(ease((m-.60)/.40));
 const base=p.y+max(p.r,q.r)+clamp(H*.031,11,34);
 for(const [i,s]of [p,q].entries()){
  const el=r.children[i];el.style.left=s.x+'px';el.style.top=base+'px';el.style.width=max(.5,s.r*2)+'px';
  // Tiny bodies need a locator; keep the actual object at its true radius.
  el.classList.toggle('tiny',s.r<8);
  el.style.setProperty('--tail',(base-s.y-12)+'px');
  el.style.setProperty('--tick',(s.y-base)+'px');
 }
}
function stepCompare(dt){
 const on=current>=0&&current===requested&&tab==='size';
 pairMix=clamp(pairMix+dt*(on?1.31:-2.11));
 if(swap){swap.progress+=dt*1.58;if(swap.progress>=1||!on)swap=null;}
}
