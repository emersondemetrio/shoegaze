<script module>
  let kept = null; // your photo and its settings, while you go and pick another song
</script>

<script>
  // Shoegaze yourself: a photo or the camera goes in, a hazy picture comes out. Nothing is uploaded.
  //
  // What is on the wall (mode)      What it waits for (busy)        What it says
  //   empty   the small scene         photo    opening a file         oops    it went wrong, and what to do
  //   photo   your picture            camera   asking, first frame    done    saved, sent
  //   camera  the live picture        saving   making the PNG         says    while you drag or hold
  // On top of any of them: broken (no WebGL2, nothing works), asleep (the graphics card let go), over (a file above the page).
  // A failure never takes away what was on the wall before.
  import { onMount, tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { makeHaze, smearOf, LOOKS, KNOBS } from './haze.js';
  import { scene } from './scene.js';
  let { close } = $props();

  const PHOTO = 2048, CAMERA = 1080; // the longest side
  const LABELS = { blur: 'blur', glow: 'glow', wash: 'color', grain: 'grain', echo: 'echo' };
  const pick = (look) => Object.fromEntries(KNOBS.map((k) => [k, look[k]]));
  let canvas = $state(), video = $state(), file = $state(), haze = null, picture = null;
  let mode = $state('empty'); // empty, photo, camera
  let look = $state.raw(LOOKS[0]), knobs = $state(pick(LOOKS[0])), power = $state(1), seed = $state(0.2);
  let plain = $state(false), over = $state(false), front = $state(true), shape = $state(1);
  let busy = $state(''), oops = $state(''), done = $state(''), broken = $state(false), asleep = $state(false), flash = $state(0), cameras = $state(0), wall = $state(0);
  let stream = null, turn = 0, task = 0, taken = null; // taken: your last photo
  const nextFrame = () => new Promise((go) => { requestAnimationFrame(() => setTimeout(go)); });
  $effect(() => { if (oops && !broken) { const id = setTimeout(() => { oops = ''; }, 8000); return () => clearTimeout(id); } });
  $effect(() => { if (done) { const id = setTimeout(() => { done = ''; }, 2600); return () => clearTimeout(id); } });

  const touch = matchMedia('(pointer:coarse)').matches;
  const fit = (w, h, most) => { const k = Math.min(1, most / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
  const now = () => { const k = plain ? 0 : power; return { ...Object.fromEntries(KNOBS.map((n) => [n, knobs[n] * k])), ...Object.fromEntries(['lift', 'trip', 'ripple', 'drain', 'crush', 'rough'].map((n) => [n, (look[n] || 0) * k])), smear: smearOf(look, knobs.blur) * k }; };
  let behind = $state(), beat = 0;
  function draw() { paint(); if (behind && (mode !== 'camera' || beat++ % 8 === 0)) behind.getContext('2d').drawImage(canvas, 0, 0, 48, 48); }
  function paint() { haze?.draw({ look, knobs: now(), seed, taps: mode === 'camera' ? 10 : 24, moment: mode === 'camera' ? (performance.now() % 1000) / 1000 : 0 }); }
  $effect(() => { now(); look; seed; if (mode !== 'camera' && picture) { const id = requestAnimationFrame(draw); return () => cancelAnimationFrame(id); } });

  async function ready() {
    if (haze) return true;
    await tick();
    try { haze = makeHaze(canvas); } catch (error) { console.error(error); }
    broken = !haze;
    return !!haze;
  }
  // Every look on your own picture, as big as a stamp. One small drawing board paints them all.
  let stamps = $state([]), board = null;
  async function previews(source, w, h) {
    await tick();
    const side = 168, c = document.createElement('canvas'); c.width = c.height = side;
    const k = Math.min(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(source, (w - k) / 2, (h - k) / 2.4, k, k, 0, 0, side, side);
    board ??= document.createElement('canvas');
    try { board.haze ??= makeHaze(board); } catch { return; }
    if (!board.haze) return;
    board.haze.load(c, side, side);
    LOOKS.forEach((l, i) => { if (!stamps[i]) return; board.haze.preview(l, seed); stamps[i].getContext('2d').drawImage(board, 0, 0); });
  }
  function hang(c) { picture = taken = c; show(c, c.width, c.height, false); mode = 'photo'; draw(); previews(c, c.width, c.height); }
  function show(source, w, h, mirrored) { shape = w / h; haze?.load(source, w, h, mirrored); }

  /* ---------- the picture is the control ---------- */
  // Drag to the right for more haze, up for more blur. Press and hold to see the original.
  let drag = null, says = $state(''), known = $state(false), tuning = $state(false);
  const clamp = (v, most = 1) => Math.max(0, Math.min(most, v));
  function press(e) {
    if (e.button) return;
    demo?.stop(); canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, power, blur: knobs.blur, moved: false, wait: setTimeout(() => { plain = true; says = 'the original'; }, 260) };
  }
  function pull(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (plain || Math.hypot(dx, dy) < 7) return; drag.moved = known = true; clearTimeout(drag.wait); }
    const box = canvas.getBoundingClientRect();
    power = clamp(drag.power + dx / box.width * 1.4, 1.25); knobs.blur = clamp(drag.blur - dy / box.height * 1.2);
    says = `haze ${Math.round(power * 80)} · blur ${Math.round(knobs.blur * 100)}`;
  }
  function drop_() { if (!drag) return; clearTimeout(drag.wait); drag = null; plain = false; says = ''; }
  function surprise() {
    demo?.stop();
    const others = LOOKS.filter((l) => l !== look); choose(others[Math.floor(Math.random() * others.length)]);
    seed = Math.random(); power = 0.85 + Math.random() * 0.3;
    for (const k of KNOBS) knobs[k] = clamp(knobs[k] + (Math.random() - 0.5) * 0.35);
    reveal();
  }
  const reveal = () => tick().then(() => { const b = strip?.querySelector('[aria-pressed=true]'); if (b) strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); });
  let strip = $state();

  /* ---------- before your photo: the haze comes and goes over a small scene ---------- */
  let demo = $state.raw(null);
  async function begin() {
    if (!await ready()) return;
    const c = scene(); picture = c; show(c, c.width, c.height, false); draw(); previews(c, c.width, c.height);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let on = true, at = 0, from = performance.now();
    demo = { stop() { on = false; demo = null; power = 1; } };
    const step = () => {
      if (!on) return;
      const t = (performance.now() - from) / 1000;
      if (t > 4.2) { from = performance.now(); at = (at + 1) % LOOKS.length; choose(LOOKS[at]); reveal(); }
      const p = t < 0.5 ? 0 : t < 2 ? (t - 0.5) / 1.5 : 1, soft = p * p * (3 - 2 * p);
      if (soft !== power) power = soft;
      requestAnimationFrame(step);
    };
    step();
  }

  /* ---------- a photo ---------- */
  async function take(blob) {
    if (!blob || broken) return;
    const named = /\.(jpe?g|png|webp|gif|avif|bmp|hei[cf])$/i.test(blob.name || '');
    if (!blob.type.startsWith('image/') && !named) { oops = 'That is not a picture. Try a JPG or a PNG.'; return; }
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
    if (!c) { oops = /hei[cf]/i.test(blob.type + blob.name) ? 'This browser cannot open HEIC photos. Save it as a JPG first.' : 'I could not open that picture. Try a JPG or a PNG.'; return; }
    stop(); demo?.stop();
    if (await ready()) hang(c);
  }
  const pasted = (e) => { const x = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/')); if (x) { e.preventDefault(); take(x); } };
  function dropped(e) {
    e.preventDefault(); over = false;
    const files = [...(e.dataTransfer?.files || [])];
    if (files.length) take(files.find((f) => f.type.startsWith('image/')) || files[0]); else oops = 'That was a link, not a file. Save the picture first.';
  }

  /* ---------- the camera ---------- */
  function stop() { turn++; stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); stream = null; if (video) video.srcObject = null; if (busy === 'camera') busy = ''; }
  // Back to your photo, or to the small scene if there was none.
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
      got.getTracks().forEach((t) => { t.onended = () => { if (mine === turn) fail('The camera stopped. Another app may have taken it.'); }; });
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
    draw();
    const blob = await new Promise((go) => { try { canvas.toBlob(go, 'image/png'); } catch { go(null); } });
    if (!blob) { busy = ''; oops = 'The picture could not be saved. Try again.'; return; }
    const out = new File([blob], fileName(), { type: 'image/png' });
    if (touch && navigator.canShare?.({ files: [out] })) {
      try { await navigator.share({ files: [out] }); busy = ''; done = 'sent'; return; } catch (error) { if (error.name === 'AbortError') { busy = ''; return; } }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(out); a.download = out.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    busy = ''; done = 'saved in your downloads';
  }
  // shoegaze-pipe-dreams-<uuid>.png, or shoegaze-none-<uuid>.png when the haze is all the way down.
  function fileName() {
    const id = crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    return `shoegaze-${power > 0 ? look.name.replaceAll(' ', '-') : 'none'}-${id}.png`;
  }
  function choose(x) { look = x; knobs = pick(x); }
  onMount(() => {
    const hidden = () => { if (document.hidden && (mode === 'camera')) leave(); };
    document.addEventListener('visibilitychange', hidden);
    if (kept) { ({ look, power, seed, known, tuning } = kept); knobs = kept.knobs; ready().then((ok) => { if (ok) hang(kept.taken); }); } else begin();
    return () => {
      kept = taken && { taken, look, knobs: { ...knobs }, power, seed, known, tuning };
      task++; demo?.stop(); document.removeEventListener('visibilitychange', hidden); stop(); haze?.end(); board?.haze?.end();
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
    if (mode !== 'camera' && picture) { show(picture, picture.width, picture.height, false); draw(); previews(picture, picture.width, picture.height); }
  }
</script>

<svelte:window onpaste={pasted} ondragover={(e) => { e.preventDefault(); over = true; oops = ''; }} ondragleave={(e) => { if (!e.relatedTarget) over = false; }} ondrop={dropped} />

<section id="art" class={[mode, busy && 'busy-' + busy, { over, tuning, broken, asleep }]} aria-labelledby="art-h">
  <!-- Your own picture, out of focus, is the wall behind it. -->
  <canvas id="art-back" width="48" height="48" bind:this={behind} aria-hidden="true"></canvas>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted hidden></video>
  <input type="file" accept="image/*" bind:this={file} hidden onchange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />

  <div id="art-view" style:--shape={shape}>
    <div id="frame">
      {#key wall}<canvas id="photo" bind:this={canvas} aria-label="Your picture, very blurry" onpointerdown={press} onpointermove={pull} onpointerup={drop_} onpointercancel={drop_} oncontextmenu={(e) => { if (touch) e.preventDefault(); }}
        onwebglcontextlost={lost} onwebglcontextrestored={wake}></canvas>{/key}
      {#if mode === 'empty'}
        <div id="art-hello"><h2 id="art-h">Shoegaze yourself</h2><p>{broken ? 'This browser cannot draw the haze. It needs WebGL2: try Chrome, Firefox or Safari, up to date.' : 'A photo goes in. Haze comes out.'}</p></div>
      {:else}
        <h2 id="art-h" class="unseen">Shoegaze yourself</h2>
        {#if says || done}<b id="art-says" role="status">{says || done}</b>{:else if !known && !busy && !oops}<span id="art-hint">drag for more haze, hold for the original</span>{/if}
      {/if}
      {#key flash}{#if flash}<i id="flash"></i>{/if}{/key}
      {#if over}<div id="art-drop">let it go</div>
      {:else if busy || asleep}
        <div id="art-wait" class={busy} role="status"><i class="orb"></i>
          <b>{asleep ? 'one moment' : { photo: 'opening your photo', camera: 'waking up the camera', saving: 'saving' }[busy]}</b>
          {#if busy === 'camera'}<span>say yes if the browser asks</span><button onclick={leave}>cancel</button>{/if}
        </div>
      {/if}
      {#if oops}<button id="art-oops" role="alert" title="close" onclick={() => { oops = ''; }}>{oops}</button>{/if}
    </div>
  </div>

  <div id="looks" role="group" aria-label="Look" bind:this={strip}>{#each LOOKS as x, i (x.name)}<button aria-pressed={x === look} onclick={() => { demo?.stop(); choose(x); reveal(); }}><canvas width="168" height="168" bind:this={stamps[i]} style:background="linear-gradient({x.other},{x.sky[1]} 55%,{x.sky[2]})"></canvas>{x.name}{#if x.by}<small>{x.by}</small>{/if}</button>{/each}</div>

  {#if tuning && mode !== 'empty'}
    <div id="knobs">
      <label>haze<input type="range" min="0" max="1.25" step="0.01" bind:value={power} style:--at="{power / 1.25 * 100}%" /></label>
      {#each KNOBS as k (k)}<label>{LABELS[k]}<input type="range" min="0" max="1" step="0.01" bind:value={knobs[k]} style:--at="{knobs[k] * 100}%" /></label>{/each}
    </div>
  {/if}

  <div id="art-do">
    {#if mode === 'empty'}
      <button class="big" disabled={broken || !!busy} onclick={() => file.click()}><Icon name="image" />Choose a photo</button>
      <button class="big second" disabled={broken || !!busy} onclick={() => look_()}><Icon name="camera" />Use the camera</button>
      <small>{touch ? '' : 'or drop one here, or paste it. '}it never leaves your device</small>
    {:else if mode === 'photo'}
      <button class="round" aria-label="Choose a photo" title="another photo" disabled={!!busy} onclick={() => file.click()}><Icon name="image" /></button>
      <button class="round" aria-label="Use the camera" title="use the camera" disabled={!!busy} onclick={() => look_()}><Icon name="camera" /></button>
      <button id="art-save" class="big" disabled={!!busy} onclick={save}><Icon name="save" />{touch ? 'Save' : 'Download'}</button>
      <button class="round" aria-label="Surprise me" title="surprise me" onclick={surprise}><Icon name="dice" /></button>
    {:else}
      <button class="round" aria-label="Close the camera" title="close the camera" onclick={leave}><Icon name="close" /></button>
      <button class="round" aria-label="Surprise me" title="surprise me" onclick={surprise}><Icon name="dice" /></button>
      <button id="shoot" aria-label="Take the picture" title="take the picture" disabled={!!busy} onclick={still}></button>
      <button class="round" aria-label="Turn the camera around" title="turn the camera around" disabled={!!busy || cameras < 2} onclick={() => look_(!front)}><Icon name="flip" /></button>
    {/if}
    {#if mode !== 'empty'}<button class="round" aria-label="Fine tuning" title="fine tuning" aria-pressed={tuning} onclick={() => { tuning = !tuning; }}><Icon name="tune" /></button>{/if}
  </div>
  <button id="art-close" aria-label="Back to the records" title="back to the records" onclick={close}><Icon name="close" /></button>
</section>
