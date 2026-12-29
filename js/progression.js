/**
 * progression.js
 * Complete 10-state game manager, lives/score/streak tracking, and settings persistence.
 */
import { getLevelCount } from "./levels.js";

const BEST_SCORE_KEY = "coral_metronome_best_score";
const SETTINGS_KEY = "coral_metronome_settings";
const PROGRESS_KEY = "coral_metronome_progress";

export const GAME_STATES = {
  BOOT: "BOOT",
  TITLE: "TITLE",
  LEVEL_SELECT: "LEVEL_SELECT",
  SETTINGS: "SETTINGS",
  INSTRUCTIONS: "INSTRUCTIONS",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_TRANSITION: "LEVEL_TRANSITION",
  WINNING: "WINNING",
  LOSING: "LOSING",
};

export const MENU_ITEMS = {
  TITLE: ["Play", "Level Select", "How to Play", "Settings"],
  PAUSED: ["Resume", "Restart Level", "Settings", "Title"],
  WINNING: ["Play Again", "Level Select", "Title"],
  LOSING: ["Retry Level", "Level Select", "Title"],
};

export class ProgressionManager {
  constructor() {
    this.state = GAME_STATES.BOOT;
    this.previousState = GAME_STATES.TITLE;
    this.stateTimer = 0;

    this.levelIndex = 0;
    this.score = 0;
    this.bestScore = this._loadBestScore();
    this.pearlsCollected = 0;
    this.pearlsTotal = 0;
    this.streak = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.runTime = 0;

    this.menuIndex = 0;
    this.selectedLevel = 0;
    this.transitionTargetLevel = 0;
    this.transitionDuration = 1.4;

    this.settings = this._loadSettings();
    const savedProgress = this._loadProgress();
    this.unlockedLevels = savedProgress.unlockedLevels;
    this.completedLevels = savedProgress.completedLevels;
  }

  _loadProgress() {
    const defaults = { unlockedLevels: 1, completedLevels: [] };
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevels: Math.max(1, Math.min(getLevelCount(), parsed.unlockedLevels || 1)),
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      };
    } catch {
      return defaults;
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({
          unlockedLevels: this.unlockedLevels,
          completedLevels: this.completedLevels,
        })
      );
    } catch {
      // Ignore storage errors.
    }
  }

  isLevelUnlocked(index) {
    return index >= 0 && index < this.unlockedLevels;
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
        // Ignore storage errors.
      }
    }
  }

  _loadSettings() {
    const defaults = {
      muted: false,
      metronomeClick: true,
      visualPulse: true,
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...JSON.parse(raw) };
    } catch {
      return defaults;
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors.
    }
  }

  setState(nextState, resetMenu = true) {
    if (nextState === GAME_STATES.SETTINGS) {
      this.previousState =
        this.state === GAME_STATES.PAUSED ? GAME_STATES.PAUSED : GAME_STATES.TITLE;
    }
    this.state = nextState;
    this.stateTimer = 0;
    if (resetMenu) {
      this.menuIndex = 0;
    }
  }

  startNewGame(levelIndex = 0) {
    this.levelIndex = Math.max(0, Math.min(levelIndex, getLevelCount() - 1));
    this.score = 0;
    this.streak = 0;
    this.lives = this.maxLives;
    this.runTime = 0;
    this.transitionTargetLevel = this.levelIndex;
    this.setState(GAME_STATES.LEVEL_TRANSITION);
  }

  restartLevel() {
    this.streak = 0;
    this.lives = this.maxLives;
    this.transitionTargetLevel = this.levelIndex;
    this.setState(GAME_STATES.LEVEL_TRANSITION);
  }

  beginLevel(totalPearls) {
    this.pearlsCollected = 0;
    this.pearlsTotal = totalPearls;
    this.setState(GAME_STATES.PLAYING);
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.setState(GAME_STATES.PAUSED);
    } else if (this.state === GAME_STATES.PAUSED) {
      this.setState(GAME_STATES.PLAYING);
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
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives <= 0) {
      this._saveBestScore();
      this.setState(GAME_STATES.LOSING);
      return true; // game over
    }
    return false;
  }

  completeLevel() {
    this.score += 250;
    this._saveBestScore();
    if (!this.completedLevels.includes(this.levelIndex)) {
      this.completedLevels.push(this.levelIndex);
    }
    this.unlockedLevels = Math.min(
      getLevelCount(),
      Math.max(this.unlockedLevels, this.levelIndex + 2)
    );
    this._saveProgress();

    if (this.levelIndex + 1 < getLevelCount()) {
      this.levelIndex += 1;
      this.transitionTargetLevel = this.levelIndex;
      this.setState(GAME_STATES.LEVEL_TRANSITION);
    } else {
      this.setState(GAME_STATES.WINNING);
    }
  }

  isGameplayActive() {
    return this.state === GAME_STATES.PLAYING;
  }

  tickStateTimer(dt) {
    this.stateTimer += dt;
  }

  tickRunTime(dt) {
    if (this.state === GAME_STATES.PLAYING) {
      this.runTime += dt;
    }
  }
}

