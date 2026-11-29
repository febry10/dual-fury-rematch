// Dual Fury: Rematch — boot and game loop.
// One Game owns the canvas, the menu, the match, the CPU brain, the sound
// bank and the effects. It runs a fixed 60 Hz simulation under
// requestAnimationFrame, draws every frame, and turns match events into
// sound and particles. ?shot=select|fight|ko|win drives a scripted scene
// for screenshots; the game itself plays identically either way.
import { ARENA } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createFighter } from './fighters.js';
import { Match } from './combat.js';
import { CpuBrain } from './ai.js';
import { Effects } from './particles.js';
import { drawStage } from './stage.js';
import { drawFighter, drawHud, drawBanner, drawEffects, drawProjectiles } from './render.js';
import { Menu, drawTitle, drawSelect, drawMatchEnd, drawPause } from './ui.js';

const STEP = 1 / 60;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.input.attach(canvas);
    this.sounds = new SoundBank();
    this.fx = new Effects();
    this.menu = new Menu();
    this.match = null;
    this.cpu = null;
    this.cpuLevel = null;
    this.lastDefs = null;
    this.time = 0;
    this.frame = 0;
    this.accumulator = 0;
    this.lastStamp = 0;
    this.shotName = null;
    this.shot = null;
    this.paused = false;
    this.errors = [];
    window.addEventListener('error', (event) => {
      this.errors.push(String(event.message || event.error));
    });
    canvas.addEventListener('mousedown', () => this.sounds.unlock());
    window.addEventListener('keydown', () => this.sounds.unlock(), { once: true });
  }

  startMatch(p1Def, p2Def, stage, cpuLevel) {
    const p1 = createFighter(p1Def, 'p1', 430);
    const p2 = createFighter(p2Def, 'p2', 850);
    this.lastDefs = { p1Def, p2Def, stage, cpuLevel };
    this.cpuLevel = cpuLevel;
    this.cpu = cpuLevel ? new CpuBrain(cpuLevel) : null;
    this.match = new Match(p1, p2, stage, (event) => this.onMatchEvent(event));
    this.match.startRound();
    this.menu.screen = 'fight';
    this.paused = false;
    this.sounds.startMusic(true);
  }

  rematch() {
    const d = this.lastDefs;
    if (!d) return;
    this.startMatch(d.p1Def, d.p2Def, d.stage, d.cpuLevel);
  }

  quitToTitle() {
    this.match = null;
    this.cpu = null;
    this.menu.screen = 'title';
    this.paused = false;
    this.sounds.startMusic(false);
  }

  onMatchEvent(event) {
    const fx = this.fx;
    const s = this.sounds;
    if (event.type === 'round') {
      s.round();
      fx.floatText(640, 300, `ROUND ${event.round}`, '#ffd23c', 54);
    } else if (event.type === 'fight') {
      fx.floatText(640, 300, 'FIGHT!', '#ff3b30', 72);
      s.round();
    } else if (event.type === 'hit') {
      fx.hitSpark(event.point, event.move === 'heavy' || event.move === 'special');
      fx.damageNumber(event.point, event.damage, '#ffffff');
      if (event.move === 'jab') s.jab();
      else if (event.move === 'kick') s.kick();
      else if (event.move === 'heavy') s.heavy();
      else if (event.move === 'special') s.special();
      else s.surge();
    } else if (event.type === 'block') {
      fx.blockSpark(event.point);
      s.block();
    } else if (event.type === 'attack') {
      if (event.key === 'jab' || event.key === 'kick') s.whiff();
    } else if (event.type === 'jump') {
      s.jump();
      fx.dustPuff(event.fighter.x, event.fighter.y, 5);
    } else if (event.type === 'dash') {
      s.dash();
      fx.dustPuff(event.fighter.x, event.fighter.y, 6);
    } else if (event.type === 'surge') {
      s.surge();
    } else if (event.type === 'ko') {
      s.ko();
      fx.addShake(12);
      // The big K.O. banner is drawn by the renderer during round end;
      // the event only adds the burst and the shake here.
      const chest = { x: event.loser.x, y: event.loser.y - 90 };
      fx.burst(chest, '#ff5a2a', 26, 560);
      fx.burst(chest, '#ffd23c', 18, 420);
    } else if (event.type === 'timeoutDraw') {
      // The DRAW banner is drawn by the renderer during round end.
      s.round();
    } else if (event.type === 'matchEnd') {
      s.win();
      s.stopMusic();
      this.menu.winner = event.winner;
      this.menu.scores = { p1: this.match.p1.wins, p2: this.match.p2.wins };
      this.menu.screen = 'matchEnd';
    }
  }

  keyboardControls() {
    const input = this.input;
    const read = (who) => ({
      left: input.down(who, 'left'),
      right: input.down(who, 'right'),
      jump: input.hit(who, 'jump'),
      block: input.down(who, 'block'),
      jab: input.hit(who, 'jab'),
      kick: input.hit(who, 'kick'),
      heavy: input.hit(who, 'heavy'),
      surge: input.hit(who, 'surge'),
      special: input.hit(who, 'special'),
      dash: input.consumeDash(who),
    });
    const controls = { p1: read('p1'), p2: read('p2') };
    if (this.cpu && this.match) {
      controls.p2 = this.cpu.think(this.match.p2, this.match.p1, STEP);
    }
    return controls;
  }

  /** Frames since the current fight phase began (0 during the intro).
   *  Shot scripts count on this clock, so they line up whatever the
   *  display's frame rate is. */
  fightFrame() {
    if (!this.match) return 0;
    return Math.max(0, Math.floor(this.match.phaseTime * 60));
  }

  step() {
    this.frame += 1;
    const input = this.input;
    if (input.global('mute')) {
      this.menu.muted = this.sounds.toggleMute();
    }
    const screen = this.menu.screen;
    if (screen === 'fight') {
      if (input.global('pause')) {
        this.paused = !this.paused;
        this.sounds.select();
      }
      if (input.global('quit')) {
        this.quitToTitle();
        return;
      }
      if (!this.paused && this.match) {
        const controls = this.shotName
          ? this.shot.shotControls(this, this.shotName, this.fightFrame())
          : this.keyboardControls();
        this.match.step(STEP, controls);
      }
    } else {
      const action = this.menu.update(input, this.sounds);
      if (action) {
        if (action.type === 'startMatch') {
          this.startMatch(action.p1Def, action.p2Def, action.stage, action.cpuLevel);
        } else if (action.type === 'rematch') {
          this.rematch();
        }
      }
    }
    this.fx.update(STEP);
    this.time += STEP;
  }

  draw() {
    const ctx = this.ctx;
    const screen = this.menu.screen;
    ctx.save();
    const off = this.fx.offset();
    ctx.translate(off.x, off.y);
    if (screen === 'title') {
      drawTitle(ctx, this.time, this.menu.muted);
    } else if (screen === 'select') {
      drawSelect(ctx, this.menu);
    } else if (screen === 'matchEnd') {
      if (this.match) this.drawFightFrame(ctx, true);
      drawMatchEnd(ctx, this.menu);
    } else {
      this.drawFightFrame(ctx, false);
      if (this.paused) drawPause(ctx);
    }
    ctx.restore();
  }

  drawFightFrame(ctx, frozen) {
    const match = this.match;
    if (!match) return;
    drawStage(ctx, match.stage, this.time);
    drawProjectiles(ctx, match.projectiles);
    drawFighter(ctx, match.p1, this.time);
    drawFighter(ctx, match.p2, this.time);
    drawEffects(ctx, this.fx);
    drawHud(ctx, match);
    if (match.phase === 'intro') {
      drawBanner(ctx, `ROUND ${match.round}`, 'Get ready…', '#ffffff');
    } else if (match.phase === 'roundEnd') {
      if (match.draw) drawBanner(ctx, 'DRAW', 'Same health — round again!', '#ffffff');
      else if (match.winner) drawBanner(ctx, 'K.O.!', `${match.winner.def.name} takes round ${match.round}`, '#ff3b30');
    }
  }

  loop(stamp) {
    if (!this.lastStamp) this.lastStamp = stamp;
    let dt = (stamp - this.lastStamp) / 1000;
    this.lastStamp = stamp;
    if (dt > 0.25) dt = 0.25;
    this.accumulator += dt;
    let guard = 0;
    while (this.accumulator >= STEP && guard < 5) {
      this.input.tick(STEP);
      this.step();
      this.accumulator -= STEP;
      guard += 1;
    }
    if (guard === 5) this.accumulator = 0;
    // Only drop unread edges once a step has actually run: a frame with
    // no simulation step must not eat a press that arrived in between.
    if (guard > 0) this.input.endFrame();
    this.draw();
    window.requestAnimationFrame((t) => this.loop(t));
  }

  async boot() {
    const params = new URLSearchParams(window.location.search);
    this.shotName = params.get('shot');
    if (this.shotName) {
      this.shot = await import('./shots.js');
      this.shot.setupShot(this, this.shotName);
    }
    this.sounds.startMusic(false);
    window.requestAnimationFrame((t) => this.loop(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;
game.boot();
