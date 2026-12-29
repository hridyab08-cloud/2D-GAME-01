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
    name: "Sunlit Atoll",
    bpm: 96,
    spawn: { x: 96, y: 520 },
    portal: { x: 1165, y: 245 },
    platforms: [
      { x: 0, y: 620, w: 360, h: 100, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 430, y: 545, w: 190, h: 28, label: "Shelf I", color: "#f0856d", pulseGroup: 1, bpmSequence: [96, 112], beatsPerShift: 8, tolerance: 8 },
      { x: 690, y: 465, w: 200, h: 28, label: "Spire II", color: "#ff9b7a", pulseGroup: 2, bpmSequence: [112, 128, 96], beatsPerShift: 8, tolerance: 8, unstable: true },
      { x: 950, y: 390, w: 150, h: 28, label: "Ridge III", color: "#f0856d", pulseGroup: 1, bpmSequence: [96, 80], beatsPerShift: 6, tolerance: 8 },
      { x: 1080, y: 300, w: 200, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 250, y: 430, w: 140, h: 26, label: "Side Reef", color: "#ff9b7a", pulseGroup: 2, bpmSequence: [80, 96], beatsPerShift: 6, tolerance: 8, unstable: true },
    ],
    pearls: [
      { x: 320, y: 380 },
      { x: 525, y: 495 },
      { x: 790, y: 415 },
      { x: 1025, y: 340 },
    ],
    pendulums: [
      { pivotX: 650, pivotY: 140, length: 250, maxAngle: 0.55, phase: 0, bobRadius: 20 },
    ],
    barriers: [
      { x: 905, y: 310, w: 22, h: 78, axis: "y", amplitude: 56, speed: 1, period: 3.2, phase: 0 },
    ],
    boulders: [
      { x: 210, y: 576, w: 50, h: 44, color: "#2d4057", accent: "#2de2e6" },
    ],
  },
  {
    name: "Tidebell Trench",
    bpm: 112,
    spawn: { x: 80, y: 540 },
    portal: { x: 1180, y: 185 },
    platforms: [
      { x: 0, y: 630, w: 260, h: 90, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 315, y: 545, w: 140, h: 26, label: "Step I", color: "#f0856d", pulseGroup: 1, bpmSequence: [112, 96, 128], beatsPerShift: 6, tolerance: 7 },
      { x: 515, y: 470, w: 150, h: 26, label: "Step II", color: "#ff9b7a", pulseGroup: 2, bpmSequence: [128, 140], beatsPerShift: 6, tolerance: 7, unstable: true },
      { x: 725, y: 395, w: 150, h: 26, label: "Step III", color: "#f0856d", pulseGroup: 1, bpmSequence: [112, 140, 96], beatsPerShift: 4, tolerance: 7 },
      { x: 935, y: 315, w: 140, h: 26, label: "Crest IV", color: "#ff9b7a", pulseGroup: 2, bpmSequence: [140, 112], beatsPerShift: 4, tolerance: 7, unstable: true },
      { x: 1100, y: 240, w: 180, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 385, y: 495 },
      { x: 590, y: 420 },
      { x: 800, y: 345 },
      { x: 1005, y: 265 },
    ],
    pendulums: [
      { pivotX: 465, pivotY: 130, length: 255, maxAngle: 0.62, phase: 0, bobRadius: 20 },
      { pivotX: 885, pivotY: 95, length: 220, maxAngle: 0.65, phase: Math.PI, bobRadius: 20 },
    ],
    barriers: [
      { x: 645, y: 335, w: 22, h: 74, axis: "y", amplitude: 52, speed: 1.1, period: 2.8, phase: 0.5 },
      { x: 1030, y: 205, w: 68, h: 20, axis: "x", amplitude: 60, speed: 1, period: 3.0, phase: Math.PI / 2 },
    ],
    boulders: [
      { x: 170, y: 586, w: 48, h: 44, color: "#2d4057", accent: "#ff7f6b" },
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
