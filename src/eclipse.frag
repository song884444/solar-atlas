#version 300 es
precision highp float;
in vec2 localPoint;
out vec4 outColor;
uniform sampler2D plasma,nearSide;
uniform float radius,offset,totality,opacity,clockT;
const float T=6.28318530718;
const float lunar=1.039375;
float bell(float x){return exp(-x*x);}
float sat(float a){return clamp(a,0.,1.);}
float ridge(float a){return .0018*sin(93.*a)+.0012*cos(131.*a)+.0011*sin(256.*a+.44)+.00085*cos(634.*a+1.8);}
void main(){
 vec2 p=localPoint;
 float r=length(p),a=atan(p.y,p.x);
 vec2 dir=vec2(.958244,.285952);
 vec2 m=p-dir*offset;
 float mr=length(m),ma=atan(m.y,m.x);
 float edge=mr-lunar-ridge(ma);
 float aa=.84/radius;
 float occ=1.-smoothstep(-aa,aa,edge);
 float ramp=smoothstep(0.,.18,abs(offset)-.012);
 // Faint earthshine on the foreground Moon, visible only close to totality.
 vec3 face=vec3(.006,.011,.024);
 if(occ>.001){
  vec3 q=vec3(m/lunar,sqrt(sat(1.-dot(m,m)/(lunar*lunar))));
  vec2 uv=vec2(.5+atan(q.x,q.z)/T,.5-asin(clamp(q.y,-1.,1.))*2./T);
  vec3 rock=textureLod(nearSide,uv,1.2).rgb;
  face+=totality*vec3(.041,.055,.086)*rock*(.38+.62*q.z);
 }
 vec3 light=vec3(0.);
 if(r>.975&&r<4.03){
  float h=max(0.,r-1.);
  float fan=sin(a+0.21),polar=cos(a+.21);
  float knot=sin(7.*a+.4)*.38+.38*cos(3.*a-.7)+.24*cos(11.*a);
  float u=a/T+.011*sin(2.*a+.31)*h+.026*sin(3.*a-1.1)*(1.-exp(-h*1.25))+.00017*clockT;
  vec3 w=textureLod(plasma,vec2(.127+u,.025+.11*h),.5).rgb;
  vec3 v=textureLod(plasma,vec2(3.*u-.0004*clockT,.19+.050*h),1.).rgb;
  float thread=.35+.77*w.r+.54*v.g+.18*sin(286.*u)+.082*cos(2541.*u);
  float wing=.15+.85*pow(abs(polar),3.5)+.21*cos(5.*a-.38)+.15*knot;
  float plume=.34+.46*exp(-h*1.57)+1.37*exp(-h*6.1);
  float glow=thread*plume*exp(-h*(2.74-.72*wing))*max(.02,.18+.21*wing+.17*knot+.25*w.r);
  glow+=.15*exp(-h*2.)+.43*exp(-h*10.5)+.72*exp(-h*33.);
  light+=vec3(.68,.84,1.03)*glow*(1.-.4*ramp)*(.07+.84*totality);
  light+=vec3(1.,.8,.62)*(.32+.12*knot)*exp(-h*7.3)*totality;
  float loops=textureLod(plasma,vec2(a/T+.69+.0006*clockT,h*3.1),.6).b;
  light+=vec3(1.1,.136,.082)*loops*1.8*exp(-h*5.3)*(.35+totality);
  light*=smoothstep(.98,1.01,r)*(1.-smoothstep(2.1,3.0,h));
 }
 light*=1.-occ;
 // A small light source on the last uncovered limb produces the diamond
 // ring. Narrow valleys along the lunar edge break it into separate beads.
 float delta=abs(offset)-(lunar-1.);
 float strength=bell((delta-.012)/.024)*smoothstep(.009,.036,abs(offset));
 if(strength>.0001){
  vec2 source=sign(-offset)*dir;
  vec2 b=p-source*1.002;
  float d=length(b);
  float sx=dot(b,vec2(.996,.089)),sy=dot(b,vec2(-.089,.996));
  float z=2.51*exp(-22.*d)+.55*exp(-5.8*d)+.24*exp(-2.*d);
  z+=.64*exp(-abs(sy)*172.-abs(sx)*2.65)+.38*exp(-abs(sx)*137.-abs(sy)*4.8);
  z+=.21*exp(-abs(.71*sx+.71*sy)*142.-d*6.);
  light+=vec3(1.,.858,.647)*strength*z;
  light+=vec3(.38,.66,1.2)*strength*.67*exp(-d*13.);
  float beads=pow(.5+.5*sin(ma*102.+sin(ma*47.)*4.),7.);
  light+=vec3(1.,.60,.32)*bell((r-1.002)*100.)*bell(edge*150.)*(.76+2.6*beads)*smoothstep(.018,.03,abs(offset));
 }
 float fade=1.-smoothstep(2.35,3.46,abs(offset));
 outColor=vec4(light+occ*face*fade,occ*fade)*opacity;
}