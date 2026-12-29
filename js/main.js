/**
 * main.js
 * Entry point and stable fixed-timestep game loop for Coral Metronome.
 */
import { AudioEngine } from "./audio.js";
import { createAmbientMote, createBubble, createParticle, createPlayer } from "./entities.js";
import { InputManager } from "./input.js";
import { loadLevel } from "./levels.js";
import { circleRectOverlap, stepPlayer, updatePendulum } from "./physics.js";
import { GAME_STATES, ProgressionManager } from "./progression.js";
import { Renderer } from "./rendering.js";

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.1;

class CoralMetronomeGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.world = { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT };

    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager();
    this.audio = new AudioEngine();
    this.progression = new ProgressionManager();

    this.level = loadLevel(0);
    this.player = createPlayer(this.level.spawn);
    this.bubbles = Array.from({ length: 34 }, () =>
      createBubble(LOGICAL_WIDTH, LOGICAL_HEIGHT)
    );
    this.motes = Array.from({ length: 48 }, () =>
      createAmbientMote(LOGICAL_WIDTH, LOGICAL_HEIGHT)
    );
    this.particles = [];

    this.totalTime = 0;
    this.beatTime = 0;
    this.lastBeatIndex = -1;
    this.beatPulse = 0;

    this.accumulator = 0;
    this.lastTimestamp = 0;
    this.rafId = null;

    this._loop = (timestamp) => this._frame(timestamp);
  }

  start() {
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _startLevel(index) {
    this.level = loadLevel(index);
    this.player = createPlayer(this.level.spawn);
    this.particles = [];
    this.beatTime = 0;
    this.lastBeatIndex = -1;
    this.beatPulse = 0;
    this.progression.beginLevel(this.level.pearls.length);
  }

  _spawnBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      this.particles.push(createParticle(x, y, color));
    }
  }

  _isOnBeat(beatPhase) {
    return beatPhase < 0.2 || beatPhase > 0.85;
  }

  _frame(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const frameDt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

    this.accumulator += frameDt;
    while (this.accumulator >= FIXED_DT) {
      this._update(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    const beatPhase = this.beatTime - Math.floor(this.beatTime);
    const beatIndex = Math.floor(this.beatTime);

    this.renderer.render({
      level: this.level,
      player: this.player,
      bubbles: this.bubbles,
      motes: this.motes,
      particles: this.particles,
      progression: this.progression,
      beatPhase,
      beatIndex,
      beatPulse: this.beatPulse,
      muted: this.audio.muted,
      onBeat: this._isOnBeat(beatPhase),
      time: this.totalTime,
    });

    this.rafId = requestAnimationFrame(this._loop);
  }

  _update(dt) {
    this.totalTime += dt;

    // Global mute toggle
    if (this.input.wasPressed("KeyM")) {
      this.audio.unlock();
      this.audio.toggleMute();
    }

    // State-specific input transitions
    const state = this.progression.state;

    if (state === GAME_STATES.MENU) {
      this._updateAtmosphere(dt);
      this._updateBeatClock(dt, false);
      if (this.input.getConfirmPressed()) {
        this.audio.unlock();
        this.progression.startNewGame();
        this._startLevel(0);
      }
      this.input.endFrame();
      return;
    }

    if (state === GAME_STATES.PLAYING || state === GAME_STATES.PAUSED) {
      if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
        this.progression.togglePause();
      }
      if (this.input.wasPressed("KeyR")) {
        this.audio.unlock();
        this._startLevel(this.level.index);
        this.input.endFrame();
        return;
      }
    }

    if (state === GAME_STATES.LEVEL_COMPLETE) {
      this._updateAtmosphere(dt);
      this._updateBeatClock(dt, false);
      if (this.input.getConfirmPressed()) {
        this.audio.unlock();
        this.progression.advanceLevel();
        this._startLevel(this.progression.levelIndex);
      }
      this.input.endFrame();
      return;
    }

    if (state === GAME_STATES.GAME_COMPLETE) {
      this._updateAtmosphere(dt);
      this._updateBeatClock(dt, false);
      if (this.input.getConfirmPressed()) {
        this.audio.unlock();
        this.progression.startNewGame();
        this._startLevel(0);
      }
      this.input.endFrame();
      return;
    }

    if (this.progression.state === GAME_STATES.PAUSED) {
      this.input.endFrame();
      return;
    }

    // Active gameplay step
    this.progression.tick(dt);
    this._updateBeatClock(dt, true);
    this._updateAtmosphere(dt);

    const beatPhase = this.beatTime - Math.floor(this.beatTime);
    const onBeat = this._isOnBeat(beatPhase);

    const moveX = this.input.getMoveX();
    const jumpPressed = this.input.getJumpPressed();
    if (jumpPressed || moveX !== 0) {
      this.audio.unlock();
    }

    const didJump = stepPlayer(
      this.player,
      moveX,
      jumpPressed,
      onBeat,
      dt,
      this.level.platforms,
      this.world
    );
    if (didJump) {
      this.audio.playJump(onBeat);
      this._spawnBurst(
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h,
        onBeat ? "#7cf6ff" : "#d8f6ff",
        onBeat ? 10 : 6
      );
    }

    // Fall out of reef bounds -> respawn at start of level
    if (this.player.y > this.world.height + 60) {
      this._respawnPlayer();
    }

    // Update pendulums & check hazard collisions
    for (const p of this.level.pendulums) {
      updatePendulum(p, this.beatTime);
      if (
        this.player.invulnTimer <= 0 &&
        circleRectOverlap(p.bobX, p.bobY, p.bobRadius - 3, this.player)
      ) {
        this._respawnPlayer();
        break;
      }
    }

    // Check pearl collection
    for (const pearl of this.level.pearls) {
      if (
        !pearl.collected &&
        circleRectOverlap(pearl.x, pearl.y, pearl.r + 4, this.player)
      ) {
        pearl.collected = true;
        this.progression.collectPearl(onBeat);
        this.audio.playPearl(this.progression.streak);
        this._spawnBurst(pearl.x, pearl.y, "#7cf6ff", 14);
      }
    }

    // Check portal completion
    const portal = this.level.portal;
    if (circleRectOverlap(portal.x, portal.y, portal.r - 4, this.player)) {
      this.audio.playPortal();
      this._spawnBurst(portal.x, portal.y, "#ff9b7a", 24);
      this.progression.completeLevel();
    }

    this.input.endFrame();
  }

  _respawnPlayer() {
    this.audio.playHit();
    this.progression.registerHit();
    this._spawnBurst(
      this.player.x + this.player.w / 2,
      this.player.y + this.player.h / 2,
      "#ff5f6d",
      16
    );
    this.player.x = this.level.spawn.x;
    this.player.y = this.level.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.invulnTimer = 1.25;
  }

  _updateBeatClock(dt, playSound) {
    const beatsPerSecond = this.level.bpm / 60;
    this.beatTime += dt * beatsPerSecond;
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);

    const currentBeatIndex = Math.floor(this.beatTime);
    if (currentBeatIndex !== this.lastBeatIndex) {
      this.lastBeatIndex = currentBeatIndex;
      this.beatPulse = 1;
      if (playSound) {
        this.audio.playBeat(currentBeatIndex % 4 === 0);
      }
    }
  }

  _updateAtmosphere(dt) {
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      b.x += (b.drift + Math.sin(this.totalTime * 1.4 + b.wobblePhase) * 10) * dt;
      if (b.y + b.r < 0) {
        b.y = this.world.height + b.r;
        b.x = Math.random() * this.world.width;
      }
      if (b.x < -10) b.x = this.world.width + 10;
      if (b.x > this.world.width + 10) b.x = -10;
    }

    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -10) m.x = this.world.width + 10;
      if (m.x > this.world.width + 10) m.x = -10;
      if (m.y < -10) m.y = this.world.height + 10;
      if (m.y > this.world.height + 10) m.y = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 120 * dt;
      }
    }
  }
}

const game = new CoralMetronomeGame();
game.start();
