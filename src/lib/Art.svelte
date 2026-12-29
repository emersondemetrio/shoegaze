<script>
  // Shoegaze yourself: a photo or the camera goes in, a hazy picture comes out. Nothing is uploaded.
  import { onMount, tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { makeHaze, LOOKS, KNOBS } from './haze.js';
  let { close } = $props();

  const PHOTO = 2048, CAMERA = 1080; // the longest side
  const LABELS = { blur: 'blur', glow: 'glow', wash: 'color', grain: 'grain', echo: 'echo' };
  const pick = (look) => Object.fromEntries(KNOBS.map((k) => [k, look[k]]));
  let canvas = $state(), video = $state(), file = $state(), haze = null, picture = null;
  let mode = $state('empty'); // empty, photo, camera
  let look = $state.raw(LOOKS[0]), knobs = $state(pick(LOOKS[0])), power = $state(1), seed = $state(0.2);
  let plain = $state(false), over = $state(false), oops = $state(''), front = $state(true), busy = false, shape = $state(1);
  let stream = null, turn = 0;

  const touch = matchMedia('(pointer:coarse)').matches;
  const fit = (w, h, most) => { const k = Math.min(1, most / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
  const now = () => { const k = plain ? 0 : power; return { ...Object.fromEntries(KNOBS.map((n) => [n, knobs[n] * k])), smear: look.smear * k, lift: look.lift * k, trip: (look.trip || 0) * k, ripple: (look.ripple || 0) * k }; };
  function draw() { haze?.draw({ look, knobs: now(), seed, taps: mode === 'camera' ? 10 : 24, moment: mode === 'camera' ? (performance.now() % 1000) / 1000 : 0 }); }
  $effect(() => { now(); look; seed; if (mode === 'photo') { const id = requestAnimationFrame(draw); return () => cancelAnimationFrame(id); } });

  async function ready() {
    if (haze) return true;
    await tick();
    try { haze = makeHaze(canvas); } catch (error) { console.error(error); }
    if (!haze) oops = 'This browser cannot draw it. It needs WebGL2.';
    return !!haze;
  }
  function show(source, w, h, mirrored) { shape = w / h; haze.load(source, w, h, mirrored); }

  /* ---------- a photo ---------- */
  async function take(blob) {
    if (!blob) return;
    if (!blob.type.startsWith('image/')) { oops = 'That is not a picture.'; return; }
    oops = '';
    try {
      const whole = await createImageBitmap(blob), [w, h] = fit(whole.width, whole.height, PHOTO);
      const small = document.createElement('canvas'); small.width = w; small.height = h;
      const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(whole, 0, 0, w, h); whole.close();
      stop();
      if (!await ready()) return;
      picture = small; show(small, w, h, false); mode = 'photo'; draw();
    } catch { oops = 'I could not open that picture. Try a JPG or a PNG.'; }
  }
  const pasted = (e) => { const x = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/')); if (x) { e.preventDefault(); take(x); } };
  const dropped = (e) => { e.preventDefault(); over = false; take(e.dataTransfer?.files?.[0]); };

  /* ---------- the camera ---------- */
  function stop() { turn++; stream?.getTracks().forEach((t) => t.stop()); stream = null; if (video) video.srcObject = null; }
  async function look_(facing = front) {
    oops = '';
    if (!navigator.mediaDevices?.getUserMedia) { oops = 'There is no camera here.'; return; }
    stop();
    const mine = turn;
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } });
      if (mine !== turn) { got.getTracks().forEach((t) => t.stop()); return; } // left in the meantime
      stream = got; front = facing; video.srcObject = got; await video.play();
      if (mine !== turn || !await ready()) { stop(); return; }
      mode = 'camera';
      // A slow phone gets a smaller live picture. The still is always sharp.
      let most = CAMERA, frames = 0, since = performance.now();
      const frame = () => {
        if (mine !== turn) return;
        if (++frames === 24) { const each = (performance.now() - since) / 24; if (each > 45 && most > 420) most *= 0.7; frames = 0; since = performance.now(); }
        if (video.videoWidth) { const [w, h] = fit(video.videoWidth, video.videoHeight, most); show(video, w, h, front); draw(); }
        requestAnimationFrame(frame);
      };
      frame();
    } catch (error) {
      stop();
      if (mode === 'camera') mode = 'empty';
      oops = { NotAllowedError: 'The camera is blocked. Allow it in the browser and try again.', NotFoundError: 'There is no camera here.', NotReadableError: 'Another app is using the camera.' }[error.name] || 'The camera did not start.';
    }
  }
  // The still is the plain frame, so the look can still change after.
  function still() {
    const [w, h] = fit(video.videoWidth, video.videoHeight, PHOTO), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); if (front) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(video, 0, 0, w, h);
    stop(); picture = c; show(c, w, h, false); mode = 'photo'; draw();
  }

  /* ---------- out ---------- */
  function save() {
    if (busy) return;
    busy = true; draw();
    canvas.toBlob(async (blob) => {
      busy = false;
      if (!blob) { oops = 'The picture could not be saved.'; return; }
      const out = new File([blob], 'shoegaze.png', { type: 'image/png' });
      if (touch && navigator.canShare?.({ files: [out] })) {
        try { await navigator.share({ files: [out] }); return; } catch (error) { if (error.name === 'AbortError') return; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(out); a.download = out.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }, 'image/png');
  }
  function choose(x) { look = x; knobs = pick(x); }
  onMount(() => {
    const hidden = () => { if (document.hidden && mode === 'camera') { stop(); mode = 'empty'; } };
    document.addEventListener('visibilitychange', hidden);
    return () => { document.removeEventListener('visibilitychange', hidden); stop(); haze?.end(); };
  });
  // A phone can take the graphics memory back while it sleeps.
  const lost = (e) => { e.preventDefault(); };
  function back() { haze = null; ready().then((ok) => { if (ok && picture && mode === 'photo') { show(picture, picture.width, picture.height, false); draw(); } }); }
</script>

<svelte:window onpaste={pasted} ondragover={(e) => { e.preventDefault(); over = true; }} ondragleave={(e) => { if (!e.relatedTarget) over = false; }} ondrop={dropped} />

<section id="art" class={{ over }} aria-labelledby="art-h">
  <div id="art-top"><h2 id="art-h">Shoegaze yourself</h2><button id="art-close" aria-label="Back to the records" title="back to the records" onclick={close}><Icon name="close" /></button></div>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted hidden></video>
  <input type="file" accept="image/*" bind:this={file} hidden onchange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />

  <div id="art-view" class={{ off: mode === 'empty' }} style:--shape={shape}>
    <!-- Hold the picture to see it as it was. -->
    <canvas bind:this={canvas} aria-label="Your picture, very blurry" onpointerdown={() => { plain = true; }} onpointerup={() => { plain = false; }} onpointerleave={() => { plain = false; }} onpointercancel={() => { plain = false; }} oncontextmenu={(e) => { if (touch) e.preventDefault(); }}
      onwebglcontextlost={lost} onwebglcontextrestored={back}></canvas>
  </div>

  {#if mode === 'empty'}
    <div id="art-start">
      <p>A photo goes in. Haze comes out.</p>
      <div class="ways"><button class="big" onclick={() => file.click()}><Icon name="image" />Choose a photo</button><button class="big" onclick={() => look_()}><Icon name="camera" />Use the camera</button></div>
      <small>{touch ? '' : 'You can also drop or paste one. '}It never leaves your device.</small>
    </div>
  {:else}
    <div id="art-tools">
      <div id="looks" role="group" aria-label="Look">{#each LOOKS as x (x.name)}<button aria-pressed={x === look} onclick={() => choose(x)}><i style:background="linear-gradient({x.other},{x.sky[1]} 55%,{x.sky[2]})"></i>{x.name}</button>{/each}</div>
      <div id="knobs">
        <label class="main">intensity<input type="range" min="0" max="1.25" step="0.01" bind:value={power} style:--at="{power / 1.25 * 100}%" /></label>
        {#each KNOBS as k (k)}<label>{LABELS[k]}<input type="range" min="0" max="1" step="0.01" bind:value={knobs[k]} style:--at="{knobs[k] * 100}%" /></label>{/each}
      </div>
      <div id="art-do">
        {#if mode === 'camera'}
          <button id="shoot" onclick={still}><Icon name="camera" />Take it</button>
          <button class="round" aria-label="Turn the camera around" title="turn the camera around" onclick={() => look_(!front)}><Icon name="flip" /></button>
        {:else}
          <button id="art-save" onclick={save}><Icon name="save" />{touch ? 'Save' : 'Download'}</button>
          <button class="round" aria-label="Move the light" title="move the light" onclick={() => { seed = Math.random(); }}><Icon name="dice" /></button>
        {/if}
        <button class="round" aria-label="Choose a photo" title="choose a photo" onclick={() => file.click()}><Icon name="image" /></button>
        {#if mode === 'photo'}<button class="round" aria-label="Use the camera" title="use the camera" onclick={() => look_()}><Icon name="camera" /></button>{/if}
      </div>
    </div>
  {/if}
  {#if oops}<p id="art-oops" role="alert">{oops}</p>{/if}
</section>
