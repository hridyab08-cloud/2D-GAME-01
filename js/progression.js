/**
 * progression.js
 * Game state machine, score/streak tracking, and localStorage persistence.
 */
import { getLevelCount } from "./levels.js";

const BEST_SCORE_KEY = "coral_metronome_best_score";

export const GAME_STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_COMPLETE: "GAME_COMPLETE",
};

export class ProgressionManager {
  constructor() {
    this.state = GAME_STATES.MENU;
    this.levelIndex = 0;
    this.score = 0;
    this.bestScore = this._loadBestScore();
    this.pearlsCollected = 0;
    this.pearlsTotal = 0;
    this.streak = 0;
    this.runTime = 0;
  }

  _loadBestScore() {
    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  _saveBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // Ignore storage errors in restricted contexts.
      }
    }
  }

  startNewGame() {
    this.levelIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.runTime = 0;
    this.state = GAME_STATES.PLAYING;
  }

  beginLevel(totalPearls) {
    this.pearlsCollected = 0;
    this.pearlsTotal = totalPearls;
    this.state = GAME_STATES.PLAYING;
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
    } else if (this.state === GAME_STATES.PAUSED) {
      this.state = GAME_STATES.PLAYING;
    }
  }

  collectPearl(onBeat) {
    this.pearlsCollected += 1;
    this.streak += 1;
    const bonus = onBeat ? 150 : 100;
    this.score += bonus + this.streak * 15;
    this._saveBestScore();
  }

  registerHit() {
    this.streak = 0;
  }

  completeLevel() {
    this.score += 250;
    this._saveBestScore();
    if (this.levelIndex + 1 < getLevelCount()) {
      this.state = GAME_STATES.LEVEL_COMPLETE;
    } else {
      this.state = GAME_STATES.GAME_COMPLETE;
    }
  }

  advanceLevel() {
    this.levelIndex += 1;
    this.state = GAME_STATES.PLAYING;
  }

  tick(dt) {
    if (this.state === GAME_STATES.PLAYING) {
      this.runTime += dt;
    }
  }
}
