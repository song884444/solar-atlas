#version 300 es
precision highp float;
in vec4 color;
in float distance;
out vec4 outColor;
void main(){
 float a=(1.-smoothstep(.0,1.,abs(distance)))*color.a;
 outColor=vec4(color.rgb*a,a*.35);
}