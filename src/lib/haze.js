// Shoegaze yourself: a chain of small WebGL2 programs that turns a picture into a hazy one. Everything stays on the device.
//   1. soft   the picture, small and blurred
//   2. glow   only the bright parts, blurred a lot
//   3. final  a smeared, still readable picture over the soft one, an echo, the glow, the colours, light leaks and grain
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);

// `sky` goes from the shadows to the light, in the colours of the site's sunset, and `other` mixes in like its clouds. `smear` and `lift` belong to the look.
export const LOOKS = [
  // Named after records, for how they feel. The colors are our own, not taken from the sleeves.
  // `trip` pulls the color channels apart, `ripple` bends the picture like water,
  // `plate` prints it all in one ink, from its shadow to its color, and only the brightest light stays white,
  // `drain` takes the color out first, `crush` makes it darker and harder, `rough` turns the grain into cheap paper.
  { name: 'loveless', by: 'mbv', sky: ['#3a0526', '#ff2f6e', '#ffc3cf'], other: '#c01fa8', leak: '#ff2a4a', blur: 0.7, glow: 0.75, wash: 0.95, grain: 0.5, echo: 0.85, smear: 1.9, lift: 0.08, trip: 0.15, ripple: 0.1 },
  { name: 'colour trip', by: 'ringo deathstarr', sky: ['#1b0b5c', '#ff3fa0', '#fff06a'], other: '#00b8d8', leak: '#ff7a1a', blur: 0.4, glow: 0.6, wash: 0.5, grain: 0.25, echo: 0.6, smear: 0.35, lift: 0.04, trip: 1, ripple: 0.25 },
  { name: 'souvlaki', by: 'slowdive', sky: ['#04202e', '#1f7f94', '#d9f5e4'], other: '#3a4fae', leak: '#66d6c0', blur: 0.55, glow: 0.6, wash: 0.85, grain: 0.25, echo: 0.55, smear: 0.4, lift: 0.08, trip: 0.2, ripple: 1 },
  { name: 'treasure', by: 'cocteau twins', sky: ['#6b5a78', '#e9bfa6', '#fffbee'], other: '#b9a6dc', leak: '#ffe2a8', blur: 0.6, glow: 1, wash: 0.7, grain: 0.15, echo: 0.45, smear: 0.2, lift: 0.26, trip: 0, ripple: 0 },
  { name: 'stratosphere', by: 'duster', sky: ['#1f2a22', '#8f8a4e', '#f3e3b4'], other: '#4f7a68', leak: '#d9682a', blur: 0.38, glow: 0.35, wash: 0.8, grain: 0.75, echo: 0.2, smear: 0.25, lift: 0.18, trip: 0.3, ripple: 0.05 },
  { name: 'nowhere', by: 'ride', sky: ['#0a0f1c', '#6d7c92', '#f2f5fa'], other: '#495a80', leak: '#aebfe0', blur: 0.5, glow: 0.5, wash: 1, grain: 0.6, echo: 0.8, smear: 0.7, lift: 0.03, trip: 0, ripple: 0 },
  { name: 'pipe dreams', by: 'whirr', sky: ['#0a0d09', '#7c4120', '#cdb27c'], other: '#4d5c36', leak: '#7a2c12', blur: 0.45, glow: 0.3, wash: 0.95, grain: 0.45, echo: 0.45, smear: 0.7, lift: 0.03, drain: 0.45, crush: 0.6, rough: 0.25 },
  { name: 'around', by: 'whirr', sky: ['#040404', '#5a5a5a', '#ededed'], other: '#4a4a4a', leak: '#3c3c3c', blur: 0.3, glow: 0.3, wash: 1, grain: 0.85, echo: 0.3, smear: 0.35, lift: 0, drain: 1, crush: 0.85, rough: 1 },
  // One flat red. On the site the only white is the line of light near the ground. A photo becomes shades of that red, and nothing in it bends.
  { name: 'seabed sunset', by: 'sinking summer', sky: ['#4a0512', '#ee1935', '#fff0ec'], other: '#c40f2c', leak: '#fff4f0', blur: 0.3, glow: 0.3, wash: 1, grain: 0.16, echo: 0, smear: 0.2, lift: 0, plate: 1 },
  // And four without a record. Sunset is what the site wears at first.
  { name: 'pink haze', sky: ['#2a0f3a', '#d03c78', '#ffd3c2'], other: '#5f4fd0', leak: '#ff5a86', blur: 0.62, glow: 0.8, wash: 0.8, grain: 0.35, echo: 0.5, smear: 0.4, lift: 0.06 },
  { name: 'pastel', sky: ['#544f9c', '#e884ac', '#fff1e2'], other: '#6fa3e8', leak: '#ffa98e', blur: 0.42, glow: 0.6, wash: 0.74, grain: 0.2, echo: 0.3, smear: 0.14, lift: 0.22 },
  { name: 'noise', sky: ['#0c0614', '#a52a48', '#ffa468'], other: '#3a3596', leak: '#fe5402', blur: 0.4, glow: 0.4, wash: 0.72, grain: 0.9, echo: 0.75, smear: 1, lift: 0 },
  { name: 'sunset', sky: ['#33285a', '#f05c5e', '#ffdcb4'], other: '#6b81b4', leak: '#fe5402', blur: 0.5, glow: 0.7, wash: 0.85, grain: 0.35, echo: 0.45, smear: 0.6, lift: 0.07 },
];
// A look that nobody has seen: five colors that go together, from anywhere on the wheel, and every value somewhere else.
export function mixLook(any = Math.random) {
  const at = (a, b) => a + any() * (b - a), one = (...some) => some[Math.floor(any() * some.length)], maybe = (chance, a, b) => (any() < chance ? at(a, b) : 0);
  const color = (h, s, l) => { h = ((h % 360) + 360) % 360; const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  const h = at(0, 360), turn = one(1, -1), pale = any() < 0.15;
  return { name: 'mix', sky: [color(h + turn * at(20, 110), at(0.45, 0.85), at(0.05, 0.16)), color(h, pale ? at(0.1, 0.35) : at(0.6, 0.98), at(0.45, 0.6)), color(h - turn * at(10, 80), at(0.6, 1), at(0.8, 0.93))],
    other: color(h + turn * at(90, 200), at(0.45, 0.9), at(0.36, 0.56)), leak: color(h - turn * at(0, 60), at(0.75, 1), at(0.5, 0.62)),
    blur: at(0.3, 0.7), glow: at(0.3, 0.95), wash: at(0.55, 1), grain: at(0.15, 0.85), echo: at(0.2, 0.85), smear: at(0.15, 1.5), lift: at(0, 0.18), trip: maybe(0.45, 0.1, 1), ripple: maybe(0.35, 0.1, 1), drain: maybe(0.12, 0.2, 0.6), crush: maybe(0.2, 0.2, 0.7), rough: maybe(0.15, 0.2, 0.9) };
}
// The smear is part of the blur: no blur, no smear.
export const smearOf = (look, blur) => Math.min(2.4, look.smear * Math.min(1.7, blur / look.blur));
export const KNOBS = ['blur', 'glow', 'wash', 'grain', 'echo'];

const VERT = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D src;`;
// The first pass also crops nothing: it only copies, mirrors a front camera, and keeps the bright parts when asked.
const COPY = `${HEAD} uniform float bright; uniform vec2 flip;
void main(){ vec3 c=texture(src,mix(uv,1.-uv,flip)).rgb; float l=dot(c,vec3(.3,.59,.11)); o=vec4(c*mix(1.,smoothstep(.34,.86,l),bright),1.); }`;
const BLUR = `${HEAD} uniform vec2 dir;
void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-10;i<=10;i++){ float w=exp(-float(i*i)/40.); c+=texture(src,uv+dir*float(i)).rgb*w; n+=w; } o=vec4(c/n,1.); }`;
const FINAL = `${HEAD}
uniform sampler2D soft, glowing; uniform vec2 flip, size; uniform vec3 low, mid, high, other, leak;
uniform float blur, glow, wash, grain, echo, smear, lift, trip, ripple, drain, crush, rough, plate, seed, moment; uniform int taps;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float cloud(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.+7.3; a*=.5; } return v; }
vec3 screen(vec3 a,vec3 b){ return 1.-(1.-a)*(1.-b); }
// l is how small a copy of the picture to read from: a long smear with few steps needs a softer one, or the steps show.
vec3 at(vec2 p,float l){ vec2 off=(p-.5)*.012*(blur+smear); vec2 a=mix(p+off,1.-p-off,flip),b=mix(p,1.-p,flip),c=mix(p-off,1.-p+off,flip);
  return vec3(textureLod(src,a,l).r,textureLod(src,b,l).g,textureLod(src,c,l).b); }
vec2 bend(vec2 p){ return p+ripple*vec2(.022*sin(p.y*19.+seed*20.+2.*noise(p*3.)),.012*sin(p.x*13.+seed*11.)); }
void main(){
  vec2 q=bend(uv);
  float turn=.35+seed*.9; vec2 way=vec2(cos(turn),sin(turn))*vec2(size.y/size.x,1.)*.045*smear;
  float far=clamp(log2(max(1.,length(way*2.*size)/float(taps)))+.2,0.,6.);
  float ghost=max(far,blur*blur*4.6);
  float shake=hash(uv*size+seed)-.5; vec3 sharp=vec3(0.); float n=0.;
  for(int i=0;i<taps;i++){ float k=(float(i)+shake*.9)/float(taps-1)-.5, w=1.-abs(k)*1.2; sharp+=at(q+way*k*2.,far)*w; n+=w; }
  sharp/=n;
  vec3 mist=texture(soft,q).rgb;
  // The trip: red, green and blue come from different places, twice.
  vec2 apart=vec2(cos(seed*5.),.6*sin(seed*5.))*.045*trip;
  vec3 torn=vec3(at(q+apart,ghost).r,at(q-apart*.35,ghost).g,at(q-apart,ghost).b);
  sharp=mix(sharp,torn,min(1.,trip*1.6)*(1.-.5*blur*blur)); mist=mix(mist,vec3(texture(soft,q+apart*1.8).r,mist.g,texture(soft,q-apart*1.8).b),min(1.,trip*1.6));
  vec3 c=mix(sharp,mist,blur*.7+blur*blur*blur*.27);
  c=mix(c,max(c,mist),blur*.5);
  // The echo: two larger, moved copies, like a guitar with too much delay.
  vec2 away=vec2(cos(seed*6.),.35*sin(seed*9.))*.13*echo;
  vec3 one=mix(at((q-.5)*.94+.5+away,ghost+1.),mist,.35), two=mix(at((q-.5)*.88+.5-away*1.3,ghost+1.),mist,.6);
  c=screen(c*(1.-.2*echo),one*mix(vec3(1.),other*1.5,.7)*.62*echo); c=screen(c,two*mix(vec3(1.),leak,.7)*.42*echo);
  c=screen(c,texture(glowing,uv).rgb*mix(vec3(1.),high,.5)*(.75*glow+.75*glow*glow*glow));
  c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),drain);
  c=mix(c,smoothstep(.1,1.02,c*c*(1.9-.9*c)),crush);
  // The colours: the light of the picture picks a place between shadow, middle and light.
  float l=clamp(dot(c,vec3(.3,.59,.11)),0.,1.); l=mix(l,smoothstep(.06,.94,l),.75*wash);
  vec2 wide=uv*vec2(size.x/size.y,1.); float drift=cloud(wide*vec2(1.1,2.1)+seed*17.+cloud(wide*1.7+seed*5.));
  vec3 middle=mix(mid,other,smoothstep(.36,.66,drift+(.5-uv.x)*.18));
  vec3 dyed=l<.5?mix(low,middle,l*2.):mix(middle,high,l*2.-1.);
  float was=dot(c,vec3(.3,.59,.11)); c=clamp(mix(vec3(was),c,1.+.2*wash)*mix(1.,(l+.02)/(was+.02),.8),0.,1.);
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+.9*trip);
  c=mix(c,dyed,wash*.84);
  float veil=smoothstep(.55,.85,cloud(wide*vec2(.9,1.6)+seed*31.+4.));
  c=screen(c,leak*veil*wash*.6);
  c=c*(1.-lift)+mix(low,mid,.35)*lift+lift*.12;
  float ink=smoothstep(.04,.62,l); c=mix(c,mix(mix(low*1.1,mid,ink),high,smoothstep(.6,1.,l)*.85),plate);
  vec2 v=(uv-.5)*2.; c=mix(c,c*mix(low,vec3(.5),.4)*1.3,smoothstep(.55,1.9,dot(v,v))*.6*max(wash,blur)*(1.-.7*plate));
  float scale=max(size.x,size.y)/1000.; vec2 g=floor(uv*size/max(1.,scale))+moment*61.;
  float dust=(hash(g)+hash(g+9.7)+hash(g*1.7+3.1))/3.-.5; 
  // Rough: bigger grains with the threads of the paper in them, strongest in the greys.
  vec2 t=floor(uv*size/max(1.,scale*1.7)); float thread=(hash(vec2(t.x,floor(t.y/5.)))+hash(vec2(floor(t.x/4.),t.y)))*.5-.5, lump=hash(t+moment*37.)-.5;
  dust=mix(dust,lump*.62+thread*.5,rough);
  c+=dust*grain*.42*(1.-.55*l)*mix(1.,smoothstep(.0,.22,l)*1.25,rough);
  o=vec4(clamp(c,0.,1.),1.);
}`;

// Draws on `canvas`. `load(picture, width, height)` once per picture, then `draw(knobs)` as often as you like.
export function makeHaze(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = (frag) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const names = {};
    return { p, at: (n) => (names[n] ??= gl.getUniformLocation(p, n)) };
  };
  const texture = (small = true) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const copy = program(COPY), blur = program(BLUR), final = program(FINAL);
  gl.bindVertexArray(gl.createVertexArray());
  const src = texture(false);
  const pads = [0, 1, 2, 3].map(() => ({ t: texture(), f: gl.createFramebuffer() }));
  let W = 0, H = 0, w = 0, h = 0, mirror = false;

  function run(prog, target, width, height, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, width, height); gl.useProgram(prog.p);
    set((n) => prog.at(n)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const flips = (at) => gl.uniform2f(at('flip'), mirror ? 1 : 0, 1);

  return {
    load(picture, width, height, front = false) {
      mirror = front;
      if (width !== W || height !== H) {
        canvas.width = W = width; canvas.height = H = height;
        const small = Math.min(1, 480 / Math.max(W, H));
        w = Math.max(1, Math.round(W * small)); h = Math.max(1, Math.round(H * small));
        for (const pad of pads) {
          bind(0, pad.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, pad.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pad.t, 0);
        }
      }
      bind(0, src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D);
    },
    // The whole look at once, for the small previews.
    preview(look, seed) { this.draw({ look, knobs: look, seed, taps: 8 }); },
    draw({ look, knobs, seed = 0, moment = 0, taps = 24 }) {
      if (!W || gl.isContextLost()) return;
      const wash = ([into, other], bright, spread, rounds) => {
        run(copy, into.f, w, h, (at) => { bind(0, src); gl.uniform1i(at('src'), 0); gl.uniform1f(at('bright'), bright); flips(at); });
        for (let k = 0; k < rounds; k++) {
          run(blur, other.f, w, h, (at) => { bind(0, into.t); gl.uniform1i(at('src'), 0); gl.uniform2f(at('dir'), spread / w, 0); });
          run(blur, into.f, w, h, (at) => { bind(0, other.t); gl.uniform1i(at('src'), 0); gl.uniform2f(at('dir'), 0, spread / h); });
        }
        return into.t;
      };
      const soft = wash(pads.slice(0, 2), 0, 0.5 + knobs.blur * 1.2 + knobs.blur ** 3 * 1.6, 2), glowing = wash(pads.slice(2, 4), 1, 2.6 + knobs.glow * 1.6, 2);
      run(final, null, W, H, (at) => {
        bind(0, src); gl.uniform1i(at('src'), 0); bind(1, soft); gl.uniform1i(at('soft'), 1); bind(2, glowing); gl.uniform1i(at('glowing'), 2);
        flips(at); gl.uniform2f(at('size'), W, H); gl.uniform1i(at('taps'), taps);
        ['low', 'mid', 'high'].forEach((n, i) => gl.uniform3fv(at(n), hex(look.sky[i]))); gl.uniform3fv(at('leak'), hex(look.leak)); gl.uniform3fv(at('other'), hex(look.other));
        for (const n of [...KNOBS, 'smear', 'lift', 'trip', 'ripple', 'drain', 'crush', 'rough', 'plate']) gl.uniform1f(at(n), knobs[n] || 0);
        gl.uniform1f(at('seed'), seed); gl.uniform1f(at('moment'), moment);
      });
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
