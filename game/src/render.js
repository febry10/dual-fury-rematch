// Dual Fury: Rematch — drawing the fighters and the HUD.
// Fighters are procedural canvas figures: distinct builds (heavy, slim,
// wide), palettes and idle stances, with limb poses per state — jab extends
// an arm, kick lifts a leg, heavy winds the torso back, block raises both
// arms, hurt recoils, down lies flat. The HUD carries health bars, the
// round timer, round pips, the meter and the banners.
import { ARENA } from './config.js';
import { MOVE_TABLE } from './moves.js';
import { bodyBox } from './fighters.js';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighterFigure(ctx, fighter, time) {
  const def = fighter.def;
  const f = fighter.facing;
  const h = fighter.height;
  const ground = fighter.y;
  const cx = fighter.x;
  const bob = fighter.state === 'idle' ? Math.sin(time * 3 + (fighter.side === 'p1' ? 0 : 2)) * 2 : 0;
  const hipY = ground - h * 0.42 + bob;
  const shoulderY = ground - h * 0.78 + bob;
  const headY = ground - h * 0.92 + bob;

  ctx.save();
  // Shadow first, untransformed, so a fallen fighter still casts one.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, ground + 6, 42 * def.height, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (fighter.state === 'down') {
    // Fall flat on the back, head away from the opponent.
    ctx.translate(cx, ground);
    ctx.rotate(-f * 1.45);
    ctx.translate(-cx, -ground);
  }

  // Legs.
  const legSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 12 : 0;
  const legColor = def.dark;
  if (fighter.state === 'attack' && fighter.moveKey === 'kick') {
    const reach = 46 * def.reach;
    limb(ctx, cx, hipY, cx + f * reach, ground - h * 0.28, 11, legColor);
    limb(ctx, cx, hipY, cx - f * 10, ground, 11, legColor);
  } else if (fighter.state === 'jump') {
    limb(ctx, cx, hipY, cx - f * 12, ground - 26, 11, legColor);
    limb(ctx, cx, hipY, cx + f * 14, ground - 20, 11, legColor);
  } else {
    limb(ctx, cx, hipY, cx - f * 8 + legSwing, ground, 11, legColor);
    limb(ctx, cx, hipY, cx + f * 10 - legSwing, ground, 11, legColor);
  }
  // Torso.
  const lean = fighter.state === 'attack' && fighter.moveKey === 'heavy' && fighter.moveFrame < 16
    ? -f * 8
    : fighter.state === 'hurt' ? -f * 7 : f * 3;
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.roundRect(cx - 17 * def.height, shoulderY, 34 * def.height, hipY - shoulderY + 6, 9);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(cx - 17 * def.height, hipY - 4, 34 * def.height, 5);
  // Belt.
  ctx.fillStyle = def.dark;
  ctx.fillRect(cx - 18 * def.height, hipY - 10, 36 * def.height, 6);
  // Head.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(cx + lean * 0.4, headY, 15 * def.height, 0, Math.PI * 2);
  ctx.fill();
  // Headband / crest per fighter.
  ctx.fillStyle = def.accent;
  if (def.id === 'rook') {
    ctx.beginPath();
    ctx.moveTo(cx - 12, headY - 12);
    ctx.lineTo(cx, headY - 30);
    ctx.lineTo(cx + 12, headY - 12);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'vexa') {
    ctx.fillRect(cx - 15, headY - 14, 30, 5);
    ctx.fillRect(cx + f * 8 - 3, headY - 26, 6, 14);
  } else if (def.id === 'mira') {
    ctx.beginPath();
    ctx.arc(cx - 14, headY - 8, 5, 0, Math.PI * 2);
    ctx.arc(cx + 14, headY - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(cx - 16, headY - 18, 32, 7);
  }
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(cx + f * 5 - 2, headY - 3, 4, 4);
  // Arms by state.
  const armColor = def.skin;
  const guardX = cx + f * 16;
  if (fighter.state === 'block') {
    limb(ctx, cx, shoulderY + 6, guardX - f * 4, shoulderY - 6, 9, armColor);
    limb(ctx, cx, shoulderY + 6, guardX, shoulderY + 12, 9, armColor);
    ctx.fillStyle = 'rgba(127,216,255,0.35)';
    ctx.beginPath();
    ctx.arc(guardX + f * 8, shoulderY + 2, 26, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighter.state === 'attack' && fighter.moveKey === 'jab') {
    const ext = fighter.moveFrame >= 5 ? 52 : 26;
    limb(ctx, cx, shoulderY + 6, cx + f * ext, shoulderY + 2, 10, armColor);
    limb(ctx, cx, shoulderY + 6, cx - f * 6, shoulderY + 18, 9, armColor);
  } else if (fighter.state === 'attack' && (fighter.moveKey === 'heavy' || fighter.moveKey === 'special')) {
    const up = fighter.moveKey === 'special';
    const ext = fighter.moveFrame >= MOVE_TABLE[fighter.moveKey].startup ? 48 : 22;
    limb(ctx, cx, shoulderY + 6, cx + f * ext, shoulderY - (up ? 34 : 4), 11, armColor);
    limb(ctx, cx, shoulderY + 6, cx - f * 8, shoulderY + 16, 9, armColor);
  } else if (fighter.state === 'attack' && fighter.moveKey === 'surge') {
    limb(ctx, cx, shoulderY + 6, cx + f * 34, shoulderY - 2, 10, armColor);
    limb(ctx, cx, shoulderY + 6, cx - f * 6, shoulderY + 18, 9, armColor);
  } else if (fighter.state === 'hurt') {
    limb(ctx, cx, shoulderY + 6, cx - f * 22, shoulderY - 8, 9, armColor);
    limb(ctx, cx, shoulderY + 6, cx - f * 10, shoulderY + 20, 9, armColor);
  } else if (fighter.state === 'win') {
    limb(ctx, cx, shoulderY + 6, cx - f * 6, shoulderY - 34, 9, armColor);
    limb(ctx, cx, shoulderY + 6, cx + f * 18, shoulderY - 30, 9, armColor);
  } else {
    const swing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 7 : Math.sin(time * 3) * 2;
    limb(ctx, cx, shoulderY + 6, cx + f * 14, shoulderY + 20 + swing, 9, armColor);
    limb(ctx, cx, shoulderY + 6, cx + f * 10, shoulderY + 22 - swing, 9, armColor);
  }
  ctx.restore();
}

export function drawFighter(ctx, fighter, time) {
  drawFighterFigure(ctx, fighter, time);
}

function healthBar(ctx, x, y, w, fighter, flip) {
  const ratio = Math.max(0, fighter.hp / fighter.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#ffd23c');
  grad.addColorStop(0.55, fighter.def.color);
  grad.addColorStop(1, '#ff2e2e');
  ctx.fillStyle = grad;
  const bw = w * ratio;
  ctx.fillRect(flip ? x + w - bw : x, y, bw, 20);
  // Damage ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 1; i < 10; i += 1) ctx.fillRect(x + (w / 10) * i, y, 1, 20);
}

function roundPips(ctx, x, y, wins, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? color : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function meterBar(ctx, x, y, w, fighter, flip) {
  const ratio = fighter.meter / 100;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#123';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = ratio >= 0.5 ? '#2ec8ff' : '#2e7dff';
  const bw = w * ratio;
  ctx.fillRect(flip ? x + w - bw : x, y, bw, 8);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(ratio >= 0.5 ? 'SPECIAL READY' : 'METER', flip ? x + w : x, y + 22);
}

export function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textBaseline = 'alphabetic';
  // Health bars.
  healthBar(ctx, 40, 26, 470, p1, false);
  healthBar(ctx, 770, 26, 470, p2, true);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} — ${p1.def.title}`, 40, 74);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} — ${p2.def.title}`, 1240, 74);
  // Round pips.
  roundPips(ctx, 52, 96, p1.wins, p1.def.color);
  roundPips(ctx, 1202, 96, p2.wins, p2.def.color);
  // Timer.
  ctx.fillStyle = '#111';
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(600, 18, 80, 58, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer)), 640, 60);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText(`ROUND ${match.round}`, 640, 92);
  // Meters.
  meterBar(ctx, 40, 108, 220, p1, false);
  meterBar(ctx, 1020, 108, 220, p2, true);
  // Controls reminder.
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'center';
  ctx.fillText(
    'P1: A/D move · W jump · S block · F jab · G kick · H heavy · R surge · T special      P2: ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; heavy · P surge · O special',
    640, 700,
  );
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || '#ffd23c';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

export function drawEffects(ctx, fx) {
  for (const d of fx.dust) {
    ctx.globalAlpha = (d.life / d.max) * 0.5;
    ctx.fillStyle = '#cbb59a';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of fx.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const n of fx.numbers) {
    ctx.globalAlpha = Math.max(0, n.life / n.max);
    ctx.fillStyle = n.color;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
  for (const t of fx.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.max);
    ctx.fillStyle = t.color;
    ctx.font = `900 ${t.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export { bodyBox };
