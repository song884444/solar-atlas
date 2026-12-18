#version 300 es
precision highp float;
layout(location=0) in vec4 item;
layout(location=1) in vec3 tint;
uniform vec2 screen;
uniform float px;
out vec4 light;
void main(){
 gl_Position=vec4((item.xy/screen-.5)*vec2(2.,-2.),0.,1.);
 gl_PointSize=max(1.,item.z*px);
 light=vec4(tint,item.w);
}