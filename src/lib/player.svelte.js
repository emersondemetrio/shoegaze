// The one player. It is YouTube's own, or SoundCloud's or Bandcamp's for a song that is not on YouTube.
// Everything on the page reads from here, and only this file talks to them.
import { SvelteSet } from 'svelte/reactivity';
import { refuse, forgive, store } from './store.js';
import { removed } from './marks.svelte.js';
import { SoundCloud, Bandcamp } from './others.js';

export class Player {
  song = $state.raw(null);
  video = $state.raw(null);
  status = $state('idle'); // idle, loading, playing, paused
  dead = new SvelteSet();
  repeat = $state('');     // 'one' the same song again, 'list' the same playlist again, '' neither
  shuffle = $state('');    // '' in order, 'list' any song of the list, 'all' any song
  dice = $state(false);    // true random: grades do not count
  similar = $state(false); // the next song sounds like this one
  onshuffle = () => false; // plays one, and says if it did
  seen = $state(false); // the place for it, on the page of a song, is on the screen
  watching = $state(store.get('video') === 'on'); // the video is big, in place of the cover, on every song. Your account keeps it (account.svelte.js)
  onwatch = () => {};
  // Another device of yours makes the sound (sync.svelte.js): 'computer', 'phone', 'tablet' or 'tab'. Then this player only shows the song, counts along, and says what you chose.
  away = $state('');
  #mark = { second: 0, at: 0 }; // where the other one was, and when
  onseek = () => {};
  ongave = () => {};        // another tab took the sound
  bring = () => {};         // the music comes here
  note = $state('');       // what is going on, when it is not simply playing
  onend = () => {};        // the list is over, and the music goes on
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

  // Nothing is there to look at before the song starts.
  get big() { return this.watching && !!this.song && !this.kept && !this.away; }
  watch(on) { this.watchQuietly(on); this.onwatch(on); }
  watchQuietly(on) { this.watching = on; store.set('video', on ? 'on' : 'off'); }

  constructor(blocked) {
    if (this.#tabs) this.#tabs.onmessage = () => this.#giveWay();
    for (const v of blocked) this.dead.add(v);
  }

  // Is this the list that is on, and does it play? Every play button and every record asks here.
  isOn(list) { return !!this.song && this.list === list && (!list || list.songs.includes(this.song)); }
  plays(list) { return this.going && this.isOn(list); }
  get going() { return this.status === 'loading' || this.status === 'playing'; }
  // A song to find has no video yet. A song can be in many videos: take the one from this list, or any that plays here.
  pick(song, list = this.list) {
    if (removed(song)) return null;
    const alive = (song.videos || []).filter((x) => !this.dead.has(x.v));
    return alive.find((x) => list?.videos?.some((y) => y.v === x.v)) || alive[0] || null;
  }
  playable(song) { return !!this.pick(song); }
  // Bandcamp waits for a press on its own button, and never says when a song is over. So nothing leads there but your own click.
  flows(song) { const x = this.pick(song); return !!x && x.on !== 'bandcamp'; }

  // `spot`: where in the queue, for a list that has a song more than once (the history).
  setQueue(songs, list, spot = -1) { this.queue = songs; this.list = list; this.#spot = spot; }
  #spot = -1;
  get place() { return this.queue[this.#spot] === this.song ? this.#spot : this.queue.indexOf(this.song); }
  // `from`: seconds into the song.
  play(song, from = 0) {
    const video = this.pick(song);
    if (!video) return false;
    this.song = song; this.video = video; this.status = 'loading';
    this.#ended = this.kept = false; this.time = this.#from = from; this.length = video.e ? video.e - video.t : 0;
    if (this.where === 'bandcamp') this.away = ''; // only its own button plays it, and that is here
    if (this.away) { this.status = 'playing'; this.#count(from); return true; }
    if (this.where === 'bandcamp') { this.status = 'paused'; clearTimeout(this.#patience); this.#load(); this.#say('Press play in the Bandcamp player.', 6); return true; }
    this.#claim();
    this.#load();
    return true;
  }
  /* The sound is somewhere else. */
  #count(second) { this.time = second; this.#mark = { second, at: Date.now() }; }
  follow(song, { second, going, length, where }) {
    const video = this.pick(song) || song.videos[0];
    if (!this.away) { this.away = where; clearTimeout(this.#patience); clearTimeout(this.#stuck); this.#hush(); this.#slept = this.#gaveWay = false; this.note = ''; }
    this.away = where; this.song = song; this.video = video; this.kept = this.#ended = false;
    this.status = going ? 'playing' : 'paused'; this.length = video.e ? video.e - video.t : length; this.#count(second);
  }
  // The other one is gone. The song waits here.
  alone() { this.away = ''; this.kept = true; this.status = 'paused'; }
  // The same, for a song that nobody plays.
  rest(song, time, length) { if (this.going) return; this.song = null; this.keep(song, time, length); }
  // From here on the sound is here.
  take() { const { song, time } = this; this.away = ''; this.#gaveWay = false; if (!this.play(song, time)) this.next(); }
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
    if (this.away) { this.#count(this.time); this.status = this.going ? 'paused' : 'playing'; return; }
    if (this.kept) { if (!this.play(this.song, this.time)) this.next(); return; }
    if (this.where === 'bandcamp') { if (this.going) { this.status = 'paused'; this.#youtube.pauseVideo(); } else this.#say('Press play in the Bandcamp player.', 6); return; }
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
    if (this.away) { if (this.going) this.toggle(); return; }
    this.#hush(); this.song = this.video = null; this.status = 'idle'; this.kept = false;
  }
  next() { if (!this.turn(1)) this.onend(); }
  near(by) {
    let i = this.place;
    do i += by; while (this.queue[i] && !this.flows(this.queue[i]));
    return i;
  }
  turn(by) { if (by > 0 && this.shuffle && this.onshuffle()) return true; const i = this.near(by), song = this.queue[i]; if (!song) return false; this.#spot = i; return this.play(song); }

  seek(seconds) {
    if (this.away) { this.#count(seconds); this.onseek(); return; }
    if (this.kept) { this.time = seconds; return; }
    if (!this.#ready || !this.song || !this.#isOurs()) return;
    this.time = seconds; this.#ended = false; this.#since = Date.now();
    this.#youtube.seekTo(this.video.t + seconds, true); this.onseek();
  }
  #tick() {
    if (this.away) { if (this.going) { const now = this.#mark.second + (Date.now() - this.#mark.at) / 1000; this.time = this.length ? Math.min(this.length, now) : now; } return; }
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
      this.note = navigator.onLine === false ? 'You are offline.' : this.#ready ? `${this.#site} is still loading.` : `${this.#site} did not load. Check your ad blocker and press play.`;
      if (!this.#ready) this.status = 'paused';
    }, 9000);
    clearTimeout(this.#stuck);
    this.#stuck = setTimeout(() => { if (this.#stopped()) this.#stall(); }, 6000);
  }
  // A phone may not let the next song start: with the screen off, or when the press was too long ago. YouTube says nothing then, so the page looks.
  #stuck = 0;
  #stopped() { return this.status === 'loading' && this.where === 'youtube' && this.#ready && [-1, 2, 5].includes(this.#youtube.getPlayerState?.()); }
  #stall() {
    this.status = 'paused';
    if (document.hidden) this.#slept = true; else this.#say('Press play once more.', 8);
  }
  get #site() { return { youtube: 'YouTube', soundcloud: 'SoundCloud', bandcamp: 'Bandcamp' }[this.where]; }
  say(text) { this.#say(text, 5); }
  #quiet;
  #say(text, seconds) { clearTimeout(this.#quiet); this.note = text; if (seconds) this.#quiet = setTimeout(() => { if (this.note === text) this.note = ''; }, seconds * 1000); }
  #claim() { this.#wait(); this.#gaveWay = false; this.#tabs?.postMessage('play'); }
  #giveWay() {
    if (!this.song || this.away) return;
    this.ongave();
    if (this.going) this.note = 'Playing in another tab.';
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
    this.#youtube.loadVideoById({ videoId: v, startSeconds: t + this.#from, ...(e && !this.#runsOn() && { endSeconds: e }) });
  }
  #isOurs() { return this.video && this.#youtube.getVideoData?.()?.video_id === this.video.v; }
  // In a compilation the next song is the next part of the same video. Then nothing stops and nothing loads: the video just goes on.
  #runsOn() {
    if (this.repeat === 'one' || this.shuffle || this.similar || !this.video.e) return null;
    const at = this.near(1), song = this.queue[at], video = song && this.pick(song);
    return video && !video.on && video.v === this.video.v && Math.abs(video.t - this.video.e) <= 3 ? { at, song, video } : null;
  }
  #finish() {
    if (this.repeat === 'one') { this.play(this.song); return; }
    const on = this.#runsOn();
    if (on && this.#isOurs() && this.#youtube.getPlayerState?.() === 1) {
      this.#spot = on.at; this.song = on.song; this.video = on.video; this.#from = 0; this.time = 0; this.length = on.video.e ? on.video.e - on.video.t : 0;
      return;
    }
    if (!this.turn(1)) this.onend();
  }

  attach(holder) {
    this.#holder = holder;
    const box = document.createElement('div');
    holder.append(box);
    window.onYouTubeIframeAPIReady = () => {
      this.#tube = new YT.Player(box, {
        width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 },
        events: { onReady: () => { this.#tubeReady = true; if (this.where !== 'youtube') return; this.note = ''; if (this.away) return; if (this.song && this.going) this.#load(); else if (this.song) this.#ended = true; }, onStateChange: (e) => this.#changed(e.data, 'youtube'), onError: (e) => this.#failed(e.data, 'youtube') },
      });
    };
    this.#script();
    setInterval(() => { this.#follow(); this.#tick(); }, 500);
    document.addEventListener('visibilitychange', () => { this.#sleep(); this.#follow(); });
  }
  // An iPhone pauses every video when the screen locks or another app opens. Nothing on a page can stop that, and YouTube does not allow it either.
  // Play on the lock screen goes on. And when you are back here, the song goes on by itself, if it was the phone that paused it.
  #hidden = 0; #back = 0; #slept = false;
  #sleep() {
    if (this.away) return;
    if (document.hidden) { this.#hidden = this.status === 'playing' ? Date.now() : 0; this.#slept = false; return; }
    this.#back = Date.now();
    if (this.#stopped() && !this.#gaveWay) { this.#claim(); this.#youtube.playVideo(); return; }
    if (this.#slept) this.#awake();
  }
  #awake() {
    this.#slept = false; this.#hidden = 0;
    if (!this.song || this.#gaveWay || !this.#ready || this.status !== 'paused') return;
    this.status = 'loading'; this.#claim(); this.#youtube.playVideo();
    setTimeout(() => { if (this.status === 'loading' && this.#youtube.getPlayerState?.() === 2) this.status = 'paused'; }, 2500);
    if (/iPhone|iPad/.test(navigator.userAgent) && !store.get('slept')) { store.set('slept', '1'); this.#say('An iPhone pauses the song when you leave. Press play on the lock screen and it goes on.', 10); }
  }
  #script() {
    document.querySelector('script[data-youtube]')?.remove();
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api'; script.dataset.youtube = '';
    script.onerror = () => { if (this.away || !this.going || this.where !== 'youtube') return; clearTimeout(this.#patience); this.status = 'paused'; this.note = navigator.onLine === false ? 'You are offline.' : 'YouTube did not load. Check your ad blocker and press play.'; };
    document.head.append(script);
  }
  #changed(state, from) {
    if (this.away) { if (state === 1) this.#playerOf(from)?.pauseVideo(); return; }
    if (from !== this.where) { if (state === 1) this.#playerOf(from)?.pauseVideo(); return; }
    // Late news about the video before this one is not about this song.
    if (!this.#isOurs()) { if (!this.song && state === 1) this.#youtube.pauseVideo(); return; }
    if (state === 1 && !this.#ended) {
      // Another tab plays. Only a click inside YouTube's own frame may take over.
      if (this.#gaveWay && !(document.hasFocus() && document.activeElement?.tagName === 'IFRAME')) { this.#youtube.pauseVideo(); return; }
      if (this.status !== 'playing' && this.status !== 'loading') this.#claim(); // play was pressed inside YouTube's own frame
      this.status = 'playing'; this.note = '';
    }
    if (state === 1) { this.#hidden = 0; this.#slept = false; } // it went on, from the lock screen
    if (state === 2 && Date.now() - this.#since > 800) {
      // Right after the page went away, or told when it is back: the phone did it.
      const phone = this.status === 'playing' && this.#hidden && (Date.now() - this.#hidden < 2000 || (!document.hidden && Date.now() - this.#back < 1500));
      this.status = 'paused';
      if (phone) { this.#slept = true; if (!document.hidden) this.#awake(); }
    }
    if (state === 0 && !this.#gaveWay && Date.now() - this.#since > 1500) this.#finish();
  }
  #failed(code, from) {
    if (!this.video || this.away || from !== this.where) return;
    // Gone, private, or not allowed outside YouTube. Anything else can be the network: do not blame the song.
    if (![100, 101, 150].includes(code)) { this.status = 'paused'; this.#ended = true; this.#say(`${this.#site} error. Press play to try again.`); return; }
    this.dead.add(this.video.v);
    refuse(this.video.v);
    this.#streak.push({ song: this.song, v: this.video.v });
    if (this.#streak.length > 5) { this.#shut(); return; }
    if (this.#gaveWay) { this.#ended = true; return; }
    const gone = `${this.song.title} is not available on ${this.#site}.`;
    if (this.flows(this.song) && this.play(this.song)) return;
    setTimeout(() => this.#say(gone, 5));
    if (!this.turn(1)) this.onend();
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
    this.#say(`${site} is blocking this connection. Turn off your VPN and press play.`, 12);
  }
  // Many songs live inside one long video. This keeps the page and the video on the same song,
  // also after a phone slept through the end of a song, or after a jump inside YouTube's own bar.
  #follow() {
    if (this.away || !this.#ready || !this.going || Date.now() - this.#since < 1500 || !this.#isOurs() || this.#youtube.getPlayerState() !== 1) return;
    const now = this.#youtube.getCurrentTime(), { v, t, e } = this.video;
    if (now >= t - 3 && !(e && now >= e)) return;
    if (e && now >= e && (now < e + 8 || this.repeat === 'one')) { this.#finish(); return; }
    for (const song of this.queue) {
      const video = song.videos.find((x) => x.v === v && now >= x.t && (!x.e || now < x.e));
      if (video) { this.song = song; this.video = video; return; }
    }
    if (e && now >= e) this.#finish();
  }
}
