// Dual Fury: Rematch — the CPU opponent.
// A small readable brain: it watches the gap, walks into range, picks a
// move by distance and meter, blocks sometimes when the foe winds up, and
// jumps out of the corner. Difficulty only changes reaction time, aggression
// and block chance — the same code plays all three levels.
import { availableMoves } from './moves.js';

export class CpuBrain {
  constructor(level) {
    this.level = level;
    this.thinkTimer = 0;
    this.plan = { left: false, right: false, jump: false, block: false };
    this.attack = null;
    this.attackDelay = 0;
    this.retreatTimer = 0;
  }

  /** Decide the next chunk of behaviour; called every frame, cheap. */
  think(me, foe, dt) {
    this.thinkTimer -= dt;
    this.attackDelay -= dt;
    if (this.attack && this.attackDelay <= 0) {
      const key = this.attack;
      this.attack = null;
      return { ...this.plan, [key]: true };
    }
    if (this.thinkTimer > 0) return { ...this.plan };
    this.thinkTimer = this.level.react * (0.7 + Math.random() * 0.6);

    const gap = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    const plan = { left: false, right: false, jump: false, block: false };

    // Cornered: hop out or dash away.
    const cornered = (me.x < 140 && foe.x > me.x) || (me.x > 1140 && foe.x < me.x);
    if (cornered && Math.random() < 0.5) {
      plan[away] = true;
      if (Math.random() < 0.4) plan.jump = true;
      this.plan = plan;
      return { ...plan };
    }

    // Block the incoming wind-up sometimes instead of eating it.
    if (foe.state === 'attack' && gap < 160 && Math.random() < this.level.blockChance) {
      plan.block = true;
      this.plan = plan;
      return { ...plan };
    }

    // Step back after landing a heavy, so the CPU does not mash.
    if (this.retreatTimer > 0) {
      this.retreatTimer -= dt;
      plan[away] = true;
      this.plan = plan;
      return { ...plan };
    }

    if (gap > 300 && Math.random() < 0.25 && me.meter >= 25) {
      this.attack = 'surge';
      this.attackDelay = 0.05;
    } else if (gap > 120) {
      plan[toward] = true;
      if (Math.random() < 0.08) plan.jump = true;
    } else if (Math.random() < this.level.aggression) {
      const moves = availableMoves(me);
      const pick = moves[Math.floor(Math.random() * moves.length)];
      if (pick === 'heavy' || pick === 'special') this.retreatTimer = 0.35;
      this.attack = pick;
      this.attackDelay = 0.05;
    } else {
      plan[toward] = true;
    }
    this.plan = plan;
    return { ...plan };
  }
}
