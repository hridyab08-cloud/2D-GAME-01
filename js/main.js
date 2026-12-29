/**
 * main.js
 * Entry point and stable fixed-timestep game loop for Coral Metronome.
 * Strictly gates gameplay simulation updates to GAME_STATES.PLAYING.
 */
import { AudioEngine } from "./audio.js";
import { createAmbientMote, createBubble, createParticle, createPlayer } from "./entities.js";
import { InputManager } from "./input.js";
import { getLevelCount, loadLevel } from "./levels.js";
import {
  aabbOverlap,
  circleRectOverlap,
  isWithinInteractionDistance,
  stepPlayer,
  updatePendulum,
  updateTideBarrier,
} from "./physics.js";
import { GAME_STATES, MENU_ITEMS, ProgressionManager } from "./progression.js";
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
    this.input = new InputManager(this.canvas);
    this.audio = new AudioEngine();
    this.progression = new ProgressionManager();
    this.audio.muted = this.progression.settings.muted;

    this.levelSummaries = Array.from({ length: getLevelCount() }, (_, i) => {
      const l = loadLevel(i);
      return { name: l.name, bpm: l.bpm };
    });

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

  _activateTitleMenu(index) {
    this.audio.unlock();
    const choice = MENU_ITEMS.TITLE[index];
    if (choice === "Play") this.progression.startNewGame(0);
    else if (choice === "Level Select") this.progression.setState(GAME_STATES.LEVEL_SELECT);
    else if (choice === "How to Play") this.progression.setState(GAME_STATES.INSTRUCTIONS);
    else if (choice === "Settings") this.progression.setState(GAME_STATES.SETTINGS);
  }

  _activatePauseMenu(index) {
    const choice = MENU_ITEMS.PAUSED[index];
    if (choice === "Resume") this.progression.setState(GAME_STATES.PLAYING);
    else if (choice === "Restart Level") this.progression.restartLevel();
    else if (choice === "Settings") this.progression.setState(GAME_STATES.SETTINGS);
    else if (choice === "Title") this.progression.setState(GAME_STATES.TITLE);
  }

  _hitTestMenuCard(itemCount) {
    const h = 190 + itemCount * 48;
    const y = (LOGICAL_HEIGHT - h) / 2;
    const px = this.input.pointerX;
    const py = this.input.pointerY;
    for (let i = 0; i < itemCount; i++) {
      const iy = y + 132 + i * 48;
      if (Math.abs(px - LOGICAL_WIDTH / 2) <= 170 && Math.abs(py - iy) <= 19) {
        return i;
      }
    }
    return -1;
  }

  _menuNav(maxCount) {
    if (this.input.wasPressed("ArrowUp") || this.input.wasPressed("KeyW")) {
      this.progression.menuIndex = (this.progression.menuIndex - 1 + maxCount) % maxCount;
    } else if (this.input.wasPressed("ArrowDown") || this.input.wasPressed("KeyS")) {
      this.progression.menuIndex = (this.progression.menuIndex + 1) % maxCount;
    }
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
    const visualPulse = this.progression.settings.visualPulse ? this.beatPulse : 0;

    this.renderer.render({
      level: this.level,
      levels: this.levelSummaries,
      player: this.player,
      bubbles: this.bubbles,
      motes: this.motes,
      particles: this.particles,
      progression: this.progression,
      beatPhase,
      beatIndex,
      beatPulse: visualPulse,
      muted: this.audio.muted,
      onBeat: this._isOnBeat(beatPhase),
      time: this.totalTime,
    });

    this.rafId = requestAnimationFrame(this._loop);
  }

  _update(dt) {
    this.totalTime += dt;
    this.progression.tickStateTimer(dt);

    // Global mute hotkey
    if (this.input.wasPressed("KeyM")) {
      this.audio.unlock();
      this.progression.settings.muted = this.audio.toggleMute();
      this.progression.saveSettings();
    }

    const state = this.progression.state;

    // Non-gameplay states: never step physics, player, pendulums, or gameplay timers.
    if (state !== GAME_STATES.PLAYING) {
      // Keep ambient deep-sea visuals drifting softly behind menus (freeze during pause).
      if (state !== GAME_STATES.PAUSED) {
        this._updateAtmosphere(dt);
        this._updateBeatPulseOnly(dt);
      }

      switch (state) {
        case GAME_STATES.BOOT:
          if (this.progression.stateTimer >= 1.15 || this.input.getConfirmPressed()) {
            this.progression.setState(GAME_STATES.TITLE);
          }
          break;

        case GAME_STATES.TITLE:
          this._menuNav(MENU_ITEMS.TITLE.length);
          if (this.input.pointerJustPressed) {
            const cx = LOGICAL_WIDTH / 2;
            const px = this.input.pointerX;
            const py = this.input.pointerY;
            MENU_ITEMS.TITLE.forEach((_, idx) => {
              const y = 330 + idx * 58;
              if (Math.abs(px - cx) <= 135 && Math.abs(py - y) <= 22) {
                this.progression.menuIndex = idx;
                this._activateTitleMenu(idx);
              }
            });
          } else if (this.input.getConfirmPressed()) {
            this._activateTitleMenu(this.progression.menuIndex);
          }
          break;

        case GAME_STATES.LEVEL_SELECT:
          if (this.input.wasPressed("ArrowLeft") || this.input.wasPressed("KeyA")) {
            this.progression.selectedLevel =
              (this.progression.selectedLevel - 1 + this.levelSummaries.length) %
              this.levelSummaries.length;
          } else if (this.input.wasPressed("ArrowRight") || this.input.wasPressed("KeyD")) {
            this.progression.selectedLevel =
              (this.progression.selectedLevel + 1) % this.levelSummaries.length;
          } else if (this.input.getConfirmPressed()) {
            if (this.progression.isLevelUnlocked(this.progression.selectedLevel)) {
              this.audio.unlock();
              this.progression.startNewGame(this.progression.selectedLevel);
            } else {
              this.audio.playHit();
            }
          } else if (this.input.wasPressed("Escape")) {
            this.progression.setState(GAME_STATES.TITLE);
          }
          break;

        case GAME_STATES.SETTINGS:
          this._menuNav(4);
          if (this.input.wasPressed("Escape")) {
            this.progression.setState(this.progression.previousState);
          } else if (
            this.input.getConfirmPressed() ||
            this.input.wasPressed("ArrowLeft") ||
            this.input.wasPressed("ArrowRight")
          ) {
            this.audio.unlock();
            if (this.progression.menuIndex === 0) {
              this.progression.settings.muted = this.audio.toggleMute();
            } else if (this.progression.menuIndex === 1) {
              this.progression.settings.metronomeClick = !this.progression.settings.metronomeClick;
            } else if (this.progression.menuIndex === 2) {
              this.progression.settings.visualPulse = !this.progression.settings.visualPulse;
            } else if (this.progression.menuIndex === 3) {
              this.progression.setState(this.progression.previousState);
            }
            this.progression.saveSettings();
          }
          break;

        case GAME_STATES.INSTRUCTIONS:
          if (this.input.getConfirmPressed() || this.input.wasPressed("Escape")) {
            this.progression.setState(GAME_STATES.TITLE);
          }
          break;

        case GAME_STATES.PAUSED:
          this._menuNav(MENU_ITEMS.PAUSED.length);
          if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
            this.progression.setState(GAME_STATES.PLAYING);
          } else if (this.input.pointerJustPressed) {
            const idx = this._hitTestMenuCard(MENU_ITEMS.PAUSED.length);
            if (idx >= 0) {
              this.progression.menuIndex = idx;
              this._activatePauseMenu(idx);
            }
          } else if (this.input.getConfirmPressed()) {
            this._activatePauseMenu(this.progression.menuIndex);
          }
          break;

        case GAME_STATES.LEVEL_TRANSITION:
          if (
            this.progression.stateTimer >= this.progression.transitionDuration ||
            this.input.getConfirmPressed()
          ) {
            this._startLevel(this.progression.transitionTargetLevel);
          }
          break;

        case GAME_STATES.WINNING:
          this._menuNav(MENU_ITEMS.WINNING.length);
          if (this.input.getConfirmPressed()) {
            this.audio.unlock();
            const choice = MENU_ITEMS.WINNING[this.progression.menuIndex];
            if (choice === "Play Again") this.progression.startNewGame(0);
            else if (choice === "Level Select") this.progression.setState(GAME_STATES.LEVEL_SELECT);
            else if (choice === "Title") this.progression.setState(GAME_STATES.TITLE);
          }
          break;

        case GAME_STATES.LOSING:
          this._menuNav(MENU_ITEMS.LOSING.length);
          if (this.input.getConfirmPressed()) {
            this.audio.unlock();
            const choice = MENU_ITEMS.LOSING[this.progression.menuIndex];
            if (choice === "Retry Level") this.progression.restartLevel();
            else if (choice === "Level Select") this.progression.setState(GAME_STATES.LEVEL_SELECT);
            else if (choice === "Title") this.progression.setState(GAME_STATES.TITLE);
          }
          break;

        default:
          break;
      }

      this.input.endFrame();
      return;
    }

    // === PLAYING STATE ONLY ===
    if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
      this.progression.togglePause();
      this.input.endFrame();
      return;
    }

    if (this.input.wasPressed("KeyR")) {
      this.audio.unlock();
      this.progression.restartLevel();
      this.input.endFrame();
      return;
    }

    // Switch / slide pendulum weight on the central metronome rail
    this._updateRailWeight(dt);

    // Synchronise special reef platforms and decay tempo-shift flash
    for (const plat of this.level.platforms) {
      if (plat.shiftFlash > 0) {
        plat.shiftFlash = Math.max(0, plat.shiftFlash - dt * 2.2);
      }
      if (plat.targetBpm == null) {
        plat.synced = true;
      } else {
        const wasSynced = plat.synced;
        plat.synced = Math.abs(this.level.bpm - plat.targetBpm) <= plat.tolerance;
        if (!wasSynced && plat.synced) {
          this.audio.playSync();
        }
      }
    }

    this.progression.tickRunTime(dt);
    this._updateBeatClock(dt, this.progression.settings.metronomeClick);
    this._updateAtmosphere(dt);

    const beatPhase = this.beatTime - Math.floor(this.beatTime);
    const onBeat = this._isOnBeat(beatPhase);

    const moveX = this.input.getMoveX();
    const jumpPressed = this.input.getJumpPressed();
    const jumpHeld =
      this.input.isDown("Space") ||
      this.input.isDown("ArrowUp") ||
      this.input.isDown("KeyW");
    if (jumpPressed || moveX !== 0) {
      this.audio.unlock();
    }

    const solidPlatforms = [
      ...this.level.platforms.filter(
        (plat) => plat.synced !== false && plat.collapseState !== "collapsed"
      ),
      ...(this.level.boulders || []),
    ];
    const didJump = stepPlayer(
      this.player,
      moveX,
      jumpPressed,
      jumpHeld,
      onBeat,
      dt,
      solidPlatforms,
      this.world
    );

    // Update unstable collapsing tiles (2.0s after stepped on)
    for (const plat of this.level.platforms) {
      if (!plat.unstable || plat.collapseState === "collapsed") continue;

      if (plat.collapseState === "solid" && this.player.grounded && plat.synced !== false) {
        const feetY = this.player.y + this.player.h;
        const overlapX =
          this.player.x + this.player.w > plat.x + 2 &&
          this.player.x < plat.x + plat.w - 2;
        if (overlapX && Math.abs(feetY - plat.y) <= 2.5) {
          plat.collapseState = "cracking";
          plat.collapseTimer = 0;
          this.audio.playCollapseStart();
        }
      } else if (plat.collapseState === "cracking") {
        plat.collapseTimer += dt;
        if (plat.collapseTimer >= plat.collapseDuration) {
          plat.collapseState = "collapsed";
          this._spawnBurst(plat.x + plat.w / 2, plat.y + plat.h / 2, "#ff5ca8", 18);
          this.audio.playCollapseDrop();
        }
      }
    }

    // Update subtle trailing bioluminescent wake
    if (Math.hypot(this.player.vx, this.player.vy) > 40) {
      this.player.trail.push({
        x: this.player.x + this.player.w / 2,
        y: this.player.y + this.player.h / 2,
        life: 0.24,
      });
      if (this.player.trail.length > 10) {
        this.player.trail.shift();
      }
    }
    for (let i = this.player.trail.length - 1; i >= 0; i--) {
      this.player.trail[i].life -= dt;
      if (this.player.trail[i].life <= 0) {
        this.player.trail.splice(i, 1);
      }
    }
    if (didJump) {
      this.audio.playJump(onBeat);
      this._spawnBurst(
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h,
        onBeat ? "#2de2e6" : "#d8f6ff",
        onBeat ? 10 : 6
      );
    }

    // Fall out of reef bounds -> lose a life (or transition to LOSING)
    if (this.player.y > this.world.height + 60) {
      this._handlePlayerHit();
    }

    // Update pendulums & check hazard collisions
    for (const p of this.level.pendulums) {
      updatePendulum(p, this.beatTime);
      if (
        this.player.invulnTimer <= 0 &&
        circleRectOverlap(p.bobX, p.bobY, p.bobRadius - 3, this.player)
      ) {
        this._handlePlayerHit();
        break;
      }
    }

    // Update calcifying tide barriers & check contact
    for (const barrier of this.level.barriers || []) {
      updateTideBarrier(barrier, this.progression.runTime);
      if (this.player.invulnTimer <= 0 && aabbOverlap(this.player, barrier)) {
        this.audio.playBarrierHit();
        this._handlePlayerHit();
        break;
      }
    }

    // Check pearl collection using interaction distance check
    for (const pearl of this.level.pearls) {
      if (
        !pearl.collected &&
        isWithinInteractionDistance(
          this.player,
          pearl.x,
          pearl.y,
          pearl.r + this.player.w * 0.55
        )
      ) {
        pearl.collected = true;
        this.progression.collectPearl(onBeat);
        this.audio.playPearl(this.progression.streak);
        this._spawnBurst(pearl.x, pearl.y, "#2de2e6", 14);
      }
    }

    // Ordered puzzle sequence progression (single sequence or dual A & B sequences)
    const feetY = this.player.y + this.player.h;
    const tryAdvance = (seq, stepKey) => {
      if (!seq || this.level[stepKey] >= seq.length || !this.player.grounded) return;
      const expectedLabel = seq[this.level[stepKey]];
      const expectedPlat = this.level.platforms.find(
        (p) => p.label === expectedLabel && p.synced !== false && p.collapseState !== "collapsed"
      );
      if (expectedPlat) {
        const overlapX =
          this.player.x + this.player.w > expectedPlat.x + 2 &&
          this.player.x < expectedPlat.x + expectedPlat.w - 2;
        if (overlapX && Math.abs(feetY - expectedPlat.y) <= 2.5) {
          this.level[stepKey] += 1;
          this.audio.playPearl(this.level[stepKey] + 2);
          this._spawnBurst(
            expectedPlat.x + expectedPlat.w / 2,
            expectedPlat.y,
            "#2de2e6",
            16
          );
        }
      }
    };

    if (this.level.sequences) {
      for (const s of this.level.sequences) {
        if (s.progress >= s.steps.length || !this.player.grounded) continue;
        const expectedLabel = s.steps[s.progress];
        const expectedPlat = this.level.platforms.find(
          (p) => p.label === expectedLabel && p.synced !== false && p.collapseState !== "collapsed"
        );
        if (expectedPlat) {
          const overlapX =
            this.player.x + this.player.w > expectedPlat.x + 2 &&
            this.player.x < expectedPlat.x + expectedPlat.w - 2;
          if (overlapX && Math.abs(feetY - expectedPlat.y) <= 2.5) {
            s.progress += 1;
            this.audio.playPearl(s.progress + 2);
            this._spawnBurst(
              expectedPlat.x + expectedPlat.w / 2,
              expectedPlat.y,
              "#2de2e6",
              16
            );
          }
        }
      }
    } else if (this.level.sequenceA && this.level.sequenceB) {
      tryAdvance(this.level.sequenceA, "sequenceAStep");
      tryAdvance(this.level.sequenceB, "sequenceBStep");
    } else {
      tryAdvance(this.level.puzzleSequence, "sequenceStep");
    }

    // Check portal completion (requires ordered sequence(s) to be complete)
    const portal = this.level.portal;
    const sequenceComplete = this.level.sequences
      ? this.level.sequences.every((s) => s.progress >= s.steps.length)
      : this.level.sequenceA && this.level.sequenceB
        ? this.level.sequenceAStep >= this.level.sequenceA.length &&
          this.level.sequenceBStep >= this.level.sequenceB.length
        : this.level.sequenceStep >= (this.level.puzzleSequence || []).length;
    if (
      sequenceComplete &&
      isWithinInteractionDistance(
        this.player,
        portal.x,
        portal.y,
        portal.r + this.player.w * 0.35
      )
    ) {
      this.audio.playPortal();
      this._spawnBurst(portal.x, portal.y, "#ff7f6b", 24);
      this.progression.completeLevel();
    }

    this.input.endFrame();
  }

  _updateRailWeight(dt) {
    const weights = this.level.railWeights || [this.level.railWeight];
    const primary = weights[0];
    const secondary = weights[1] || null;
    const nodes = this.level.bpmNodes;
    const nodeCount = nodes.length;
    const railX = 415;
    const railW = 450;

    // Number keys 1-5 snap primary weight to node
    for (let i = 0; i < nodeCount && i < 5; i++) {
      if (this.input.wasPressed(`Digit${i + 1}`)) {
        primary.targetPosition = nodeCount > 1 ? i / (nodeCount - 1) : 0.5;
      }
    }

    // [ / ] step primary weight to previous / next node
    if (this.input.wasPressed("BracketLeft")) {
      const next = (this.level.activeNodeIndex - 1 + nodeCount) % nodeCount;
      primary.targetPosition = nodeCount > 1 ? next / (nodeCount - 1) : 0.5;
    } else if (this.input.wasPressed("BracketRight")) {
      const next = (this.level.activeNodeIndex + 1) % nodeCount;
      primary.targetPosition = nodeCount > 1 ? next / (nodeCount - 1) : 0.5;
    }

    // Q / E smoothly slide primary weight left/right
    const slideSpeed = 0.72;
    if (this.input.isDown("KeyQ")) {
      primary.targetPosition = Math.max(0, primary.targetPosition - slideSpeed * dt);
    }
    if (this.input.isDown("KeyE")) {
      primary.targetPosition = Math.min(1, primary.targetPosition + slideSpeed * dt);
    }

    // Z / C smoothly slide secondary weight (Level 3 dual-weight rail)
    if (secondary) {
      if (this.input.isDown("KeyZ")) {
        secondary.targetPosition = Math.max(0, secondary.targetPosition - slideSpeed * dt);
      }
      if (this.input.isDown("KeyC")) {
        secondary.targetPosition = Math.min(1, secondary.targetPosition + slideSpeed * dt);
      }
    }

    // Pointer click & drag nearest weight on the rail
    if (
      this.input.pointerJustPressed &&
      this.input.pointerX >= railX - 24 &&
      this.input.pointerX <= railX + railW + 24 &&
      this.input.pointerY >= 14 &&
      this.input.pointerY <= 92
    ) {
      let closest = weights[0];
      let bestDist = Infinity;
      for (const w of weights) {
        const wx = railX + w.position * railW;
        const d = Math.abs(this.input.pointerX - wx);
        if (d < bestDist) {
          bestDist = d;
          closest = w;
        }
      }
      closest.dragging = true;
      this.audio.unlock();
    }
    if (!this.input.pointerDown) {
      for (const w of weights) w.dragging = false;
    }
    for (const w of weights) {
      if (w.dragging) {
        w.targetPosition = Math.max(
          0,
          Math.min(1, (this.input.pointerX - railX) / railW)
        );
      }
      w.position += (w.targetPosition - w.position) * Math.min(1, dt * 14);
    }

    // Continuously calculate BPM (average of all active weights on the rail)
    const avgPosition =
      weights.reduce((sum, w) => sum + w.position, 0) / weights.length;
    this.level.bpm = this._calculateBpmFromWeight(avgPosition, nodes);

    // Nearest BPM node proximity feedback for each weight
    for (const w of weights) {
      let nearestIdx = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < nodeCount; i++) {
        const nodeT = nodeCount > 1 ? i / (nodeCount - 1) : 0.5;
        const dist = Math.abs(w.position - nodeT);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }
      w.nearNodeIndex = nearestIdx;
      w.proximity = Math.max(0, 1 - nearestDist / 0.14);
    }

    const avgNearest = primary.nearNodeIndex;
    if (avgNearest !== this.level.activeNodeIndex && primary.proximity > 0.35) {
      this.level.activeNodeIndex = avgNearest;
      this.beatPulse = Math.max(this.beatPulse, 0.75);
    }
  }

  _calculateBpmFromWeight(position, nodes) {
    if (!nodes || nodes.length === 0) return this.level.bpm;
    if (nodes.length === 1) return Math.round(nodes[0].bpm);

    const clamped = Math.max(0, Math.min(1, position));
    const scaled = clamped * (nodes.length - 1);
    const leftIdx = Math.floor(scaled);
    const rightIdx = Math.min(nodes.length - 1, leftIdx + 1);
    const frac = scaled - leftIdx;

    return Math.round(nodes[leftIdx].bpm + (nodes[rightIdx].bpm - nodes[leftIdx].bpm) * frac);
  }

  _setActiveBpmNode(index) {
    if (index === this.level.activeNodeIndex) return;
    const node = this.level.bpmNodes[index];
    if (!node) return;
    this.level.activeNodeIndex = index;
    this.level.bpm = node.bpm;
    this.beatPulse = 1;
    this.audio.unlock();
    this.audio.playBeat(true);
  }

  _handlePlayerHit() {
    this.audio.playHit();
    this._spawnBurst(
      this.player.x + this.player.w / 2,
      this.player.y + this.player.h / 2,
      "#ff5ca8",
      16
    );
    const isGameOver = this.progression.registerHit();
    if (!isGameOver) {
      this.player.x = this.level.spawn.x;
      this.player.y = this.level.spawn.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invulnTimer = 1.25;
    }
  }

  _updateBeatPulseOnly(dt) {
    this.beatTime += dt * (this.level.bpm / 60);
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.5);
    const currentBeatIndex = Math.floor(this.beatTime);
    if (currentBeatIndex !== this.lastBeatIndex) {
      this.lastBeatIndex = currentBeatIndex;
      this.beatPulse = 1;
    }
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

      // Advance tempo-shifting sequences on special platforms
      for (const plat of this.level.platforms) {
        if (!plat.bpmSequence || plat.bpmSequence.length <= 1) continue;
        const nextIdx =
          Math.floor(currentBeatIndex / plat.beatsPerShift) % plat.bpmSequence.length;
        if (nextIdx !== plat.sequenceIndex) {
          plat.sequenceIndex = nextIdx;
          plat.targetBpm = plat.bpmSequence[nextIdx];
          plat.shiftFlash = 1;
          this.audio.playTempoShift();
          this._spawnBurst(plat.x + plat.w / 2, plat.y + plat.h / 2, "#ffb347", 8);
        }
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
