// input.js — keyboard and mouse state for the game.
// Tracks held keys, one-shot presses (Enter, P), the pointer position in
// canvas coordinates, and clicks. The game loop polls it each frame.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.presses = new Set();
    this.mouseX = null; // canvas-space x of the pointer, or null if never moved
    this.mouseY = null;
    this.mouseSeenAt = -Infinity; // performance.now() of the last pointer move
    this.clicked = false;

    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.presses.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.mouseX = (e.clientX - rect.left) * scaleX;
      this.mouseY = (e.clientY - rect.top) * scaleY;
      this.mouseSeenAt = performance.now();
    };
    this._onMouseDown = () => {
      this.clicked = true;
    };
    this._onBlur = () => {
      this.keys.clear();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('blur', this._onBlur);
  }

  isDown(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True once per physical press of the given code.
  consumePress(code) {
    if (this.presses.has(code)) {
      this.presses.delete(code);
      return true;
    }
    return false;
  }

  consumeClick() {
    const was = this.clicked;
    this.clicked = false;
    return was;
  }

  // Called at the end of each frame so stale presses don't leak across modes.
  endFrame() {
    this.presses.clear();
    this.clicked = false;
  }
}
