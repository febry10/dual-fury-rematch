// Dual Fury: Rematch — the fight itself.
// One Match owns the two fighters, the projectiles, the round clock, the
// best-of-3 score and the KO sequence. It steps at a fixed 60 Hz so a
// replayed input log always gives the same fight, and it reports events
// (hit, block, ko, round end) for the renderer and the sound bank to play.
import { ARENA, METER } from './config.js';
import { MOVE_TABLE, moveDamage, moveRange, startMove, moveIsActive, moveIsDone } from './moves.js';
import { bodyBox, chestOf, resetFighter, setState } from './fighters.js';

export const ROUND_INTRO = 1.1; // seconds of "ROUND n" before FIGHT!
export const ROUND_END = 2.4; // seconds the K.O. banner stays up

export class Match {
  constructor(p1, p2, stage, onEvent) {
    this.p1 = p1;
    this.p2 = p2;
    this.stage = stage;
    this.onEvent = onEvent || (() => {});
    this.round = 1;
    this.timer = ARENA.roundTime;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.winner = null;
    this.matchWinner = null;
    this.timeScale = 1;
    this.slowTime = 0;
    this.projectiles = [];
    this.draw = false;
  }

  startRound() {
    resetFighter(this.p1, 430);
    resetFighter(this.p2, 850);
    this.projectiles = [];
    this.timer = ARENA.roundTime;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.winner = null;
    this.draw = false;
    this.timeScale = 1;
    this.slowTime = 0;
    this.onEvent({ type: 'round', round: this.round });
  }

  /** Step the whole fight by dt seconds (already fixed at 1/60). */
  step(dt, controls) {
    this.phaseTime += dt;
    if (this.phase === 'intro') {
      if (this.phaseTime >= ROUND_INTRO) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.onEvent({ type: 'fight' });
      }
      return;
    }
    if (this.phase === 'roundEnd') {
      this.updateFighters(dt, { p1: {}, p2: {} });
      if (this.phaseTime >= ROUND_END) this.advanceAfterRound();
      return;
    }
    if (this.phase === 'matchEnd') return;

    // Hit-stop freezes the world for a few frames after a clean hit.
    if (this.slowTime > 0) {
      this.slowTime -= dt;
      return;
    }
    const scaled = dt * this.timeScale;

    this.timer -= scaled;
    if (this.timer <= 0) {
      this.timer = 0;
      this.endRoundByTime();
      return;
    }
    this.updateFighters(scaled, controls);
    this.updateProjectiles(scaled);
    this.resolveMelee();
    this.separateBodies();
    if (this.p1.hp <= 0 || this.p2.hp <= 0) this.endRoundByKo();
  }

  updateFighters(dt, controls) {
    for (const fighter of [this.p1, this.p2]) {
      const foe = fighter === this.p1 ? this.p2 : this.p1;
      fighter.facing = foe.x >= fighter.x ? 1 : -1;
      fighter.stateTime += dt;
      const ctl = controls[fighter.side] || {};
      if (fighter.state === 'down' || fighter.state === 'win') {
        fighter.vx = 0;
      } else if (fighter.state === 'hurt') {
        fighter.hurtTime -= dt;
        if (fighter.hurtTime <= 0) setState(fighter, 'idle');
      } else if (fighter.state === 'attack') {
        fighter.moveFrame += 1;
        const move = MOVE_TABLE[fighter.moveKey];
        if (fighter.moveKey === 'surge' && fighter.moveFrame === move.startup && !fighter.hasHit) {
          fighter.hasHit = true;
          this.spawnSurge(fighter);
        }
        if (moveIsDone(fighter)) setState(fighter, 'idle');
      } else if (fighter.state === 'dash') {
        if (fighter.dashTime <= 0) setState(fighter, 'idle');
      } else {
        this.controlFighter(fighter, ctl);
      }
      // Gravity and floor.
      if (!fighter.onGround || fighter.vy !== 0) {
        fighter.vy += ARENA.gravity * dt;
        fighter.y += fighter.vy * dt;
        if (fighter.y >= ARENA.floorY) {
          fighter.y = ARENA.floorY;
          fighter.vy = 0;
          fighter.onGround = true;
          if (fighter.state === 'jump') setState(fighter, 'idle');
        }
      }
      // Dash movement.
      if (fighter.dashTime > 0) {
        fighter.dashTime -= dt;
        fighter.x += fighter.dashDir * ARENA.dashSpeed * dt;
      } else if (fighter.state === 'walk') {
        fighter.x += fighter.vx * dt;
        fighter.walkPhase += dt * 11;
      }
      fighter.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, fighter.x));
    }
  }

  controlFighter(fighter, ctl) {
    const speed = ARENA.walkSpeed * fighter.def.speed;
    fighter.blocking = false;
    fighter.vx = 0;
    if (ctl.dash) {
      fighter.dashTime = 0.16;
      fighter.dashDir = ctl.dash;
      setState(fighter, 'dash');
      this.onEvent({ type: 'dash', fighter });
      return;
    }
    if (ctl.jump && fighter.onGround) {
      fighter.vy = -ARENA.jumpSpeed;
      fighter.onGround = false;
      setState(fighter, 'jump');
      this.onEvent({ type: 'jump', fighter });
      return;
    }
    if (ctl.block && fighter.onGround) {
      fighter.blocking = true;
      setState(fighter, 'block');
      return;
    }
    if (ctl.left) {
      fighter.vx = -speed;
      if (fighter.onGround) setState(fighter, 'walk');
    } else if (ctl.right) {
      fighter.vx = speed;
      if (fighter.onGround) setState(fighter, 'walk');
    } else if (fighter.state !== 'idle' && fighter.onGround) {
      setState(fighter, 'idle');
    }
    if (ctl.jab) this.tryAttack(fighter, 'jab');
    else if (ctl.kick) this.tryAttack(fighter, 'kick');
    else if (ctl.heavy) this.tryAttack(fighter, 'heavy');
    else if (ctl.surge) this.tryAttack(fighter, 'surge');
    else if (ctl.special) this.tryAttack(fighter, 'special');
  }

  tryAttack(fighter, key) {
    const move = MOVE_TABLE[key];
    if (move.meter > 0 && fighter.meter < move.meter) return;
    if (!fighter.onGround && key !== 'surge') return;
    startMove(fighter, key);
    this.onEvent({ type: 'attack', fighter, key });
  }

  spawnSurge(fighter) {
    const chest = chestOf(fighter);
    this.projectiles.push({
      x: chest.x + fighter.facing * 34,
      y: chest.y,
      vx: fighter.facing * MOVE_TABLE.surge.speed,
      owner: fighter,
      life: 1.6,
      color: fighter.def.color,
    });
    this.onEvent({ type: 'surge', fighter });
  }
  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < ARENA.leftWall - 40 || p.x > ARENA.rightWall + 40) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      if (target.state === 'down') continue;
      const box = bodyBox(target);
      if (p.x > box.x - 6 && p.x < box.x + box.w + 6 && p.y > box.y && p.y < box.y + box.h) {
        this.projectiles.splice(i, 1);
        this.applyHit(p.owner, target, MOVE_TABLE.surge, { x: p.x, y: p.y });
      }
    }
  }

  resolveMelee() {
    for (const [attacker, target] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.state !== 'attack' || attacker.hasHit || attacker.moveKey === 'surge') continue;
      if (!moveIsActive(attacker)) continue;
      const move = MOVE_TABLE[attacker.moveKey];
      const range = moveRange(move, attacker);
      const gap = Math.abs(target.x - attacker.x) - (attacker.width / 2 + target.width / 2);
      const verticalOk = Math.abs(target.y - attacker.y) < 90;
      if (gap <= range && verticalOk) {
        attacker.hasHit = true;
        const chest = chestOf(target);
        this.applyHit(attacker, target, move, { x: chest.x, y: chest.y - 10 });
      }
    }
  }

  /** One clean hit: damage, block chip, meter, hit-stop, launch, sparks. */
  applyHit(attacker, target, move, point) {
    const damage = moveDamage(move, attacker);
    const blocked = target.blocking && target.onGround && target.facing === -attacker.facing;
    if (blocked) {
      target.hp = Math.max(1, target.hp - 1);
      target.meter = Math.min(METER.max, target.meter + METER.gainOnBlock);
      attacker.meter = Math.min(METER.max, attacker.meter + METER.gainOnHit / 2);
      target.vx = attacker.facing * 60;
      this.onEvent({ type: 'block', attacker, target, point, move });
      return;
    }
    target.hp = Math.max(0, target.hp - damage);
    attacker.meter = Math.min(METER.max, attacker.meter + (move === MOVE_TABLE.heavy ? METER.gainOnHeavyHit : METER.gainOnHit));
    target.meter = Math.min(METER.max, target.meter + METER.gainOnHurt);
    target.x += attacker.facing * move.push * 0.12;
    if (move.launcher) {
      target.vy = -620;
      target.onGround = false;
      setState(target, 'hurt');
      target.hurtTime = 0.55;
    } else {
      setState(target, 'hurt');
      target.hurtTime = move === MOVE_TABLE.heavy ? 0.32 : 0.2;
    }
    this.slowTime = move.hitStop / 60;
    this.onEvent({ type: 'hit', attacker, target, point, move, damage });
  }

  separateBodies() {
    const a = bodyBox(this.p1);
    const b = bodyBox(this.p2);
    const overlap = (a.x + a.w) - b.x;
    const overlap2 = (b.x + b.w) - a.x;
    if (a.x < b.x && overlap > 0 && overlap < 120) {
      const push = overlap / 2;
      this.p1.x = Math.max(ARENA.leftWall, this.p1.x - push);
      this.p2.x = Math.min(ARENA.rightWall, this.p2.x + push);
    } else if (b.x < a.x && overlap2 > 0 && overlap2 < 120) {
      const push = overlap2 / 2;
      this.p2.x = Math.max(ARENA.leftWall, this.p2.x - push);
      this.p1.x = Math.min(ARENA.rightWall, this.p1.x + push);
    }
  }

  endRoundByKo() {
    const loser = this.p1.hp <= 0 ? this.p1 : this.p2;
    const winner = loser === this.p1 ? this.p2 : this.p1;
    this.finishRound(winner, loser, false);
  }

  endRoundByTime() {
    if (this.p1.hp === this.p2.hp) {
      this.draw = true;
      this.winner = null;
      this.phase = 'roundEnd';
      this.phaseTime = 0;
      this.onEvent({ type: 'timeoutDraw' });
      return;
    }
    const winner = this.p1.hp > this.p2.hp ? this.p1 : this.p2;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    this.finishRound(winner, loser, true);
  }

  finishRound(winner, loser, byTime) {
    this.winner = winner;
    winner.wins += 1;
    setState(loser, 'down');
    setState(winner, 'win');
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.timeScale = 0.25;
    this.slowTime = 0;
    this.onEvent({ type: 'ko', winner, loser, byTime });
  }

  advanceAfterRound() {
    this.timeScale = 1;
    if (this.draw) {
      this.startRound();
      return;
    }
    if (this.winner && this.winner.wins >= ARENA.roundsToWin) {
      this.matchWinner = this.winner;
      this.phase = 'matchEnd';
      this.phaseTime = 0;
      this.onEvent({ type: 'matchEnd', winner: this.winner });
      return;
    }
    this.round += 1;
    this.startRound();
  }
}
