// A picture made here, from nothing but a number: a sky, a sea, hills in fog, flowers out of focus, lights at night, or folds of light.
// It is painted in the five colors of a look, and then goes through the haze like a photo (haze.js). The same number is always the same picture, in any size.
export const SCENES = ['sky', 'sea', 'hills', 'flowers', 'lights', 'folds'];
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 size; uniform vec3 low, mid, high, other, leak; uniform float seed; uniform int scene;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float r(float n){ return hash(vec2(n*7.13+seed*913.7,n*3.7+seed*377.1)); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
const mat2 T=mat2(.8,.6,-.6,.8);
float fog(vec2 p,int n){ float v=0.,a=.5; for(int i=0;i<n;i++){ v+=a*noise(p); p=T*p*2.03+7.3; a*=.5; } return v; }
vec3 ramp(float t){ t=clamp(t,0.,1.); return t<.5?mix(low,mid,smoothstep(0.,1.,t*2.)):mix(mid,high,smoothstep(0.,1.,t*2.-1.)); }
vec3 screen(vec3 a,vec3 b){ return 1.-(1.-a)*(1.-b); }
// The colors of the air at a height: dark on top, the light near the ground.
vec3 air(float y,float side){ vec3 c=mix(mix(low,other,.45),other,smoothstep(1.,.62,y)); c=mix(c,mid,smoothstep(.75,.3,y+side*.12)); return mix(c,mix(leak,high,.45),smoothstep(.32,.0,y)*.85); }
vec3 clouds(vec2 p,float y,vec2 sun,float much){
  float k=r(1.)*40.; vec2 q=vec2(p.x*(.7+r(2.)*.6)+k,p.y*(2.6+r(3.)*1.4)+p.x*(r(4.)-.5)*1.3);
  vec2 w=vec2(fog(q*1.1+3.,4),fog(q*1.1+19.,4)); float d=fog(q*1.5+w*2.3,7), e=fog(q*1.5+w*2.3+vec2(.05,.12),5);
  float near=length((p-sun)*vec2(.8,1.25)), light=exp(-near*near*2.6);
  vec3 c=air(y,w.x-.5); float body=smoothstep(.42,.68,d)*much, edge=clamp((d-e)*5.+.45,0.,1.);
  vec3 lit=mix(mix(low,other,.5),mix(mid,high,.35+.5*light),edge);
  c=mix(c,lit,body*.85); c=screen(c,mix(leak,high,.5)*light*.62); return screen(c,high*exp(-near*near*26.)*.45);
}
// A flower right in front of the lens: a few big petals, each with its own light, and nothing sharp in it.
vec3 petals(vec3 c,vec2 p,float i,float far){
  vec2 at=vec2((r(i+.1)-.5)*size.x/size.y*1.15,(r(i+.2)-.5)*1.1); float big=mix(.42,.7,r(i+.3))*mix(1.,.6,far), a0=r(i+.6)*6.3, tilt=.5+.4*r(i+.5);
  vec2 q=p-at; q=mat2(cos(a0),sin(a0),-sin(a0),cos(a0))*q; q.y/=tilt; q+=(vec2(noise(q*2.6+i),noise(q*2.6+i+9.))-.5)*.16;
  float d=length(q)/big, a=atan(q.y,q.x), n=5.;
  for(int k=0;k<5;k++){ float f=float(k), mid1=(f+.5*step(2.5,f))*6.2832/n*2., da=abs(mod(a-mid1+3.1416+r(i+f)*.4,6.2832)-3.1416);
    float w=.95*sin(clamp(d*1.75+.12,0.,3.1416)), soft=mix(.22,.42,far), in1=smoothstep(w,w-soft*2.,da)*smoothstep(1.55,1.05,d+.1*da);
    float curl=smoothstep(0.,1.,da/max(w,.01)), t=.3+.42*smoothstep(.0,1.25,d)+.2*(1.-curl)-.16*sin(f*2.1+i); vec3 tint=mix(ramp(t),mix(other,high,clamp(t-.05,0.,1.)),step(.6,r(i+.8))*.8);
    c=mix(c,tint,in1*mix(.8,.55,far)); c=screen(c,mix(leak,high,.6)*in1*pow(1.-curl,3.)*smoothstep(.3,1.2,d)*.22); }
  return mix(c,low,smoothstep(.34,.0,d)*.55);
}
void main(){
  float wide=size.x/size.y; vec2 p=vec2((uv.x-.5)*wide,uv.y-.5); float y=uv.y; vec3 c;
  vec2 sun=vec2((r(5.)-.5)*wide*.75,mix(-.28,.12,r(6.)));
  if(scene==0) c=clouds(p,y,sun,1.);
  else if(scene==1){
    float line=mix(.3,.46,r(7.)), h=y-line; sun.y=line-.5+.035+r(6.)*.1;
    if(h>0.) c=clouds(p,h/(1.-line)*.95+.02,sun,.75);
    else { float z=-h/line, depth=1./(z+.035); vec2 q=vec2(p.x*depth*.9,depth*2.2)+r(8.)*30.;
      float wave=fog(vec2(p.x*7./(z*1.6+.12),z*46./(z*1.4+.25)+r(9.)*50.),4)-.47, swell=noise(vec2(p.x*2.2+wave,z*9.+r(9.)*9.))-.5;
      float up=clamp(z*.8+wave*.42*(z+.12)+.03,0.,1.); vec3 back=clouds(vec2(p.x+wave*.12*(z+.2),line-.5+up*.5),up*.95+.02,sun,.55);
      c=back*mix(.92,.52,z); float path=exp(-pow((p.x-sun.x)/(.035+z*.2),2.)); c=screen(c,mix(leak,high,.6)*path*smoothstep(-.02,.3,wave+swell*.3)*(1.-z*.45)*.95);
      c=mix(c,low,smoothstep(.02,-.3,wave+swell*.35)*z*.6); }
    c=screen(c,mix(leak,high,.4)*exp(-h*h*900.)*.35);
  }
  else if(scene==2){
    sun.y=mix(.0,.22,r(6.)); c=clouds(p,clamp(y*.95-.12,0.,1.),sun,.6);
    for(int i=0;i<6;i++){ float f=float(i)/5., base=mix(.56,.06,pow(f,.85)), x=p.x*mix(1.1,2.1,f)+r(20.+f*9.)*50.;
      float top=base+(fog(vec2(x,f*7.+seed*20.),6)-.48)*mix(.24,.36,f)+(noise(vec2(x*.7,f*3.))-.5)*.14;
      float soft=mix(.004,.012,f), on=smoothstep(top+soft,top-soft,y), down=(top-y)/.34;
      vec3 body=mix(mix(mid,other,.25+.5*f),low,smoothstep(.0,1.,f)*.92), mist=mix(mix(leak,high,.45),mid,f*.7);
      body=mix(body,mist,smoothstep(.05,1.,down+fog(vec2(x*.8,y*5.+f*8.),4)*.7-.25)*(1.-f*.82)*.85); body=screen(body,mix(leak,high,.4)*exp(-pow((p.x-sun.x)*1.6,2.))*smoothstep(.09,0.,top-y)*(1.-f)*.4);
      c=mix(c,body,on); }
  }
  else if(scene==3){
    float d=fog(p*1.5+r(1.)*30.,4); c=mix(mix(low,mix(low,other,.7),smoothstep(.3,.7,d)),mid,smoothstep(.45,.85,fog(p*1.1+r(2.)*30.,3))*.6);
    for(int i=0;i<4;i++) c=petals(c,p,30.+float(i),1.); for(int i=0;i<3;i++) c=petals(c,p,50.+float(i),0.);
  }
  else if(scene==4){
    // A city far away, at night, through a wet window.
    float line=mix(.3,.5,r(3.)), d=fog(p*vec2(1.2,2.2)+r(1.)*30.,5); c=mix(low*.7,mix(low,other,.75),smoothstep(.95,.25,y+(d-.5)*.7)); c=mix(c,mid,exp(-pow((y-line+(d-.5)*.18)*3.2,2.))*.72); c=screen(c,mix(leak,high,.3)*exp(-pow((y-line)*9.,2.))*.4*smoothstep(.25,.75,noise(vec2(p.x*2.6+r(4.)*40.,.5))));
    for(int i=0;i<70;i++){ float f=float(i), k=r(100.+f), big=mix(.02,.085,k*k)*(1.+1.4*step(.93,k)), off=(r(300.+f)+r(340.+f)+r(380.+f)-1.5)*.32;
      float group=noise(vec2(r(200.+f)*7.+r(5.)*30.,3.5)); vec2 at=vec2((r(200.+f)-.5)*wide*1.2,line-.5+off*(.35+k)); float dd=length(p-at)/big;
      float disc=(1.-smoothstep(.62,1.06,dd))*(.7+.3*smoothstep(.2,.9,dd)), pick1=r(500.+f); vec3 t=pick1<.45?mix(leak,high,.35):pick1<.75?mix(mid,high,.3):mix(other,high,.3);
      c=screen(c,t*disc*smoothstep(.25,.7,group)*mix(.62,.16,smoothstep(.02,.1,big))); c=screen(c,t*exp(-dd*dd*.22)*.07*group);
      float under=smoothstep(.0,-.08,p.y-at.y)*exp((p.y-at.y)*4.5)*exp(-pow((p.x-at.x+(noise(vec2(p.y*26.,f))-.5)*.03)/(big*.75),2.)); c=screen(c,t*under*.13*group); }
  }
  else {
    // Cloth in slow light: wide folds, one long bright side and one dark one each.
    float a=mix(.35,1.2,r(1.))*(r(4.)<.5?1.:-1.); vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p*mix(.75,1.15,r(2.))+r(3.)*30.;
    float n1=fog(vec2(q.x*.8,q.y*.45),3), n2=fog(vec2(q.x*1.7+n1*2.,q.y*.5+4.),3), h=q.x*7.+n1*11.+n2*3.2, s1=sin(h), s2=sin(h*2.3+n2*6.+q.y*1.2), deep=.5+.5*s1*.82+.09*s2*(1.-abs(s1));
    float side=.5+.5*cos(h+.5); float t=.05+.62*pow(deep,1.35)+.16*side*deep; vec3 one=ramp(t), two=mix(low,mix(other,high,deep*deep*.75),pow(deep,1.1)); c=mix(one,two,smoothstep(.36,.66,fog(q*.55+r(6.)*20.,3)));
    c=screen(c,mix(leak,high,.55)*pow(deep,7.)*.42*smoothstep(.3,.7,n2)); c*=mix(.5,1.,smoothstep(-.1,.5,deep));
  }
  o=vec4(clamp(c+(hash(uv*size)-.5)/160.,0.,1.),1.);
}`;

// makeDream().draw({ look, seed, scene }, width, height) gives a canvas to hang. It is always the same canvas.
export function makeDream() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); gl.bindVertexArray(gl.createVertexArray());
  const at = (n) => gl.getUniformLocation(p, n);
  return {
    canvas,
    draw({ look, seed, scene }, width, height) {
      canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); gl.useProgram(p);
      ['low', 'mid', 'high'].forEach((n, i) => gl.uniform3fv(at(n), hex(look.sky[i]))); gl.uniform3fv(at('other'), hex(look.other)); gl.uniform3fv(at('leak'), hex(look.leak));
      gl.uniform2f(at('size'), width, height); gl.uniform1f(at('seed'), seed); gl.uniform1i(at('scene'), SCENES.indexOf(scene)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
