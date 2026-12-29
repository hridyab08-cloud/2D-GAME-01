/**
 * entities.js
 * Core entity factories for Coral Metronome.
 */

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: 32,
    h: 42,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1,
    invulnTimer: 0,
    squash: 1,
    glow: 0,
  };
}

export function createPlatform(data) {
  return {
    x: data.x,
    y: data.y,
    w: data.w,
    h: data.h,
    color: data.color || "#e06d5b",
    pulseGroup: data.pulseGroup ?? 0,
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

export function createBubble(worldWidth, worldHeight) {
  return {
    x: Math.random() * worldWidth,
    y: Math.random() * worldHeight,
    r: 2 + Math.random() * 6,
    speed: 18 + Math.random() * 32,
    drift: (Math.random() - 0.5) * 14,
    alpha: 0.12 + Math.random() * 0.25,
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
