// A picture made here, from nothing but a number. The number writes a score (score): which things are in it, what each one is like, where the camera stands,
// how they lie over each other, and how it was shot. Then the graphics card plays it, one layer after another. The same number is always the same picture.
// It is painted in the five colors of a look, and then goes through the haze like a photo (haze.js).
// shoegazy: the things this music is made with. Without it, only places, light, water and cloth. All the rest is the same.
// star: what the picture is of. behind and front: what can be there too. The numbers say how often.
const GEAR = { star: { guitar: 6, strings: 4, pedals: 4, hair: 4, neck: 2, knobs: 2, amp: 2, cables: 1, petals: 1 }, behind: { amp: 3, stripes: 3, smoke: 2, water: 1, skin: 2, cloth: 1, lights: 2 }, front: { hair: 4, cables: 2, lights: 2, beams: 3, smoke: 2, strings: 2, petals: 2, pedals: 1, guitar: 1 } };
const PLACES = { star: { sky: 3, water: 3, petals: 4, moon: 3, grass: 3, cloth: 2, lights: 2, glass: 1, rain: 1 }, behind: { sky: 4, water: 2, cloth: 2, smoke: 2, lights: 1 }, front: { petals: 3, grass: 3, lights: 2, beams: 2, rain: 2, smoke: 2, glass: 1, moon: 1 } };
// The numbers the painter knows them by.
const KINDS = ['ground', 'guitar', 'strings', 'neck', 'pedals', 'knobs', 'amp', 'cables', 'hair', 'skin', 'stripes', 'petals', 'water', 'beams', 'lights', 'smoke', 'sky', 'cloth', 'rain', 'moon', 'grass', 'glass'];
const SHOTS = ['shutter', 'echo', 'double', 'melt', 'burn', 'ribs', 'spin', 'drown', 'tape'];
const LIGHT = new Set(['cables', 'beams', 'lights', 'smoke', 'rain', 'moon', 'glass', 'water']); // what is only light, so it lies over the rest like light
const UP = new Set(['sky', 'grass', 'rain', 'hair', 'beams', 'amp']); // what has a top and a bottom

// The same number always gives the same row of numbers.
const row = (seed) => { let n = Math.floor(seed * 4294967295) >>> 0; return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function score(seed, shoegazy) {
  const any = row(seed), at = (a, b) => a + any() * (b - a), chance = (c) => any() < c, one = (list) => list[Math.floor(any() * list.length)];
  const bag = shoegazy ? GEAR : PLACES;
  const draw = (from, not) => { const some = Object.entries(from).filter(([k]) => !not.includes(k)); let n = any() * some.reduce((a, [, w]) => a + w, 0); return (some.find(([, w]) => (n -= w) < 0) ?? some[0])[0]; };
  const four = () => [any(), any(), any(), any()];
  // Which color plays which part. Dark stays dark and light stays light, or nothing could be seen.
  const paint = () => one([[0, 1, 2, 3, 4], [0, 3, 2, 1, 4], [0, 4, 2, 3, 1], [0, 1, 2, 4, 3], [0, 3, 2, 4, 1]]);
  const layer = (kind, mode, much, near) => ({ kind: KINDS.indexOf(kind), mode, much, colors: paint(), a: four(), b: four(), c: four(), seed: any(),
    turn: at(-3.14, 3.14) * (UP.has(kind) ? 0.12 : chance(0.3) ? 1 : 0.3), zoom: near * Math.pow(2, at(-0.5, 1)), x: at(-0.22, 0.22), y: at(-0.26, 0.26),
    warp: chance(0.22) ? at(0.015, 0.065) : 0, focus: [at(-0.3, 0.3), at(0, 6.28), at(0.005, 0.1), at(0.0015, 0.008)] });
  const star = draw(bag.star, []), things = [star], layers = [layer('ground', 0, 1, 1)];
  if (chance(0.5)) { const k = draw(bag.behind, things); things.push(k); layers.push(layer(k, 0, at(0.4, 0.95), at(0.9, 1.6))); }
  layers.push(layer(star, 0, 1, star === 'guitar' ? 0.62 : 1));
  if (chance(0.55)) { const k = draw(bag.front, things); things.push(k); layers.push(layer(k, LIGHT.has(k) ? 1 : chance(0.6) ? 0 : 3, at(0.55, 1), at(0.9, 1.9))); }
  // How it was shot: nothing to three things done to it, mostly a little, now and then far too much.
  const shots = [], pool = [...SHOTS], count = chance(0.12) ? 0 : chance(0.55) ? 1 : chance(0.8) ? 2 : 3;
  for (let i = 0; i < count; i++) { const k = one(pool); pool.splice(pool.indexOf(k), 1); shots.push({ kind: SHOTS.indexOf(k), much: (chance(0.15) ? at(0.55, 1) : at(0.12, 0.5)) / (i + 1) ** 0.5, a: four(), b: four(), seed: any() }); }
  return { star, things, layers, shots };
}
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; in vec2 uv; out vec4 o; uniform vec2 size; uniform sampler2D under; uniform int kind; uniform float seed, much; uniform vec4 a, b, c; uniform vec3 C[5];
#define low C[0]
#define mid C[1]
#define high C[2]
#define other C[3]
#define leak C[4]
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float r(float n){ return hash(vec2(n*7.13+seed*913.7,n*3.7+seed*377.1)); }
// Simplex noise, from 0 to 1: it lies on triangles, so it flows and no squares show.
vec2 way(vec2 i){ float t=hash(i)*6.2832; return vec2(cos(t),sin(t)); }
float noise(vec2 p){ vec2 i=floor(p+(p.x+p.y)*.36602540), x=p-i+(i.x+i.y)*.21132487, k=x.x>x.y?vec2(1,0):vec2(0,1), y=x-k+.21132487, z=x-.57735027;
  vec3 h=max(.5-vec3(dot(x,x),dot(y,y),dot(z,z)),0.); h*=h; h*=h; return clamp(.5+49.*dot(h,vec3(dot(x,way(i)),dot(y,way(i+k)),dot(z,way(i+1.)))),0.,1.); }
const mat2 T=mat2(.8,.6,-.6,.8);
float fog(vec2 p,int n){ float v=0.,m=.5; for(int i=0;i<n;i++){ v+=m*noise(p); p=T*p*2.03+7.3; m*=.5; } return v; }
vec3 screen(vec3 x,vec3 y){ return 1.-(1.-clamp(x,0.,1.))*(1.-clamp(y,0.,1.)); }
mat2 spin(float t){ return mat2(cos(t),sin(t),-sin(t),cos(t)); }
`;
const PAINT = `${HEAD}
uniform vec4 cam; uniform vec2 move; uniform vec4 focus; uniform int mode; // cam: turn, zoom, warp
float B; // how far out of focus this place is
float box(vec2 p,vec2 s,float k){ vec2 d=abs(p)-s+k; return length(max(d,0.))+min(max(d.x,d.y),0.)-k; }
float stick(vec2 p,vec2 x,vec2 y){ vec2 q=p-x,d=y-x; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float melt(float x,float y,float k){ float h=clamp(.5+.5*(y-x)/k,0.,1.); return mix(y,x,h)-k*h*(1.-h); }
float on(float d){ return smoothstep(B,-B,d); }
float rim(float d,float w){ float s=w+B*.7; return exp(-d*d/(s*s))*w/(w+B*.45); }
float fine(float d,float w){ float s=w+B*.8; return exp(-d*d/(s*s))*w/s; }
vec3 ramp(float t){ t=clamp(t,0.,1.); return t<.5?mix(low,mid,smoothstep(0.,1.,t*2.)):mix(mid,high,smoothstep(0.,1.,t*2.-1.)); }
float pick(float v,float n){ return floor(min(v,.9999)*n); }
// Metal: dark on one side, burning on the other.
vec3 metal(float t){ return mix(mix(low,mid,.45),mix(high,leak,.15),smoothstep(.1,.95,t)); }

vec4 guitar(vec2 q){
  // a: the body. b: what is on it. c: the paint.
  float shape=pick(a.x,4.), skew=shape==0.?mix(.1,.3,a.y):shape==1.?-.08*a.y:0.; q.x+=q.y*skew;
  float lo=mix(.31,.46,a.z), up=mix(.22,.36,a.w), wide=mix(.95,1.25,r(1.)), d=melt(length((q-vec2(0.,-.24))/vec2(wide,1.))-lo,length((q-vec2(0.,.24))/vec2(wide*.95,1.))-up,mix(.05,.26,r(2.)));
  float bite=mix(.07,.15,r(3.)), deep=mix(.44,.58,r(4.)); d=max(d,bite-length((q-vec2(.16+bite*.3,deep))*vec2(1.,.8))); if(shape!=2.) d=max(d,bite*.9-length((q+vec2(.16+bite*.3,-deep-.03))*vec2(1.,.8)));
  if(shape==3.) d=max(d,dot(abs(q-vec2(0.,-.1)),normalize(vec2(1.,mix(.35,.8,r(5.)))))-mix(.36,.44,r(6.)));
  float glow=fog(q*vec2(1.3,.9)+r(7.)*20.,4), lit=smoothstep(.2,.8,glow+.5*(q.y*cos(c.w*6.)-q.x*sin(c.w*6.))+.1), paint=pick(c.x,5.);
  vec3 w=paint==0.?mix(mix(mid,other,.35),mix(mid,high,.92),.25+.75*lit):paint==1.?mix(mix(low,mid,.5),mix(mid,leak,.5),lit):paint==2.?mix(mix(mid,leak,.5),high,lit*.7):paint==3.?mix(low*.7,mix(low,other,.8),lit):mix(mix(other,low,.2),mix(other,high,.6),lit);
  w=mix(w,low*.6,smoothstep(mix(-.28,-.1,c.y),.02,d)*step(.45,c.y)*.9); // sunburst
  w=screen(w,high*step(.8,c.z)*pow(noise(q*170.),6.)*3.*smoothstep(.02,.0,B)); w=mix(w,mix(mid,low,.35),step(c.z,.3)*smoothstep(.5,.85,fog(q*2.2+r(8.)*9.,4))*.45); // glitter, or worn
  vec3 x=w; float al=on(d); x=screen(x,mix(high,leak,.3)*rim(d+.012,.005)*.6);
  float holes=pick(b.x,3.); if(holes>0.&&shape!=3.) for(int k=-1;k<=1;k+=2){ vec2 h=spin(-.16)*(vec2(q.x*float(k),q.y)-vec2(lo*.62,-.15)); float t=clamp(h.y/.15,-1.,1.), f=abs(h.x-.034*sin(t*2.5))-(.0135*(1.-t*t)+.0035); f=max(f,abs(h.y)-.15);
    f=min(f,min(length(h-vec2(.005,.147))-.0165,length(h+vec2(.005,.147))-.0195)); if(holes==2.) f=length((h)/vec2(.32,1.))-.13; x=screen(x,high*rim(f-.006,.004)*.35); x=mix(x,low*.5,on(f)*.92); }
  // The plate under the strings.
  if(b.y>.45){ float g=melt(length((q-vec2(.13,.05))/vec2(.8,1.3))-.15,length(q-vec2(.1,-.17))-.1,.12); g=max(g,-.055-q.x); x=mix(x,x*.55,on(g-.01)*.5); x=mix(x,b.y>.75?mix(low,other,.5+.4*lit):mix(mid,high,.55+.4*lit),on(g)*.92); x=screen(x,high*rim(g,.003)*.3); }
  float n=box(q-vec2(0.,.75),vec2(.045,.47),.004); x=mix(x,x*.5,smoothstep(.05,-.01,n)*.6); float wood1=r(9.)<.5?.12:.5; x=mix(x,mix(low,mid,wood1)*(.8+.3*lit),on(n)); al=max(al,on(n));
  float fr=mix(12.,19.,r(10.)), fret=abs(fract(q.y*fr)-.5)/fr; x=screen(x,high*rim(fret-.5/fr,.0018)*.5*on(n)); float id=floor(q.y*fr); if(mod(id,2.)<.5){ vec2 m=vec2(q.x,(fract(q.y*fr)-.5)/fr); float s=r(11.)<.5?length(m)-.009:box(m,vec2(.03,.014),.003); x=mix(x,high,on(s)*on(n)*.8); }
  float many=1.+pick(b.z,3.), type=pick(r(12.),4.), tilt=type==1.?(r(13.)-.5)*.8:0.;
  for(float k=0.;k<many;k++){ vec2 m=q-vec2(0.,mix(.2,-.06,many>1.?k/(many-1.):r(14.))); m=spin(tilt*(k==many-1.?1.:.2))*m; vec2 s=type==0.?vec2(.062,.032):type==1.?vec2(.058,.013):type==2.?vec2(.066,.026):vec2(.05,.042); float u=box(m,s,type==1.?.013:.008);
    x=mix(x,x*.45,smoothstep(.03,-.01,u)*.65); x=mix(x,type==0.||type==3.?metal(.3+.5*lit+m.y*6.):type==1.?mix(low*.6,high,step(.5,r(15.))*.9):mix(low*.7,mid,.25),on(u)); x=screen(x,high*rim(u,.003)*.35); if(type==0.) x=mix(x,low*.7,on(box(m,s-vec2(.013,.012),.004))*.85);
    if(type!=3.) for(int i=0;i<6;i++) x=mix(x,metal(.8),on(length(m-vec2((float(i)-2.5)*.0155,0.))-.0045)*.9); }
  float by=-.17; float br=box(q-vec2(0.,by),vec2(.06,.013),.006); x=mix(x,x*.5,smoothstep(.03,-.01,br)*.6); x=mix(x,metal(.6+m0()),on(br));
  float end=r(16.)<.6?-.36:by, twelve=step(.82,r(17.)); if(end<by){ float tl=box(q-vec2(0.,-.46),vec2(.05,.11),.02); x=mix(x,x*.5,smoothstep(.04,-.01,tl)*.6); x=mix(x,metal(.35+.5*smoothstep(-.06,.06,q.x+(glow-.5)*.2)),on(tl)); }
  for(int i=0;i<6;i++){ float sx=(float(i)-2.5)*.0145, u=min(abs(q.x-sx),twelve>.5?abs(q.x-sx-.0035):9.); x=screen(x,high*fine(u,.0013)*step(end,q.y)*al*.95); x=mix(x,x*.6,fine(abs(q.x-sx+.005),.003)*.4*step(end,q.y)); }
  if(b.w>.4){ vec2 m1=vec2(.05,end), m2=m1+vec2(.09,.05+.1*r(18.)), m3=m2+spin((r(19.)-.5)*1.6)*vec2(.01,.19); float u=melt(stick(q,m1,m2)-.0085,stick(q,m2,m3)-.0095,.03); x=mix(x,x*.5,on(melt(stick(q+vec2(-.014,.016),m1,m2),stick(q+vec2(-.014,.016),m2,m3),.03)-.012)*.6); x=mix(x,metal(.5-u*50.),on(u)); al=max(al,on(u)); }
  float kn=1.+pick(r(20.),4.); for(float k=0.;k<kn;k++){ vec2 m=q-vec2(.17+.06*mod(k,2.)+.03*r(21.),-.28-.085*k*.8)*vec2(1.,1.); float u=length(m)-mix(.018,.03,r(22.)); x=mix(x,x*.5,smoothstep(.02,-.01,length(m+vec2(-.008,.01))-.024)*.6); x=mix(x,metal(.5+(m.y-m.x)*16.),on(u)*al); }
  return vec4(x,al);
}
vec4 strings(vec2 q){
  float n=3.+pick(a.x,7.), gap=mix(.05,.15,a.y), bendy=(a.z-.5)*.5; q.x+=q.y*q.y*bendy; float g=fog(q*vec2(1.1,.6)+r(1.)*20.,4); vec3 x=vec3(0.); float al=0.;
  float back=pick(b.x,4.); if(back>0.){ float w=gap*n*.5+gap*.55, d=abs(q.x)-w; x=back==1.?mix(mix(low,mid,.35),mix(mid,other,.5),smoothstep(.3,.75,g)):back==2.?mix(low*.5,mix(low,mid,.5),g):mix(mix(mid,high,.3),high,g*.8); al=on(d);
    for(float k=0.;k<3.;k++){ float y=(r(2.+k)-.5)*1.3; float u=box(q-vec2(0.,y),vec2(w*.95,mix(.02,.09,r(5.))),.02); if(k<1.+pick(b.y,3.)){ x=mix(x,x*.4,smoothstep(.06,-.02,u)*.6); x=mix(x,mix(low*.7,mix(low,other,.5),.5+.5*g),on(u)); x=screen(x,high*rim(u,.005)*.4); for(float i=0.;i<n;i++) x=mix(x,metal(.55+(q.y-y)*9.),on(length(q-vec2((i-(n-1.)*.5)*gap,y))-gap*.22)*.9); al=max(al,on(u)); } } }
  float waves=mix(.6,7.,a.w*a.w), hard=mix(.002,.05,b.z*b.z); for(float i=0.;i<n;i++){ float mine=r(20.+i), x0=(i-(n-1.)*.5)*gap+hard*.35*mine*sin(q.y*waves+mine*6.3+c.x*6.), s=hard*mine*abs(cos(q.y*waves*.5+mine*3.)), w=.0028+.004*(i/n), u=abs(q.x-x0);
    float body=smoothstep(s+w+B,s*.6,u)*w/(w+s*.7+B*.4), edge=fine(u-s,w)*.55, lit=.4+.8*smoothstep(.3,.75,noise(vec2(i*3.7+r(9.)*9.,q.y*2.6))); x=mix(x,x*.5,fine(u-.02,.012)*.5); x=mix(x,mix(high,leak,.25),clamp((body+edge)*lit,0.,1.)); al=max(al,clamp((body+edge)*lit,0.,1.)); }
  return vec4(x,al);
}
vec4 neck(vec2 q){
  float w=mix(.13,.3,a.x), g=fog(q*vec2(3.,.5)+r(1.)*20.,4), d=abs(q.x)-w; vec3 x=mix(a.y<.5?low*.6:mix(low,mid,.5),a.y<.5?mix(low,other,.5):mix(mid,leak,.4),g); float al=on(d); x=screen(x,high*rim(d,.006)*.5);
  float n=mix(2.5,6.,a.z), id=floor(q.y*n), m=(fract(q.y*n)-.5)/n; x=mix(x,x*.5,on(abs(abs(m)-.5/n+.012)-.01)*.5); x=mix(x,metal(.9),fine(abs(m)-.5/n,.007)*1.2*al);
  float s=pick(a.w,4.); if(mod(id+floor(r(2.)*9.),2.)<.5){ float u=s==0.?length(vec2(q.x,m))-w*.17:s==1.?box(vec2(q.x,m),vec2(w*.75,.28/n),.01):s==2.?abs(q.x)/w+abs(m)*n*2.4-.62:length(vec2(abs(q.x)-w*.45,m))-w*.14; if(s==2.) u*=.15; x=mix(x,mix(mix(mid,high,.7),high,noise(q*14.)),on(u)*.9); }
  for(int i=0;i<6;i++) { float u=q.x-(float(i)-2.5)*w*.33; x=mix(x,x*.4,fine(u+.014,.006)*.6*al); x=screen(x,high*fine(u,.0035)*1.1*al); }
  return vec4(x,al);
}
vec4 pedals(vec2 q){
  float tall=mix(.5,1.5,a.x), gapx=mix(.03,.14,a.y); vec2 cell=vec2(.42,.42*mix(1.2,1.9,a.z)); q=q*mix(1.1,1.7,a.w)+r(1.)*17.; q.x+=step(.5,b.x)*floor(q.y/cell.y)*cell.x*.5; vec2 id=floor(q/cell); vec3 x=vec3(0.),lamp=vec3(0.); float al=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=id+vec2(i,j); float h=hash(k+seed*77.), h2=hash(k+seed*31.+9.), h3=hash(k+seed*57.+3.), h4=hash(k*1.7+seed*19.); if(h4<b.y*.45) continue; vec2 m=q-(k+.5)*cell-vec2(h-.5,h2-.5)*mix(.01,.14,b.z); m=spin((h2-.5)*mix(.05,.9,b.z*b.z))*m;
    vec2 s=cell*.5-gapx*.5; s*=vec2(mix(.75,1.,h3),mix(.7,1.,h)); float d=box(m,s,mix(.008,.06,r(2.))), o1=on(d), t=smoothstep(-s.y,s.y,m.y);
    float col=floor(h*6.); vec3 p=col<1.?mix(low,mid,.6):col<2.?mix(low,other,.8):col<3.?mix(mid,leak,.5):col<4.?mix(mid,high,.55):col<5.?mix(low*.7,low,.5):mix(other,high,.25); x=mix(x,x*.4,smoothstep(.07,-.02,d)*.7*al); x=mix(x,p*mix(.35,.9,t),o1); al=max(al,o1); x=screen(x,high*rim(d+.01,.004)*.3*t);
    if(h3>.6) x=mix(x,mix(p,h2<.5?high:low,.55),on(box(m-vec2(0.,-s.y*.05),vec2(s.x*.75,s.y*.22),.01))*.8);
    float n=1.+floor(h2*5.); for(float f=0.;f<5.;f++){ if(f>=n) break; float rows=n>3.?2.:1., per=ceil(n/rows); vec2 at=vec2((mod(f,per)-(per-1.)*.5)*s.x*1.5/max(per,1.5),s.y*(rows>1.?(f<per?.72:.34):.58)); vec2 z=m-at; float rad=min(.045,s.x*.55/per), u=length(z)-rad, tn=hash(k+f*3.1+seed)*4.6-2.3; x=mix(x,x*.4,smoothstep(.015,-.01,length(z+vec2(0.,.01))-rad)*.6*o1); x=mix(x,h3<.3?metal(.5+z.y*12.):low*.5+mid*.15,on(u)); x=mix(x,high,fine(dot(z,vec2(cos(tn),sin(tn))),.004)*on(u)*step(0.,dot(z,vec2(-sin(tn),cos(tn))))*1.1); }
    vec2 z=m-vec2(0.,-s.y*.58); if(h4>.72){ float u=box(z,vec2(s.x*.8,s.y*.3),.02); x=mix(x,low*.55+mid*.1,on(u)*.9); } else { x=mix(x,metal(.55+z.y*9.),on(length(z)-.032)); }
    float live=step(.45,hash(k+seed*53.+4.)); z=m-vec2((h3-.5)*s.x,-s.y*.18); float l=length(z); vec3 t1=h2<.6?leak:mix(other,high,.4); lamp=screen(lamp,live*(mix(t1,high,.6)*smoothstep(.013+B*1.2,.006,l)+t1*(exp(-l*l*mix(60.,260.,b.w))*.6+exp(-l*l*12.)*.22))); }
  x=screen(x,lamp); return vec4(x,max(al,clamp(dot(lamp,vec3(.5)),0.,1.)));
}
vec4 knobs(vec2 q){
  vec2 cell=vec2(mix(.34,.6,a.x),mix(.4,.8,a.y)); q+=r(1.)*7.; vec2 id=floor(q/cell), m=(fract(q/cell)-.5)*cell; float h=hash(id+seed*9.), R=min(cell.x,cell.y)*mix(.22,.36,a.z), g=fog(q*1.3,3); vec3 x=mix(mix(low,mid,.3+.4*a.w),mix(mid,other,.5),g); x*=.75+.5*noise(vec2(q.x*2.,q.y*90.))*step(.5,b.x);
  float an=atan(m.x,m.y), l=length(m), tick=abs(fract(an/6.2832*mix(11.,22.,r(2.)))-.5); x=mix(x,high,smoothstep(.43,.49,tick)*on(abs(l-R*1.32)-R*.1)*step(abs(an),2.5)*.9);
  x=mix(x,x*.35,smoothstep(.06,-.04,length(m+vec2(-.02,.03))-R)*.75); float teeth=b.y<.5?cos(an*mix(8.,30.,r(3.)))*R*.035:0., u=l-R+teeth; vec3 k=b.z<.4?low*.6:b.z<.7?mix(mid,leak,.4):mix(mid,high,.7); x=mix(x,k*(.6+.7*smoothstep(-R,R,m.y-m.x*.5)),on(u)); x=screen(x,high*rim(u+.008,.005)*.45*smoothstep(-.3,.6,m.y/R));
  float cap=l-R*.62; x=mix(x,b.w<.5?metal(.5+.5*sin(an*2.+1.)*.8):k*(.5+.9*smoothstep(R,-R,m.y)),on(cap)); float tn=(h*4.6-2.3); vec2 z=spin(tn)*m; x=mix(x,high,on(box(z-vec2(0.,R*.68),vec2(R*.045,R*.26),.003)));
  return vec4(x,1.);
}
vec4 amp(vec2 q){
  float f=mix(36.,120.,a.x), kind1=pick(a.y,4.); vec2 z=q*f; float w=kind1==0.?.5+.5*sin(z.x)*sin(z.y):kind1==1.?.5+.5*sin(z.x+z.y)*step(0.,sin(z.x*.5-z.y*.5)):kind1==2.?.5+.5*sin(z.x*.7)*(.6+.4*sin(z.y*3.)):.5+.5*sin(z.x*.5+3.*step(.0,sin(z.y*.5))); w=mix(.5,w,smoothstep(.03,.0,B)*.9+.1);
  float g=fog(q*1.2+r(1.)*20.,4); vec3 x=mix(mix(low,mid,.15+.3*a.z),a.z<.5?mix(mid,leak,.35):mix(mid,high,.6),w*(.35+.8*g)); float n=1.+pick(a.w,2.); for(float i=0.;i<n;i++){ vec2 m=q-vec2((i-(n-1.)*.5)*.66+(r(2.)-.5)*.2,(r(3.)-.5)*.3); float l=length(m); x*=1.-.55*smoothstep(.34,.28,l)*(1.-.6*smoothstep(.1,.28,l)); x=screen(x,mix(mid,high,.4)*exp(-pow((l-.3)/.02,2.))*.18); x=mix(x,low*.6,smoothstep(.1,.07,l)*.4); }
  float y=q.y-mix(.3,.5,b.x), pipe=abs(y)-.012; x=mix(x,mix(high,leak,.3)*(.6+.5*g),on(pipe)); float top=step(0.,y-.012); vec3 panel=mix(b.y<.5?low*.55:mix(mid,leak,.4),mix(mid,high,.3),g*.5); x=mix(x,panel,top); float gap=mix(.12,.22,b.z), id=floor(q.x/gap); vec2 m=vec2((fract(q.x/gap)-.5)*gap,y-.1); float u=length(m)-gap*.28; x=mix(x,low*.4+mid*.2*smoothstep(-.05,.05,m.y),on(u)*top); float tn=hash(vec2(id,seed*9.))*4.6-2.3; x=mix(x,high,fine(dot(m,vec2(cos(tn),sin(tn))),.005)*on(u)*step(0.,dot(m,vec2(-sin(tn),cos(tn))))*top);
  float l=length(q-vec2((r(5.)-.5)*.9,mix(.3,.5,b.x)+.1)); x=screen(x,leak*(smoothstep(.02+B,.008,l)+exp(-l*l*30.)*.6)*step(.4,b.w)); return vec4(x,1.);
}
vec4 cables(vec2 q){
  vec3 x=vec3(0.); float al=0., n=2.+pick(a.x,6.); for(float i=0.;i<n;i++){ float h=r(10.+i), y=q.y, cx=(h-.5)*1.1+(noise(vec2(y*mix(.8,2.2,a.y)+i*5.,r(1.)*20.+i))-.5)*mix(.3,1.5,a.z), w=mix(.007,.022,r(20.+i)), u=(q.x-cx); float curl=step(.55,r(30.+i)); if(curl>.5){ float f=mix(60.,120.,b.x); u-=sin(y*f)*w*2.2; u*=.55; }
    float d=abs(u)-w; vec3 p=r(40.+i)<.4?low*.7:r(40.+i)<.7?mix(mid,leak,.4):mix(mid,high,.6); x=mix(x,x*.4,smoothstep(.03,-.01,d)*.6); x=mix(x,p*(.6+.6*smoothstep(-w,w,u)),on(d)); x=screen(x,high*fine(u-w*.35,w*.25)*.7); al=max(al,on(d)); }
  return vec4(x,al);
}
vec4 hair(vec2 q){
  // a: how much it curls, how wide, how long, where it is parted. b: how wild.
  float curl=a.x<.3?0.:mix(.01,.12,a.x*b.x), often=mix(3.,15.,b.y); vec3 x=vec3(0.); float al=0., thick=mix(.35,1.,a.w); vec2 wind=vec2((b.z-.5)*1.6,0.);
  for(float z=0.;z<3.;z++){ float drop=.55-q.y+z*.04, fall=max(drop,0.); float sway=(noise(vec2(q.y*mix(.9,2.4,b.w)+z*5.,r(6.)*30.+z))-.5)*mix(.05,.5,c.x)*fall; float u0=(q.x-(a.w-.5)*.2-sway-wind.x*fall*fall)/(.14+mix(.15,.8,a.y)*smoothstep(-.3,.6,drop));
    float lock=noise(vec2(u0*mix(2.,7.,c.y)+z*17.,fall*.9+z+r(7.)*9.)), u=u0+curl*(1.+lock)*sin(fall*often+lock*9.+z)*2.2; float thread=noise(vec2(u*30.+z*31.+lock*3.,fall*1.4)), fin=noise(vec2(u*90.+z*13.+lock*5.,fall*2.));
    float longs=mix(.35,1.35,a.z), e=smoothstep(longs,longs*.5,fall+(lock-.5)*.5+(thread-.5)*.25)*smoothstep(1.35,.8,abs(u0)+(lock-.5)*.8)*smoothstep(.0,.35,lock+thick*.55+.3*(thread-.5)-.2*z);
    float ring=exp(-pow((fall-.2-c.z*.4-(lock-.5)*.15)/.1,2.)), side=smoothstep(.3,1.15,c.w<.5?-u0:u0); vec3 t=mix(low*.75,mix(low,other,.6),thread*.8); t=mix(t,mix(mid,leak,.35),smoothstep(.35,.85,fin)*(.25+.5*side)); t=screen(t,mix(high,leak,.3)*(ring*.5+side*.6)*smoothstep(.3,.8,thread*.6+fin*.5)*.85);
    float k=clamp(e*(.55+.7*(thread*.5+fin*.5)),0.,1.); x=mix(x,t,al>.001?k:1.); al=al+(1.-al)*k; }
  return vec4(x,al);
}
vec4 skin(vec2 q){
  // A shoulder, a cheek, a neck: only slow curves with light on one side.
  float d=melt(length((q-vec2((r(1.)-.5)*.5,(r(2.)-.5)*.5))/vec2(mix(.5,1.,a.x),1.))-mix(.25,.5,a.y),length((spin(r(3.)*3.)*(q-vec2((r(4.)-.5)*.9,(r(5.)-.5)*.9)))/vec2(mix(.4,.8,a.z),1.))-mix(.2,.45,a.w),mix(.1,.35,b.x)); d=melt(d,stick(q,vec2((r(6.)-.5),-.9),vec2((r(7.)-.5)*.4,0.))-.16,.2);
  float t=clamp(-d/.34,0.,1.), lit=clamp(.5+.9*dot(q,vec2(cos(b.y*6.28),sin(b.y*6.28)))+(fog(q*1.4+r(8.)*9.,3)-.5)*.5,0.,1.); vec3 x=mix(mix(low,mid,.45),mix(mid,high,.8),smoothstep(.1,1.,lit)*(.4+.6*t)); x=mix(x,mix(mid,leak,.5),exp(-pow((t-.25)/.2,2.))*.35); x=screen(x,high*exp(-pow((t-.06)/.07,2.))*lit*.5); return vec4(x,smoothstep(.04+B,-.04-B,d));
}
vec4 stripes(vec2 q){
  float n=mix(5.,16.,a.x); vec2 w=vec2(fog(q*1.3+r(1.)*9.,3),fog(q*1.3+r(2.)*9.+5.,3))-.5; float fold=q.x*3.+w.x*mix(2.,7.,a.y), s=q.y+w.y*.22+sin(fold)*.04*a.z, v=abs(fract(s*n)-.5)/n-mix(.12,.38,a.w)/n; float sh=.5+.5*sin(fold+.8); vec3 x=mix(b.x<.5?mix(mid,high,.85):mix(mid,leak,.3),b.y<.5?low*.9:mix(low,other,.7),on(v)); x=mix(x,mix(mid,other,.5),.3); x*=mix(.35,1.1,smoothstep(0.,1.,sh*.7+fog(q*2.,3)*.5)); x*=.9+.2*noise(vec2(q.x*160.,q.y*40.)); return vec4(x,1.);
}
vec4 petals(vec2 p){
  vec3 x=vec3(0.); float al=0., many=1.+pick(a.x,6.); for(float i=0.;i<many;i++){ vec2 at=i<.5?vec2(0.):vec2(r(i+.1)-.5,r(i+.2)-.5)*1.4; float big=mix(.2,.62,r(i+.3)), a0=r(i+.6)*6.3, tilt=mix(.45,1.,r(i+.5)), n=4.+pick(a.y,6.); vec2 q=spin(a0)*(p-at); q.y/=tilt; q+=(vec2(noise(q*2.6+i+r(1.)*9.),noise(q*2.6+i+9.))-.5)*mix(.04,.3,a.z);
    float d=length(q)/big, an=atan(q.y,q.x); for(float l=0.;l<2.;l++){ float t=an*n/6.2832+l*.5+r(i)*3., m=abs(fract(t)-.5)*2., w=sin(clamp(d*(1.7+l*.5)+.1,0.,3.1416)), s=.12+B*3.; float in1=smoothstep(w+s*.3,w-s,m*mix(.8,1.25,a.w))*smoothstep(1.5,1.1,d); float id=floor(t); vec3 c1=mix(ramp(.28+.5*smoothstep(0.,1.2,d)+.2*m-.15*hash(vec2(id,i+l))),mix(other,high,d*.5),step(.55,r(i+.8))*.8); c1=screen(c1,high*pow(1.-m,4.)*.16); x=mix(x,x*.7,in1*.3); x=mix(x,c1,al>.001?in1:1.); al=al+(1.-al)*in1; }
    float eye=smoothstep(.2,.05,d); x=mix(x,b.x<.5?low:mix(leak,high,.4),eye*.8*step(.3,b.y)); al=max(al,eye*.8*step(.3,b.y)); }
  return vec4(x,al);
}
vec4 water(vec2 q){
  q*=mix(.9,2.8,a.x); q.y*=mix(1.,3.6,a.y); vec2 w=vec2(fog(q*.7+r(1.)*20.,4),fog(q*.7+r(2.)*20.+4.,4)); float n=fog(q+w*mix(1.,5.,a.z),5), cau=pow(1.-abs(noise(q*1.6+w*3.)*2.-1.),mix(4.,14.,a.w)), ca2=pow(1.-abs(noise(q*2.9-w*3.+7.)*2.-1.),9.); vec3 x=mix(low,mix(mid,other,b.x),smoothstep(.3,.72,n)); x=screen(x,mix(high,leak,.3)*(cau*.75+ca2*.4)*smoothstep(.2,.7,w.x+.15)); return vec4(x,mode==1?clamp(cau+ca2*.5,0.,1.):1.);
}
vec4 beams(vec2 q){
  vec3 x=vec3(0.); float n=2.+pick(a.x,8.), s=fog(q*2.+r(1.)*20.,5); vec2 from=vec2((a.y-.5)*1.2,.75); for(float i=0.;i<n;i++){ vec2 f=b.x<.5?from:vec2((r(i+5.)-.5)*1.6,.75); vec2 m=spin((r(i+10.)-.5)*mix(.5,2.4,a.z))*(q-f); float w=mix(.012,.05,r(i+20.))-m.y*mix(.03,.2,r(i+30.)); x=screen(x,mix(r(i+40.)<.5?other:leak,high,.35)*exp(-m.x*m.x/(w*w))*step(m.y,0.)*exp(m.y*mix(.3,1.6,a.w))*(.25+.9*s)*.8); } float l=length(q-from); x=screen(x,high*exp(-l*l*14.)*.7); return vec4(x,clamp(max(x.r,max(x.g,x.b))*1.2,0.,1.));
}
vec4 lights(vec2 q){
  vec3 x=vec3(0.); float al=0., sides=pick(b.x,3.), base=mix(.015,.1,a.x*a.x), rowy=step(.55,b.y); for(float i=0.;i<46.;i++){ if(i>8.+a.y*38.) break; float k=r(100.+i), big=base*mix(.5,1.8,k); vec2 at=vec2(r(200.+i)-.5,r(300.+i)-.5)*1.7; if(rowy>.5) at.y=at.y*.18+sin(at.x*mix(1.,7.,a.z)+r(1.)*6.)*.2; if(noise(at*2.+r(2.)*20.)<.36) continue; vec2 m=q-at; float l=length(m); if(sides>0.){ float n=sides<1.5?6.:5., an=atan(m.y,m.x)+r(3.); l*=cos(mod(an,6.2832/n)-3.1416/n)/cos(3.1416/n)*.95; } float d=l/big; float disc=smoothstep(1.06,.9-B*4.,d)*(.6+.4*smoothstep(.3,.95,d)); float t=r(500.+i); vec3 c1=t<.4?mix(leak,high,.35):t<.75?mix(mid,high,.35):mix(other,high,.35); x=screen(x,c1*(disc*mix(.75,.25,smoothstep(.02,.12,big))+exp(-d*d*.35)*.14)); }
  return vec4(x,clamp(max(x.r,max(x.g,x.b))*1.3,0.,1.));
}
vec4 smoke(vec2 q){ q*=mix(.8,2.4,a.x); vec2 w=vec2(fog(q+r(1.)*20.,4),fog(q+r(2.)*20.,4)); float n=fog(q*1.3+w*mix(1.,4.5,a.y),6), m=fog(q*1.3+w*mix(1.,4.5,a.y)+vec2(.06,.1),5); vec3 x=mix(mix(mid,other,a.z),mix(high,leak,.25),clamp((n-m)*5.+.5,0.,1.)); return vec4(x,smoothstep(mix(.35,.5,a.w),.75,n)); }
vec4 sky(vec2 q){
  float k=mix(.8,2.2,a.x), st=mix(1.,4.,a.y); vec2 z=vec2(q.x*k,q.y*k*st+q.x*(a.z-.5)*1.5)+r(1.)*30.; vec2 w=vec2(fog(z+3.,4),fog(z+19.,4)); float n=fog(z*1.2+w*mix(.8,3.,a.w),6), e=fog(z*1.2+w*mix(.8,3.,a.w)+vec2(.05,.12),5), l=length((q-vec2(r(3.)-.5,(r(4.)-.6)*.7))*vec2(.8,1.25)), sun=exp(-l*l*mix(2.,8.,b.x)); float y=q.y+.5; vec3 x=mix(mix(mid,leak,.35),mix(other,mid,b.y),smoothstep(0.,.6,y)); x=mix(x,mix(low,other,.5),smoothstep(.45,1.1,y)); vec3 li=mix(mix(low,other,.5),mix(mid,high,.4+.5*sun),clamp((n-e)*5.+.45,0.,1.)); x=mix(x,li,smoothstep(mix(.3,.5,b.z),.72,n)*.85); x=screen(x,mix(leak,high,.55)*sun*.6); return vec4(screen(x,high*exp(-l*l*40.)*.5*step(.5,b.w)),1.);
}
vec4 cloth(vec2 q){ float f=mix(2.,8.,a.x); float n1=fog(vec2(q.x*.8,q.y*.45)+r(1.)*30.,3), n2=fog(vec2(q.x*1.7+n1*2.,q.y*.5+4.)+r(2.)*9.,3), h=q.x*f+n1*mix(3.,13.,a.y)+n2*3.2+length(q-vec2(r(3.)-.5,.7))*mix(0.,9.,a.z), s=sin(h), dp=.5+.45*s+.1*sin(h*2.3+n2*6.)*(1.-abs(s)); vec3 x=mix(ramp(.05+.75*pow(dp,1.3)),mix(low,mix(other,high,dp*.7),dp),smoothstep(.36,.66,fog(q+r(4.)*20.,3))); x=screen(x,mix(leak,high,.55)*pow(dp,7.)*.45); return vec4(x*mix(.5,1.,smoothstep(-.1,.5,dp)),1.); }
vec4 rain(vec2 q){ vec3 x=vec3(0.); float al=0.; for(float k=0.;k<3.;k++){ vec2 g=vec2(mix(8.,26.,a.x)*(1.+k*.7),mix(1.2,9.,a.y)*(1.+k*.5)), z=q*g+k*7.; float id=floor(z.x); z.y+=hash(vec2(id,k+seed*9.))*9.; vec2 f=fract(z)-.5; float h=hash(floor(z)+seed*7.+k); float dr=a.z<.5?fine(f.x/g.x,.0015)*smoothstep(.5,.1,abs(f.y)):smoothstep(.16*h+.03,.0,length(vec2(f.x,f.y*g.x/g.y*mix(1.,1.6,a.w)))); float v=dr*step(.45,h); x=screen(x,mix(high,h<.7?leak:other,.35)*v*.8); al=max(al,v); } return vec4(x,clamp(al,0.,1.)); }
vec4 moon(vec2 q){ float R=mix(.12,.42,a.x*a.x), l=length(q), d=l-R; float ph=length(q-vec2(R*mix(-1.2,1.2,a.y),R*.2))-R*mix(.8,1.1,a.z); float s=on(d)*mix(1.,smoothstep(-.05,.12,ph),step(.5,b.x)); vec3 x=mix(mix(mid,high,.6),high,fog(q*5./R*.3+r(1.)*9.,4))*s; float ring=step(.55,b.y)*exp(-pow((l-R*mix(1.5,2.4,b.z))/.03,2.)); x=screen(x,mix(leak,high,.4)*(exp(-max(d,0.)*mix(5.,16.,b.w))*.65+ring*.3)); return vec4(x,clamp(s+exp(-max(d,0.)*8.)*.7+ring*.3,0.,1.)); }
vec4 grass(vec2 q){ vec3 x=vec3(0.); float al=0.; for(float k=0.;k<5.;k++){ float n=mix(14.,5.,k/5.)*mix(.7,1.8,a.x), lean=(a.y-.5)*1.6+(noise(vec2(q.x*1.2+k*3.,r(1.)*9.))-.5); float y=q.y+.62, u=(q.x-lean*y*y*.6)*n+k*5.3, id=floor(u); float h=hash(vec2(id,k+seed*9.)), tall=mix(.35,1.15,h)*mix(.7,1.2,a.z); float w=mix(.1,.34,r(2.))*(1.-y/tall), d=(abs(fract(u)-.5+(h-.5)*.4)-w)/n; float s=on(d)*step(y,tall); vec3 c1=mix(mix(mid,other,h),low,k/6.)*(.55+.6*y); c1=screen(c1,mix(high,leak,.3)*smoothstep(.3,1.,y)*.35); if(a.w>.5){ float e=length((vec2((fract(u)-.5+(h-.5)*.4)/n,y-tall))/vec2(1.,mix(1.,2.4,b.x)))-mix(.012,.05,b.y)*(.5+h); float v=on(e); c1=mix(c1,mix(high,leak,h*.6),v); s=max(s,v); } x=mix(x,c1,al>.001?s:1.); al=al+(1.-al)*s*.95; } return vec4(x,al); }
vec4 glass(vec2 q){ float n=4.+floor(a.x*9.); vec3 x=vec3(0.); float l=1.; for(float i=0.;i<n;i++){ vec2 d=vec2(cos(r(i+1.)*6.28),sin(r(i+1.)*6.28)); float v=dot(q,d)-(r(i+30.)-.5)*.9; x=screen(x,mix(r(i+60.)<.5?other:leak,high,.3)*smoothstep(.0,.002+B,v)*exp(-abs(v)*mix(2.,7.,a.y))*.45); x=screen(x,high*fine(v,.0016)*.5); } return vec4(x,clamp(max(x.r,max(x.g,x.b)),0.,1.)); }
vec4 ground(vec2 q){
  // What is behind everything. A room in the dark, or an overexposed morning.
  vec2 z=q*mix(.7,2.,a.x)+r(1.)*40.; float n=fog(z+fog(z*1.3+5.,3)*mix(.5,3.,a.y),5), t=dot(q,vec2(cos(a.z*6.28),sin(a.z*6.28))), l=length(q-vec2(r(2.)-.5,r(3.)-.5)*.9); float bright=a.w; vec3 x=bright<.55?mix(low*.8,mix(low,other,.75),smoothstep(.25,.75,n+t*.5)):mix(mix(mid,other,.5),mix(mid,high,.6),smoothstep(.2,.8,n+t*.5)); x=mix(x,mid,smoothstep(.45,.8,n)*b.x*.7); x=screen(x,mix(leak,high,b.y*.7)*exp(-l*l*mix(2.,12.,b.z))*b.w*.75); return vec4(x,1.);
}
void main(){
  vec2 p=(uv-.5)*vec2(size.x/size.y,1.); if(size.x>size.y) p*=.72; vec2 v=p-move; if(cam.z>0.) v+=(vec2(noise(p*1.7+seed*40.),noise(p*1.7+seed*40.+9.))-.5)*cam.z*2.; vec2 q=spin(cam.x)*v/cam.y;
  float off=dot(p,vec2(cos(focus.y),sin(focus.y)))-focus.x; B=(focus.w+off*off*focus.z*2.)/cam.y+.0008;
  vec3 was=texture(under,uv).rgb; vec4 e=PICK; float al=clamp(e.a,0.,1.)*much; vec3 x;
  if(mode==1) x=screen(was,e.rgb*al); else if(mode==2){ float m=smoothstep(.2,.8,fog(p*1.6+seed*50.,4)); x=mix(was,e.rgb,al*m); } else if(mode==3) x=mix(was,was*(.35+e.rgb*1.25),al); else x=mix(was,e.rgb,al);
  o=vec4(clamp(x,0.,1.),1.);
}`.replace('m0()', 'glow*.3');
// What is done to the whole picture, like in a darkroom or through a box with a knob.
const SHOOT = `${HEAD}
vec3 at(vec2 p){ p=abs(mod(p+1.,2.)-1.); return texture(under,p).rgb; }
void main(){
  float wide=size.x/size.y; vec2 k=vec2(1./wide,1.), p=(uv-.5)*vec2(wide,1.); vec3 x=at(uv); float shake=hash(uv*size+seed)-.5;
  if(kind==0){ // a slow shutter, and a hand that does not hold still
    float t=a.x*3.14; vec2 d=vec2(cos(t),sin(t))*.26*much; vec3 s=vec3(0.); float n=0.; vec2 w=(vec2(noise(p*1.3+seed*30.),noise(p*1.3+seed*30.+7.))-.5)*.5*a.y*much; for(int i=0;i<34;i++){ float f=(float(i)+shake)/33.-.5, g=i==0||i==33?2.:1.; vec2 q=d*f+w*f+vec2(-d.y,d.x)*f*f*(a.z-.5)*3.; vec3 y=at(uv+q*k); float h=g*(1.+2.*smoothstep(.5,1.,dot(y,vec3(.33)))); s+=y*h; n+=h; } x=mix(x,s/n,mix(.7,1.,a.w));
  } else if(kind==1){ // the picture goes back into itself, like a pedal with the feedback up
    float n=2.+floor(a.x*6.), z=mix(.72,1.3,a.y), t=(a.z-.5)*mix(.1,1.4,b.x); vec2 mv=(vec2(a.w,b.y)-.5)*.34*much; vec2 q=p; float f=1.; for(float i=0.;i<n;i++){ q=spin(t)*(q-mv)*z; f*=mix(.5,.86,much); vec3 y=at(q*k+.5); y*=mix(vec3(1.),mix(mid,leak,mod(i,2.))*1.5,.45); x=b.z<.6?screen(x*(1.-.06*much),y*f*.62):max(x,y*f); }
  } else if(kind==2){ // two pictures on one piece of film
    vec2 q=spin(a.x*6.28)*p*mix(.45,1.5,a.y); if(a.z<.5) q.x=-q.x; vec3 y=at(q*k+.5+(vec2(a.w,b.x)-.5)*.5); y=mix(y,y.gbr,b.y*.0); float l=dot(y,vec3(.3,.59,.11)); x=b.z<.55?mix(x,screen(x*.8,y*.85),much):mix(x,mix(x,y,smoothstep(.3,.7,noise(p*1.4+seed*20.))),much);
  } else if(kind==3){ // everything runs
    vec2 q=p; for(float i=1.;i<4.;i++) q+=(vec2(noise(q*i*mix(.7,2.,a.x)+seed*40.),noise(q*i*mix(.7,2.,a.x)+seed*40.+11.))-.5)*.5*much*vec2(mix(.3,1.,a.y),mix(1.4,.5,a.y))/i; x=at(q*k+.5);
  } else if(kind==4){ // light got into the camera
    float e=b.x<.5?dot(p,vec2(cos(a.x*6.28),sin(a.x*6.28)))+.1:.45-length(p-(vec2(a.x,a.y)-.5)*.9); e+=(fog(p*1.8+seed*30.,4)-.5)*.7; float l=smoothstep(mix(.35,.05,much),.75,e); x=screen(x,mix(leak,mid,a.z*.5)*l*.95); x=screen(x,high*smoothstep(mix(.6,.3,much),.95,e)*.95);
  } else if(kind==5){ // ribbed glass
    float n=mix(5.,26.,a.x), t=(a.y<.6?0.:a.y<.8?1.571:.6); vec2 q=spin(t)*p; float f=fract(q.x*n)-.5; q.x+=(f*f*f*4.-f)*mix(.3,1.6,much)/n*2.+f*much*.12; q=spin(-t)*q; x=at(q*k+.5); x*=1.-.28*much*pow(abs(f)*2.,5.); x=screen(x,high*.16*much*smoothstep(.1,.0,abs(f+.22)));
  } else if(kind==6){ // turned or zoomed while the shutter was open
    vec2 m=(vec2(a.x,a.y)-.5)*.6; vec3 s=vec3(0.); float n=0.; for(int i=0;i<34;i++){ float f=(float(i)+shake)/33.; vec2 q=a.z<.5?spin((f-.5)*1.1*much)*(p-m):(p-m)*mix(1.,mix(.4,.75,a.w),f*much); vec3 y=at((q+m)*k+.5); float h=1.+2.*smoothstep(.5,1.,dot(y,vec3(.33))); s+=y*h; n+=h; } x=mix(x,s/n,.95);
  } else if(kind==7){ // it sinks in one color
    float e=dot(p,vec2(cos(a.x*6.28),sin(a.x*6.28)))*1.3+(fog(p*1.5+seed*30.,4)-.5)*.9+.5; vec3 t=a.y<.4?mix(mid,high,.45):a.y<.75?mix(low,other,.5):mix(mid,leak,.5); float l=dot(x,vec3(.3,.59,.11)); x=mix(x,mix(t,screen(t,vec3(l*.35)),.6),smoothstep(mix(1.1,.35,much),mix(1.5,.95,much),e+.25)*.92);
  } else if(kind==9){ x=pow(clamp(x,0.,1.),vec3(a.x)); x=(x-.5)*a.y+.5;
  } else { // an old tape
    float n=mix(6.,40.,a.x), y=p.y+noise(vec2(p.y*3.,seed*9.))*.02, h=hash(vec2(floor(y*n),seed*40.)), g=noise(vec2(y*2.2,seed*30.)); float s=(h-.5)*step(.55,h)*smoothstep(.45,.7,g)*.5*much+(noise(vec2(y*9.,seed*20.))-.5)*.09*much; vec2 q=uv+vec2(s/wide,0.); x=vec3(at(q+vec2(.02*much,0.)).r,at(q).g,at(q-vec2(.02*much,0.)).b); x*=1.-.12*much*(.5+.5*sin(p.y*size.y*.0+p.y*520.));
  }
  o=vec4(clamp(x,0.,1.),1.);
}`;

// makeDream().draw({ look, seed, shoegazy }, width, height) gives a canvas to hang. It is always the same picture, in any size.
export function makeDream() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const programs = {};
  // Every thing has its own small program, made the first time it is needed.
  const program = (name) => programs[name] ??= (() => {
    const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, name === 'shoot' ? SHOOT : PAINT.replace('PICK', `${name}(q)`))); gl.linkProgram(p);
    const names = {}; return { p, at: (n) => (names[n] ??= gl.getUniformLocation(p, n)) };
  })();
  gl.bindVertexArray(gl.createVertexArray());
  let sheets = [], big = '';
  const sheet = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
  function play({ look, seed, shoegazy }, width, height, print) {
    // There are no hard edges in it, so it is made at most this big. Whoever shows it makes it bigger.
    const k = Math.min(1, 1500 / Math.max(width, height)), w = Math.round(width * k), h = Math.round(height * k);
    if (big !== w + 'x' + h) { sheets.forEach((s) => { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); }); sheets = [sheet(w, h), sheet(w, h)]; big = w + 'x' + h; canvas.width = w; canvas.height = h; }
    const five = [...look.sky, look.other, look.leak].map(hex), { layers, shots } = score(seed, shoegazy), all = [...layers, ...shots, ...(print ? [print] : [])]; gl.viewport(0, 0, w, h);
    all.forEach((l, i) => {
      const paints = i < layers.length, { p, at } = program(paints ? KINDS[l.kind] : 'shoot'); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, i === all.length - 1 ? null : sheets[i % 2].f); gl.bindTexture(gl.TEXTURE_2D, sheets[(i + 1) % 2].t);
      gl.uniform2f(at('size'), w, h); gl.uniform1i(at('under'), 0); gl.uniform1i(at('kind'), l.kind); gl.uniform1f(at('seed'), l.seed); gl.uniform1f(at('much'), l.much); gl.uniform4fv(at('a'), l.a); gl.uniform4fv(at('b'), l.b); gl.uniform3fv(at('C'), (l.colors ?? [0, 1, 2, 3, 4]).flatMap((n) => five[n]));
      if (paints) { gl.uniform4fv(at('c'), l.c); gl.uniform4f(at('cam'), l.turn, l.zoom, l.warp, 0); gl.uniform2f(at('move'), l.x * Math.min(1, w / h * 1.3), l.y); gl.uniform4fv(at('focus'), l.focus); gl.uniform1i(at('mode'), l.mode); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  }
  const GREY = { sky: ['#101010', '#808080', '#f0f0f0'], other: '#606060', leak: '#b0b0b0' }, known = new Map();
  // How light it is, and how much there is to see: a picture of something has edges.
  function measure(seed, shoegazy) {
    const id = seed + '|' + shoegazy; if (known.has(id)) return known.get(id);
    const w = 32, h = 64, px = new Uint8Array(w * h * 4); play({ look: GREY, seed, shoegazy }, w, h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const light = Array.from({ length: w * h }, (_, n) => px[n * 4]), row = [...light].sort((a, b) => a - b), part = (k) => row[Math.floor(row.length * k)]; let edges = 0;
    for (let y = 2; y < h; y++) for (let x = 2; x < w; x++) { const n = y * w + x; edges += Math.min(60, Math.abs(light[n] - light[n - 2]) + Math.abs(light[n] - light[n - 2 * w])); }
    const is = { low: part(0.06), middle: part(0.5), high: part(0.94), edges: edges / (w * h) }; if (known.size > 40) known.clear(); known.set(id, is); return is;
  }
  return {
    canvas,
    draw({ look, seed, shoegazy }, width, height) {
      // First a small one in greys, to see how light it is. The big one is printed lighter or darker, so nothing drowns in black or in white.
      const small = measure(seed, shoegazy), heavy = 1 + (look.crush || 0) * 0.9 + (look.lift > 0.2 ? -0.35 : 0);
      const goal = Math.min(0.7, 0.42 * heavy), print = { kind: 9, much: 1, seed: 0, b: [0, 0, 0, 0], a: [Math.max(0.45, Math.min(1.7, Math.log(goal) / Math.log(Math.max(0.04, Math.min(0.94, small.middle / 255))))) * 0.8 + 0.2, Math.max(1, Math.min(1.35, 130 / Math.max(1, small.high - small.low))), 0, 0] };
      play({ look, seed, shoegazy }, width, height, print); return canvas;
    },
    // A new number: of something else than the last one, and not one that is all fog or all black. It looks at small ones until one is good.
    pick(last, shoegazy, any = Math.random) {
      const before = last && score(last.seed, last.shoegazy).star; let best = null, most = -1;
      for (let i = 0; i < 9 && most < 1; i++) {
        const seed = any(); if (i < 8 && score(seed, shoegazy).star === before) continue;
        const { low, middle, high, edges } = measure(seed, shoegazy), good = Math.min((high - low) / 85, edges / 14, middle / 30, (240 - middle) / 30); if (good > most) { most = good; best = seed; }
      }
      return { seed: best ?? any(), shoegazy };
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
