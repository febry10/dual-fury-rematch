// Dual Fury: Rematch — stage backdrops.
// Each stage is painted in code: a gradient sky, a big moon or sun, far
// silhouettes, and a floor with the stage's accent line. The palette is
// deliberately darker than the fighters so the sprites always read first.
import { ARENA } from './config.js';

function sky(ctx, stage, width, height) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, stage.skyTop);
  g.addColorStop(0.55, stage.skyMid);
  g.addColorStop(1, stage.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function moon(ctx, x, y, r, color, glow) {
  const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function floorBand(ctx, stage) {
  ctx.fillStyle = stage.floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = stage.floorLine;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < ARENA.width; x += 160) {
    ctx.fillRect(x, ARENA.floorY + 4, 2, ARENA.height - ARENA.floorY - 4);
  }
}

function farSilhouette(ctx, color, tops) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY);
  for (const [x, y] of tops) ctx.lineTo(x, y);
  ctx.lineTo(ARENA.width, ARENA.floorY);
  ctx.closePath();
  ctx.fill();
}

export function drawStage(ctx, stage, time) {
  sky(ctx, stage, ARENA.width, ARENA.height);
  if (stage.id === 'foundry') {
    moon(ctx, 640, 190, 92, '#ff8c2e', 'rgba(255,140,46,0.5)');
    farSilhouette(ctx, 'rgba(20,8,10,0.85)', [
      [0, 300], [90, 210], [180, 300], [320, 240], [430, 300],
      [560, 200], [700, 300], [860, 230], [990, 300], [1120, 220], [1280, 300],
    ]);
    // Furnace glow columns and drifting embers.
    for (let i = 0; i < 5; i += 1) {
      const x = 140 + i * 250;
      const g = ctx.createLinearGradient(x, ARENA.floorY, x, ARENA.floorY - 150);
      g.addColorStop(0, 'rgba(255,122,26,0.35)');
      g.addColorStop(1, 'rgba(255,122,26,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, ARENA.floorY - 150, 52, 150);
    }
    ctx.fillStyle = '#ffb347';
    for (let i = 0; i < 14; i += 1) {
      const x = (i * 173 + time * 30) % ARENA.width;
      const y = ARENA.floorY - ((i * 97 + time * 120) % 480);
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 3 + i);
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else if (stage.id === 'pier') {
    moon(ctx, 980, 150, 64, '#cfeeff', 'rgba(120,200,255,0.45)');
    farSilhouette(ctx, 'rgba(6,18,28,0.9)', [
      [0, 340], [140, 250], [260, 340], [420, 280], [560, 340],
      [720, 260], [880, 340], [1040, 290], [1180, 340], [1280, 300],
    ]);
    // Harbour water shimmer below the floor line.
    ctx.fillStyle = 'rgba(46,200,255,0.16)';
    for (let i = 0; i < 8; i += 1) {
      const y = ARENA.floorY + 22 + i * 12;
      const w = 200 + 120 * Math.sin(time * 1.4 + i * 1.7);
      ctx.fillRect(120 + i * 130, y, w, 2);
    }
    ctx.fillStyle = '#9be8ff';
    for (let i = 0; i < 10; i += 1) {
      const x = (i * 211 + time * 44) % ARENA.width;
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(time * 2 + i);
      ctx.fillRect(x, 90 + (i % 4) * 46, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    // Moonlit Dojo
    moon(ctx, 300, 160, 78, '#f4e8ff', 'rgba(182,120,255,0.5)');
    farSilhouette(ctx, 'rgba(12,7,26,0.9)', [
      [0, 320], [120, 230], [240, 320], [400, 260], [540, 320],
      [700, 220], [860, 320], [1020, 270], [1160, 320], [1280, 290],
    ]);
    // Paper lanterns swaying on strings.
    for (let i = 0; i < 6; i += 1) {
      const x = 120 + i * 210;
      const sway = Math.sin(time * 1.1 + i) * 8;
      ctx.strokeStyle = 'rgba(232,180,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x + sway, 150);
      ctx.stroke();
      const g = ctx.createRadialGradient(x + sway, 150, 4, x + sway, 150, 60);
      g.addColorStop(0, 'rgba(255,214,255,0.55)');
      g.addColorStop(1, 'rgba(255,214,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + sway - 60, 90, 120, 120);
      ctx.fillStyle = '#ffd6ff';
      ctx.beginPath();
      ctx.ellipse(x + sway, 150, 16, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b678ff';
      ctx.fillRect(x + sway - 16, 142, 32, 4);
      ctx.fillRect(x + sway - 16, 156, 32, 4);
    }
  }
  floorBand(ctx, stage);
}
