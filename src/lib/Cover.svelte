<script>
  // The painted cover of a band or a list: <Cover of="list 76" />. size: how many pixels are painted, the css says how big it is.
  // <Cover {song} /> is in the colors of that song. album: the shape of its album and not of its band. look: in the colors of that look.
  import { cover } from './covers.js';
  import { songLook, bandLook } from './looks.svelte.js';
  let { of, song, band, album, look, size = 60, ...rest } = $props(); // band: a song of the band whose cover it is
  const name = $derived(of ?? (album ? `${song.name} ${song.album || song.title}` : (song || band).artist));
  const colors = $derived(look || (song ? songLook(song) : band ? bandLook(band) : undefined));
</script>

<canvas width={size} height={size} {...rest} {@attach cover(name, false, colors)}></canvas>
