// Zoologists Test – phone side. In a Duel this is the normal Biologists Arena phone screen
// (which shows tabs to switch between your 2 monsters); otherwise it just says to watch the TV.
import { mount as mountArena } from '../arena/controller.js';
import { loadStyles } from '../arena/ui.js';

export function mount({ container, me, sendInput }) {
  loadStyles();
  let arena = null;

  function message(title, sub) {
    container.innerHTML = `<div class="arp"><div class="arp-body"><div class="arp-wait">
      <h2>${title}</h2><p class="muted">${sub}</p></div></div></div>`;
  }

  return {
    update(state, meNow) {
      if (state?.mode === 'duel') {
        if (!arena) arena = mountArena({ container, me, sendInput });
        if (state.arena) arena.update(state.arena, meNow);
        return;
      }
      if (arena) { arena.destroy(); arena = null; }
      if (state?.mode === 'ffa') message('💥 Free for all', 'The monsters are being picked on the laptop. Watch the TV!');
      else message('🧪 Zoologists Test', 'Choose Free for all or Duel on the laptop.');
    },
    destroy() {
      arena?.destroy();
    },
  };
}
