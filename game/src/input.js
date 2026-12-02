// Sproutwick — a four-season gardening game.
// Keyboard and mouse: WASD/arrows walk, Space uses the tool on the nearest bed,
// clicking a bed uses the tool on that bed, 1–7 pick a tool, B buys seeds, P pauses.
import { plotAtPoint } from './world.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

const KEY_TOOL = {
  Digit1: 'carrot', Digit2: 'tomato', Digit3: 'sunflower', Digit4: 'pumpkin',
  Digit5: 'water', Digit6: 'harvest', Digit7: 'trowel',
};

export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: -1, y: -1, inside: false };
  let destroyed = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') { hooks.useNearest(); event.preventDefault(); }
    else if (KEY_TOOL[event.code]) hooks.selectTool(KEY_TOOL[event.code]);
    else if (event.code === 'KeyB') hooks.buy();
    else if (event.code === 'KeyP' || event.code === 'Escape') hooks.pause();
    else if (event.code === 'Enter') hooks.confirm();
    else if (event.code === 'KeyM') hooks.mute();
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseDown(event) {
    const p = canvasPoint(event);
    const index = plotAtPoint(hooks.world(), p.x, p.y);
    if (index >= 0) hooks.usePlot(index);
  }
  function onMouseMove(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  }
  function onMouseLeave() {
    mouse.inside = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseleave', onMouseLeave);

  // Movement vector from the held keys, -1..1 on each axis.
  function move() {
    let mx = 0;
    let my = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
    return { mx, my };
  }

  return {
    move,
    mouse,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
    },
  };
}
