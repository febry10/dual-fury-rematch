// Dual Fury: Rematch — menu screens.
// Title, fighter select, stage select, pause and match end are all drawn on
// the same canvas as the fight, and every button is clickable with the
// mouse as well as drivable from the keyboard. The menu keeps its own
// selection state and hands main.js a plain action object.
import { FIGHTERS, STAGES, CPU_LEVELS, CONTROLS } from './config.js';

function button(ctx, x, y, w, h, label, active, color, sub) {
  ctx.fillStyle = active ? color : 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = active ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = active ? '#14101c' : '#ffffff';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  if (sub) {
    ctx.fillStyle = active ? '#14101c' : 'rgba(255,255,255,0.65)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 26);
  }
  return { x, y, w, h };
}

function hitTest(hotspot, mouse) {
  return mouse.x >= hotspot.x && mouse.x <= hotspot.x + hotspot.w
    && mouse.y >= hotspot.y && mouse.y <= hotspot.y + hotspot.h;
}

export class Menu {
  constructor() {
    this.screen = 'title';
    this.p1Index = 0;
    this.p2Index = 1;
    this.p1Locked = false;
    this.p2Locked = false;
    this.stageIndex = 0;
    this.mode = '2p'; // '2p' | cpu level id
    this.hotspots = {};
    this.winner = null;
    this.muted = false;
  }

  resetSelect() {
    this.p1Index = 0;
    this.p2Index = 1;
    this.p1Locked = false;
    this.p2Locked = false;
    this.stageIndex = 0;
    this.screen = 'select';
    this.hotspots = {};
  }

  /** Handle one frame of menu input; returns an action or null. */
  update(input, sounds) {
    const mouse = input.mouse;
    if (this.screen === 'title') {
      if (input.global('confirm') || mouse.clicked) {
        sounds.unlock();
        sounds.confirm();
        this.resetSelect();
        return { type: 'toSelect' };
      }
      if (input.global('mute')) {
        this.muted = sounds.toggleMute();
      }
      return null;
    }
    if (this.screen === 'select') {
      if (input.hit('p1', 'left') && !this.p1Locked) {
        this.p1Index = (this.p1Index + FIGHTERS.length - 1) % FIGHTERS.length;
        sounds.select();
      }
      if (input.hit('p1', 'right') && !this.p1Locked) {
        this.p1Index = (this.p1Index + 1) % FIGHTERS.length;
        sounds.select();
      }
      if (input.hit('p1', 'jab') && !this.p1Locked) { this.p1Locked = true; sounds.confirm(); }
      if (input.hit('p2', 'left') && !this.p2Locked) {
        this.p2Index = (this.p2Index + FIGHTERS.length - 1) % FIGHTERS.length;
        sounds.select();
      }
      if (input.hit('p2', 'right') && !this.p2Locked) {
        this.p2Index = (this.p2Index + 1) % FIGHTERS.length;
        sounds.select();
      }
      if (input.hit('p2', 'jab') && !this.p2Locked) { this.p2Locked = true; sounds.confirm(); }
      if (input.global('stage1')) this.stageIndex = 0;
      if (input.global('stage2')) this.stageIndex = 1;
      if (input.global('stage3')) this.stageIndex = 2;
      if (input.global('mode')) {
        const order = ['2p', ...CPU_LEVELS.map((l) => l.id)];
        this.mode = order[(order.indexOf(this.mode) + 1) % order.length];
        sounds.select();
      }
      if (mouse.clicked) {
        for (let i = 0; i < FIGHTERS.length; i += 1) {
          if (hitTest(this.hotspots[`p1card${i}`], mouse)) { this.p1Index = i; this.p1Locked = true; sounds.confirm(); }
          if (hitTest(this.hotspots[`p2card${i}`], mouse)) { this.p2Index = i; this.p2Locked = true; sounds.confirm(); }
          if (hitTest(this.hotspots[`stage${i}`], mouse)) { this.stageIndex = i; sounds.select(); }
        }
        if (hitTest(this.hotspots.mode || { x: -1, y: -1, w: 0, h: 0 }, mouse)) {
          const order = ['2p', ...CPU_LEVELS.map((l) => l.id)];
          this.mode = order[(order.indexOf(this.mode) + 1) % order.length];
          sounds.select();
        }
        if (hitTest(this.hotspots.fight || { x: -1, y: -1, w: 0, h: 0 }, mouse)) {
          return this.startMatch(sounds);
        }
      }
      if (input.global('confirm')) return this.startMatch(sounds);
      return null;
    }
    if (this.screen === 'matchEnd') {
      if (input.global('confirm') || (mouse.clicked && hitTest(this.hotspots.rematch || { x: -1, y: -1, w: 0, h: 0 }, mouse))) {
        sounds.confirm();
        return { type: 'rematch' };
      }
      if (mouse.clicked && hitTest(this.hotspots.change || { x: -1, y: -1, w: 0, h: 0 }, mouse)) {
        this.resetSelect();
        return { type: 'toSelect' };
      }
      return null;
    }
    return null;
  }

  startMatch(sounds) {
    if (this.p1Index === this.p2Index) {
      // Same fighter is allowed — a mirror match — but only when both locked.
      if (!this.p1Locked || !this.p2Locked) return null;
    }
    sounds.confirm();
    return {
      type: 'startMatch',
      p1Def: FIGHTERS[this.p1Index],
      p2Def: FIGHTERS[this.p2Index],
      stage: STAGES[this.stageIndex],
      cpuLevel: this.mode === '2p' ? null : CPU_LEVELS.find((l) => l.id === this.mode),
    };
  }
}

function drawFighterCard(ctx, def, x, y, w, h, selected, locked, tag, tagColor) {
  ctx.fillStyle = selected ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = selected ? def.color : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  // Mini figure: head, torso, legs in the fighter's palette.
  const cx = x + w / 2;
  const gy = y + h - 26;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, gy + 4, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, gy - 58); ctx.lineTo(cx - 8, gy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, gy - 58); ctx.lineTo(cx + 9, gy); ctx.stroke();
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.roundRect(cx - 15, gy - 108, 30, 54, 8); ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(cx, gy - 122, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.accent;
  if (def.id === 'rook') {
    ctx.beginPath(); ctx.moveTo(cx - 10, gy - 132); ctx.lineTo(cx, gy - 146); ctx.lineTo(cx + 10, gy - 132); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillRect(cx - 13, gy - 136, 26, 5);
  }
  ctx.strokeStyle = def.skin;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(cx, gy - 100); ctx.lineTo(cx + 16, gy - 84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, gy - 100); ctx.lineTo(cx - 14, gy - 86); ctx.stroke();
  // Name and title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText(def.name, cx, y + h - 52);
  ctx.fillStyle = def.accent;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(def.title, cx, y + h - 32);
  // Tag and lock state.
  ctx.fillStyle = tagColor;
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(tag, cx, y + 24);
  if (locked) {
    ctx.fillStyle = '#2ec8ff';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText('LOCKED ✓', cx, y + 44);
  }
  return { x, y, w, h };
}

export function drawTitle(ctx, time, muted) {
  ctx.fillStyle = '#120d24';
  ctx.fillRect(0, 0, 1280, 720);
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#2b0f2e');
  g.addColorStop(0.6, '#3d1a2e');
  g.addColorStop(1, '#120d24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  // Two clashing sparks.
  const pulse = 0.7 + 0.3 * Math.sin(time * 2.4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath(); ctx.arc(520, 300, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2ec8ff';
  ctx.beginPath(); ctx.arc(760, 300, 26, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(520, 300); ctx.lineTo(760, 300); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('DUAL FURY', 640, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('— REMATCH —', 640, 280);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Two fighters. One keyboard. Best of three rounds.', 640, 340);
  ctx.fillText('Jabs, kicks, heavies, surges and a meter-burning special.', 640, 372);
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 470);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('2 PLAYERS on one keyboard  ·  or press C on the select screen for VS CPU', 640, 530);
  ctx.fillText(`Sound: ${muted ? 'OFF (M to turn on)' : 'ON (M to mute)'}`, 640, 560);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('An original game — no borrowed characters, art or music.', 640, 660);
}

export function drawSelect(ctx, menu) {
  ctx.fillStyle = '#14101f';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('P1: A / D to pick, F to lock in      P2: ← / → to pick, K to lock in      Click a card to pick it', 640, 94);
  const cardW = 200;
  const cardH = 240;
  const gap = 24;
  const totalW = FIGHTERS.length * cardW + (FIGHTERS.length - 1) * gap;
  const x0 = (1280 - totalW) / 2;
  for (let i = 0; i < FIGHTERS.length; i += 1) {
    const def = FIGHTERS[i];
    const x = x0 + i * (cardW + gap);
    const p1Here = menu.p1Index === i;
    const p2Here = menu.p2Index === i;
    const tag = [p1Here ? '◀ P1 ▶' : '', p2Here ? '◀ P2 ▶' : ''].filter(Boolean).join('  ');
    const hot = drawFighterCard(ctx, def, x, 118, cardW, cardH, p1Here || p2Here, (p1Here && menu.p1Locked) || (p2Here && menu.p2Locked), tag, p1Here ? '#ff8a5a' : '#7fd8ff');
    menu.hotspots[`p1card${i}`] = hot;
    menu.hotspots[`p2card${i}`] = hot;
  }
  // Picked fighters' blurbs.
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`P1 ${FIGHTERS[menu.p1Index].name}: ${FIGHTERS[menu.p1Index].blurb}`, 640, 384);
  ctx.fillText(`P2 ${FIGHTERS[menu.p2Index].name}: ${FIGHTERS[menu.p2Index].blurb}`, 640, 406);
  // Stage select.
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('CHOOSE YOUR STAGE', 640, 452);
  const stageW = 300;
  const stageGap = 20;
  const sx0 = (1280 - (STAGES.length * stageW + (STAGES.length - 1) * stageGap)) / 2;
  for (let i = 0; i < STAGES.length; i += 1) {
    const st = STAGES[i];
    const x = sx0 + i * (stageW + stageGap);
    menu.hotspots[`stage${i}`] = button(ctx, x, 470, stageW, 64, st.name, menu.stageIndex === i, st.accent, st.tagline);
  }
  // Mode + fight.
  const modeLabel = menu.mode === '2p' ? 'MODE: 2 PLAYERS' : `MODE: VS CPU — ${CPU_LEVELS.find((l) => l.id === menu.mode).name}`;
  menu.hotspots.mode = button(ctx, 340, 556, 300, 56, modeLabel, false, '#ffd23c', 'Press C to change');
  menu.hotspots.fight = button(ctx, 660, 556, 280, 56, 'FIGHT!', true, '#ff3b30', 'Enter to start');
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H heavy · R surge · T special', 640, 646);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; heavy · P surge · O special', 640, 670);
}

export function drawMatchEnd(ctx, menu) {
  ctx.fillStyle = 'rgba(10,6,20,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner = menu.winner;
  ctx.textAlign = 'center';
  ctx.fillStyle = winner ? winner.def.color : '#ffffff';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText(winner ? `${winner.def.name} WINS!` : 'DRAW', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px system-ui, sans-serif';
  const s = menu.scores || { p1: 2, p2: 0 };
  ctx.fillText(winner ? `${winner.def.name} — ${winner.def.title} takes the match ${s.p1}–${s.p2}.` : 'Nobody takes the match.', 640, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press ENTER for a rematch, or pick new fighters below.', 640, 340);
  menu.hotspots.rematch = button(ctx, 440, 400, 400, 64, 'REMATCH', true, '#ff3b30', 'Enter');
  menu.hotspots.change = button(ctx, 440, 486, 400, 56, 'CHANGE FIGHTERS', false, '#ffd23c', 'Back to select');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,4,18,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Esc to resume      M to mute      Q to quit to title', 640, 360);
}
