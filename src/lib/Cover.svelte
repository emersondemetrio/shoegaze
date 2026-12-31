<script>
  // The painted cover of a band or a list: <Cover of="list 76" />. size: how many pixels are painted, the css says how big it is.
  import { cover } from './covers.js';
  let { of, size = 60, ...rest } = $props();
</script>

<canvas width={size} height={size} {...rest} {@attach cover(of)}></canvas>
