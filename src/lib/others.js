// SoundCloud and Bandcamp, dressed up as YouTube's player, so player.svelte.js can treat them all the same.
// States are YouTube's: 0 is over, 1 plays, 2 is paused.

const frame = (holder, name, src) => {
  const f = document.createElement('iframe');
  f.className = name; f.title = name; f.allow = 'autoplay'; f.src = src;
  holder.append(f);
  return f;
};

// SoundCloud lets a page do everything: developers.soundcloud.com/docs/html5-widget
export class SoundCloud {
  #widget = null; #holder; #tell; #wrong; #open = false; #cur = null; #state = -1; #now = 0; #long = 0; #from = 0; #want = false; #turn = 0; #id = null;
  constructor(holder, tell, wrong) { this.#holder = holder; this.#tell = tell; this.#wrong = wrong; }
  get ready() { return this.#open; }
  #say(state) { this.#state = state; this.#tell(state); }
  loadVideoById({ videoId, link, startSeconds = 0 }) {
    this.#want = true; this.#from = startSeconds; this.#now = startSeconds; this.#long = 0; this.#cur = null; this.#id = videoId; this.#state = 3;
    const turn = ++this.#turn, look = { auto_play: true, visual: true, hide_related: true, show_comments: false, show_reposts: false };
    const here = () => {
      if (turn !== this.#turn) return;
      this.#cur = videoId; this.#open = true;
      this.#widget.getDuration((ms) => { if (turn === this.#turn) this.#long = ms / 1000; });
      if (!this.#want) this.#widget.pause();
    };
    if (this.#widget) { this.#widget.load(link, { ...look, callback: here }); return; }
    const f = this.#holder.querySelector('.soundcloud') || frame(this.#holder, 'soundcloud', 'about:blank');
    f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url: link, ...look });
    script('https://w.soundcloud.com/player/api.js', () => {
      if (this.#widget) return;
      const { Events: E } = SC.Widget, w = this.#widget = SC.Widget(f);
      w.bind(E.READY, () => { if (!this.#open) here(); });
      w.bind(E.PLAY, () => {
        if (this.#from) { const to = this.#from; this.#from = 0; w.seekTo(to * 1000); }
        this.#cur = this.#id; // the news that it plays can come before the news that it is ready
        this.#say(1);
      });
      w.bind(E.PAUSE, () => this.#say(2));
      w.bind(E.FINISH, () => this.#say(0));
      w.bind(E.PLAY_PROGRESS, (e) => { if (!this.#from) this.#now = e.currentPosition / 1000; });
      w.bind(E.ERROR, () => this.#wrong(100));
    }, () => this.#wrong(5));
  }
  playVideo() { this.#want = true; this.#widget?.play(); }
  pauseVideo() { this.#want = false; if (this.#open) this.#widget.pause(); }
  seekTo(seconds) { this.#now = seconds; this.#widget?.seekTo(seconds * 1000); }
  getCurrentTime() { return this.#now; }
  getDuration() { return this.#long; }
  getPlayerState() { return this.#state; }
  getVideoData() { return { video_id: this.#cur }; }
}

function script(src, done, failed) {
  if (window.SC?.Widget) { done(); return; }
  const s = document.createElement('script');
  s.src = src; s.onload = done; s.onerror = () => { s.remove(); failed(); };
  document.head.append(s);
}

// Bandcamp has no buttons for other pages. Its own play button has to be pressed, inside its frame.
// The page can only notice that the frame got a click, and take the frame away to stop the music.
export class Bandcamp {
  ready = true; #holder; #tell; #cur = null; #state = -1; #src = '';
  constructor(holder, tell) {
    this.#holder = holder; this.#tell = tell;
    addEventListener('blur', () => setTimeout(() => {
      if (this.#state === 1 || document.activeElement?.className !== 'bandcamp') return;
      this.#state = 1; this.#tell(1);
    }));
  }
  loadVideoById({ videoId, link }) {
    this.#cur = videoId; this.#state = 2;
    this.#src = `https://bandcamp.com/EmbeddedPlayer/track=${link}/size=large/bgcol=2b1720/linkcol=ffb38a/minimal=true/transparent=true/`;
    this.#fresh();
  }
  #fresh() { this.#holder.querySelector('.bandcamp')?.remove(); if (this.#src) frame(this.#holder, 'bandcamp', this.#src); }
  playVideo() {}
  pauseVideo() { if (this.#state !== 1) return; this.#state = 2; this.#fresh(); this.#tell(2); }
  // Another song starts somewhere else.
  leave() { this.#state = 2; this.#src = ''; this.#fresh(); }
  seekTo() {}
  getCurrentTime() { return 0; }
  getDuration() { return 0; }
  getPlayerState() { return this.#state; }
  getVideoData() { return { video_id: this.#cur }; }
}
