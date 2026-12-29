/**
 * levels.js
 * Level definitions designed for the 1280x720 logical canvas.
 */
import {
  createCoralBoulder,
  createPearl,
  createPendulum,
  createPlatform,
  createPortal,
  createTideBarrier,
} from "./entities.js";

const LEVEL_DATA = [
  {
    name: "Tidal Prelude",
    bpm: 72,
    bpmNodes: [
      { label: "Largo", bpm: 72, color: "#14b8a6" },
      { label: "Drift", bpm: 80, color: "#2de2e6" },
      { label: "Tide", bpm: 96, color: "#ffb347" },
      { label: "Pulse", bpm: 112, color: "#ff7f6b" },
      { label: "Surge", bpm: 128, color: "#ff5ca8" },
    ],
    spawn: { x: 96, y: 540 },
    portal: { x: 1170, y: 245 },
    platforms: [
      { x: 0, y: 620, w: 330, h: 100, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 390, y: 535, w: 185, h: 28, label: "Tide I", color: "#2de2e6", pulseGroup: 1, bpmSequence: [72], beatsPerShift: 8, tolerance: 8, unstable: false },
      { x: 635, y: 455, w: 185, h: 28, label: "Tide II", color: "#ffb347", pulseGroup: 2, bpmSequence: [96], beatsPerShift: 8, tolerance: 8, unstable: false },
      { x: 880, y: 375, w: 185, h: 28, label: "Tide III", color: "#ff9b7a", pulseGroup: 1, bpmSequence: [80, 96], beatsPerShift: 8, tolerance: 8, unstable: false },
      { x: 1095, y: 300, w: 185, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 482, y: 485 },
      { x: 727, y: 405 },
      { x: 972, y: 325 },
    ],
    pendulums: [],
    barriers: [],
    boulders: [],
  },
  {
    name: "Current Drift",
    bpm: 68,
    bpmNodes: [
      { label: "Drift", bpm: 68, color: "#14b8a6" },
      { label: "Swell", bpm: 76, color: "#2de2e6" },
      { label: "Current", bpm: 92, color: "#ffb347" },
      { label: "Riptide", bpm: 104, color: "#ff7f6b" },
      { label: "Surge", bpm: 126, color: "#ff5ca8" },
    ],
    spawn: { x: 75, y: 540 },
    portal: { x: 1180, y: 195 },
    platforms: [
      { x: 0, y: 630, w: 220, h: 90, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 265, y: 550, w: 145, h: 26, label: "Drift I", color: "#14b8a6", pulseGroup: 1, bpmSequence: [68], beatsPerShift: 8, tolerance: 7, unstable: false },
      { x: 460, y: 470, w: 145, h: 26, label: "Drift II", color: "#2de2e6", pulseGroup: 2, bpmSequence: [76], beatsPerShift: 8, tolerance: 7, unstable: true },
      { x: 660, y: 530, w: 145, h: 26, label: "Drift III", color: "#ffb347", pulseGroup: 1, bpmSequence: [92, 104], beatsPerShift: 8, tolerance: 7, unstable: false },
      { x: 840, y: 410, w: 145, h: 26, label: "Drift IV", color: "#ff5ca8", pulseGroup: 2, bpmSequence: [126], beatsPerShift: 8, tolerance: 7, unstable: true },
      { x: 960, y: 295, w: 140, h: 26, label: "Drift V", color: "#ff7f6b", pulseGroup: 1, bpmSequence: [104, 92], beatsPerShift: 6, tolerance: 7, unstable: false },
      { x: 1110, y: 245, w: 170, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 338, y: 500 },
      { x: 532, y: 420 },
      { x: 732, y: 480 },
      { x: 912, y: 360 },
      { x: 1030, y: 245 },
    ],
    pendulums: [],
    barriers: [
      { x: 425, y: 430, w: 20, h: 72, axis: "y", amplitude: 56, speed: 1, period: 3.1, phase: 0 },
      { x: 795, y: 380, w: 20, h: 76, axis: "y", amplitude: 58, speed: 1.1, period: 2.9, phase: Math.PI / 2 },
      { x: 1015, y: 210, w: 66, h: 18, axis: "x", amplitude: 54, speed: 1, period: 3.2, phase: 0.6 },
    ],
    boulders: [
      { x: 140, y: 586, w: 48, h: 44, color: "#2d4057", accent: "#ff7f6b" },
    ],
  },
];

const DEFAULT_BPM_NODES = [
  { label: "Drift", bpm: 80, color: "#14b8a6" },
  { label: "Tide", bpm: 96, color: "#2de2e6" },
  { label: "Pulse", bpm: 112, color: "#ffb347" },
  { label: "Surge", bpm: 128, color: "#ff7f6b" },
  { label: "Abyss", bpm: 140, color: "#ff5ca8" },
];

export function getLevelCount() {
  return LEVEL_DATA.length;
}

export function loadLevel(index) {
  const safeIndex = Math.max(0, Math.min(index, LEVEL_DATA.length - 1));
  const raw = LEVEL_DATA[safeIndex];
  const bpmNodes = (raw.bpmNodes || DEFAULT_BPM_NODES).map((node) => ({ ...node }));
  const activeNodeIndex = Math.max(
    0,
    bpmNodes.findIndex((node) => node.bpm === raw.bpm)
  );
  const initialT = bpmNodes.length > 1 ? activeNodeIndex / (bpmNodes.length - 1) : 0.5;

  return {
    index: safeIndex,
    name: raw.name,
    bpm: raw.bpm,
    bpmNodes,
    activeNodeIndex,
    railWeight: {
      position: initialT,
      targetPosition: initialT,
      dragging: false,
      nearNodeIndex: activeNodeIndex,
      proximity: 1,
    },
    puzzleSequence: raw.platforms
      .filter((p) => !p.isAnchor && p.label !== "Side Reef")
      .map((p) => p.label),
    sequenceStep: 0,
    spawn: { ...raw.spawn },
    portal: createPortal(raw.portal),
    platforms: raw.platforms.map(createPlatform),
    pearls: raw.pearls.map(createPearl),
    pendulums: raw.pendulums.map(createPendulum),
    barriers: (raw.barriers || []).map(createTideBarrier),
    boulders: (raw.boulders || []).map(createCoralBoulder),
  };
}
