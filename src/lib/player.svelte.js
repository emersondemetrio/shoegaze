// The one player. It is YouTube's own, or SoundCloud's or Bandcamp's for a song that is not on YouTube.
// Everything on the page reads from here, and only this file talks to them.
import { SvelteSet } from 'svelte/reactivity';
import { refuse, forgive } from './store.js';
import { SoundCloud, Bandcamp } from './others.js';

export class Player {
  song = $state.raw(null);
  video = $state.raw(null);
  status = $state('idle'); // idle, loading, playing, paused
  dead = new SvelteSet();
  autoplay = $state(true); // off: stop when the song ends
  repeat = $state(false);  // the same song again
  shuffle = $state(false); // the next song can be any song
  dice = $state(false);    // true random: grades do not count
  similar = $state(false); // the next song sounds like this one
  onshuffle = () => false; // plays one, and says if it did
  note = $state('');       // what is going on, when it is not simply playing
  onend = () => {};        // the list is over and autoplay wants more
  time = $state(0);        // seconds into the song, not into the video
  length = $state(0);
  kept = $state(false);    // from the last visit: the song waits at its second, and nothing is loaded until you press play
  #ended = false;
  // One player per browser: the tab that starts a song tells the others to pause.
  #tabs = 'BroadcastChannel' in window ? new BroadcastChannel('shoegaze') : null;
  #gaveWay = false; // paused for another tab: stays quiet until somebody presses play here
  queue = $state.raw([]);
  list = $state.raw(null);
  #tube = null;       // YouTube's player
  #tubeReady = false;
  #sound = null;      // SoundCloud's
  #camp = null;       // Bandcamp's
  #holder = null;
  // Where a song plays: 'youtube', 'soundcloud' or 'bandcamp'.
  get where() { return this.video?.on || 'youtube'; }
  get #youtube() { return this.#playerOf(this.where); }
  get #ready() { return this.where === 'youtube' ? this.#tubeReady : !!this.#youtube?.ready; }
  #playerOf(where) { return where === 'soundcloud' ? this.#sound : where === 'bandcamp' ? this.#camp : this.#tube; }
  #since = 0;
  #patience = 0;
  #from = 0;
  #streak = []; // refused one after the other, with nothing heard in between

  constructor(blocked) {
    if (this.#tabs) this.#tabs.onmessage = () => this.#giveWay();
    for (const v of blocked) this.dead.add(v);
  }

  get going() { return this.status === 'loading' || this.status === 'playing'; }
  // A song can be in many videos. Take the one from this list, or any that plays here.
  pick(song, list = this.list) {
    const alive = song.videos.filter((x) => !this.dead.has(x.v));
    return alive.find((x) => list?.videos?.some((y) => y.v === x.v)) || alive[0] || null;
  }
  playable(song) { return !!this.pick(song); }
  // Bandcamp waits for a press on its own button, and never says when a song is over. So nothing leads there but your own click.
  flows(song) { const x = this.pick(song); return !!x && x.on !== 'bandcamp'; }

  setQueue(songs, list) { this.queue = songs; this.list = list; }
  // `from`: seconds into the song.
  play(song, from = 0) {
    const video = this.pick(song);
    if (!video) return false;
    this.song = song; this.video = video; this.status = 'loading';
    this.#ended = this.kept = false; this.time = this.#from = from; this.length = video.e ? video.e - video.t : 0;
    if (this.where === 'bandcamp') { this.status = 'paused'; clearTimeout(this.#patience); this.#load(); this.#say('press play in the bandcamp player', 6); return true; }
    this.#claim();
    this.#load();
    return true;
  }
  // Puts a song back where it was, without a sound.
  keep(song, time, length) {
    const video = this.pick(song);
    if (this.song || !video) return false;
    this.kept = true; this.song = song; this.video = video; this.status = 'paused';
    this.time = time; this.length = video.e ? video.e - video.t : length;
    return true;
  }
  toggle() {
    if (!this.song) return;
    if (this.kept) { if (!this.play(this.song, this.time)) this.next(); return; }
    if (this.where === 'bandcamp') { if (this.going) { this.status = 'paused'; this.#youtube.pauseVideo(); } else this.#say('press play in the bandcamp player', 6); return; }
    if (!this.#ready) {
      if (this.going) { this.status = 'paused'; this.#youtube?.pauseVideo(); } else { this.status = 'loading'; this.#claim(); if (this.where === 'youtube') this.#script(); else this.#load(); }
      return;
    }
    if (this.#ended) { if (!this.play(this.song)) this.next(); return; } // a blocked song leads to the next one
    if (this.going) { this.status = 'paused'; this.#youtube.pauseVideo(); } else { this.status = 'loading'; this.#claim(); this.#youtube.playVideo(); }
  }
  // Puts the player away.
  clear() {
    if (!this.song) return;
    this.#hush(); this.song = this.video = null; this.status = 'idle'; this.kept = false;
  }
  next() { if (!this.turn(1)) this.onend(); }
  near(song, by) {
    let i = this.queue.indexOf(song);
    do i += by; while (this.queue[i] && !this.flows(this.queue[i]));
    return this.queue[i] || null;
  }
  turn(by) { if (by > 0 && this.shuffle && this.onshuffle()) return true; const song = this.near(this.song, by); return song ? this.play(song) : false; }

  seek(seconds) {
    if (this.kept) { this.time = seconds; return; }
    if (!this.#ready || !this.song || !this.#isOurs()) return;
    this.time = seconds; this.#ended = false; this.#since = Date.now();
    this.#youtube.seekTo(this.video.t + seconds, true);
  }
  #tick() {
    if (!this.#ready || this.where === 'bandcamp' || !this.#isOurs() || Date.now() - this.#since < 700) return;
    const { t, e } = this.video, end = e || this.#youtube.getDuration?.() || 0;
    this.length = Math.max(0, end - t);
    this.time = Math.min(this.length, Math.max(0, this.#youtube.getCurrentTime() - t));
    if (this.status === 'playing' && this.time > this.#from) this.#streak = [];
  }

  // Loading for too long is a state too.
  #wait() {
    clearTimeout(this.#patience); this.note = '';
    this.#patience = setTimeout(() => {
      if (this.status !== 'loading') return;
      this.note = navigator.onLine === false ? 'you are offline' : this.#ready ? `${this.#site} is slow today, still trying` : `${this.#site} did not load. An ad blocker can do that. Press play to try again`;
      if (!this.#ready) this.status = 'paused';
    }, 9000);
  }
  get #site() { return { youtube: 'YouTube', soundcloud: 'SoundCloud', bandcamp: 'Bandcamp' }[this.where]; }
  say(text) { this.#say(text, 5); }
  #say(text, seconds) { this.note = text; if (seconds) setTimeout(() => { if (this.note === text) this.note = ''; }, seconds * 1000); }
  #claim() { this.#wait(); this.#gaveWay = false; this.#tabs?.postMessage('play'); }
  #giveWay() {
    if (!this.song) return;
    if (this.going) this.note = 'playing in another tab';
    this.#gaveWay = true;
    this.status = 'paused';
    if (this.#ready) this.#youtube.pauseVideo();
  }
  // Only one of the three makes a sound.
  #hush(but) {
    if (but !== 'youtube' && this.#tubeReady) this.#tube.pauseVideo();
    if (but !== 'soundcloud') this.#sound?.pauseVideo();
    if (but !== 'bandcamp') this.#camp?.leave();
  }
  #load() {
    const { v, t, e, link, on } = this.video;
    this.#hush(this.where);
    if (on === 'soundcloud') this.#sound ??= new SoundCloud(this.#holder, (state) => this.#changed(state, on), (code) => this.#failed(code, on));
    if (on === 'bandcamp') this.#camp ??= new Bandcamp(this.#holder, (state) => this.#changed(state, on));
    this.#since = Date.now();
    if (on) { this.#youtube.loadVideoById({ videoId: v, link, startSeconds: this.#from }); return; }
    if (!this.#ready) return;
    this.#youtube.loadVideoById({ videoId: v, startSeconds: t + this.#from, ...(e && { endSeconds: e }) });
  }
  #isOurs() { return this.video && this.#youtube.getVideoData?.()?.video_id === this.video.v; }
  #finish() {
    if (this.repeat) { this.play(this.song); return; }
    if (this.autoplay) { if (!this.turn(1)) this.onend(); return; }
    this.#ended = true; this.status = 'paused';
    this.#youtube.pauseVideo();
  }

  attach(holder) {
    this.#holder = holder;
    const box = document.createElement('div');
    holder.append(box);
    window.onYouTubeIframeAPIReady = () => {
      this.#tube = new YT.Player(box, {
        width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 },
        events: { onReady: () => { this.#tubeReady = true; if (this.where !== 'youtube') return; this.note = ''; if (this.song && this.going) this.#load(); else if (this.song) this.#ended = true; }, onStateChange: (e) => this.#changed(e.data, 'youtube'), onError: (e) => this.#failed(e.data, 'youtube') },
      });
    };
    this.#script();
    setInterval(() => { this.#follow(); this.#tick(); }, 500);
    document.addEventListener('visibilitychange', () => this.#follow());
  }
  #script() {
    document.querySelector('script[data-youtube]')?.remove();
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api'; script.dataset.youtube = '';
    script.onerror = () => { if (!this.going || this.where !== 'youtube') return; clearTimeout(this.#patience); this.status = 'paused'; this.note = navigator.onLine === false ? 'you are offline' : 'YouTube did not load. An ad blocker can do that. Press play to try again'; };
    document.head.append(script);
  }
  #changed(state, from) {
    if (from !== this.where) { if (state === 1) this.#playerOf(from)?.pauseVideo(); return; }
    // Late news about the video before this one is not about this song.
    if (!this.#isOurs()) { if (!this.song && state === 1) this.#youtube.pauseVideo(); return; }
    if (state === 1 && !this.#ended) {
      // Another tab plays. Only a click inside YouTube's own frame may take over.
      if (this.#gaveWay && !(document.hasFocus() && document.activeElement?.tagName === 'IFRAME')) { this.#youtube.pauseVideo(); return; }
      if (this.status !== 'playing' && this.status !== 'loading') this.#claim(); // play was pressed inside YouTube's own frame
      this.status = 'playing'; this.note = '';
    }
    if (state === 2 && Date.now() - this.#since > 800) this.status = 'paused';
    if (state === 0 && !this.#gaveWay && Date.now() - this.#since > 1500) this.#finish();
  }
  #failed(code, from) {
    if (!this.video || from !== this.where) return;
    // Gone, private, or not allowed outside YouTube. Anything else can be the network: do not blame the song.
    if (![100, 101, 150].includes(code)) { this.status = 'paused'; this.#ended = true; this.#say(`${this.#site} had a problem. Press play to try again`); return; }
    this.dead.add(this.video.v);
    refuse(this.video.v);
    this.#streak.push({ song: this.song, v: this.video.v });
    if (this.#streak.length > 5) { this.#shut(); return; }
    if (this.#gaveWay) { this.#ended = true; return; }
    const gone = `${this.song.title} is gone from ${this.#site}`;
    if (this.flows(this.song) && this.play(this.song)) return;
    setTimeout(() => this.#say(gone, 5));
    // Nothing plays this song here. Without autoplay, do not start one that nobody asked for.
    if (!this.autoplay) this.clear(); else if (!this.turn(1)) this.onend();
  }
  // Six in a row is not six lost songs: YouTube refuses this connection, as it does with some VPNs.
  // So nothing is struck off the lists, and it waits at the song that was asked for.
  #shut() {
    const all = this.#streak, site = this.#site; this.#streak = [];
    for (const { v } of all) this.dead.delete(v);
    forgive(all.map((x) => x.v));
    clearTimeout(this.#patience);
    this.song = all[0].song; this.video = this.pick(this.song);
    this.status = 'paused'; this.#ended = true; this.time = this.#from = 0;
    this.#say(`${site} refuses every song on this connection. A VPN can do that. Press play to try again`, 12);
  }
  // Many songs live inside one long video. This keeps the page and the video on the same song,
  // also after a phone slept through the end of a song, or after a jump inside YouTube's own bar.
  #follow() {
    if (!this.#ready || !this.going || Date.now() - this.#since < 1500 || !this.#isOurs() || this.#youtube.getPlayerState() !== 1) return;
    const now = this.#youtube.getCurrentTime(), { v, t, e } = this.video;
    if (now >= t - 3 && !(e && now >= e)) return;
    if (e && now >= e && (now < e + 8 || this.repeat || !this.autoplay)) { this.#finish(); return; }
    for (const song of this.queue) {
      const video = song.videos.find((x) => x.v === v && now >= x.t && (!x.e || now < x.e));
      if (video) { this.song = song; this.video = video; return; }
    }
    if (e && now >= e) this.#finish();
  }
}
