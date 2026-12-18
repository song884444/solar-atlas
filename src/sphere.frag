#version 300 es
precision highp float;
precision highp int;

in vec2 localPoint;  // x to the right, y up, z toward the eye. Equatorial radius = 1.
out vec4 outColor;
uniform sampler2D surfaceMap, cloudMap, lightsMap, ringMap, extraMap, fireMap;
uniform int body;
uniform vec3 lightDir, atmosphere, layer[4], limits;
uniform vec2 tilt, pitch; // cos, sin
uniform float lon, clockT, radius, interaction, slice, opacity, polarRatio, eventTime, weather, detail, compareMix, eclipse;
const float PI=3.14159265359;
const float tau=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 spin(vec3 p){
  vec2 a=vec2(tilt.x*p.x+tilt.y*p.y,-tilt.y*p.x+tilt.x*p.y);
  return vec3(a.x,pitch.x*a.y+pitch.y*p.z,-pitch.y*a.y+pitch.x*p.z);
}
vec2 sphereUV(vec3 n){
  return vec2(lon+atan(n.x,n.z)/tau,.5-asin(clamp(n.y,-1.,1.))/PI);
}
vec4 ringAt(float r){
  float t=(r-1.105)/1.24;
  vec4 c=textureLod(ringMap,vec2(clamp(t,0.,1.),.5),clamp(log2(1470./radius),0.,5.));
  c.a*=smoothstep(0.,.02,t)*(1.-smoothstep(.974,1.,t));return c;
}
float uraniumRing(float r){
 float w=max(.00135,.54/radius);float k=0.;
 for(int i=0;i<8;i++){
  float j=float(i),a=1.58+.075*j+.028*sin(j*6.92);
  k+=exp(-sq((r-a)/(w+.002)))*(.22+.085*mod(j,2.));
 }
 return k+exp(-sq((r-1.982)/(w+.008)))*.42;
}
vec4 put(vec4 c,vec4 under){return vec4(c.rgb*c.a+(1.-c.a)*under.rgb,c.a+(1.-c.a)*under.a);}
vec3 inside(vec2 p,float r,vec3 albedo){
 // A section cut through the globe. Radii are exaggerated for legibility.
 float w=max(.00135,.85/radius);
 float angle=atan(p.y,p.x);
 float stone=textureLod(extraMap,vec2(.45+.50*p.x+.005*clockT,.44+.29*p.y),1.5).r;
 vec3 heat=textureLod(fireMap,vec2(angle/tau+.003*clockT,fract(.21*r+.68*stone+.10)),2.35).rgb;
 vec3 m=layer[0]*(1.1-.17*r/limits.x);
 float band=.76+.21*heat.r+.18*stone+.085*sin(74.*r+13.*stone+angle*3.);
 vec3 a=mix(m,layer[1]*band,smoothstep(limits.x-w,limits.x+w,r));
 a=mix(a,layer[2]*(.57+stone*.57+heat.g*.18),smoothstep(limits.y-w,limits.y+w,r));
 a=mix(a,layer[3]*(.78+.28*stone),smoothstep(limits.z-w,limits.z+w,r));
 vec3 d=abs(vec3(r)-limits);
 a+=.115*exp(-d.x*80.)+.06*exp(-d.y*90.)+.04*exp(-d.z*100.);
 a*=.75+.25*smoothstep(-.6,.8,p.y);
 a+=.2*layer[0]*exp(-4.*r);
 return a;
}
vec4 photosphere(vec2 p,float r,float z,float edge){
 float a=atan(p.y,p.x)/tau;
 float delta=r-1.;
 float phase=a-.004*clockT;
 float h=sat(abs(delta)*.88);
 vec3 hot=textureLod(fireMap,vec2(phase+.006*sin(41.*a+.43*clockT+5.*h),h),clamp(log2(190./radius),0.,2.8)).rgb;
 vec3 twist=textureLod(fireMap,vec2(.63+phase+.003*cos(51.*a-.47*clockT),h*.77),1.0).rgb;
 float flare=interaction*(.77+.23*sin(2.1*eventTime));
 vec2 loopCoord=vec2(a+.007*sin(7.*a+.48*clockT)+.002*hot.g,sat(abs(delta)/(.93+flare*1.11+.24*cos(.85*clockT))));
 float loops=textureLod(fireMap,loopCoord,clamp(log2(180./radius),0.,2.)).b;
 float f=(.46+.41*hot.r+.13*twist.g);
 float outDist=max(0.,delta);
 vec3 haze=vec3(1.,.38,.078)*(.114*exp(-outDist*1.12)+.045*exp(-outDist*.55));
 float flames=pow(hot.r,2.)*pow(twist.g+.35,2.);
 float bloom=(.30+f*.41)*exp(-outDist*12.) + (.085+flames*.46)*exp(-outDist*(4.-flare*1.5));
 bloom+=(.21+.6*flare)*exp(-outDist*1.4)*flames;
 vec3 rim=vec3(1.,.405,.059)*(bloom+loops*(.72+flare*1.15))+haze;
 rim+=vec3(.95,.38,.09)*exp(-outDist*63.)*(.37+twist.g);
 rim*=(1.-smoothstep(1.29,1.93,outDist))*(1.-.96*compareMix)*(1.-.923*eclipse);
 if(edge<=.0001)return vec4(rim,0.);
 vec3 n=spin(vec3(p,z));
 vec2 uv=sphereUV(normalize(n));
 float warp=.008*sin(27.*n.y+.18*clockT)+.006*cos(47.*n.z-.28*clockT);
 vec3 d=texture(surfaceMap,uv+vec2(warp,.35*warp)).rgb;
 vec3 b=texture(surfaceMap,uv*vec2(3.,1.3)+vec2(.001*clockT+warp,0.)).rgb;
 float cell=textureLod(fireMap,vec2(uv.x+.05*d.g,uv.y-.01*clockT),.6).r;
 float grains=.74*d.g+.28*b.g+.085*cell;
 float heat=sat((grains-.29)*1.28+.07*(z-.55));
 vec3 color=mix(vec3(.90,.172,.018),vec3(1.24,.72,.084),smoothstep(.06,.71,heat));
 color=mix(color,vec3(1.38,1.12,.72),smoothstep(.54,.985,heat));
 color*=.78+.24*sqrt(z)+.11*cell;
 color+=vec3(1.,.84,.41)*(.4*exp(-abs(delta)*120.)+.09*pow(1.-z,2.));
 color+=vec3(1.,.45,.09)*loops*.57;
 return vec4(color*edge+rim*(1.-edge),edge);
}
void main(){
 vec2 p=localPoint;
 float len=length(p);
 vec3 L=lightDir;
 bool gas=body>=5&&body<=8;
 bool ringed=body==6||body==7;
 // The intersection is solved against an oblate ellipsoid, using the same
 // equatorial plane for the rings, their shadow and the polar axis.
 vec3 axis=vec3(-tilt.y*pitch.x,tilt.x*pitch.x,pitch.y);
 float ay=dot(axis.xy,p);
 float squash=1./(polarRatio*polarRatio)-1.;
 float aa=1.+squash*axis.z*axis.z;
 float bb=squash*ay*axis.z;
 float cc=dot(p,p)+squash*ay*ay-1.;
 float disc=bb*bb-aa*cc;
 float z=(-bb+sqrt(max(0.,disc)))/aa;
 float edge=smoothstep(-1.15/radius,1.15/radius,disc);
 vec3 surface=vec3(p,z),n=normalize(surface+axis*(dot(surface,axis)*squash));
 vec3 eq=spin(surface);eq.y/=polarRatio;
 vec3 coords=normalize(eq);
 vec2 uv=sphereUV(coords);
 vec4 base=vec4(0.);
 float daylight=dot(n,L);
 float glint=pow(1.-sat(n.z),3.);
 vec3 col=vec3(0.);
 if(body==0){
  base=photosphere(p,len,sqrt(max(0.,1.-len*len)),edge);
 }else{
  if(edge>0.){
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   dx.x-=round(dx.x);dy.x-=round(dy.x);
   vec3 alb=textureGrad(surfaceMap,uv,dx,dy).rgb;
   vec3 emission=vec3(0.);
   float spec=0.,relief=0.;
   if(body==1||body==9){
    vec2 e=vec2(.0006,.0012);
    float west=textureGrad(surfaceMap,uv-vec2(e.x,0.),dx,dy).r;
    float north=textureGrad(surfaceMap,uv-vec2(0.,e.y),dx,dy).r;
    vec2 slope=vec2(alb.r-west,alb.r-north);
    relief=clamp(dot(slope,L.xy)*1.5,-.18,.18);
    alb=mix(vec3(dot(alb,vec3(.32,.57,.11))),alb,.67)*vec3(1.09,1.061,1.045);
   }else if(body==2){
    vec3 rock=textureGrad(extraMap,uv,dx,dy).rgb;
    alb=mix(alb*vec3(1.,1.01,1.07),rock,smoothstep(.11,.89,interaction+.18*(alb.b-.53)));
   }else if(body==3){
    float ocean=smoothstep(.005,.10,alb.b-alb.r)*smoothstep(.0,.075,alb.b-alb.g);
    alb=mix(alb,vec3(.035,.19,.39)+vec3(.25,.41,.51)*alb,ocean*.86);
    vec2 cuv=uv+vec2(weather*.00102,.00064*sin(uv.y*32.+clockT*.16));
    float clouds=textureGrad(cloudMap,cuv,dx,dy).r;
    float shadow=textureGrad(cloudMap,cuv+vec2(-.0014,.001),dx,dy).r;
    alb*=1.-.24*shadow;
    alb=mix(alb,vec3(1.,1.,1.02),sat(clouds*.965));
    spec=ocean*(1.-clouds)*(.32*pow(max(0.,dot(normalize(L+vec3(0.,0.,1.)),n)),66.)+.078*pow(max(0.,dot(normalize(L+vec3(0.,0.,1.)),n)),11.));
    vec3 night=textureGrad(lightsMap,uv,dx,dy).rgb;
    emission=vec3(1.4,1.02,.64)*pow(max(vec3(0.),night-vec3(.025,.033,.081)),vec3(.77))*(1.-smoothstep(-.30,.045,daylight))*(1.-clouds*.53);
    emission+=vec3(.035,.105,.21)*exp(-sq((daylight+.01)*7.6));
   }else if(body==4){
    vec2 a=vec2(uv.x+.015*eventTime,uv.y);
    float dust=textureGrad(cloudMap,a,dx,dy).r;
    float veiling=smoothstep(0.,.52,dust+.18*sin(a.x*tau*2.+.7*eventTime+2.*coords.y));
    alb=mix(alb,vec3(.99,.66,.41),interaction*(.14+.78*veiling));
   }else if(gas){
    if(body==5||body==6){
     float belt=.0026*sin(51.*coords.y)+.0025*cos(coords.y*93.+.37);
     float lag=(.9+.6*sin(weather*.10))*belt;
     vec2 at=uv+vec2(lag,.00063*sin(33.*coords.y+16.*coords.x));
     alb=textureGrad(surfaceMap,at,dx,dy).rgb;
     if(body==5)alb=(alb-vec3(.49)) * 1.11+vec3(.53,.5,.49);
     else alb*=vec3(1.04,1.025,1.03);
    }else{
     float speed=sin(27.*coords.y)*.004+.0038*cos(coords.y*18.);
     vec2 at=uv+vec2(.0013*sin(.2*clockT)*sin(coords.y*52.)+speed*min(eventTime,9.)*interaction,0.);
     alb=textureGrad(surfaceMap,at,dx,dy).rgb;
     float whisp=textureGrad(cloudMap,vec2(uv.x-(.009+speed)*weather,uv.y*1.6-.35),dx,dy).r;
     if(body==7){
      alb*=vec3(.86,.99,1.);
      alb+=.036*cos(39.*coords.y+.2*cos(coords.x*3.))+.022*sin(27.*coords.y)+.025*whisp;
     }else{
      alb=mix(alb,alb*vec3(.72,.94,.97)+vec3(0.,.072,.078),.6);
      alb+=vec3(.22,.28,.31)*pow(max(0.,whisp),2.)*(.12+.88*interaction);
     }
    }
   }
   float lit=pow(max(0.,daylight+relief),.57);
   float night=1.-smoothstep(-.17,.14,daylight);
   float diffuse=.074+lit*.992+.087*sqrt(sat(daylight+.041));
   diffuse+=.075*(1.-detail);
   if(body==9)diffuse*=1.-interaction*.56*night;
   if(body==3)diffuse+=.07*night;
   col=alb*diffuse*mix(vec3(1.),vec3(.60,.71,.94),night)+emission;
   col+=vec3(.96,.91,.77)*spec;
   float scatter=pow(sat(1.-n.z),2.2);
   col+=atmosphere*(.36*scatter+.34*glint)*(.052+.88*smoothstep(-.35,.58,daylight));
   col+=vec3(.015,.026,.044)*glint;
   if(body==6&&abs(dot(axis,L))>.001){
    float t=-dot(axis,surface)/dot(axis,L);
    float r=length(surface+t*L);
    if(t>.003)col*=1.-.64*ringAt(r).a*(1.-slice)*(1.-compareMix);
   }
   base=vec4(col*edge,edge);
  }
  float delta=abs(disc);
  float aura=.14*exp(-delta*14.)+.37*exp(-delta*65.);
  float sunward=.09+.85*smoothstep(-.55,.83,dot(normalize(vec3(p,.001)),L));
  base.rgb+=atmosphere*sunward*aura*(1.-edge);
 }
 if(slice>.0001&&edge>0.){
  float angle=abs(atan(p.y,p.x));
  float limit=slice*1.19;
  float w=1./(radius*max(.075,len));
  float mask=1.-smoothstep(limit-w,limit+w,angle);
  float r=length(vec2(p.x,p.y/.98));
  vec3 exposed=inside(p,r,col);
  exposed*=1.-.24*exp(-sq((angle-limit)*22.))*sat(len*3.);
  exposed+=.125*exp(-sq((angle-limit)*130.));
  base.rgb=mix(base.rgb,exposed*edge,mask);
 }
 if(ringed&&compareMix<.999&&abs(axis.z)>.0005&&slice<.975){
  float rz=-ay/axis.z;
  vec3 point=vec3(p,rz);
  float r=length(point);
  if(r<2.43&&r>1.03&&(rz>z-.0002||edge<.9999)){
   vec4 ring=ringAt(r);
   if(body==7)ring=vec4(.39,.56,.61,uraniumRing(r)*(.64+interaction*.58));
   float along=dot(point,L);
   float d=length(point-min(0.,along)*L);
   float shade=smoothstep(.93,1.02,d);
   float forward=.98+.17*(-rz/r);
   ring.rgb=ring.rgb*vec3(1.60,1.56,1.46)*(.21+.87*shade)*forward;
   ring.a*=(1.-smoothstep(.05,.75,slice))*(1.-compareMix);
   ring.a*=sat(1.13*abs(axis.z)*radius);
   ring.a*=rz>z?1.:1.-edge;
   ring.a=sat(ring.a);
   base=put(ring,base);
  }
 }
 outColor=base*opacity;
}