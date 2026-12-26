'use strict';
/* Aurelia Vale — keyboard, mouse and touch: WASD camera-relative, drag to
   look, clean click swings, thumb-stick plus four buttons on touch. */
const Input = {
  keys: new Set(), pressed: new Set(), framePressed: new Set(), lookDX: 0, lookDY: 0,
  dragging: false, dragMoved: 0, attackQueued: false, stickX: 0, stickY: 0, touchMode: false,
  init(onFirstGesture) {
    window.addEventListener('keydown', e => {
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code); onFirstGesture();
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.dragging = false; });
    let lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', e => {
      onFirstGesture();
      if (e.pointerType === 'touch') return;
      this.dragging = true; this.dragMoved = 0; lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      this.dragMoved += Math.abs(dx) + Math.abs(dy); this.lookDX += dx; this.lookDY += dy;
    });
    canvas.addEventListener('pointerup', e => {
      if (e.pointerType === 'touch') return;
      if (this.dragging && this.dragMoved < 7 && e.button === 0) this.attackQueued = true;
      this.dragging = false;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      camera.dist = clampNum(camera.dist + Math.sign(e.deltaY) * 9, 34, 150);
    }, { passive: false });
    this.initTouch(onFirstGesture);
  },
  initTouch(onFirstGesture) {
    const wrap = document.getElementById('touch-controls');
    const stick = document.getElementById('touch-stick'), knob = document.getElementById('touch-knob');
    window.addEventListener('touchstart', () => {
      if (!this.touchMode) { this.touchMode = true; wrap.style.display = 'block'; }
      onFirstGesture();
    }, { passive: true });
    let stickId = null;
    stick.addEventListener('touchstart', e => { stickId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
    stick.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== stickId) continue;
        const rect = stick.getBoundingClientRect();
        let dx = t.clientX - (rect.left + rect.width / 2), dy = t.clientY - (rect.top + rect.height / 2);
        const len = Math.hypot(dx, dy), max = rect.width / 2 - 8;
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        knob.style.left = (39 + dx) + 'px'; knob.style.top = (39 + dy) + 'px';
        this.stickX = dx / max; this.stickY = dy / max;
      }
      e.preventDefault();
    }, { passive: false });
    const release = e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== stickId) continue;
        stickId = null; this.stickX = 0; this.stickY = 0;
        knob.style.left = '39px'; knob.style.top = '39px';
      }
    };
    stick.addEventListener('touchend', release); stick.addEventListener('touchcancel', release);
    const bind = (id, code) => {
      const el = document.getElementById(id);
      el.addEventListener('touchstart', e => {
        e.preventDefault(); this.pressed.add(code); this.keys.add(code);
        if (code === 'KeyJ') this.attackQueued = true;
      }, { passive: false });
      el.addEventListener('touchend', e => { e.preventDefault(); this.keys.delete(code); }, { passive: false });
    };
    bind('touch-attack', 'KeyJ'); bind('touch-jump', 'Space');
    bind('touch-use', 'KeyE'); bind('touch-map', 'KeyM');
  },
  down(code) { return this.keys.has(code); },
  justPressed(code) { return this.framePressed.has(code); },
  beginFrame() { this.framePressed = this.pressed; this.pressed = new Set(); },
  endFrame() { this.framePressed.clear(); this.lookDX = 0; this.lookDY = 0; this.attackQueued = false; },
  moveVector() {
    let x = this.stickX, y = this.stickY;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (this.down('KeyA')) x -= 1;
    if (this.down('KeyD')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y, mag: Math.min(1, len) };
  },
};
