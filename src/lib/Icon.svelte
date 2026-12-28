<script>
  import { icons } from './icons.js';
  let { name } = $props();
</script>

<svg viewBox="0 0 {icons[name][0]} {icons[name][0]}" fill="currentColor" aria-hidden="true"><path d={icons[name][1]} /></svg>
