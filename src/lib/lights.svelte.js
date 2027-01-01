// The light around the time of the song. Every palette has one of six. The line and the pick are always the same, only the light changes.
// Nothing here knows the sound of the song: the hills are made up, and always the same for the same place of the bar.
// Plain canvas, without blur, so phones can do it.
import { store } from './store.js';
import { lookOf } from './skies.js';

const OF = { loveless: 'reverse', 'pink haze': 'reverse', 'colour trip': 'bloom', treasure: 'bloom', sunset: 'haze', souvlaki: 'haze', pastel: 'haze', nowhere: 'waves', 'seabed sunset': 'waves', stratosphere: 'tape', noise: 'tape', 'pipe dreams': 'gaze', around: 'gaze' };
// The colors of a real cover have no palette, so it is the one of the band.
export const lightOf = (colors, band) => OF[colors[0] === '#' ? lookOf(band || '') : colors] || 'haze';

// Whether the bar changes with the colors. Your account keeps it (account.svelte.js).
export const lights = $state({ on: store.get('lights') !== '0' });
let tell = () => {};
export const onlights = (f) => { tell = f; };
export const lightsQuietly = (on) => { lights.on = on; store.set('lights', on ? '1' : '0'); };
export const setLights = (on) => { lightsQuietly(on); tell(on); };

export const HIGH = 80; // the canvas is higher than the bar, the line is in the middle
const hash=(i)=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)},noise=(x)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hash(i)*(1-u)+hash(i+1)*u},clip=(v)=>Math.max(0,Math.min(1,v)),ease=(v)=>{v=clip(v);return v*v*(3-2*v)};
const rgba = (c, a) => `rgba(${c},${Math.max(0, a).toFixed(3)})`; // c: "255,120,29"
// A soft spot of light. side: 1 only to the right of x, -1 only to the left.
const spot=(g,x,y,rx,ry,c,a,side=0)=>{const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,rgba(c,a));r.addColorStop(.3,rgba(c,a*.5));r.addColorStop(.62,rgba(c,a*.14));r.addColorStop(1,rgba(c,0));g.save();g.translate(x,y);g.scale(rx,ry);g.fillStyle=r;g.fillRect(side>0?0:-1,-1,side?1:2,2);g.restore()};
const line=(g,P,W,y,C,was=.45)=>{const r=g.createLinearGradient(0,0,P,0);r.addColorStop(0,rgba(C.ink,was));r.addColorStop(1,rgba(C.ink,1));g.fillStyle=rgba(C.ink,.2);g.beginPath();g.roundRect(P,y-1.5,Math.max(0,W-P),3,1.5);g.fill();g.fillStyle=r;g.beginPath();g.roundRect(0,y-1.5,P,3,1.5);g.fill()};
// Hills of light that stand on the line. up: 1 or -1.
const hills=(g,P,W,low,y,h,k,t,s,c,a,up,rough=0)=>{const r=g.createLinearGradient(0,y,0,y-up*h);r.addColorStop(0,rgba(c,a));r.addColorStop(.35,rgba(c,a*.62));r.addColorStop(.75,rgba(c,a*.2));r.addColorStop(1,rgba(c,0));g.fillStyle=r;const size=(x)=>(1-(1-low)*ease((x-P+14)/64))*ease(x/46+.08)*ease((W-x)/46+.08);for(let n=0;n<4;n++){g.beginPath();g.moveTo(0,y);for(let x=0;x<=W;x+=rough?2:4){const v=.64*noise(x/k+s+t*.07)+.36*noise(x/(k*.43)+s*3-t*.1),q=rough?(noise(x/4.3+s*9)-.5)*rough:0;g.lineTo(x,y-up*h*clip((v*1.7-.3+q)*(1-n*.2))*size(x))}g.lineTo(W,y);g.fill()}};
let GRAIN,OFF;const grain=()=>{if(GRAIN)return GRAIN;const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),d=g.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=Math.random()*120}g.putImageData(d,0,0);return GRAIN=c};
const draw={
  reverse(g,W,y,P,t,C,e){line(g,P,W,y,C,.32);g.globalCompositeOperation='lighter';const sw=(p,f)=>(.72+.28*Math.sin(t*f+p))*(.5+.5*e),w=Math.min(W*.36,185);
    [[C.k3,-3,0,.5],[C.j3,3,2.1,.55],[C.ink,0,4,.42]].forEach(([c,d,p,a],i)=>{spot(g,P+4,y+d,w*sw(p,.5),i==2?5:15,c,a*(.45+.55*e),1);spot(g,P+4,y-d,w*1.5*sw(p+1,.33),i==2?4:12,c,a*.6*(.45+.55*e),-1)})},
  bloom(g,W,y,P,t,C,e){g.globalCompositeOperation='lighter';const many=W<420?[.1,.29,.5,.72,.92]:[.1,.17,.34,.42,.58,.74,.81,.94];many.forEach((u,i)=>{const r=(W<420?17:20)+hash(i+2)*16,x=u*W+Math.sin(t*.16+i*2)*5,lit=ease((P-x+18)/46),a=(.055+.25*lit)*(.6+.4*e)*(.86+.14*Math.sin(t*.4+i*1.7)),c=[C.k2,C.pink,C.j3,C.k3,C.j2][(i*2+1)%5],d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,rgba(c,a*.8));d.addColorStop(.6,rgba(c,a*.92));d.addColorStop(.8,rgba(c,a));d.addColorStop(.91,rgba(c,a*.45));d.addColorStop(1,rgba(c,0));g.fillStyle=d;g.beginPath();g.arc(x,y,r,0,7);g.fill();if(lit>.05)spot(g,x,y,r*2.2,r*1.3,c,a*.7*lit)});g.globalCompositeOperation='source-over';line(g,P,W,y,C)},
  haze(g,W,y,P,t,C,e){line(g,P,W,y,C,.55);g.globalCompositeOperation='lighter';const q=.5+.5*e;for(let x=8;x<P;x+=26){const v=noise(x/95+t*.06),u=x/P;spot(g,x,y+(v-.5)*3,58,8+13*v,noise(x/140+7-t*.03)>.5?C.pink:C.k2,(.05+.15*v)*(.3+.7*u)*q)}const b=.86+.14*Math.sin(t*.45);spot(g,P,y,78*b,27*b,C.k2,.34*q);spot(g,P,y,40,16,C.ink,.3*q)},
  waves(g,W,y,P,t,C,e){const q=.45+.55*e;g.globalCompositeOperation='lighter';hills(g,P,W,.34,y,36,112,t,2,C.j3,.2*q,1);hills(g,P,W,.34,y,30,80,-t*.8,9,C.pink,.15*q,1);hills(g,P,W,.34,y,19,96,t*.9,5,C.j2,.12*q,-1);g.globalCompositeOperation='source-over';line(g,P,W,y,C)},
  tape(g,W,y,P,t,C,e){const wow=(x)=>Math.sin(x/130+t*.5)*.9*e;for(let x=0;x<W;x+=3){const on=x<P,worn=clip((noise(x/17+4)*.6+noise(x/5+t*.02+30)*.4-.24)*3.1),u=x/Math.max(P,1),a=on?(.34+.66*u)*(.2+.8*worn):.2*(.35+.65*worn),h=(on?3.2:2.2)*(.55+.6*noise(x/9+70));g.fillStyle=rgba(C.ink,a);g.fillRect(x,y+wow(x)-h/2,3.1,h)}
    g.globalCompositeOperation='lighter';const copy=(dy,c,a,s)=>{for(let x=0;x<P;x+=4){const v=clip((noise(x/46+s+t*.05)-.42)*2.6);if(v)(g.fillStyle=rgba(c,a*v*(.35+.65*x/P)*(.5+.5*e)),g.fillRect(x,y+dy+wow(x+60),4.1,1.6))}};copy(-6,C.k3,.5,11);copy(6.5,C.j3,.55,23);copy(-11,C.k2,.2,41);spot(g,P,y,90,11,C.k3,.22*(.5+.5*e),-1)},
  gaze(g,W,y,P,t,C,e,r){const o=OFF||(OFF=document.createElement('canvas'));o.width=W*r;o.height=80*r;const q=o.getContext('2d');q.scale(r,r);const m=.45+.55*e;q.globalCompositeOperation='lighter';hills(q,P,W,.3,y,37,70,t,4,C.j3,.24*m,1,.1);hills(q,P,W,.3,y,26,52,-t,15,C.pink,.13*m,1,.1);hills(q,P,W,.3,y,35,62,-t*.8,8,C.k3,.24*m,-1,.1);hills(q,P,W,.3,y,20,44,t*.9,21,C.pink,.12*m,-1,.1);q.globalCompositeOperation='destination-out';q.setTransform(1,0,0,1,Math.floor(t*3)*37%160-160,Math.floor(t*3)*61%160-160);q.fillStyle=q.createPattern(grain(),'repeat');q.fillRect(0,0,o.width+320,o.height+320);g.globalCompositeOperation='lighter';g.drawImage(o,0,0,W,80);spot(g,P,y,60,20,C.k2,.25*m);g.globalCompositeOperation='source-over';line(g,P,W,y,C)}
};
export const plain = (g, W) => { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, HIGH / 2 - 1.5, W, 3); };
// One picture. kinds: [[which light, how much of it]], two while one turns into the other. P: where the pick is. e: 1 while it plays, 0 when it is still.
export function paint(g, W, r, kinds, P, t, C, e) {
  g.setTransform(r, 0, 0, r, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, HIGH);
  for (const [kind, much] of kinds) if (much > 0.01) { g.save(); g.globalAlpha = much; draw[kind](g, W, HIGH / 2, P, t, C, e, r); g.restore(); }
}
