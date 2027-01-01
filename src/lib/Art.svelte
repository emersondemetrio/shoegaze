<script module>
  let kept = null; // your photo and its settings, while you go and pick another song
</script>

<script>
  // Shoegaze yourself: a photo or the camera goes in, a hazy picture comes out. Nothing is uploaded.
  //
  // What is on the wall (mode)      What it waits for (busy)        What it says
  //   empty   the cat                 photo    opening a file         oops    it went wrong, and what to do
  //   photo   your picture            camera   asking, first frame    done    saved, sent
  //   camera  the live picture        saving   making the PNG         says    while you drag or hold
  //   made    a wallpaper made here, by dream.js
  // On top of any of them: broken (no WebGL2, nothing works), asleep (the graphics card let go), over (a file above the page).
  // A failure never takes away what was on the wall before.
  import Button from './Button.svelte';
  import Round from './Round.svelte';
  import { title } from './words.js';
  import { longest } from '../phone/skyline.js';
  import { onMount, tick } from 'svelte';
  import { makeHaze, smearOf, mixLook, LOOKS, KNOBS } from './haze.js';
  import { scene } from './scene.js';
  import { store } from './store.js';
  import { makeDream, led } from './dream.js';
  import cat from './cat.webp';
  import Turn from './Turn.svelte';
  import ArtAbout from './ArtAbout.svelte';
  import Icon from './Icon.svelte';
  import { phone } from './phone.svelte.js';

  const PHOTO = 2048, CAMERA = 1080; // the longest side
  const LABELS = { blur: 'Blur', glow: 'Glow', wash: 'Color', grain: 'Grain', echo: 'Echo' };
  // A wallpaper is hazy already, so a look does about half of what it does to a photo.
  const pick = (look, soft = 1) => Object.fromEntries(KNOBS.map((k) => [k, look[k] * soft]));
  let about = $state();
  let canvas = $state(), video = $state(), file = $state(), haze = null, picture = null;
  let mode = $state('empty'); // empty, photo, camera, made
  const soft = $derived(mode === 'made' ? 0.55 : 1);
  let look = $state.raw(LOOKS[0]), knobs = $state(pick(LOOKS[0])), power = $state(1), seed = $state(0.2);
  let plain = $state(false), over = $state(false), front = $state(true), shape = $state(1);
  let busy = $state(''), oops = $state(''), done = $state(''), broken = $state(false), asleep = $state(false), flash = $state(0), cameras = $state(0), wall = $state(0);
  let stream = null, turn = 0, task = 0, taken = null; // taken: your last photo
  const nextFrame = () => new Promise((go) => { requestAnimationFrame(() => setTimeout(go)); });
  $effect(() => { if (oops && !broken) { const id = setTimeout(() => { oops = ''; }, 8000); return () => clearTimeout(id); } });
  $effect(() => { if (done) { const id = setTimeout(() => { done = ''; }, 2600); return () => clearTimeout(id); } });

  const touch = matchMedia('(pointer:coarse)').matches;
  const fit = (w, h, most) => { const k = Math.min(1, most / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
  const worn = $derived(mode === 'made' && made ? led(look, made.seed) : look); // on a wallpaper one color leads, and the haze follows it
  const now = () => { const k = plain ? 0 : power; return { ...Object.fromEntries(KNOBS.map((n) => [n, knobs[n] * k])), ...Object.fromEntries(['lift', 'trip', 'ripple', 'drain', 'crush', 'rough', 'plate'].map((n) => [n, (worn[n] || 0) * k * (['lift', 'trip', 'ripple'].includes(n) ? soft : 1)])), smear: smearOf(worn, knobs.blur) * k }; };
  let behind = $state(), beat = 0;
  function draw() { paint(); if (behind && (mode !== 'camera' || beat++ % 8 === 0)) behind.getContext('2d').drawImage(canvas, 0, 0, 48, 48); }
  function paint() { haze?.draw({ look: worn, knobs: now(), seed, taps: mode === 'camera' ? 10 : 24, moment: mode === 'camera' ? (performance.now() % 1000) / 1000 : 0 }); }
  $effect(() => { now(); look; seed; if (mode !== 'camera' && picture) { const id = requestAnimationFrame(draw); return () => cancelAnimationFrame(id); } });

  async function ready() {
    if (haze) return true;
    await tick();
    try { haze = makeHaze(canvas); } catch (error) { console.error(error); }
    broken = !haze;
    return !!haze;
  }
  // Every look on your own picture, as big as a stamp. One small drawing board paints them all.
  let stamps = $state([]), board = null, small = null, gone = false; // small: the part of the picture on the covers
  async function previews(source, w, h) {
    await tick();
    const side = 168, c = document.createElement('canvas'); c.width = c.height = side;
    const k = Math.min(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(source, (w - k) / 2, (h - k) / 2.4, k, k, 0, 0, side, side);
    board ??= document.createElement('canvas');
    try { board.haze ??= makeHaze(board); } catch { return; }
    if (!board.haze) return;
    board.haze.load(c, side, side);
    [...LOOKS, ...(mix ? [mix] : [])].forEach((l, i) => { if (!stamps[i]) return; board.haze.preview(l, seed); stamps[i].getContext('2d').drawImage(board, 0, 0); });
  }
  function hang(c) { picture = taken = small = c; show(c, c.width, c.height, false); mode = 'photo'; draw(); reveal(true); previews(c, c.width, c.height); }
  /* ---------- a wallpaper ---------- */
  // made: its number and what is on it. form: for which screen it is, yours at first.
  let made = $state.raw(null), form = $state(phone.on ? 'phone' : 'computer'), dream = null, bare = $state(false), given = null; // given: the colors the last wallpaper came with
  // shoegazy: guitars, pedals and hair are on the wallpapers. It stays as you left it.
  let shoegazy = $state(store.get('shoegazy') !== 'off');
  function gaze() { shoegazy = !shoegazy; store.set('shoegazy', shoegazy ? 'on' : 'off'); make().then(() => { done = shoegazy ? 'Shoegazy On' : 'Shoegazy Off'; }); }
  const fills = $derived(mode === 'made' && form === (phone.on ? 'phone' : 'computer')); // it is as big as the page
  // The size of the file: exactly your screen, or a common one for the other kind.
  function pixels() {
    const k = devicePixelRatio || 1, own = [screen.width * k, screen.height * k].map(Math.round), long = Math.max(...own), short = Math.min(...own);
    return form === 'phone' ? (phone.on ? [short, long] : [1290, 2796]) : phone.on ? [2560, 1600] : [long, short];
  }
  function weave(whole) {
    dream ??= makeDream(); if (!dream || !made) return;
    const size = pixels(), [w, h] = whole ? size : fit(...size, 1920);
    picture = dream.draw({ look, ...made }, w, h); show(picture, w, h, false); if (whole) paint(); else draw();
  }
  $effect(() => { if (mode === 'made') { look; made; form; const id = requestAnimationFrame(() => weave()); return () => cancelAnimationFrame(id); } });
  async function make() {
    if (busy || !await ready()) return;
    demo?.stop(); stop(); task++; oops = done = '';
    dream ??= makeDream(); if (!dream) return;
    const first = mode !== 'made'; made = dream.pick(made, shoegazy);
    mode = 'made'; taken = null; power = 1; 
    // New colors every time, until you choose some yourself. Those stay.
    if (first || look === given) { const rest = LOOKS.filter((l) => l !== look); given = rest[Math.floor(Math.random() * rest.length)]; choose(given); reveal(first); } else choose(look);
    await tick(); woven();
  }
  // The covers of the looks: the same wallpaper in the colors of each.
  function woven() {
    board ??= document.createElement('canvas'); dream ??= makeDream();
    try { board.haze ??= makeHaze(board); } catch { return; }
    if (!board.haze || !dream) return;
    // The middle of the same picture, so a cover never shows something else than the big one.
    const [pw, ph] = pixels(), k = 168 / Math.min(pw, ph), w = Math.round(pw * k), h = Math.round(ph * k), cut = document.createElement('canvas'), x = cut.getContext('2d'); cut.width = cut.height = 168;
    all.forEach((l, i) => { if (!stamps[i]) return; x.drawImage(dream.draw({ look: l, ...made }, w, h), (w - 168) / 2, (h - 168) / 2, 168, 168, 0, 0, 168, 168); board.haze.load(cut, 168, 168); const d = led(l, made.seed); board.haze.draw({ look: d, knobs: { ...d, ...pick(l, 0.55), smear: d.smear * 0.55 }, seed, taps: 8 }); stamps[i].getContext('2d').drawImage(board, 0, 0); });
    weave();
  }
  function show(source, w, h, mirrored) { shape = w / h; haze?.load(source, w, h, mirrored); }

  /* ---------- the picture is the control ---------- */
  // Drag to the right for more haze, up for more blur. Press and hold to see the original.
  // On a phone a swipe to the side is the next look, and up and down is the haze.
  let drag = null, says = $state(''), known = $state(false), tuning = $state(false);
  const clamp = (v, most = 1) => Math.max(0, Math.min(most, v));
  function press(e) {
    if (e.button || !canvas || e.target.closest('button')) return;
    demo?.stop(); canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, power, blur: knobs.blur, moved: false, wait: setTimeout(() => { if (mode === 'made') { bare = known = true; return; } plain = true; says = 'The original'; }, 260) };
  }
  function pull(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (plain || bare || Math.hypot(dx, dy) < 7) return; drag.moved = known = true; clearTimeout(drag.wait); drag.side = phone.on && Math.abs(dx) > Math.abs(dy); }
    if (drag.side) { drag.by = dx; return; }
    const box = canvas.getBoundingClientRect();
    if (phone.on) { power = clamp(drag.power - dy / box.height * 1.6, 1.25); says = `Haze ${Math.round(power * 80)}`; return; }
    power = clamp(drag.power + dx / box.width * 1.4, 1.25); knobs.blur = clamp(drag.blur - dy / box.height * 1.2);
    says = `Haze ${Math.round(power * 80)} · Blur ${Math.round(knobs.blur * 100)}`;
  }
  function drop_() { if (!drag) return; clearTimeout(drag.wait); if (drag.side && Math.abs(drag.by) > 40) step(drag.by < 0 ? 1 : -1); drag = null; plain = bare = false; says = ''; }
  // Random: colors and values that are new every time. It hangs at the end of the looks until the next one.
  let mix = $state.raw(null);
  const at = (a, b) => a + Math.random() * (b - a);
  async function stamp() { await tick(); if (!board?.haze || !stamps[LOOKS.length]) return; board.haze.preview(mix, seed); stamps[LOOKS.length].getContext('2d').drawImage(board, 0, 0); }
  function surprise() {
    demo?.stop();
    mix = mixLook(); choose(mix); seed = Math.random(); power = at(0.8, 1.15);
    reveal(); stamp();
  }
  const reveal = (at_once) => tick().then(() => { thumb = false; const b = strip?.querySelector('[aria-pressed=true]'); if (b) strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: at_once === true ? 'instant' : 'smooth' }); });
  let strip = $state();
  const all = $derived([...LOOKS, ...(mix ? [mix] : [])]);
  function step(by) { const x = all[(all.indexOf(look) + by + all.length) % all.length]; demo?.stop(); choose(x); reveal(); }
  // On a phone the looks are a dial under your thumb: the one in the middle is on, and it is also the big button.
  let thumb = false; // the dial moves because of you, and not because the page rolls it to a look
  const middle = () => { const at = strip.scrollLeft + strip.clientWidth / 2; return [...strip.children].reduce((best, b, i, bs) => (Math.abs(b.offsetLeft + b.offsetWidth / 2 - at) < Math.abs(bs[best].offsetLeft + bs[best].offsetWidth / 2 - at) ? i : best), 0); };
  function rolled() {
    if (!phone.on || !thumb) return;
    const x = all[middle()]; if (x && x !== look) { demo?.stop(); choose(x); }
  }
  function tapped(x) { if (phone.on && x === look) { act(); return; } demo?.stop(); choose(x); reveal(); }
  const act = () => { if (busy || broken) return; if (mode === 'empty') file.click(); else if (mode === 'camera') still(); else save(); };
  const does = $derived({ empty: ['image', 'Choose a Photo'], photo: ['save', 'Download'], made: ['save', 'Download'], camera: ['camera', 'Take the Picture'] }[mode]);

  /* ---------- before your photo: the haze comes and goes over a cat ---------- */
  let demo = $state.raw(null);
  // The picture, and its face for the small covers. If it does not load, a small drawn scene hangs there.
  // The cat is Chelsea, by Stefan van der Walt. It is free to use (CC0).
  async function hello() {
    const cut = (from, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(from, x, y, w, h, 0, 0, w, h); return c; };
    try { const i = new Image(); i.src = cat; await i.decode(); return [phone.on ? cut(i, 270, 0, 860, 900) : cut(i, 0, 0, i.width, i.height), cut(i, 270, 0, 840, 840)]; } catch { const c = scene(); return [c, c]; }
  }
  async function begin() {
    if (!await ready()) return;
    const [c, face] = await hello();
    if (mode !== 'empty' || demo || gone) return; // you were faster
    picture = c; small = face; show(c, c.width, c.height, false); choose(LOOKS[2]); draw(); reveal(true); previews(face, face.width, face.height);
    let on = true, at = 2, from = performance.now();
    const most = 0.55; // light enough to see that it is a cat
    demo = { stop() { on = false; demo = null; power = 1; } };
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { power = most; return; }
    const step = () => {
      if (!on) return;
      const t = (performance.now() - from) / 1000;
      if (t > 4.2) { from = performance.now(); at = (at + 1) % LOOKS.length; choose(LOOKS[at]); reveal(); }
      const p = t < 0.5 ? 0 : t < 2 ? (t - 0.5) / 1.5 : 1, soft = most * p * p * (3 - 2 * p);
      if (soft !== power) power = soft;
      requestAnimationFrame(step);
    };
    step();
  }

  /* ---------- a photo ---------- */
  // Takes your photo off the wall, and the cat is back.
  function clear() { taken = made = null; taken = picture = null; tuning = false; oops = done = ''; mix = null; mode = 'empty'; begin(); }
  async function take(blob) {
    if (!blob || broken) return;
    const named = /\.(jpe?g|png|webp|gif|avif|bmp|hei[cf])$/i.test(blob.name || '');
    if (!blob.type.startsWith('image/') && !named) { oops = 'Not a picture. Try a JPG or a PNG.'; return; }
    const mine = ++task;
    oops = done = ''; busy = 'photo';
    await nextFrame();
    let c = null;
    try {
      const whole = await createImageBitmap(blob), [w, h] = fit(whole.width, whole.height, PHOTO);
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(whole, 0, 0, w, h); whole.close();
    } catch { c = null; }
    if (mine !== task) return; // you picked another one in the meantime
    busy = '';
    if (!c) { oops = /hei[cf]/i.test(blob.type + blob.name) ? 'This browser cannot open HEIC photos. Save it as a JPG first.' : 'Could not open that picture. Try a JPG or a PNG.'; return; }
    stop(); demo?.stop();
    if (await ready()) hang(c);
  }
  const pasted = (e) => { const x = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/')); if (x) { e.preventDefault(); take(x); } };
  function dropped(e) {
    e.preventDefault(); over = false;
    const files = [...(e.dataTransfer?.files || [])];
    if (files.length) take(files.find((f) => f.type.startsWith('image/')) || files[0]); else oops = 'Save the picture first, then drop the file.';
  }

  /* ---------- the camera ---------- */
  function stop() { turn++; stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); stream = null; if (video) video.srcObject = null; if (busy === 'camera') busy = ''; }
  // Back to your photo, or to the cat if there was none.
  function leave() { const was = mode; stop(); if (taken) { if (was !== 'photo') hang(taken); } else if (was !== 'empty' || !demo) { mode = 'empty'; begin(); } }
  async function look_(facing = front) {
    if (broken) return;
    oops = done = '';
    if (!navigator.mediaDevices?.getUserMedia) { oops = 'There is no camera here. Choose a photo instead.'; return; }
    task++; stop(); busy = 'camera';
    const mine = turn, fail = (text) => { leave(); oops = text; };
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } });
      if (mine !== turn) { got.getTracks().forEach((t) => t.stop()); return; } // cancelled, or left
      stream = got; front = facing; video.srcObject = got;
      got.getTracks().forEach((t) => { t.onended = () => { if (mine === turn) fail('The camera stopped.'); }; });
      await video.play();
      if (mine !== turn) return;
      navigator.mediaDevices.enumerateDevices?.().then((all) => { cameras = all.filter((x) => x.kind === 'videoinput').length; }).catch(() => {});
      // A slow phone gets a smaller live picture. The still is always sharp.
      let most = CAMERA, shown = false, frames = 0, since = performance.now();
      const begun = since;
      const frame = () => {
        if (mine !== turn) return;
        if (!video.videoWidth || !haze) {
          if (busy && performance.now() - begun > 9000) { fail('The camera did not send a picture. Try again.'); return; }
        } else {
          if (busy === 'camera') { demo?.stop(); mode = 'camera'; busy = ''; since = performance.now(); frames = 0; }
          if (++frames === 24) { const each = (performance.now() - since) / 24; if (each > 45 && most > 420) most *= 0.7; frames = 0; since = performance.now(); }
          const [w, h] = fit(video.videoWidth, video.videoHeight, most); show(video, w, h, front); draw();
          if (!shown && video.currentTime > 0.6) { shown = true; previews(video, video.videoWidth, video.videoHeight); }
        }
        requestAnimationFrame(frame);
      };
      frame();
    } catch (error) {
      if (mine !== turn) return;
      fail({ NotAllowedError: 'The camera is blocked. Allow it next to the address, then try again.', NotFoundError: 'There is no camera here. Choose a photo instead.', NotReadableError: 'Another app is using the camera. Close it and try again.' }[error.name] || 'The camera did not start. Try again.');
    }
  }
  // The still is the plain frame, so the look can still change after.
  function still() {
    if (!video.videoWidth) return;
    const [w, h] = fit(video.videoWidth, video.videoHeight, PHOTO), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (front) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(video, 0, 0, w, h);
    stop(); flash++; hang(c);
  }

  /* ---------- out ---------- */
  async function save() {
    if (busy) return;
    busy = 'saving'; oops = done = '';
    await nextFrame();
    if (mode === 'made') weave(true); else draw();
    const blob = await new Promise((go) => { try { canvas.toBlob(go, 'image/png'); } catch { go(null); } });
    if (mode === 'made') weave();
    if (!blob) { busy = ''; oops = 'The picture could not be saved. Try again.'; return; }
    const out = new File([blob], fileName(), { type: 'image/png' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(out); a.download = out.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    busy = ''; done = 'Saved in your downloads.';
  }
  // shoegaze-pipe-dreams-<uuid>.png, or shoegaze-none-<uuid>.png when the haze is all the way down.
  function fileName() {
    const id = crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    return `shoegaze-${power > 0 ? look.name.replaceAll(' ', '-') : 'none'}-${id}.png`;
  }
  // The page glows in the colors of the look, and says its name once it has your photo.
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
  const name = $derived(mode === 'empty' ? 'Shoegaze Yourself' : title(look.name));
  const under = $derived(broken ? 'This needs WebGL2. Update your browser.' : mode === 'empty' ? 'Your photo stays on your device.' : look.by ? title(look.by) : '');
  function choose(x) { look = x; knobs = pick(x, soft); }
  onMount(() => {
    const hidden = () => { if (document.hidden && (mode === 'camera')) leave(); };
    document.addEventListener('visibilitychange', hidden);
    if (kept) { ({ look, power, seed, known, tuning, mix } = kept); knobs = kept.knobs; ready().then((ok) => { if (!ok) return; if (kept.made) { ({ made, form } = kept); mode = 'made'; tick().then(woven); } else hang(kept.taken); }); } else begin();
    return () => {
      kept = (taken || made) && { taken, made, form, look, knobs: { ...knobs }, power, seed, known, tuning, mix };
      gone = true; task++; demo?.stop(); document.removeEventListener('visibilitychange', hidden); stop(); haze?.end(); board?.haze?.end(); dream?.end();
    };
  });
  // A phone can take the graphics memory back while it sleeps. Wait for it a moment, then hang a new canvas.
  let nap;
  function lost(e) { e.preventDefault(); if (e.target !== canvas) return; asleep = true; haze = null; clearTimeout(nap); nap = setTimeout(() => { wall++; wake(); }, 1500); }
  async function wake() {
    clearTimeout(nap); haze = null; board = null;
    await tick();
    if (!await ready()) { asleep = false; return; }
    asleep = false;
    if (mode === 'made') woven(); else if (mode !== 'camera' && picture) { show(picture, picture.width, picture.height, false); draw(); previews(small, small.width, small.height); }
  }
</script>

<svelte:window onpaste={pasted} ondragover={(e) => { e.preventDefault(); over = true; oops = ''; }} ondragleave={(e) => { if (!e.relatedTarget) over = false; }} ondrop={dropped} />

{#snippet off()}<Round class="off" icon="close" aria-label={mode === 'made' ? 'Close the Wallpaper' : 'Remove This Photo'} title={mode === 'made' ? 'Close the Wallpaper' : 'Remove This Photo'} disabled={!!busy} onclick={clear} />{/snippet}
<!-- Built like Home: your picture is the sky, a big name on it, one big button, and the looks on the ground under it. -->
<section id="art" class={[mode, fills && 'fills', bare && 'bare', busy && 'busy-' + busy, { over, tuning, broken, asleep, tall: shape < 1.15 }]} aria-labelledby="art-h" style:--g3={rgb(look.other)} style:--g4={rgb(look.leak)}>
  <!-- On a computer your own picture, out of focus, is the sky behind it. -->
  <div id="art-sky" aria-hidden="true"><canvas width="48" height="48" bind:this={behind}></canvas></div>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted hidden></video>
  <input type="file" accept="image/*" bind:this={file} hidden onchange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div id="art-view" style:--shape={shape} onpointerdown={press} onpointermove={pull} onpointerup={drop_} onpointercancel={drop_}>
    <div id="frame">
      {#key wall}<canvas id="photo" bind:this={canvas} aria-label="Your Picture" oncontextmenu={(e) => { if (touch) e.preventDefault(); }}
        onwebglcontextlost={lost} onwebglcontextrestored={wake}></canvas>{/key}
      {#if mode !== 'empty'}{#if says || done}<b id="art-says" role="status">{says || done}</b>{:else if !known && !busy && !oops && !tuning}<span id="art-hint">{mode === 'made' ? 'Hold to see it alone.' : phone.on ? 'Swipe for another look, hold for the original.' : 'Drag for more haze, hold for the original.'}</span>{/if}{/if}
      {#key flash}{#if flash}<i id="flash"></i>{/if}{/key}
      {#if over}<div id="art-drop">Drop It Here</div>
      {:else if busy || asleep}
        <div id="art-wait" class={busy} role="status"><i class="orb"></i>
          <b>{asleep ? 'Loading' : { photo: 'Opening Your Photo', camera: 'Starting the Camera', saving: 'Saving' }[busy]}</b>
          {#if busy === 'camera'}<span>Allow the camera if the browser asks.</span><Button onclick={leave}>Cancel</Button>{/if}
        </div>
      {/if}
      {#if mode === 'photo' && !phone.on}{@render off()}{/if}
      {#if oops}<Button id="art-oops" role="alert" title="Close" onclick={() => { oops = ''; }}>{oops}</Button>{/if}
    </div>
  </div>

  <div id="art-top">
    <div class="words"><h2 id="art-h" style:--word={longest(name)}>{name}</h2><p>{under}</p></div>
    {#if !phone.on}<div class="main2">
      {#if mode === 'empty'}<Round fill icon="image" aria-label="Choose a Photo" title={touch ? 'Choose a Photo' : 'Choose a Photo, or Drop or Paste One'} disabled={broken || !!busy} onclick={() => file.click()} />
      {:else if mode !== 'camera'}<Round fill id="art-save" icon="save" aria-label="Download" title="Download" disabled={!!busy} onclick={save} />
      {:else}<Button plain id="shoot" aria-label="Take the Picture" title="Take the Picture" disabled={!!busy} onclick={still}></Button>{/if}
    </div>{/if}
    <div id="art-do">
      {#if mode === 'made' ? phone.on : mode === 'photo' && phone.on}{@render off()}{/if}
      {#if mode === 'made'}<Round icon="wand" aria-label="Another Wallpaper" title="Another Wallpaper" disabled={!!busy} onclick={make} />
        <Round class="gaze" icon="sneaker" lamp="pink" on={shoegazy} role="switch" aria-checked={shoegazy} aria-label="Shoegazy" title={shoegazy ? 'Shoegazy On' : 'Shoegazy Off'} disabled={!!busy} onclick={gaze} />
        <Round icon={form === 'phone' ? 'mobile' : 'screen'} aria-label={form === 'phone' ? 'For a Phone' : 'For a Computer'} title={form === 'phone' ? 'For a Phone' : 'For a Computer'} disabled={!!busy} onclick={() => { form = form === 'phone' ? 'computer' : 'phone'; }} />{/if}
      {#if mode === 'photo'}<Round icon="image" aria-label="Another Photo" title="Another Photo" disabled={!!busy} onclick={() => file.click()} />{/if}
      {#if mode === 'camera'}<Round icon="close" aria-label="Close the Camera" title="Close the Camera" onclick={leave} />
        <Round icon="flip" aria-label="Turn the Camera Around" title="Turn the Camera Around" disabled={!!busy || cameras < 2} onclick={() => look_(!front)} />
      {:else if mode !== 'made'}<Round icon="camera" aria-label="Use the Camera" title="Use the Camera" disabled={broken || !!busy} onclick={() => look_()} />{/if}
      {#if mode === 'empty'}<Round icon="wand" aria-label="Make a Wallpaper" title="Make a Wallpaper" disabled={broken || !!busy} onclick={make} />
        <Round icon="what" aria-label="What Is This?" title="What Is This?" onclick={() => about.showModal()} />{/if}
      {#if mode === 'photo' || mode === 'camera'}<Round icon="dice" aria-label="Random Colors" title="Random Colors" onclick={surprise} />{/if}
        {#if mode !== 'empty'}<Round icon="knob" lamp="warm" on={tuning} aria-label="Fine Tuning" title="Fine Tuning" aria-pressed={tuning} onclick={() => { tuning = !tuning; }} />{/if}
      {#if mode === 'made' && !phone.on}{@render off()}{/if}
    </div>
    {#if tuning && mode !== 'empty'}
      <div id="knobs"><Turn name="Haze" bind:at={power} most={1.25} home={1} />{#each KNOBS as k (k)}<Turn name={LABELS[k]} bind:at={knobs[k]} home={look[k] * soft} />{/each}</div>
    {/if}
  </div>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div id="looks" role="group" aria-label="Look" bind:this={strip} onscroll={rolled} onscrollend={rolled} onpointerdown={() => { thumb = true; }}>{#each all as x, i (x.name)}<Button plain aria-pressed={x === look} aria-label={phone.on ? x === look ? does[1] : title(x.name) : undefined} onclick={() => tapped(x)}><span><canvas width="168" height="168" bind:this={stamps[i]} style:background="linear-gradient({x.other},{x.sky[1]} 55%,{x.sky[2]})"></canvas>{#if phone.on && x === look}<Icon name={does[0]} />{/if}</span><b>{title(x.name)}</b>{#if x.by}<small>{title(x.by)}</small>{/if}</Button>{/each}</div>
</section>

<ArtAbout bind:box={about} />
