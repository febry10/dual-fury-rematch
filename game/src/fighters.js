// Dual Fury: Rematch — fighter state.
// A fighter is a plain data object plus a tiny state machine: idle, walk,
// jump, dash, block, attack, hurt, down, win. All drawing reads this state,
// so the picture and the rules can never disagree.
import { ARENA } from './config.js';

export function createFighter(def, side, x) {
  return {
    def,
    side, // 'p1' | 'p2'
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing: side === 'p1' ? 1 : -1,
    hp: def.hp,
    maxHp: def.hp,
    meter: 0,
    state: 'idle',
    stateTime: 0,
    moveKey: null,
    moveFrame: 0,
    hasHit: false,
    blocking: false,
    onGround: true,
    dashTime: 0,
    dashDir: 0,
    hurtTime: 0,
    wins: 0,
    width: 46 * def.height,
    height: 148 * def.height,
    walkPhase: 0,
  };
}

/** Reset a fighter for a fresh round, keeping the match score. */
export function resetFighter(fighter, x) {
  fighter.x = x;
  fighter.y = ARENA.floorY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.hp = fighter.maxHp;
  fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.moveKey = null;
  fighter.moveFrame = 0;
  fighter.hasHit = false;
  fighter.blocking = false;
  fighter.onGround = true;
  fighter.dashTime = 0;
  fighter.dashDir = 0;
  fighter.hurtTime = 0;
  fighter.facing = fighter.side === 'p1' ? 1 : -1;
}

/** The fighter's body box, used for push-apart and hit tests. */
export function bodyBox(fighter) {
  return {
    x: fighter.x - fighter.width / 2,
    y: fighter.y - fighter.height,
    w: fighter.width,
    h: fighter.height,
  };
}

/** Centre of the fighter's chest, where sparks and numbers anchor. */
export function chestOf(fighter) {
  return { x: fighter.x, y: fighter.y - fighter.height * 0.62 };
}

/** Switch to a new state and restart its clock. */
export function setState(fighter, state) {
  fighter.state = state;
  fighter.stateTime = 0;
  if (state !== 'attack') {
    fighter.moveKey = null;
    fighter.moveFrame = 0;
  }
}

export function isBusy(fighter) {
  return fighter.state === 'attack' || fighter.state === 'hurt' || fighter.state === 'down';
}

export function isDown(fighter) {
  return fighter.state === 'down';
}
