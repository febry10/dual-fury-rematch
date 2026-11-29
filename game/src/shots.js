// Dual Fury: Rematch — screenshot scenes behind ?shot=select|fight|ko|win.
// Each scene plays the real rules forward from a set-up position, steered by
// a small scripted input log, so the frame is what a short real game looks
// like: the same seed always gives the same frame. The game itself never
// knows it is being photographed — it just runs.
import { FIGHTERS, STAGES, CPU_LEVELS } from './config.js';
import { createFighter } from './fighters.js';

const ROOK = FIGHTERS[0];
const VEXA = FIGHTERS[1];
const MIRA = FIGHTERS[2];
const FOUNDRY = STAGES[0];
const PIER = STAGES[1];

function emptyControls() {
  return { p1: {}, p2: {} };
}

/** One-off set-up for the named scene. Runs once, right after boot. */
export function setupShot(game, name) {
  if (name === 'select') {
    game.menu.resetSelect();
    game.menu.p1Locked = true;
    game.menu.p2Index = 2;
    game.menu.stageIndex = 0;
    return;
  }
  if (name === 'fight') {
    game.startMatch(ROOK, MIRA, FOUNDRY, null);
    return;
  }
  if (name === 'ko') {
    game.startMatch(ROOK, VEXA, PIER, null);
    game.match.p2.hp = 8;
    return;
  }
  if (name === 'win') {
    game.startMatch(VEXA, MIRA, FOUNDRY, null);
    game.match.p1.wins = 1;
    game.match.p2.hp = 8;
    return;
  }
  game.menu.resetSelect();
}

/**
 * Scripted controls for frame `f` (60 fps) of the scene. Returns
 * { p1, p2 } control objects in the same shape the keyboard builds.
 */
export function shotControls(game, name, f) {
  const c = emptyControls();
  if (name === 'fight') {
    if (f < 40) { c.p1.right = true; c.p2.left = true; }
    if (f === 42 || f === 58) c.p1.jab = true;
    if (f === 66) c.p2.kick = true;
    if (f === 78) c.p1.kick = true;
    if (f === 96) c.p1.heavy = true;
    if (f === 112) c.p2.jab = true;
    if (f === 126) c.p1.jab = true;
    if (f > 140 && f < 150) c.p1.right = true;
    if (f === 150) c.p1.surge = true;
  } else if (name === 'ko' || name === 'win') {
    if (f < 30) { c.p1.right = true; c.p2.left = true; }
    if (f === 34) c.p1.heavy = true;
    if (f === 90) c.p1.jab = true;
  }
  return c;
}

/** A fresh 2-player match for the shot scenes, bypassing the menu. */
export function shotMatch(game, p1Def, p2Def, stage) {
  const p1 = createFighter(p1Def, 'p1', 430);
  const p2 = createFighter(p2Def, 'p2', 850);
  return { p1, p2, stage, cpuLevel: null };
}

export { CPU_LEVELS };
