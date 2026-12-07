// input.js — keyboard and mouse state for the kampung match.
// Movement: WASD or arrow keys. Pass: Space or left click (aimed with the
// mouse). Shoot: Shift or K. Tackle: X or J. Curler ("tendangan pisang"):
// C, only when the kampung momentum is full. Sprint: hold L or the right
// mouse button while moving.

export class KampungInput {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, rightHeld: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) this.mouse.clicked = true;
      if (event.button === 2) this.mouse.rightHeld = true;
    });
    canvas.addEventListener('mouseup', (event) => {
      if (event.button === 2) this.mouse.rightHeld = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // Movement vector from WASD / arrows, normalized to length 1.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  // True only on the frame the key went down (edge-triggered actions).
  wasPressed(code) {
    return this.pressed.has(code);
  }

  passPressed() {
    return this.wasPressed('Space') || this.mouse.clicked;
  }

  shootPressed() {
    return this.wasPressed('ShiftLeft') || this.wasPressed('ShiftRight') || this.wasPressed('KeyK');
  }

  tacklePressed() {
    return this.wasPressed('KeyX') || this.wasPressed('KeyJ');
  }

  curlerPressed() {
    return this.wasPressed('KeyC');
  }

  sprintHeld() {
    return this.keys.has('KeyL') || this.mouse.rightHeld;
  }

  confirmPressed() {
    return this.wasPressed('Enter') || this.wasPressed('Space');
  }

  // Call once per frame after the game has read the inputs.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
