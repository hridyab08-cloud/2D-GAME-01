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
  {
    name: "Syncopated Spire",
    bpm: 104,
    weightCount: 2,
    bpmNodes: [
      { label: "Abyss", bpm: 64, color: "#14b8a6" },
      { label: "Core", bpm: 104, color: "#ffb347" },
      { label: "Overdrive", bpm: 144, color: "#ff5ca8" },
    ],
    spawn: { x: 75, y: 540 },
    portal: { x: 1185, y: 170 },
    platforms: [
      { x: 0, y: 630, w: 205, h: 90, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      { x: 250, y: 540, w: 140, h: 26, label: "Spire I", color: "#14b8a6", pulseGroup: 1, bpmSequence: [64, 104], beatsPerShift: 4, tolerance: 9, unstable: false },
      { x: 435, y: 455, w: 140, h: 26, label: "Spire II", color: "#ffb347", pulseGroup: 2, bpmSequence: [104, 144], beatsPerShift: 4, tolerance: 9, unstable: true },
      { x: 625, y: 375, w: 140, h: 26, label: "Spire III", color: "#ff5ca8", pulseGroup: 1, bpmSequence: [144, 64], beatsPerShift: 4, tolerance: 9, unstable: false },
      { x: 810, y: 300, w: 140, h: 26, label: "Spire IV", color: "#ffb347", pulseGroup: 2, bpmSequence: [104, 64], beatsPerShift: 4, tolerance: 9, unstable: true },
      { x: 965, y: 245, w: 130, h: 26, label: "Spire V", color: "#ff5ca8", pulseGroup: 1, bpmSequence: [144, 104], beatsPerShift: 4, tolerance: 9, unstable: false },
      { x: 1115, y: 220, w: 165, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 320, y: 490 },
      { x: 505, y: 405 },
      { x: 695, y: 325 },
      { x: 880, y: 250 },
      { x: 1030, y: 195 },
    ],
    pendulums: [
      { pivotX: 605, pivotY: 115, length: 225, maxAngle: 0.56, phase: 0, bobRadius: 18 },
    ],
    barriers: [
      { x: 405, y: 425, w: 18, h: 68, axis: "y", amplitude: 52, speed: 1, period: 3.0, phase: 0 },
      { x: 780, y: 265, w: 18, h: 66, axis: "y", amplitude: 48, speed: 1.05, period: 2.8, phase: Math.PI / 2 },
    ],
    boulders: [
      { x: 130, y: 586, w: 46, h: 44, color: "#2d4057", accent: "#9b6bff" },
    ],
  },
  {
    name: "Storm Trench",
    bpm: 92,
    weightCount: 3,
    bpmNodes: [
      { label: "Calm", bpm: 62, color: "#14b8a6" },
      { label: "Gale", bpm: 92, color: "#2de2e6" },
      { label: "Squall", bpm: 122, color: "#ffb347" },
      { label: "Storm", bpm: 154, color: "#ff5ca8" },
    ],
    spawn: { x: 75, y: 540 },
    portal: { x: 1185, y: 295 },
    sequenceA: ["A1", "A2"],
    sequenceB: ["B1", "B2"],
    platforms: [
      { x: 0, y: 630, w: 195, h: 90, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      // Sequence A (upper path)
      { x: 265, y: 450, w: 165, h: 26, label: "A1", color: "#2de2e6", pulseGroup: 1, bpmSequence: [62, 92], beatsPerShift: 6, tolerance: 10, unstable: false },
      { x: 560, y: 345, w: 170, h: 26, label: "A2", color: "#ffb347", pulseGroup: 2, bpmSequence: [122, 154], beatsPerShift: 6, tolerance: 10, unstable: true },
      // Sequence B (lower path)
      { x: 350, y: 565, w: 165, h: 26, label: "B1", color: "#9b6bff", pulseGroup: 2, bpmSequence: [92, 62], beatsPerShift: 6, tolerance: 10, unstable: false },
      { x: 760, y: 475, w: 170, h: 26, label: "B2", color: "#ff5ca8", pulseGroup: 1, bpmSequence: [154, 122], beatsPerShift: 6, tolerance: 10, unstable: true },
      // Final anchor
      { x: 1095, y: 345, w: 185, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 348, y: 400 },
      { x: 645, y: 295 },
      { x: 432, y: 515 },
      { x: 845, y: 425 },
    ],
    pendulums: [
      { pivotX: 985, pivotY: 130, length: 210, maxAngle: 0.55, phase: 0, bobRadius: 18 },
    ],
    barriers: [
      { x: 495, y: 365, w: 18, h: 72, axis: "y", amplitude: 60, speed: 1, period: 3.0, phase: 0 },
      { x: 675, y: 445, w: 18, h: 72, axis: "y", amplitude: 56, speed: 1.1, period: 2.8, phase: Math.PI / 2 },
      { x: 935, y: 370, w: 68, h: 18, axis: "x", amplitude: 58, speed: 1, period: 3.1, phase: 0.4 },
    ],
    boulders: [
      { x: 120, y: 586, w: 46, h: 44, color: "#2d4057", accent: "#ff5ca8" },
    ],
  },
  {
    name: "Abyssal Metronome",
    bpm: 110,
    weightCount: 4,
    bpmNodes: [
      { label: "Void", bpm: 60, color: "#14b8a6" },
      { label: "Deep", bpm: 85, color: "#2de2e6" },
      { label: "Core", bpm: 110, color: "#ffb347" },
      { label: "Pulse", bpm: 135, color: "#ff7f6b" },
      { label: "Apex", bpm: 160, color: "#ff5ca8" },
    ],
    spawn: { x: 60, y: 540 },
    portal: { x: 1200, y: 185 },
    sequences: [
      { name: "A", steps: ["A1", "A2", "A3"] },
      { name: "B", steps: ["B1", "B2"] },
      { name: "C", steps: ["C1", "C2"] },
    ],
    platforms: [
      { x: 0, y: 630, w: 170, h: 90, label: "START ANCHOR", isAnchor: true, color: "#1d5d6b" },
      // Sequence A (upper ridge)
      { x: 205, y: 460, w: 125, h: 24, label: "A1", color: "#2de2e6", pulseGroup: 1, bpmSequence: [60, 85], beatsPerShift: 6, tolerance: 5, unstable: false },
      { x: 425, y: 365, w: 125, h: 24, label: "A2", color: "#ffb347", pulseGroup: 2, bpmSequence: [110, 135], beatsPerShift: 6, tolerance: 5, unstable: true },
      { x: 660, y: 270, w: 125, h: 24, label: "A3", color: "#ff5ca8", pulseGroup: 1, bpmSequence: [160, 135], beatsPerShift: 5, tolerance: 5, unstable: false },
      // Sequence B (mid route)
      { x: 300, y: 560, w: 125, h: 24, label: "B1", color: "#9b6bff", pulseGroup: 2, bpmSequence: [85, 60], beatsPerShift: 6, tolerance: 5, unstable: false },
      { x: 590, y: 485, w: 125, h: 24, label: "B2", color: "#ff7f6b", pulseGroup: 1, bpmSequence: [135, 110], beatsPerShift: 5, tolerance: 5, unstable: true },
      // Sequence C (final ascent)
      { x: 825, y: 410, w: 125, h: 24, label: "C1", color: "#14b8a6", pulseGroup: 2, bpmSequence: [85, 110], beatsPerShift: 5, tolerance: 5, unstable: false },
      { x: 965, y: 305, w: 125, h: 24, label: "C2", color: "#ff5ca8", pulseGroup: 1, bpmSequence: [160, 110], beatsPerShift: 5, tolerance: 5, unstable: true },
      // Goal anchor
      { x: 1125, y: 235, w: 155, h: 32, label: "GOAL ANCHOR", isAnchor: true, color: "#1d5d6b" },
    ],
    pearls: [
      { x: 268, y: 415 },
      { x: 488, y: 320 },
      { x: 722, y: 225 },
      { x: 362, y: 515 },
      { x: 652, y: 440 },
      { x: 888, y: 365 },
      { x: 1028, y: 260 },
    ],
    pendulums: [
      { pivotX: 890, pivotY: 110, length: 195, maxAngle: 0.52, phase: 0, bobRadius: 17 },
    ],
    barriers: [
      { x: 365, y: 390, w: 16, h: 66, axis: "y", amplitude: 52, speed: 1, period: 2.9, phase: 0 },
      { x: 520, y: 440, w: 16, h: 66, axis: "y", amplitude: 52, speed: 1.05, period: 2.8, phase: 0.8 },
      { x: 600, y: 295, w: 16, h: 64, axis: "y", amplitude: 48, speed: 1, period: 3.1, phase: 1.5 },
      { x: 760, y: 360, w: 16, h: 66, axis: "y", amplitude: 54, speed: 1.1, period: 2.7, phase: 2.1 },
      { x: 855, y: 225, w: 58, h: 16, axis: "x", amplitude: 48, speed: 1, period: 2.9, phase: 0.4 },
      { x: 1030, y: 220, w: 58, h: 16, axis: "x", amplitude: 46, speed: 1.05, period: 2.8, phase: 1.2 },
    ],
    boulders: [
      { x: 108, y: 586, w: 44, h: 44, color: "#2d4057", accent: "#2de2e6" },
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
  const raw = LEVEL_DATA[safeIndexexport function getLevelCount() {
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
  const weightCount = raw.weightCount ?? 1;
  const railWeights =
    weightCount === 4
      ? [
          { position: 0.0, targetPosition: 0.0, dragging: false, nearNodeIndex: 0, proximity: 1, color: "#14b8a6" },
          { position: 0.33, targetPosition: 0.33, dragging: false, nearNodeIndex: 1, proximity: 1, color: "#ffb347" },
          { position: 0.67, targetPosition: 0.67, dragging: false, nearNodeIndex: 3, proximity: 1, color: "#9b6bff" },
          { position: 1.0, targetPosition: 1.0, dragging: false, nearNodeIndex: bpmNodes.length - 1, proximity: 1, color: "#ff5ca8" },
        ]
      : weightCount === 3
      ? [
          { position: 0.0, targetPosition: 0.0, dragging: false, nearNodeIndex: 0, proximity: 1, color: "#ffb347" },
          { position: 0.5, targetPosition: 0.5, dragging: false, nearNodeIndex: Math.floor(bpmNodes.length / 2), proximity: 1, color: "#9b6bff" },
          { position: 1.0, targetPosition: 1.0, dragging: false, nearNodeIndex: bpmNodes.length - 1, proximity: 1, color: "#ff5ca8" },
        ]
      : weightCount === 2
        ? [
            { position: 0.0, targetPosition: 0.0, dragging: false, nearNodeIndex: 0, proximity: 1, color: "#ffb347" },
            { position: 1.0, targetPosition: 1.0, dragging: false, nearNodeIndex: bpmNodes.length - 1, proximity: 1, color: "#9b6bff" },
          ]
        : [
            { position: initialT, targetPosition: initialT, dragging: false, nearNodeIndex: activeNodeIndex, proximity: 1, color: "#ffb347" },
          ];

  return {
    index: safeIndex,
    name: raw.name,
    bpm: raw.bpm,
    bpmNodes,
    activeNodeIndex,
    railWeight: railWeights[0],
    railWeights,
    sequences: raw.sequences
      ? raw.sequences.map((s) => ({ name: s.name, steps: [...s.steps], progress: 0 }))
      : null,
    sequenceA: raw.sequenceA ? [...raw.sequenceA] : null,
    sequenceB: raw.sequenceB ? [...raw.sequenceB] : null,
    sequenceAStep: 0,
    sequenceBStep: 0,
    puzzleSequence:
      raw.sequenceA || raw.sequences
        ? null
        : raw.platforms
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
