#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform sampler2D sky;
uniform vec2 crop,offset,star;
uniform float focus,detail,aspect,glow,clean,shadow;
void main(){
 vec2 st=(uv-.5)*crop+offset+.50;
 vec3 c=texture(sky,st).rgb;
 vec2 p=(uv-star)*vec2(aspect,1.);
 float r=length(p);
 vec3 ambient=vec3(.80,.284,.087)*(.24*exp(-r*8.)+.12*exp(-r*4.1));
 float arc=abs(p.y+.13*p.x);
 vec3 disk=vec3(.39,.175,.067)*exp(-arc*12.)*exp(-abs(p.x)*4.5);
 vec3 belt=vec3(.17,.165,.20)*exp(-arc*6.)*exp(-abs(p.x)*1.9);
 vec3 rays=vec3(1.,.50,.18)*exp(-arc*385.)*.084*exp(-abs(p.x)*3.7);
 c=(c+(ambient+disk+.22*belt+rays)*glow)*(1.-.285*focus);
 c*=1.-.608*shadow;
 c+=vec3(.003,.005,.018);
 c*=1.-.27*smoothstep(.27,.81,length(uv-.5));
 c*=1.-.33*smoothstep(.73,1.,uv.y)*(1.-clean);
 c*=1.-.28*(1.-smoothstep(.0,.23,uv.y))*(1.-clean);
 float mask=mix(smoothstep(.47,.80,uv.x),smoothstep(.21,.62,uv.y),1.-smoothstep(.97,1.29,aspect));
 c*=1.-.69*detail*mask;
 c+=vec3(.011,.022,.046)*detail*mask;
 outColor=vec4(c,1.);
}