#version 300 es
precision highp float;
layout(location=0) in vec2 point;
layout(location=1) in vec4 tone;
layout(location=2) in float edge;
uniform vec2 screen;
out vec4 color;
out float distance;
void main(){
 gl_Position=vec4((point/screen-.5)*vec2(2.,-2.),0.,1.);
 color=tone;distance=edge;
}