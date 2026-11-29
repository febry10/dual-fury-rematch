// Dual Fury: Rematch — the move table.
// Every attack is data: startup frames, active frames, recovery, reach,
// damage, pushback and meter cost. Distinct numbers per move are what make
// the match-up learnable: jab is fast and short, kick reaches further and
// trips, heavy is slow but crushing, surge is ranged, special is the
// meter-burning launcher. Frames run at 60 fps.
export const MOVE_TABLE = {
  jab: {
    label: 'Jab', startup: 5, active: 3, recovery: 9,
    range: 62, damage: 5, push: 60, hitStop: 3, shake: 0, meter: 0, height: 0.5,
  },
  kick: {
    label: 'Kick', startup: 9, active: 4, recovery: 14,
    range: 88, damage: 8, push: 130, hitStop: 4, shake: 2, meter: 0, height: 0.35,
  },
  heavy: {
    label: 'Heavy', startup: 16, active: 5, recovery: 24,
    range: 78, damage: 14, push: 260, hitStop: 6, shake: 5, meter: 0, height: 0.55,
  },
  surge: {
    label: 'Surge', startup: 13, active: 2, recovery: 20,
    range: 0, damage: 7, push: 90, hitStop: 3, shake: 1, meter: 25, height: 0.5,
    projectile: true, speed: 620,
  },
  special: {
    label: 'Special', startup: 11, active: 6, recovery: 26,
    range: 72, damage: 16, push: 340, hitStop: 8, shake: 7, meter: 50, height: 0.6,
    launcher: true,
  },
};

/** Damage after the attacker's multiplier, rounded up. */
export function moveDamage(move, attacker) {
  return Math.max(1, Math.ceil(move.damage * attacker.def.damage));
}

/** Reach after the attacker's multiplier. */
export function moveRange(move, attacker) {
  return move.range * attacker.def.reach;
}

/** Which attacks the fighter may start right now. */
export function availableMoves(fighter) {
  const out = ['jab', 'kick', 'heavy'];
  if (fighter.meter >= 25) out.push('surge');
  if (fighter.meter >= 50) out.push('special');
  return out;
}

/** Begin an attack: set the animation clock and spend the meter. */
export function startMove(fighter, key) {
  const move = MOVE_TABLE[key];
  fighter.state = 'attack';
  fighter.moveKey = key;
  fighter.moveFrame = 0;
  fighter.hasHit = false;
  fighter.meter = Math.max(0, fighter.meter - move.meter);
  return move;
}

/** True while the current move is in its active (hitting) window. */
export function moveIsActive(fighter) {
  const move = MOVE_TABLE[fighter.moveKey];
  return fighter.moveFrame >= move.startup && fighter.moveFrame < move.startup + move.active;
}

/** True once the move's frames are fully spent. */
export function moveIsDone(fighter) {
  const move = MOVE_TABLE[fighter.moveKey];
  return fighter.moveFrame >= move.startup + move.active + move.recovery;
}
