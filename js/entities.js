/**
 * entities.js
 * Core entity factories for Coral Metronome.
 */

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: 36,
    h: 36,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1,
    invulnTimer: 0,
    squash: 1,
    glow: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    trail: [],
  };
}

export function createPlatform(data) {
  const bpmSequence = Array.isArray(data.bpmSequence) && data.bpmSequence.length > 0
    ? [...data.bpmSequence]
    : data.targetBpm != null
      ? [data.targetBpm]
      : null;

  return {
    x: data.x,
    y: data.y,
    w: data.w,
    h: data.h,
    label: data.label || "",
    isAnchor: data.isAnchor ?? !bpmSequence,
    color: data.color || "#e06d5b",
    pulseGroup: data.pulseGroup ?? 0,
    targetBpm: bpmSequence ? bpmSequence[0] : null,
    bpmSequence,
    beatsPerShift: data.beatsPerShift ?? 8,
    sequenceIndex: 0,
    shiftFlash: 0,
    tolerance: data.tolerance ?? 6,
    synced: true,
    unstable: data.unstable ?? false,
    collapseDuration: 2.0,
    collapseState: "solid",
    collapseTimer: 0,
  };
}

export function createPearl(data) {
  return {
    x: data.x,
    y: data.y,
    r: 12,
    collected: false,
    bobOffset: Math.random() * Math.PI * 2,
  };
}

export function createPendulum(data) {
  return {
    pivotX: data.pivotX,
    pivotY: data.pivotY,
    length: data.length,
    maxAngle: data.maxAngle ?? 0.65,
    phase: data.phase ?? 0,
    bobRadius: data.bobRadius ?? 20,
    bobX: data.pivotX,
    bobY: data.pivotY + data.length,
  };
}

export function createPortal(data) {
  return {
    x: data.x,
    y: data.y,
    r: 34,
  };
}

export function createTideBarrier(data) {
  return {
    baseX: data.x,
    baseY: data.y,
    x: data.x,
    y: data.y,
    w: data.w ?? 26,
    h: data.h ?? 86,
    axis: data.axis || "y", // "x" or "y"
    speed: data.speed ?? 1,
    amplitude: data.amplitude ?? 60,
    period: data.period ?? 3.0,
    phase: data.phase ?? 0,
  };
}

export function createCoralBoulder(data) {
  return {
    x: data.x,
    y: data.y,
    w: data.w ?? 48,
    h: data.h ?? 42,
    color: data.color || "#3a4d63",
    accent: data.accent || "#ff7f6b",
  };
}

export function createBubble(worldWidth, worldHeight) {
  return {
    x: Math.random() * worldWidth,
    y: Math.random() * worldHeight,
    r: 2 + Math.random() * 6.5,
    speed: 16 + Math.random() * 34,
    drift: (Math.random() - 0.5) * 16,
    wobblePhase: Math.random() * Math.PI * 2,
    alpha: 0.14 + Math.random() * 0.28,
  };
}

export function createAmbientMote(worldWidth, worldHeight) {
  const palette = ["#2de2e6", "#14b8a6", "#ff7f6b", "#ff5ca8", "#ffb347", "#9b6bff"];
  return {
    x: Math.random() * worldWidth,
    y: Math.random() * worldHeight,
    r: 1.2 + Math.random() * 2.6,
    vx: (Math.random() - 0.5) * 10,
    vy: (Math.random() - 0.5) * 8 - 3,
    phase: Math.random() * Math.PI * 2,
    color: palette[Math.floor(Math.random() * palette.length)],
    alpha: 0.28 + Math.random() * 0.45,
  };
}

export function createParticle(x, y, color) {
  const angle = Math.random() * Math.PI * 2;
  const speed = 50 + Math.random() * 140;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed - 30,
    life: 0.45 + Math.random() * 0.35,
    maxLife: 0.8,
    r: 2.5 + Math.random() * 3.5,
    color,
  };
}
