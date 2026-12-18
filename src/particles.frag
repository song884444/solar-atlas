#version 300 es
precision highp float;
in vec4 light;
out vec4 outColor;
void main(){
 vec2 d=gl_PointCoord-.5;
 float profile=1.-smoothstep(.14,.5,length(d));
 float a=profile*light.w;
 outColor=vec4(light.rgb*a,0.);
}