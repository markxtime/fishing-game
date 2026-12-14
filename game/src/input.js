// Keyboard and mouse, gathered into one snapshot per frame: what is
// held, what was pressed this frame, what was released. Mouse position
// is reported in the game's 1280x720 logical coordinates.

import { VIEW } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.mouse = { x: 640, y: 200 };
    this.mouseDown = false;
    this.mousePressed = false;
    this.mouseReleased = false;
    this.anyPressed = false;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        this.pressed.add(e.code);
        this.anyPressed = true;
      }
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      this.released.add(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.mouseDown = false;
    });

    const toLogical = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) / rect.width * VIEW.w;
      this.mouse.y = (e.clientY - rect.top) / rect.height * VIEW.h;
    };
    canvas.addEventListener('mousemove', toLogical);
    canvas.addEventListener('mousedown', (e) => {
      toLogical(e);
      this.mouseDown = true;
      this.mousePressed = true;
      this.anyPressed = true;
    });
    window.addEventListener('mouseup', (e) => {
      toLogical(e);
      if (this.mouseDown) this.mouseReleased = true;
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Called after each frame's update: edge-triggered state expires.
  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.mousePressed = false;
    this.mouseReleased = false;
    this.anyPressed = false;
  }

  snapshot() {
    return {
      held: this.held,
      pressed: this.pressed,
      released: this.released,
      mouse: this.mouse,
      mouseDown: this.mouseDown,
      mousePressed: this.mousePressed,
      mouseReleased: this.mouseReleased,
      anyPressed: this.anyPressed,
    };
  }
}
