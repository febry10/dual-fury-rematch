// Dual Fury: Rematch — keyboard and mouse input.
// One object owns every key: held state for movement, edge-triggered presses
// for attacks (so a tap is exactly one move), and a tiny double-tap window
// for dashes. The game reads this module, never the DOM directly.
const KEYMAP_P1 = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'kick', KeyH: 'heavy', KeyR: 'surge', KeyT: 'special',
};
const KEYMAP_P2 = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  KeyK: 'jab', KeyL: 'kick', Semicolon: 'heavy', KeyP: 'surge', KeyO: 'special',
};
const GLOBAL_KEYS = {
  KeyM: 'mute', Escape: 'pause', Enter: 'confirm', KeyQ: 'quit',
  KeyC: 'mode', Digit1: 'stage1', Digit2: 'stage2', Digit3: 'stage3',
};

export class Input {
  constructor() {
    this.held = { p1: {}, p2: {} };
    this.pressed = { p1: {}, p2: {} };
    this.globalPressed = {};
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.lastTap = { p1: { left: -9, right: -9 }, p2: { left: -9, right: -9 } };
    this.dash = { p1: 0, p2: 0 };
    this.dashAt = { p1: -9, p2: -9 };
    this.time = 0;
    this.onKeyDown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      const who = KEYMAP_P1[event.code] ? 'p1' : KEYMAP_P2[event.code] ? 'p2' : null;
      if (who) {
        const action = (who === 'p1' ? KEYMAP_P1 : KEYMAP_P2)[event.code];
        this.held[who][action] = true;
        this.pressed[who][action] = true;
        if ((action === 'left' || action === 'right') && this.time - this.lastTap[who][action] < 0.32) {
          this.dash[who] = action === 'left' ? -1 : 1;
          this.dashAt[who] = this.time;
        }
        if (action === 'left' || action === 'right') this.lastTap[who][action] = this.time;
      } else if (GLOBAL_KEYS[event.code]) {
        this.globalPressed[GLOBAL_KEYS[event.code]] = true;
      }
    };
    this.onKeyUp = (event) => {
      const who = KEYMAP_P1[event.code] ? 'p1' : KEYMAP_P2[event.code] ? 'p2' : null;
      if (who) {
        const action = (who === 'p1' ? KEYMAP_P1 : KEYMAP_P2)[event.code];
        this.held[who][action] = false;
      }
    };
    this.onMouseMove = (event) => {
      const rect = event.target.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (1280 / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (720 / rect.height);
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this.onMouseUp = () => { this.mouse.down = false; };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  /** True while the key is held down. */
  down(who, action) {
    return !!this.held[who][action];
  }

  /** Advance the clock. Edges are consumed by hit()/global()/consumeDash()
   *  inside a frame, and endFrame() drops whatever nobody read, so a press
   *  can never leak from one screen (or one fight) into the next. */
  tick(dt) {
    this.time += dt;
    this.mouse.clicked = false;
  }

  /** Drop every unread edge. Call once per animation frame, after the
   *  simulation steps, so an edge lives for exactly one frame. */
  endFrame() {
    this.pressed = { p1: {}, p2: {} };
    this.globalPressed = {};
  }

  /** True only on the frame the key went down; consumes the edge. */
  hit(who, action) {
    if (!this.pressed[who][action]) return false;
    this.pressed[who][action] = false;
    return true;
  }

  /** True only on the frame the global key went down; consumes the edge. */
  global(action) {
    if (!this.globalPressed[action]) return false;
    this.globalPressed[action] = false;
    return true;
  }

  consumeDash(who) {
    // A dash edge goes stale fast: ignore one nobody read in time.
    if (this.time - this.dashAt[who] > 0.25) this.dash[who] = 0;
    const d = this.dash[who];
    this.dash[who] = 0;
    return d;
  }
}
