const {sin,cos,tan,abs,min,max,PI,hypot,sqrt,exp,atan2,floor}=Math,turn=2*PI,rad=PI/180;
const clamp=(a,l=0,h=1)=>min(h,max(l,a)),mix=(a,b,x)=>a+(b-a)*x,ease=a=>(a=clamp(a),a*a*(3-2*a)),damp=(x,y,a,dt)=>y+(x-y)*exp(-a*dt);
function rgb(hex){const n=parseInt(hex.replace('#',''),16);return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255]}
const $=id=>document.getElementById(id),canvas=$('scene'),gl=canvas.getContext('webgl2',{alpha:false,preserveDrawingBuffer:manual,antialias:false,depth:false,powerPreference:'low-power'});
function program(vs,fs){
 if(!gl)throw Error('WebGL 2');
 const p=gl.createProgram();
 for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const ob={p};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const key=gl.getActiveUniform(p,i).name;ob[key.split('[')[0]]=gl.getUniformLocation(p,key)
 }
 return ob;
}
const backdropVS='#version 300 es\nprecision highp float;out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}';
const globeVS='#version 300 es\nprecision highp float;uniform vec2 screen,center,extent;uniform float radius;out vec2 localPoint;void main(){vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec2 b=extent*c;localPoint=vec2(b.x,-b.y)/radius;gl_Position=vec4(((center+b)/screen-.5)*vec2(2.,-2.),0.,1.);}';
let sphere,sky,dots,paths,W=0,H=0,unit=1,density=1,aspect=1,portrait=false,worldWidth=1920;
let now=0,elapsed=0,clock=0,frames=0;
const images={},starfield=[],rubble=[],textures={},gasGlow=[
 [0,0,0],[.081,.071,.052],[.96,.58,.23],[.16,.56,1.3],[.81,.28,.08],[.22,.18,.12],[.34,.27,.18],[.31,.85,.92],[.12,.34,.89],[.06,.075,.095]
];
let rng=0x514258;const chance=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<640;i++)starfield.push([chance(),chance(),chance(),chance()*turn,chance(),chance()]);
for(let i=0;i<3450;i++){
 let p=chance(),a=chance()*turn,j=(chance()+chance()+chance()-1.5);
 rubble.push([a,467+j*39,(chance()+chance()-1)*18,1.05+chance()**5*2.4,p,.0162+chance()*.0096,cos(a*3)+.25*sin(a*22)]);
}
const meshBuffer=new Float32Array(7*16000),pointBuffer=new Float32Array(7*9000);
let mi=0,di=0;
function setupBuffer(os,arr,widths){
 os.vao=gl.createVertexArray();gl.bindVertexArray(os.vao);os.buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,os.buffer);gl.bufferData(gl.ARRAY_BUFFER,arr.byteLength,gl.DYNAMIC_DRAW);
 let k=0;for(const [i,n]of widths.entries()){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,k*4);k+=n}
 gl.bindVertexArray(null);
}
function flush(os,arr,len,kind){
 if(!len)return;
 gl.useProgram(os.p);gl.bindVertexArray(os.vao);gl.bindBuffer(gl.ARRAY_BUFFER,os.buffer);
 gl.bufferSubData(gl.ARRAY_BUFFER,0,arr,0,len);gl.uniform2f(os.screen,W,H);
 if(os===dots)gl.uniform1f(os.px,density);
 gl.drawArrays(kind,0,len/7);gl.bindVertexArray(null);
}
async function initGL(){
 occult=program(globeVS,shaders['eclipse.frag']);gl.useProgram(occult.p);
 gl.uniform1i(occult.plasma,5);gl.uniform1i(occult.nearSide,0);
 sphere=program(globeVS,shaders['sphere.frag']);sky=program(backdropVS,shaders['bg.frag']);
 paths=program(shaders['path.vert'],shaders['path.frag']);dots=program(shaders['particles.vert'],shaders['particles.frag']);
 setupBuffer(paths,meshBuffer,[2,4,1]);setupBuffer(dots,pointBuffer,[4,3]);
 gl.useProgram(sphere.p);
 for(const [i,key]of ['surfaceMap','cloudMap','lightsMap','ringMap','extraMap','fireMap'].entries())gl.uniform1i(sphere[key],i);
 gl.useProgram(sky.p);gl.uniform1i(sky.sky,6);
 async function load([id,uri]){
  const image=new Image();image.src=uri;await image.decode();
  const texture=textures[id]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,id==='ring'||id==='sky'?gl.CLAMP_TO_EDGE:gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
  delete assets[id];image.removeAttribute('src')
 }
 const jobs=Object.entries(assets);
 await Promise.all([0,1,2].map(async()=>{while(jobs.length)await load(jobs.shift())}));
 for(const [i,key]of ['sol','cloud','night','ring','rock','fire','sky'].entries()){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[key]);
 }
 gl.activeTexture(gl.TEXTURE0);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 for(const p of worlds)p.bands=new Float32Array(p.palette.flatMap(rgb));
 fit();
}
function fit(){
 aspect=innerWidth/max(innerHeight,1);portrait=aspect<=1.1;
 const limit=state.quality===1?2048:state.quality===2?3840:2880;
 density=min(devicePixelRatio||1,limit/max(innerWidth,innerHeight));
 W=innerWidth;H=innerHeight;
 canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
 gl.viewport(0,0,canvas.width,canvas.height);
 unit=min(W/1930,H/1080);worldWidth=W/unit;
}
// Coordinates in the orbital plane use the left-handed canvas convention,
// positive Z is closer. Orbital motion is counter-clockwise seen from north.
function plot(distance,flat,theta,band=0){
 const plane=clamp(flat*camera.inclination*min(1.55,max(.91,1.78/aspect)),.185,.94);
 const angle=theta+camera.rotation;
 const x=distance*cos(angle),y=distance*sin(angle)*plane+band;
 const z=distance*sin(angle)*sqrt(1-plane*plane);
 const persp=1/(1-z*.000085);
 const scale=unit*camera.zoom*persp;
 const roll=-.136+camera.roll;
 return {x:camera.cx+(x*cos(roll)-y*sin(roll))*scale,y:camera.cy+(x*sin(roll)+y*cos(roll))*scale,z,scale};
}
function makeScene(){
 camera.cx=W*(portrait?.5:.499);camera.cy=H*(portrait?.46:.458);
 const pts=[{x:camera.cx,y:camera.cy,z:0,scale:unit*camera.zoom}];
 for(const i of orbitIds){const w=worlds[i];pts[i]=plot(w.orbit,w.flat,w.angle)}
 const earth=pts[3],m=worlds[9],theta=m.angle+camera.rotation;
 pts[9]={x:earth.x+cos(theta)*earth.scale*m.orbit*1.08,y:earth.y+sin(theta)*earth.scale*m.orbit*.84,z:earth.z+sin(theta)*9,scale:earth.scale};
 for(const [i,a]of pts.entries()){
  a.i=i;a.r=worlds[i].radius*a.scale;a.alpha=1;
  a.size=a.r*(i===6?2.24:i===7?1.94:1);
  a.expanded=0;
 }
 return pts;
}
function orient(p,s){
 const w=worlds[p.i],id=p.i,ex=p.expanded,t=w.specialTime||0,act=w.act;
 const ai=id===6?rad*(w.tilt+act*9):rad*w.tilt;
 let aperture=rad*w.pitch;
 if(id===6)aperture=mix(aperture,rad*(-25+2.6*sin(t*.44)),act);
 if(id===7)aperture=mix(aperture,rad*46,act);
 const ph=clamp((aperture+w.elevation)*.606,-.91,.91)/.606;
 const x=s.x-p.x,y=p.y-s.y,d=max(1,hypot(x,y));
 let light=[x/d,y/d,.50-.24*p.z/(w.orbit||500)];
 if(id===0)light=[-.86,.35,.65];
 let b=[-.87,.44,.69];
 if(id===6)b=[-.80,.52,.86];
 if(id===5)b=[-.82,.43,.89];
 if(id===3)b=[mix(-.83,-.57,act),mix(.41,.22,act),mix(.64,-.78,act)];
 if(id===1)b=[mix(-.78,cos(t*.54+1.0),act),.25,mix(.47,-.54*sin(t*.54+1.0),act)];
 if(id===9)b=[mix(-.86,sin(turn*phaser(w)),act),mix(.33,0.,act),mix(.76,-cos(turn*phaser(w)),act)];
 // Interpolate light directions around the equator to avoid a vanishing vector.
 let heading=atan2(light[0],light[2]),target=atan2(b[0],b[2]),diff=target-heading;
 if(diff>PI)diff-=turn;else if(diff<-PI)diff+=turn;
 let h=heading+diff*ex;
 let elevation=mix(atan2(light[1],hypot(light[0],light[2])),atan2(b[1],hypot(b[0],b[2])),ex);
 light=[sin(h)*cos(elevation),sin(elevation),cos(h)*cos(elevation)];
 let lon=w.base+w.spinT+w.offset;
 if(id===5||id===9){
  const aim=id===5?.363:.5;
  lon+=atan2(sin((aim-lon)*turn),cos((aim-lon)*turn))/turn*act;
 }
 return {tilt:ai,pitch:ph,lon,light};
}
function drawWorld(p,center){
 const id=p.i,r=p.r,w=worlds[id];
 if(p.alpha<=.001||r<.05)return;
 const o=orient(p,center),scale=id===0?2.94:id===6?2.39:id===7?2.22:1.23;
 const size=scale*r+2;
 if(p.x+size<0||p.x-size>W||p.y+size<0||p.y-size>H)return;
 const s=sphere;
 gl.useProgram(s.p);gl.bindTexture(gl.TEXTURE_2D,textures[w.map]);
 gl.uniform2f(s.screen,W,H);gl.uniform2f(s.center,p.x,p.y);gl.uniform2f(s.extent,size,size);
 gl.uniform1f(s.radius,r);gl.uniform1i(s.body,id);
 gl.uniform2f(s.tilt,cos(o.tilt),sin(o.tilt));gl.uniform2f(s.pitch,cos(o.pitch),sin(o.pitch));
 gl.uniform1f(s.lon,o.lon%1);gl.uniform3fv(s.lightDir,o.light);gl.uniform3fv(s.atmosphere,gasGlow[id]);
 gl.uniform1f(s.eclipse,p.eclipse||0);gl.uniform1f(s.opacity,p.alpha);gl.uniform1f(s.compareMix,p.compare||0);gl.uniform1f(s.polarRatio,mix(w.squash||1,1,p.compare||0));gl.uniform1f(s.clockT,elapsed%10000);
 gl.uniform1f(s.weather,(elapsed+((w.extraWeather||0)))%5000);
 gl.uniform1f(s.slice,w.reveal);gl.uniform1f(s.interaction,w.act);gl.uniform1f(s.eventTime,w.specialTime||0);gl.uniform1f(s.detail,p.expanded);
 gl.uniform3fv(s.layer,w.bands);gl.uniform3fv(s.limits,w.bounds);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
function point(x,y,diam,alpha,r,g,b){
 const a=pointBuffer;a[di++]=x;a[di++]=y;a[di++]=diam;a[di++]=alpha;a[di++]=r;a[di++]=g;a[di++]=b;
}
function orbitStrip(p,cx,cy,zoom,fade,tx,ty){
 const steps=p.id===9?88:352;
 const hue=hover===p.id;
 const width=(hue?1.42:.92)/density**.48;
 const base=(hue?.92:.43)*fade*(p.id===9?.59:1);
 const shade=hue?[1.,.81,.48]:[.53,.69,.83];
 let x=0,y=0,ang=0,lastX=0,lastY=0;
 const arr=meshBuffer;
 for(let i=0;i<=steps;i++){
  let a=turn*i/steps;
  const q=p.id===9?{x:layout[3].x+cos(a)*layout[3].scale*p.orbit*1.08,y:layout[3].y+sin(a)*layout[3].scale*p.orbit*.84}:plot(p.orbit,p.flat,a);
  x=tx+(q.x-cx)*zoom;y=ty+(q.y-cy)*zoom;
  const rot=a+camera.rotation;
  const peak=atan2(sin(a-p.angle),cos(a-p.angle));
  const sparkle=peak<0?0:exp(-peak*4.4);
  const light=base*(.658+.209*sin(rot)+sparkle*.87);
  if(i===0){const nx=plot(p.orbit,p.flat,.003);
   ang=p.id===9?PI*.5:atan2(nx.y-q.y,nx.x-q.x);
  }else ang=atan2(y-lastY,x-lastX);
  lastX=x;lastY=y;
  const nw=width*(1+sparkle*.39);
  for(const side of [-1,1]){
   arr[mi++]=x+nw*side*sin(ang);arr[mi++]=y-nw*side*cos(ang);
   arr[mi++]=shade[0]+sparkle*.22;arr[mi++]=shade[1]+sparkle*.18;arr[mi++]=shade[2]+sparkle*.065;
   arr[mi++]=light;arr[mi++]=side;
  }
 }
}
function paintBackdrop(s,zo,view,focus){
 gl.disable(gl.BLEND);gl.useProgram(sky.p);
 gl.uniform1f(sky.aspect,aspect);gl.uniform1f(sky.focus,view);gl.uniform1f(sky.detail,focus);gl.uniform1f(sky.clean,cleanMix);gl.uniform1f(sky.shadow,(s.eclipse||0)*(.36+.64*(s.total||0)));
 gl.uniform2f(sky.star,s.x/W,s.y/H);gl.uniform1f(sky.glow,(1.-view)+.83*view*(current===0?1:0)*(1.-(s.compare||0))*(1.-(s.eclipse||0)*(.40+.60*(s.total||0))));
 const cover=.944/(1+view*.133);
 gl.uniform2f(sky.crop,cover*min(1,aspect/(16/9)),cover*min(1,(16/9)/aspect));
 const watch=layout[current]||layout[0];
 gl.uniform2f(sky.offset,.012*sin(.017*elapsed)+.011*sin(camera.rotation)+.13*view*(watch.x/W-.5),.009*sin(elapsed*.022+1.2)+.010*camera.roll+.12*view*(watch.y/H-.5));
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.BLEND);
 for(const [x,y,a,q,z,k] of starfield){
  const f=.62+.34*cos(elapsed*(.36+k*.8)+q);
  const jx=(((x-.5)*(1+view*.22)+.51-.019*z*sin(elapsed*.036+q*.14)-.019*z*sin(camera.rotation))%1+1)%1;
  const jy=(((y-.5)*(1+view*.22)+.51+.02*z*cos(elapsed*.018))%1+1)%1;
  let size=(.62+a*a*2.21)*min(1.32,max(.8,unit));
  let strength=(.36+a*.73)*f*(1-.34*view);
  if(a>.9)point(jx*W,jy*H,size*3.45,.084*strength,.59,.72,1.);
  point(jx*W,jy*H,size,strength,.68+.3*k,.84+.1*k,1-.19*k)
 }
 const fade=(1.-ease(view*2.25));
 if(fade>.001){
  const c=layout[current]||layout[0],t=display[current]||display[0];
  for(const [angle,d,y,size,v,rate,noise] of rubble){
   const f=plot(d,.46,angle-clock*rate,y);
   const x=t.x+(f.x-c.x)*zo,Y=t.y+(f.y-c.y)*zo;
   const sh=fade*(.18+v*.56)*(.83+.21*cos(angle*8.+clock*.137))*(.88+.19*noise);
   point(x,Y,size*max(.64,f.scale)*sqrt(zo),sh,.87,.78+.091*v,.67+.21*v);
  }
  for(const i of [...orbitIds,9]){
   if(state.trails||hover===i){
    orbitStrip(worlds[i],c.x,c.y,zo,fade,t.x,t.y);
    flush(paths,meshBuffer,mi,gl.TRIANGLE_STRIP);mi=0;
   }
  }
 }
 flush(dots,pointBuffer,di,gl.POINTS);di=0;
}
