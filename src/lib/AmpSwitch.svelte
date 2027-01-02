<script module>
  // Draws the switch around 0,0 on a canvas. a: 0 lit, 1 off, and on its way in between. It is 37 wide and 55 high, and its light reaches 46 each way.
  const lerp = (a, b, t) => a + (b - a) * t, mx = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  /* eslint-disable */
  function rocker(x, a, D) {
  const e=a*a*(3-2*a),lit=1-e,w=15,h=24,mid=lerp(3.2,-3.2,e),glow=lit;x.save();
  let g=x.createRadialGradient(0,0,6,0,0,44);g.addColorStop(0,`rgba(255,52,36,${.34*glow})`);g.addColorStop(1,'rgba(255,52,36,0)');x.fillStyle=g;x.fillRect(-46,-46,92,92);
  x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=7*D;x.shadowOffsetY=3*D;x.beginPath();x.roundRect(-w-3.5,-h-3.5,w*2+7,h*2+7,6.5);g=x.createLinearGradient(0,-h-4,0,h+4);g.addColorStop(0,'#4a433d');g.addColorStop(.12,'#15110f');g.addColorStop(1,'#0b0908');x.fillStyle=g;x.fill();x.shadowColor='transparent';x.lineWidth=.9;x.strokeStyle='rgba(255,241,234,.26)';x.stroke();
  x.save();x.beginPath();x.roundRect(-w,-h,w*2,h*2,3.6);x.clip();const R=(c,d)=>`rgb(${mx(d,c,glow).map(Math.round)})`;
  // two halves that lean: the one pressed in is in the shade, the other one catches the light
  g=x.createLinearGradient(0,-h,0,mid);g.addColorStop(0,R([176,12,14],[92,26,28]));g.addColorStop(1,R([250,48,34],[74,20,23]));x.fillStyle=g;x.fillRect(-w,-h,w*2,h+mid);
  g=x.createLinearGradient(0,mid,0,h);g.addColorStop(0,R([255,74,50],[58,16,20]));g.addColorStop(1,R([255,112,78],[40,12,16]));x.fillStyle=g;x.fillRect(-w,mid,w*2,h-mid);
  g=x.createRadialGradient(0,4,1,0,4,22);g.addColorStop(0,`rgba(255,206,150,${.6*glow})`);g.addColorStop(1,'rgba(255,150,90,0)');x.fillStyle=g;x.fillRect(-w,-h,w*2,h*2);
  x.fillStyle=`rgba(255,225,215,${.3+.2*glow})`;x.fillRect(-w,mid-.5,w*2,1.1);
  const top=lerp(0,1,e);x.fillStyle=`rgba(255,235,228,${.1+.32*top})`;x.fillRect(-w,-h,w*2,1.2+3*top);x.fillStyle=`rgba(255,235,228,${.1+.42*(1-top)})`;x.fillRect(-w,h-1.2-3*(1-top),w*2,1.2+3*(1-top));
  g=x.createLinearGradient(0,-h,0,-h+9);g.addColorStop(0,`rgba(20,0,4,${.62*(1-top)})`);g.addColorStop(1,'rgba(20,0,4,0)');x.fillStyle=g;x.fillRect(-w,-h,w*2,9);g=x.createLinearGradient(0,h,0,h-9);g.addColorStop(0,`rgba(10,0,4,${.7*top})`);g.addColorStop(1,'rgba(10,0,4,0)');x.fillStyle=g;x.fillRect(-w,h-9,w*2,9);x.restore();
  x.lineCap='round';x.lineWidth=2.3;x.strokeStyle=`rgba(255,244,236,${.6+.3*e})`;x.beginPath();x.arc(0,h*.55+mid*.3,4.5,0,7);x.stroke();x.restore()}
</script>
<script>
  // The red switch that turns an amp on. Lit when on. <AmpSwitch bind:on label="Only Present" />. --size is its width.
  import { Tween } from 'svelte/motion';
  let { on = $bindable(false), label, onchange, ...rest } = $props();
  const a = Tween.of(() => (on ? 0 : 1), { duration: 170 }), D = Math.min(3, (globalThis.devicePixelRatio || 1) * 1.2);
  const draw = (c) => { const x = c.getContext('2d'); c.width = c.height = 92 * D; $effect(() => { x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, 92, 92); x.translate(46, 46); rocker(x, a.current, D); }); };
</script>

<button type="button" class="ampswitch" role="switch" aria-checked={on} aria-label={label} title={label} onclick={() => { on = !on; onchange?.(on); }} {...rest}><canvas {@attach draw}></canvas></button>

<style>
  .ampswitch{all:unset;box-sizing:border-box;position:relative;width:var(--size,37px);aspect-ratio:37/55;cursor:pointer;border-radius:17%/11%;-webkit-tap-highlight-color:transparent}
  .ampswitch::after{content:"";position:absolute;inset:-6px -12px}.ampswitch:focus-visible{outline:2px solid #1b1408;outline-offset:2px}
  canvas{position:absolute;left:50%;top:50%;width:calc(var(--size,37px)*92/37);height:calc(var(--size,37px)*92/37);translate:-50% -50%;pointer-events:none}
</style>
