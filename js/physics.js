/**
 * physics.js
 * Underwater-inspired fixed-timestep physics and collision resolution.
 */

export const PHYSICS = {
  gravity: 880,
  moveAccel: 1800,
  maxSpeedX: 290,
  airDrag: 0.86,
  groundDrag: 0.78,
  jumpVelocity: -490,
  onBeatJumpBoost: -65,
  maxFallSpeed: 620,
};

export function stepPlayer(player, moveX, jumpPressed, onBeat, dt, platforms, world) {
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }

  // Horizontal acceleration and drag
  if (moveX !== 0) {
    player.vx += moveX * PHYSICS.moveAccel * dt;
    player.facing = moveX;
  } else {
    player.vx *= Math.pow(player.grounded ? PHYSICS.groundDrag : PHYSICS.airDrag, dt * 60);
  }

  if (Math.abs(player.vx) > PHYSICS.maxSpeedX) {
    player.vx = Math.sign(player.vx) * PHYSICS.maxSpeedX;
  }
  if (Math.abs(player.vx) < 2) {
    player.vx = 0;
  }

  // Jump impulse (slightly stronger on the metronome beat)
  let didJump = false;
  if (jumpPressed && player.grounded) {
    player.vy = PHYSICS.jumpVelocity + (onBeat ? PHYSICS.onBeatJumpBoost : 0);
    player.grounded = false;
    player.squash = 1.24;
    if (onBeat) {
      player.glow = 1;
    }
    didJump = true;
  }

  // Gravity
  player.vy = Math.min(player.vy + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);

  // Move X and resolve
  player.x += player.vx * dt;
  for (const plat of platforms) {
    if (aabbOverlap(player, plat)) {
      if (player.vx > 0) {
        player.x = plat.x - player.w;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = plat.x + plat.w;
        player.vx = 0;
      }
    }
  }

  // Move Y and resolve
  player.y += player.vy * dt;
  player.grounded = false;
  for (const plat of platforms) {
    if (aabbOverlap(player, plat)) {
      if (player.vy > 0) {
        player.y = plat.y - player.h;
        if (player.vy > 180) {
          player.squash = 0.82;
        }
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  // World bounds
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.w > world.width) {
    player.x = world.width - player.w;
    player.vx = 0;
  }

  if (player.y < 0) {
    player.y = 0;
    player.vy = 0;
  }

  // Smooth visual recovery
  player.squash += (1 - player.squash) * Math.min(1, dt * 12);
  player.glow = Math.max(0, player.glow - dt * 2.5);

  return didJump;
}

export function updatePendulum(pendulum, beatTime) {
  const angle = Math.sin(beatTime * Math.PI + pendulum.phase) * pendulum.maxAngle;
  pendulum.bobX = pendulum.pivotX + Math.sin(angle) * pendulum.length;
  pendulum.bobY = pendulum.pivotY + Math.cos(angle) * pendulum.length;
}

export function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function circleRectOverlap(cx, cy, cr, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}
