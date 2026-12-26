// Keyboard state: held keys for movement, and one-shot presses for actions
// (interact, map) so a single tap is never read twice.

export function createInput() {
  const held = new Set();
  const pressed = new Set();

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  });
  window.addEventListener('keyup', (ev) => held.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());

  return {
    axis() {
      let x = 0;
      let y = 0;
      if (held.has('a') || held.has('arrowleft')) x -= 1;
      if (held.has('d') || held.has('arrowright')) x += 1;
      if (held.has('w') || held.has('arrowup')) y -= 1;
      if (held.has('s') || held.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    down(k) {
      return held.has(k);
    },
    // True once per physical press; call at most once per frame per key.
    tapped(k) {
      if (pressed.has(k)) {
        pressed.delete(k);
        return true;
      }
      return false;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
