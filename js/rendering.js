/**
 * rendering.js
 * Canvas 2D renderer for Coral Metronome (1280x720 logical resolution).
 */
import { GAME_STATES } from "./progression.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = canvas.width;
    this.height = canvas.height;
  }

  render(snapshot) {
    const {
      level,
      player,
      bubbles,
      particles,
      progression,
      beatPhase,
      beatIndex,
      beatPulse,
      muted,
      onBeat,
      time,
    } = snapshot;

    const ctx = this.ctx;
    ctx.save();

    // 1. Deep ocean background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, "#0d3d56");
    bg.addColorStop(0.55, "#09273a");
    bg.addColorStop(1, "#04141f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Subtle sunlit water rays
    this._drawRays(ctx, time, beatPulse);

    // 3. Background coral silhouettes
    this._drawParallaxCoral(ctx, beatPulse);

    // 4. Ambient bubbles
    for (const b of bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(182, 240, 255, ${b.alpha})`;
      ctx.fill();
    }

    // 5. Coral platforms
    for (const plat of level.platforms) {
      this._drawPlatform(ctx, plat, beatIndex, beatPulse);
    }

    // 6. Goal portal
    this._drawPortal(ctx, level.portal, time, beatPulse);

    // 7. Resonance pearls
    for (const pearl of level.pearls) {
      if (!pearl.collected) {
        this._drawPearl(ctx, pearl, time, beatPulse);
      }
    }

    // 8. Metronome pendulums
    for (const p of level.pendulums) {
      this._drawPendulum(ctx, p, beatPulse);
    }

    // 9. Player
    this._drawPlayer(ctx, player, onBeat, time);

    // 10. Particles
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 11. HUD (only when actively playing or paused)
    if (progression.state !== GAME_STATES.MENU) {
      this._drawHUD(ctx, level, progression, beatPhase, beatIndex, beatPulse, muted);
    }

    // 12. Overlays
    if (progression.state === GAME_STATES.MENU) {
      this._drawMenuOverlay(ctx, beatPulse, time);
    } else if (progression.state === GAME_STATES.PAUSED) {
      this._drawCenterCard(ctx, "PAUSED", "Press P or ESC to resume  •  R to restart");
    } else if (progression.state === GAME_STATES.LEVEL_COMPLETE) {
      this._drawCenterCard(
        ctx,
        `${level.name.toUpperCase()} CLEAR`,
        `Score: ${progression.score}  •  Press ENTER for next reef`
      );
    } else if (progression.state === GAME_STATES.GAME_COMPLETE) {
      this._drawCenterCard(
        ctx,
        "REEF HARMONIZED",
        `Final Score: ${progression.score}  •  Best: ${progression.bestScore}  •  Press ENTER to replay`
      );
    }

    ctx.restore();
  }

  _drawRays(ctx, time, beatPulse) {
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 260 + Math.sin(time * 0.4 + i) * 30;
      const grad = ctx.createLinearGradient(x, 0, x + 80, this.height * 0.85);
      grad.addColorStop(0, `rgba(140, 232, 245, ${0.07 + beatPulse * 0.04})`);
      grad.addColorStop(1, "rgba(140, 232, 245, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 40, 0);
      ctx.lineTo(x + 70, 0);
      ctx.lineTo(x + 190, this.height);
      ctx.lineTo(x + 10, this.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParallaxCoral(ctx, beatPulse) {
    ctx.save();
    ctx.fillStyle = "rgba(8, 30, 44, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    const bumps = [0, 140, 260, 410, 560, 720, 880, 1020, 1180, 1280];
    const heights = [620, 560, 610, 535, 595, 520, 585, 545, 600, 575];
    bumps.forEach((x, i) => {
      ctx.lineTo(x, heights[i] - (i % 2 === 1 ? beatPulse * 4 : 0));
    });
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawPlatform(ctx, plat, beatIndex, beatPulse) {
    const isActiveGroup =
      plat.pulseGroup > 0 && ((beatIndex % 2 === 0 && plat.pulseGroup === 1) || (beatIndex % 2 === 1 && plat.pulseGroup === 2));

    ctx.save();
    ctx.fillStyle = plat.color;
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 10);
    ctx.fill();

    // Top highlight ridge
    ctx.fillStyle = isActiveGroup
      ? `rgba(255, 232, 198, ${0.45 + beatPulse * 0.4})`
      : "rgba(255, 224, 210, 0.25)";
    ctx.beginPath();
    ctx.roundRect(plat.x + 6, plat.y + 3, plat.w - 12, 6, 4);
    ctx.fill();
    ctx.restore();
  }

  _drawPearl(ctx, pearl, time, beatPulse) {
    const bobY = pearl.y + Math.sin(time * 3 + pearl.bobOffset) * 6;
    const radius = pearl.r + beatPulse * 2;

    ctx.save();
    ctx.shadowColor = "#7cf6ff";
    ctx.shadowBlur = 18;
    const grad = ctx.createRadialGradient(pearl.x - 4, bobY - 4, 2, pearl.x, bobY, radius);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, "#9cf7ff");
    grad.addColorStop(1, "#2ab7ca");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pearl.x, bobY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawPendulum(ctx, p, beatPulse) {
    ctx.save();
    // Anchor
    ctx.fillStyle = "#5ee6f5";
    ctx.beginPath();
    ctx.arc(p.pivotX, p.pivotY, 7, 0, Math.PI * 2);
    ctx.fill();

    // Cord
    ctx.strokeStyle = "rgba(182, 240, 255, 0.48)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.pivotX, p.pivotY);
    ctx.lineTo(p.bobX, p.bobY);
    ctx.stroke();

    // Hazard bob
    ctx.shadowColor = "#ff5f6d";
    ctx.shadowBlur = 14 + beatPulse * 10;
    ctx.fillStyle = "#ff5f6d";
    ctx.beginPath();
    ctx.arc(p.bobX, p.bobY, p.bobRadius + beatPulse * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffd6db";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.bobX, p.bobY, p.bobRadius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawPortal(ctx, portal, time, beatPulse) {
    ctx.save();
    const r = portal.r + beatPulse * 6;
    ctx.translate(portal.x, portal.y);
    ctx.rotate(time * 0.8);

    ctx.strokeStyle = "rgba(124, 246, 255, 0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 1.65);
    ctx.stroke();

    ctx.rotate(-time * 1.7);
    ctx.strokeStyle = "rgba(255, 166, 134, 0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 1.5);
    ctx.stroke();

    ctx.restore();
  }

  _drawPlayer(ctx, player, onBeat, time) {
    if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      return;
    }

    const cx = player.x + player.w / 2;
    const by = player.y + player.h;
    const scaleX = 1 / Math.sqrt(player.squash);
    const scaleY = player.squash;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(scaleX, scaleY);

    if (onBeat || player.glow > 0.1) {
      ctx.shadowColor = "#7cf6ff";
      ctx.shadowBlur = 18;
    }

    // Body
    ctx.fillStyle = "#eafcff";
    ctx.beginPath();
    ctx.roundRect(-player.w / 2, -player.h, player.w, player.h, 12);
    ctx.fill();

    // Visor
    const eyeOffset = player.facing * 5;
    ctx.fillStyle = "#0a364d";
    ctx.beginPath();
    ctx.roundRect(-10 + eyeOffset, -player.h + 10, 20, 11, 5);
    ctx.fill();

    // Eye glint
    ctx.fillStyle = "#7cf6ff";
    ctx.beginPath();
    ctx.arc(-4 + eyeOffset, -player.h + 15.5, 2.5, 0, Math.PI * 2);
    ctx.arc(5 + eyeOffset, -player.h + 15.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawHUD(ctx, level, progression, beatPhase, beatIndex, beatPulse, muted) {
    ctx.save();
    // Top-left status bar
    ctx.fillStyle = "rgba(4, 20, 31, 0.58)";
    ctx.beginPath();
    ctx.roundRect(22, 20, 360, 58, 12);
    ctx.fill();

    ctx.fillStyle = "#eaf8ff";
    ctx.font = "600 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`Reef ${level.index + 1}: ${level.name}`, 38, 45);

    ctx.fillStyle = "#9be8f7";
    ctx.font = "500 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Score ${progression.score}   •   Pearls ${progression.pearlsCollected}/${progression.pearlsTotal}   •   ${level.bpm} BPM`,
      38,
      66
    );

    // Top-center metronome beat indicator
    const centerX = this.width / 2;
    const centerY = 48;
    const ringRadius = 18 + beatPulse * 10;

    ctx.strokeStyle = beatIndex % 4 === 0 ? "#ff9b7a" : "#7cf6ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(centerX, centerY, 4 + (1 - beatPhase) * 3, 0, Math.PI * 2);
    ctx.fill();

    // Top-right mute & controls hint
    ctx.fillStyle = "rgba(4, 20, 31, 0.58)";
    ctx.beginPath();
    ctx.roundRect(this.width - 238, 20, 216, 40, 10);
    ctx.fill();
    ctx.fillStyle = "#c9eff7";
    ctx.font = "500 13px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      `P Pause  •  R Reset  •  M ${muted ? "Unmute" : "Mute"}`,
      this.width - 36,
      45
    );
    ctx.textAlign = "left";
    ctx.restore();
  }

  _drawMenuOverlay(ctx, beatPulse, time) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 18, 28, 0.45)";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = "center";
    const cx = this.width / 2;
    const cy = this.height / 2 - 20;

    // Pulsing metronome halo behind title
    ctx.strokeStyle = `rgba(124, 246, 255, ${0.25 + beatPulse * 0.35})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 130 + beatPulse * 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 62px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("CORAL METRONOME", cx, cy);

    ctx.fillStyle = "#9be8f7";
    ctx.font = "500 20px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Move with WASD / Arrows  •  Jump on the beat with SPACE", cx, cy + 46);

    const pulseAlpha = 0.65 + Math.sin(time * 4) * 0.3;
    ctx.fillStyle = `rgba(255, 166, 134, ${pulseAlpha})`;
    ctx.font = "600 22px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Press ENTER or SPACE to dive in", cx, cy + 104);

    ctx.restore();
  }

  _drawCenterCard(ctx, title, subtitle) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 18, 28, 0.58)";
    ctx.fillRect(0, 0, this.width, this.height);

    const w = 540;
    const h = 150;
    const x = (this.width - w) / 2;
    const y = (this.height - h) / 2;

    ctx.fillStyle = "rgba(9, 39, 58, 0.92)";
    ctx.strokeStyle = "rgba(124, 246, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 34px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(title, this.width / 2, y + 66);

    ctx.fillStyle = "#9be8f7";
    ctx.font = "500 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(subtitle, this.width / 2, y + 108);
    ctx.restore();
  }
}
