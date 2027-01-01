// The media keys of a computer: previous, play and next on a MacBook, a headset, or the system's own player.
// The browser gives the keys to whoever makes the sound, and that is YouTube's frame, which has no next song.
// So this page plays silence next to it. The browser prefers the page over a frame inside it, and the keys come here.
const RATE = 8000, SECONDS = 10; // anything shorter than 5 seconds gets no keys

function silence() {
  const size = RATE * SECONDS, wav = new DataView(new ArrayBuffer(44 + size));
  const text = (at, word) => [...word].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); wav.setUint32(4, 36 + size, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, RATE, true); wav.setUint32(28, RATE, true);
  wav.setUint16(32, 1, true); wav.setUint16(34, 8, true); text(36, 'data'); wav.setUint32(40, size, true);
  new Uint8Array(wav.buffer, 44).fill(128);
  const audio = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
  audio.loop = true;
  return audio;
}

export function mediaKeys(player, turn) {
  // A Mac can be set to send F7, F8 and F9 as plain keys instead.
  addEventListener('keydown', (e) => {
    const does = { F7: () => turn(-1), F8: () => player.toggle(), F9: () => turn(1) }[e.key];
    if (!does || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault(); does();
  });
  // Not on a phone: some of them stop one sound when another one starts.
  if (!('mediaSession' in navigator) || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const session = navigator.mediaSession;
  let quiet;
  const on = (action, does) => { try { session.setActionHandler(action, does); } catch { /* this browser does not know it */ } };
  on('nexttrack', () => turn(1));
  on('previoustrack', () => turn(-1));
  on('play', () => { if (!player.going) player.toggle(); });
  on('pause', () => { if (player.going) player.toggle(); });
  on('seekto', (e) => player.seek(e.seekTime));
  $effect(() => {
    const song = player.song;
    session.metadata = song ? new MediaMetadata({ title: song.title, artist: song.name, album: song.album || '' }) : null;
  });
  $effect(() => {
    session.playbackState = !player.song || player.away ? 'none' : player.going ? 'playing' : 'paused';
    if (player.going && !player.away) (quiet ??= silence()).play().catch(() => {}); else quiet?.pause();
  });
  // Or the system would show the ten seconds of silence.
  $effect(() => {
    const { length, time } = player;
    try { if (length > 0) session.setPositionState({ duration: length, position: Math.min(time, length) }); else session.setPositionState(); } catch { /* only a nicety */ }
  });
}
