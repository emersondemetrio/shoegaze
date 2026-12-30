// A phone gets its own pages (src/phone). The player is the same one, so turning the phone never stops the music.
const narrow = matchMedia('(max-width: 600px)');
export const phone = $state({ on: narrow.matches });
narrow.addEventListener('change', () => { phone.on = narrow.matches; });
