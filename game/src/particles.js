// Dual Fury: Rematch — particles, floating text and screen shake.
// Every hit lands visibly: sparks burst from the impact point, dust puffs
// at the feet on dashes and landings, damage numbers float up, and heavy
// blows shake the camera. All of it is drawn from plain arrays, no assets.
export class Effects {
  constructor() {
    this.sparks = [];
    this.dust = [];
    this.numbers = [];
    this.texts = [];
    this.shake = 0;
    this.shakeTime = 0;
  }

  burst(point, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.sparks.push({
        x: point.x, y: point.y,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
        life: 0.35 + Math.random() * 0.25, max: 0.6,
        size: 2 + Math.random() * 3.5, color,
      });
    }
  }

  hitSpark(point, heavy) {
    this.burst(point, '#ffd23c', heavy ? 22 : 12, heavy ? 520 : 380);
    this.burst(point, '#ff5a2a', heavy ? 10 : 5, 300);
    if (heavy) this.addShake(7);
  }

  blockSpark(point) {
    this.burst(point, '#7fd8ff', 9, 260);
    this.addShake(2);
  }

  dustPuff(x, y, count = 6) {
    for (let i = 0; i < count; i += 1) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 30, y: y - 2,
        vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 50,
        life: 0.4 + Math.random() * 0.2, max: 0.6, size: 4 + Math.random() * 6,
      });
    }
  }

  damageNumber(point, amount, color) {
    this.numbers.push({
      x: point.x + (Math.random() - 0.5) * 20, y: point.y,
      vy: -95, life: 0.8, max: 0.8, text: String(amount), color: color || '#ffffff',
    });
  }

  floatText(x, y, text, color, size) {
    this.texts.push({ x, y, text, color, size: size || 30, life: 1.0, max: 1.0 });
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
    this.shakeTime = 0.22;
  }

  update(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 900 * dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.dust.length - 1; i >= 0; i -= 1) {
      const d = this.dust[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.life <= 0) this.dust.splice(i, 1);
    }
    for (let i = this.numbers.length - 1; i >= 0; i -= 1) {
      const n = this.numbers[i];
      n.life -= dt;
      n.y += n.vy * dt;
      if (n.life <= 0) this.numbers.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i -= 1) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 22 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shake = 0;
    }
  }

  /** Current camera offset; call once per frame. */
  offset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    const m = this.shake * (this.shakeTime / 0.22);
    return { x: (Math.random() - 0.5) * m * 2, y: (Math.random() - 0.5) * m * 2 };
  }
}
