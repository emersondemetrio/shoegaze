// A picture made here, from nothing but a number: a sky, a sea, hills in fog, flowers out of focus, lights at night, folds of light,
// or what this music is made with: a hollow guitar, its strings, pedals in the dark, hair over a face. And smears, which are nothing at all.
// It is painted in the five colors of a look, and then goes through the haze like a photo (haze.js). The same number is always the same picture, in any size.
export const SCENES = ['sky', 'sea', 'hills', 'flowers', 'lights', 'folds', 'strings', 'hair', 'pedals', 'smear', 'hollow'];
// Shoegazy: the guitars, the pedals and the hair. Without it only places, light and cloth. The smears are in both.
const GEAR = ['strings', 'hair', 'pedals', 'hollow'];
export const scenesOf = (shoegazy) => SCENES.filter((s) => s === 'smear' || GEAR.includes(s) === shoegazy);
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 size; uniform vec3 low, mid, high, other, leak; uniform float seed; uniform int scene;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float r(float n){ return hash(vec2(n*7.13+seed*913.7,n*3.7+seed*377.1)); }
float square(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
// Simplex noise, from 0 to 1: it lies on triangles, so it flows and no squares show. The first six scenes stay with the calm one.
vec2 way(vec2 i){ float a=hash(i)*6.2832; return vec2(cos(a),sin(a)); }
float simplex(vec2 p){ vec2 i=floor(p+(p.x+p.y)*.36602540), a=p-i+(i.x+i.y)*.21132487, k=a.x>a.y?vec2(1,0):vec2(0,1), b=a-k+.21132487, c=a-.57735027;
  vec3 h=max(.5-vec3(dot(a,a),dot(b,b),dot(c,c)),0.); h*=h; h*=h; return clamp(.5+49.*dot(h,vec3(dot(a,way(i)),dot(b,way(i+k)),dot(c,way(i+1.)))),0.,1.); }
const mat2 T=mat2(.8,.6,-.6,.8);
float noise(vec2 p){ return scene<6?square(p):simplex(p); }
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
mat2 spin(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
float box(vec2 p,vec2 b,float k){ vec2 d=abs(p)-b+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
float stick(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float melt(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
// The strings of a guitar, right before the lens, while they still shake.
vec3 strings(vec2 p){
  float a=mix(.25,.95,r(1.))*(r(2.)<.5?1.:-1.), big=mix(.55,.95,r(3.)); vec2 q=spin(a)*(p-vec2((r(4.)-.5)*.12,(r(5.)-.5)*.2))/big;
  q.x+=q.y*q.y*.05; float off=abs(q.y-(r(6.)-.5)*.3), blur=.004+off*off*.075;
  float shine=fog(q*vec2(1.1,.7)+r(7.)*20.,4); vec3 c=mix(mix(low,mid,.25),mix(mid,other,.35),smoothstep(.3,.72,shine+q.x*.35)); c=screen(c,mix(leak,high,.4)*pow(smoothstep(.35,.9,shine),2.)*.45);
  // Another paint beyond a curved edge.
  float edge=q.x-.36-.1*sin(q.y*2.6+r(8.)*6.); c=mix(c,mix(low,other,.45+.3*shine),smoothstep(-.02,.03+blur,edge)); c=screen(c,high*exp(-pow((edge-.01)/(.012+blur),2.))*.3);
  for(int k=0;k<2;k++){ float f=float(k), at=mix(-.42,.34,f)+(r(9.+f)-.5)*.14, d=box(q-vec2(0.,at),vec2(.31,.085),.05), s=.01+blur;
    c=mix(c,c*.35,smoothstep(.07,-.03,d-.01)*.6); c=mix(c,mix(low*.8,mix(low,other,.5),smoothstep(-.1,.1,q.y-at)+.25*shine),smoothstep(s,-s,d)); c=screen(c,mix(high,leak,.3)*exp(-pow((d+.006)/(s*.8),2.))*.34*smoothstep(-.1,.12,q.y-at));
    for(int i=0;i<6;i++){ float g=length(q-vec2((float(i)-2.5)*.088,at))/.024, t=s/.024; c=mix(c,mix(mid,high,.35+.5*smoothstep(-.02,.02,q.y-at)),smoothstep(1.+t,1.-t,g)*.85); } }
  for(int i=0;i<6;i++){ float f=float(i), x=q.x-(f-2.5)*.088, swing=.003+.024*pow(r(20.+f),2.)*(.35+.65*cos(q.y*1.7+f)), thick=.0035+.0016*abs(5.-f)*.5;
    float w=thick+blur, in1=smoothstep(swing+w*1.6,swing*.7,abs(x)), rim=exp(-pow((abs(x)-swing)/w,2.)), core=in1*thick/(thick+swing*.8+blur*.55);
    float lit=.45+.75*smoothstep(.3,.75,noise(vec2(f*3.7+r(30.)*9.,q.y*2.6))); c=mix(c,c*.45,.5*smoothstep(w+.012,0.,abs(x+.022)-swing)*core); c=screen(c,mix(high,leak,.2)*(core*.9+rim*.4*thick/(thick+blur*.7))*lit); }
  return screen(c,mix(leak,high,.35)*exp(-dot(p-vec2((r(40.)-.5)*.5,(r(41.)-.5)*.9),p-vec2((r(40.)-.5)*.5,(r(41.)-.5)*.9))*7.)*.5);
}
// Long hair over a face that looks down, with the light behind it.
vec3 hair(vec2 p){
  float side=r(1.)<.5?1.:-1., big=mix(.8,1.1,r(2.)); vec2 q=p/big; q.x*=side; q+=vec2((r(3.)-.5)*.12,(r(4.)-.5)*.14);
  float air=fog(q*1.2+r(5.)*30.,4); vec3 back=mix(mix(mid,other,smoothstep(.3,.7,air)),mix(leak,high,.55),smoothstep(.55,-.1,length(q-vec2(-.34,.12)))*.9);
  // The face: one cheek in the light, and the rest gone.
  vec2 f=spin(-.3)*(q-vec2(-.03,-.03)); float d=length(f/vec2(.2,.27))-1.; d=melt(d,length((f-vec2(-.03,-.2))/vec2(.11,.13))-1.,.35);
  vec3 skin=mix(mix(low,mid,.55),mix(mid,high,.75),smoothstep(.14,-.2,f.x+f.y*.18)); skin=mix(skin,low,.42*exp(-dot((f-vec2(-.075,.03))/vec2(.062,.022),(f-vec2(-.075,.03))/vec2(.062,.022)))); skin=mix(skin,mix(mid,leak,.5),.5*exp(-dot((f-vec2(-.1,-.145))/vec2(.045,.018),(f-vec2(-.1,-.145))/vec2(.045,.018))));
  vec3 c=mix(back,skin,smoothstep(.1,-.1,d));
  // The hair falls from the crown, in locks, and every lock in threads.
  for(int k=0;k<3;k++){ float z=float(k); vec2 crown=vec2(.03+z*.015,mix(.34,.5,r(8.))+.03*z); float drop=crown.y-q.y, fall=max(drop,0.);
    float u=(q.x-crown.x-(noise(vec2(q.y*1.9+z*5.,r(6.)*30.+z))-.5)*.16*fall*2.)/(.1+.3*smoothstep(-.3,.5,drop)+.06*fall);
    float lock=noise(vec2(u*3.4+z*17.+r(7.)*20.,fall*.9+z)), thread=noise(vec2(u*34.+z*31.+lock*3.,fall*1.5)), fine=noise(vec2(u*95.+z*13.+lock*5.,fall*2.2));
    float cap=smoothstep(.2,-.02,length((q-crown+vec2(0.,.07))/vec2(1.05,1.))-.2), sides=smoothstep(1.25,.85,abs(u)+(lock-.5)*.7), part=smoothstep(.1,.42,lock+.35*(thread-.5)+.55*smoothstep(-.35,.5,u)+.16*z-.2-.25*smoothstep(.35,.9,fall));
    float long1=smoothstep(1.02,.55,fall+(lock-.5)*.5+(thread-.5)*.2), on=max(cap*.95,sides*part*long1*step(0.,drop+.12))*mix(.95,.72,z*.5);
    float ring=exp(-pow((fall-.13-.05*sin(u*2.)-(lock-.5)*.1)/.085,2.))+.55*exp(-pow((fall-.52-(lock-.5)*.3)/.13,2.)), rim=smoothstep(.35,1.15,-u)*.9;
    vec3 tint=mix(low*.75,mix(low,other,.55),thread*.75); tint=mix(tint,mix(mid,leak,.35),smoothstep(.35,.85,fine)*(.22+.5*rim)); tint=screen(tint,mix(high,leak,.35)*(ring*.55+rim*.6)*smoothstep(.3,.8,thread*.6+fine*.5)*.8);
    c=mix(c,tint,clamp(on*(.72+.5*(thread*.5+fine*.5)),0.,1.)); }
  return screen(c,mix(leak,high,.45)*smoothstep(.6,0.,length(q-vec2(-.3,.1)))*.62);
}
// A hollow guitar: the pale wood, its two long holes, the strings and the arm that bends them.
vec3 hollow(vec2 p){
  float a=mix(.3,.85,r(1.))*(r(2.)<.5?1.:-1.), big=mix(.72,1.05,r(3.)); vec2 q=spin(a)*p/big+vec2((r(4.)-.5)*.34,mix(-.16,.12,r(5.))); float off=abs(q.y+(r(6.)-.5)*.3), blur=.004+off*off*.06, s=.004+blur;
  float air=fog(p*1.4+r(7.)*30.,4), glow=fog(q*vec2(1.2,.8)+r(8.)*20.,4); vec3 c=mix(mix(low,other,.45),mid,smoothstep(.35,.75,air)*.75);
  float d=melt(length((q-vec2(0.,-.24))/vec2(1.12,1.))-.4,length((q-vec2(0.,.24))/vec2(1.12,1.))-.27,.16); d=max(d,.1-length(q-vec2(.16,.53))); d=max(d,.1-length(q-vec2(-.16,.53)));
  c=mix(c,c*.45,smoothstep(.1,-.02,d)*.7); float lit=smoothstep(.2,.8,glow+.55*(q.y*.5-q.x*.7)+.12);
  vec3 wood=mix(mix(mid,other,.35),mix(mid,high,.9),.25+.75*lit); wood=mix(wood,mix(low,mid,.6),smoothstep(-.09,.0,d)*.5); c=mix(c,wood,smoothstep(s,-s,d)); c=screen(c,mix(high,leak,.35)*exp(-pow((d+.012)/(.004+blur),2.))*.5);
  // The holes, and the dark inside.
  for(int k=-1;k<=1;k+=2){ float m=float(k); vec2 h=vec2(q.x*m,q.y)-vec2(.235,-.13); h=spin(-.16)*h; float t=clamp(h.y/.15,-1.,1.), x=h.x-.034*sin(t*2.5), hole=abs(x)-(.0125*(1.-t*t)+.0035); hole=max(hole,abs(h.y)-.15);
    hole=min(hole,min(length(h-vec2(.005,.147))-.0165,length(h-vec2(-.005,-.147))-.0195)); c=screen(c,high*exp(-pow((hole-.006)/(.004+blur*.8),2.))*.4); c=mix(c,low*.55,smoothstep(s,-s,hole)*.92); }
  // The neck with its frets, two pickups, the bridge.
  float n=box(q-vec2(0.,.72),vec2(.043,.47),.004); c=mix(c,c*.5,smoothstep(.05,-.01,n)*.6); c=mix(c,mix(low,mid,.28),smoothstep(s,-s,n)); float fret=abs(fract(q.y*15.)-.5)/15.; c=screen(c,high*exp(-pow((fret-.033)/(.0015+blur*.5),2.))*.35*smoothstep(s,-s,n));
  for(int k=0;k<2;k++){ float y=k==0?.17:-.02; float u=box(q-vec2(0.,y),vec2(.058,.03),.008); c=mix(c,c*.5,smoothstep(.03,-.01,u)*.6); c=mix(c,mix(mix(mid,leak,.5)*.72,high,.1+.5*lit),smoothstep(s,-s,u)); float in1=box(q-vec2(0.,y),vec2(.046,.018),.004); c=mix(c,low*.8,smoothstep(s,-s,in1)*.85); }
  float br=box(q-vec2(0.,-.16),vec2(.06,.012),.006); c=mix(c,c*.5,smoothstep(.03,-.01,br)*.6); c=mix(c,mix(leak,high,.6),smoothstep(s,-s,br)*.9);
  float tail=box(q-vec2(0.,-.47),vec2(.05+.25*max(-q.y-.4,0.)*.3,.12),.02); c=mix(c,c*.5,smoothstep(.04,-.01,tail)*.6); c=mix(c,mix(mix(mid,leak,.5)*.7,high,.08+.6*smoothstep(-.06,.06,q.x+(glow-.5)*.2)),smoothstep(s,-s,tail)); float roll=abs(q.y+.35)-.011; c=mix(c,mix(leak,high,.75),smoothstep(s,-s,max(roll,abs(q.x)-.07)));
  for(int i=0;i<6;i++){ float x=q.x-(float(i)-2.5)*.0145, w=.0011+blur*.55; float on=exp(-x*x/(w*w))*.0019/(.0011+blur*.45); c=mix(c,c*.5,smoothstep(.006,0.,abs(x+.0045))*.6*step(-.35,q.y)*step(d,0.)); c=screen(c,high*min(on,1.)*.85*step(-.35,q.y)); }
  // The arm.
  vec2 m1=vec2(.055,-.37), m2=vec2(.14,-.27), m3=vec2(.15,-.07); float arm=melt(stick(q,m1,m2)-.0085,stick(q,m2,m3)-.0095,.03), under=melt(stick(q+vec2(-.012,.014),m1,m2)-.008,stick(q+vec2(-.012,.014),m2,m3)-.009,.03); c=mix(c,c*.55,smoothstep(.018,-.006,under)*.6); c=mix(c,mix(mix(mid,leak,.5)*.6,high,smoothstep(-.001,-.009,arm)),smoothstep(s,-s,arm));
  for(int k=0;k<3;k++){ vec2 o=q-(k==0?vec2(.2,-.44):k==1?vec2(.27,-.36):vec2(.215,.17)); float w=length(o)-.021; c=mix(c,c*.5,smoothstep(.02,-.01,length(o+vec2(-.008,.01))-.021)*.6); c=mix(c,mix(mix(mid,leak,.5)*.6,high,smoothstep(-.02,.025,o.y-o.x)),smoothstep(s,-s,w)); }
  return screen(c,mix(leak,high,.4)*exp(-dot(p-vec2((r(40.)-.5)*.5,(r(41.)-.5)*.9),p-vec2((r(40.)-.5)*.5,(r(41.)-.5)*.9))*6.)*.42);
}
// A pedalboard in the dark: knobs, switches, and the small lights that are on.
vec3 pedals(vec2 p){
  float a=(r(1.)-.5)*.7; vec2 q=spin(a)*p; float near=1.-q.y*.42; q=vec2(q.x,q.y)*near*mix(1.9,2.7,r(2.))+r(3.)*20.; float off=abs(p.y-(r(4.)-.5)*.4), blur=.012+off*off*.16; float damp=fog(p*2.+r(5.)*20.,4);
  vec3 c=mix(low*.55,mix(low,other,.35),smoothstep(.35,.75,damp)*.7); vec2 size=vec2(.52,.86), id=floor(q/size);
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=id+vec2(i,j); float h=hash(k+seed*77.), h2=hash(k+seed*31.+9.); vec2 m=q-(k+.5)*size-vec2(h-.5,h2-.5)*.06; m=spin((h2-.5)*.14)*m; float d=box(m,vec2(.2,.35),.035), on=smoothstep(blur,-blur,d);
    vec3 paint1=h<.34?mix(low,mid,.55):h<.62?mix(low,other,.75):h<.82?mix(mid,leak,.4):mix(low,high,.3); float top=smoothstep(-.4,.4,m.y); c=mix(c,c*.4,smoothstep(.09,-.02,d)*.7); c=mix(c,paint1*mix(.28,.72,top)*(.75+.5*damp),on); c=screen(c,mix(high,mid,.3)*exp(-pow((d+.012)/(.01+blur*.8),2.))*.24*top*on);
    float n=h2<.5?2.:3.; for(int t=0;t<3;t++){ float ft=float(t); if(ft>=n) break; vec2 o=m-vec2((ft-(n-1.)*.5)*(n>2.5?.12:.18),.2); float w=length(o)/(n>2.5?.045:.062), sb=blur/.055, turn=hash(k+ft*3.1+seed)*4.6-2.3; c=mix(c,low*.35+mid*.12*smoothstep(1.,-1.,w-o.y*9.),smoothstep(1.+sb,1.-sb,w)); c=screen(c,high*smoothstep(.16+sb*.5,0.,abs(dot(o,vec2(cos(turn),sin(turn))))/.055)*step(0.,dot(o,vec2(-sin(turn),cos(turn))))*smoothstep(1.,.7,w)*.55); }
    float foot=length(m-vec2(0.,-.21))/.05, sb=blur/.05; c=mix(c,mix(mix(low,mid,.5),high,smoothstep(-.05,.05,m.y+.21+m.x*.4)*.75),smoothstep(1.+sb,1.-sb,foot)*.9); }
  // Cables.
  for(int i=0;i<3;i++){ float f=float(i), x=p.x-(r(20.+f)-.5)*.7-(noise(vec2(p.y*1.5+f*4.,r(23.+f)*20.))-.5)*.7, w=.008+blur*.5; c=mix(c,low*.4,smoothstep(w+.006,w*.3,abs(x))*.85); c=screen(c,mid*exp(-pow((x+.004)/(.003+blur*.35),2.))*.22); }
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 k=id+vec2(i,j); float h=hash(k+seed*77.), h2=hash(k+seed*31.+9.), live=step(.5,hash(k+seed*53.+4.)); vec2 m=q-(k+.5)*size-vec2(h-.5,h2-.5)*.06; m=spin((h2-.5)*.14)*m-vec2(0.,-.02); float d=length(m), rad=.016+blur*1.5; vec3 t=h2<.68?leak:mix(other,high,.35);
    c=screen(c,live*(mix(t,high,.55)*smoothstep(rad*1.15,rad*.75,d)*mix(1.,.6,smoothstep(.02,.06,blur))+t*(exp(-d*d*50.)*.55+exp(-d*d*7.)*.2))); }
  return screen(c,mix(mid,other,.5)*smoothstep(.2,.9,damp)*.2);
}
// No picture at all: colors pulled along slow currents, heard again and again, with one burnt spot.
float deep1(vec2 p){ return noise(p*1.15+r(1.)*40.)+.35*noise(p*2.9+r(2.)*40.); }
vec3 wash1(vec2 p){ float a=noise(p*1.5+r(3.)*30.), b=noise(p*1.1+r(4.)*30.+a), d=noise(p*2.3+r(5.)*30.); vec3 c=mix(low,mid,smoothstep(.32,.6,a)); c=mix(c,other,smoothstep(.48,.72,b)*.85); c=mix(c,leak,smoothstep(.6,.78,d)*.7); return mix(c,high,smoothstep(.66,.9,a*.6+d*.5)*.9); }
vec3 smears(vec2 p){
  vec3 all=vec3(0.); float sum=0.; vec2 drift1=vec2(r(6.)-.5,(r(7.)-.5)*.6); float hard=mix(.006,.017,r(8.));
  for(int e=0;e<3;e++){ float f=float(e); vec2 q=p*(1.-f*.13)+drift1*f*.13; vec3 c=vec3(0.); float n=0., thread=0.;
    for(int dir=-1;dir<=1;dir+=2){ vec2 w=q; for(int i=0;i<12;i++){ float h=.01; vec2 g=vec2(deep1(w+vec2(0,h))-deep1(w-vec2(0,h)),deep1(w-vec2(h,0))-deep1(w+vec2(h,0)))/(2.*h); g=g/(length(g)+.35)+vec2(.15,.5); w+=g*hard*1.33*float(dir); float k=1.-float(i)/13.; c+=wash1(w)*k; thread+=noise(w*vec2(30.,30.)+f*9.)*k; n+=k; } }
    c/=n; thread=thread/n-.5; c*=1.+thread*.7; c=screen(c,mix(high,leak,.4)*smoothstep(.06,.25,thread)*.16); float k=pow(.55,f); all=e==0?c:screen(all*(1.-.1*f),c*k*.55); }
  vec2 b=p-vec2((r(9.)-.5)*.5,(r(10.)-.5)*.8); float burn=exp(-dot(b,b)*mix(9.,24.,r(11.))*(.6+.9*noise(p*3.+r(12.)*9.))); all=screen(all,leak*burn*.75); return screen(all,high*pow(burn,2.6)*.95);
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
  // On a wide screen the camera comes closer.
  else if(scene==6) c=strings(wide>1.?p*.62:p);
  else if(scene==7) c=hair(wide>1.?p*.55+vec2(0.,.04):p);
  else if(scene==8) c=pedals(p);
  else if(scene==9) c=smears(p);
  else if(scene==10) c=hollow(wide>1.?p*.55:p);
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
      // A smear is a lot of work and has no edges, so it is made small. Whoever shows it makes it big.
      if (scene === 'smear') { const k = Math.min(1, 900 / Math.max(width, height)); width = Math.round(width * k); height = Math.round(height * k); }
      canvas.width = width; canvas.height = height; gl.viewport(0, 0, width, height); gl.useProgram(p);
      ['low', 'mid', 'high'].forEach((n, i) => gl.uniform3fv(at(n), hex(look.sky[i]))); gl.uniform3fv(at('other'), hex(look.other)); gl.uniform3fv(at('leak'), hex(look.leak));
      gl.uniform2f(at('size'), width, height); gl.uniform1f(at('seed'), seed); gl.uniform1i(at('scene'), SCENES.indexOf(scene)); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
