/**
 * rendering.js
 * Canvas 2D renderer for Coral Metronome (1280x720 logical resolution).
 */
import { GAME_STATES, MENU_ITEMS } from "./progression.js";

const PALETTE = {
  cyan: "#2de2e6",
  teal: "#14b8a6",
  coral: "#ff7f6b",
  pink: "#ff5ca8",
  amber: "#ffb347",
  violet: "#9b6bff",
};

const CORAL_CLUSTERS = [
  { x: 95, y: 690, scale: 1.05, color: PALETTE.coral, glow: "rgba(255, 127, 107, 0.35)", kind: "branch" },
  { x: 210, y: 705, scale: 0.78, color: PALETTE.pink, glow: "rgba(255, 92, 168, 0.32)", kind: "fan" },
  { x: 370, y: 698, scale: 0.9, color: PALETTE.cyan, glow: "rgba(45, 226, 230, 0.32)", kind: "branch" },
  { x: 540, y: 708, scale: 0.75, color: PALETTE.violet, glow: "rgba(155, 107, 255, 0.32)", kind: "tubes" },
  { x: 745, y: 700, scale: 1.0, color: PALETTE.teal, glow: "rgba(20, 184, 166, 0.34)", kind: "fan" },
  { x: 920, y: 706, scale: 0.86, color: PALETTE.amber, glow: "rgba(255, 179, 71, 0.32)", kind: "branch" },
  { x: 1090, y: 695, scale: 0.95, color: PALETTE.pink, glow: "rgba(255, 92, 168, 0.32)", kind: "tubes" },
  { x: 1210, y: 705, scale: 0.82, color: PALETTE.violet, glow: "rgba(155, 107, 255, 0.34)", kind: "branch" },
];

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
      motes = [],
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

    // 1. Dark abyssal ocean background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, "#0b2c3d");
    bg.addColorStop(0.28, "#081f33");
    bg.addColorStop(0.62, "#0a162b");
    bg.addColorStop(1, "#050914");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Subtle surface caustic glow & ambient abyssal light pools
    this._drawAmbientLighting(ctx, time, beatPulse);

    // 3. Volumetric underwater rays
    this._drawRays(ctx, time, beatPulse);

    // 4. Layered reef silhouettes (far -> mid -> near)
    this._drawReefLayers(ctx, beatPulse);

    // 5. Bioluminescent coral formations
    this._drawBioluminescentCoral(ctx, time, beatPulse);

    // 6. Floating bioluminescent particles (motes)
    this._drawMotes(ctx, motes, time, beatPulse);

    // 7. Ambient rising bubbles with specular highlights
    this._drawBubbles(ctx, bubbles);

    // 7b. Glowing conduit lines linking the Central Metronome Rail to reef puzzles
    if (
      progression.state === GAME_STATES.PLAYING ||
      progression.state === GAME_STATES.PAUSED
    ) {
      this._drawRailConnections(ctx, level, beatIndex, beatPulse);
    }

    // 8. Coral platforms & fixed coral boulders
    for (const plat of level.platforms) {
      this._drawPlatform(ctx, plat, beatIndex, beatPulse);
    }
    for (const boulder of level.boulders || []) {
      this._drawCoralBoulder(ctx, boulder);
    }

    // 9. Goal portal
    this._drawPortal(ctx, level.portal, time, beatPulse);

    // 10. Resonance pearls
    for (const pearl of level.pearls) {
      if (!pearl.collected) {
        this._drawPearl(ctx, pearl, time, beatPulse);
      }
    }

    // 11. Metronome pendulums & calcifying tide barriers
    for (const p of level.pendulums) {
      this._drawPendulum(ctx, p, beatPulse);
    }
    for (const barrier of level.barriers || []) {
      this._drawTideBarrier(ctx, barrier, beatPulse);
    }

    // 12. Player
    this._drawPlayer(ctx, player, onBeat, time);

    // 13. Gameplay particles
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 14. Subtle abyssal vignette
    this._drawVignette(ctx);

    // 15. HUD (only when playing or paused)
    if (
      progression.state === GAME_STATES.PLAYING ||
      progression.state === GAME_STATES.PAUSED
    ) {
      this._drawHUD(ctx, level, progression, beatPhase, beatIndex, beatPulse, muted);
    }

    // 16. State Overlays
    switch (progression.state) {
      case GAME_STATES.BOOT:
        this._drawBootOverlay(ctx, progression.stateTimer);
        break;
      case GAME_STATES.TITLE:
        this._drawTitleOverlay(ctx, progression, beatPulse, time);
        break;
      case GAME_STATES.LEVEL_SELECT:
        this._drawLevelSelectOverlay(ctx, progression, snapshot.levels || []);
        break;
      case GAME_STATES.SETTINGS:
        this._drawSettingsOverlay(ctx, progression);
        break;
      case GAME_STATES.INSTRUCTIONS:
        this._drawInstructionsOverlay(ctx);
        break;
      case GAME_STATES.PAUSED:
        this._drawMenuCard(
          ctx,
          "PAUSED",
          "Gameplay is frozen",
          MENU_ITEMS.PAUSED,
          progression.menuIndex,
          "↑/↓ Select  •  ENTER Confirm  •  ESC Resume"
        );
        break;
      case GAME_STATES.LEVEL_TRANSITION:
        this._drawTransitionOverlay(ctx, progression, snapshot.levels || []);
        break;
      case GAME_STATES.WINNING:
        this._drawMenuCard(
          ctx,
          "REEF HARMONIZED!",
          `Final Score: ${progression.score}   •   Best: ${progression.bestScore}`,
          MENU_ITEMS.WINNING,
          progression.menuIndex,
          "↑/↓ Select  •  ENTER Confirm"
        );
        break;
      case GAME_STATES.LOSING:
        this._drawMenuCard(
          ctx,
          "OUT OF SYNC",
          `Score: ${progression.score}   •   Best: ${progression.bestScore}`,
          MENU_ITEMS.LOSING,
          progression.menuIndex,
          "↑/↓ Select  •  ENTER Confirm"
        );
        break;
      default:
        break;
    }

    ctx.restore();
  }

  _drawAmbientLighting(ctx, time, beatPulse) {
    ctx.save();
    // Top cyan-teal water bloom
    const topGlow = ctx.createRadialGradient(
      this.width * 0.5 + Math.sin(time * 0.25) * 40,
      -40,
      60,
      this.width * 0.5,
      120,
      720
    );
    topGlow.addColorStop(0, `rgba(45, 226, 230, ${0.14 + beatPulse * 0.04})`);
    topGlow.addColorStop(0.5, "rgba(20, 184, 166, 0.06)");
    topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle violet abyssal mist on the sides
    const leftPool = ctx.createRadialGradient(180, 620, 20, 180, 620, 340);
    leftPool.addColorStop(0, `rgba(155, 107, 255, ${0.12 + beatPulse * 0.04})`);
    leftPool.addColorStop(1, "rgba(155, 107, 255, 0)");
    ctx.fillStyle = leftPool;
    ctx.fillRect(0, 0, this.width, this.height);

    const rightPool = ctx.createRadialGradient(1100, 600, 20, 1100, 600, 340);
    rightPool.addColorStop(0, `rgba(255, 92, 168, ${0.1 + beatPulse * 0.04})`);
    rightPool.addColorStop(1, "rgba(255, 92, 168, 0)");
    ctx.fillStyle = rightPool;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawRays(ctx, time, beatPulse) {
    ctx.save();
    const rayColors = [
      "45, 226, 230",
      "20, 184, 166",
      "155, 107, 255",
      "45, 226, 230",
      "255, 179, 71",
    ];
    for (let i = 0; i < 5; i++) {
      const x = 110 + i * 265 + Math.sin(time * 0.35 + i * 1.3) * 34;
      const grad = ctx.createLinearGradient(x, 0, x + 90, this.height * 0.88);
      grad.addColorStop(0, `rgba(${rayColors[i]}, ${0.075 + beatPulse * 0.035})`);
      grad.addColorStop(1, `rgba(${rayColors[i]}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 36, 0);
      ctx.lineTo(x + 68, 0);
      ctx.lineTo(x + 210, this.height);
      ctx.lineTo(x + 12, this.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawReefLayers(ctx, beatPulse) {
    // Far abyssal reef ridge
    this._drawSilhouette(
      ctx,
      "rgba(12, 22, 46, 0.75)",
      [0, 120, 260, 420, 560, 720, 880, 1040, 1180, 1280],
      [540, 470, 515, 440, 495, 425, 485, 445, 505, 480],
      0
    );

    // Mid teal-violet reef ridge
    this._drawSilhouette(
      ctx,
      "rgba(8, 24, 42, 0.86)",
      [0, 140, 270, 410, 560, 720, 870, 1020, 1160, 1280],
      [605, 545, 590, 520, 575, 510, 570, 530, 585, 555],
      beatPulse * 2
    );

    // Near dark foreground reef bed
    this._drawSilhouette(
      ctx,
      "rgba(5, 11, 24, 0.96)",
      [0, 110, 240, 390, 540, 690, 840, 990, 1140, 1280],
      [665, 635, 672, 628, 668, 622, 664, 632, 668, 645],
      beatPulse * 3
    );
  }

  _drawSilhouette(ctx, fillStyle, xs, ys, lift) {
    ctx.save();
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let i = 0; i < xs.length; i++) {
      ctx.lineTo(xs[i], ys[i] - (i % 2 === 1 ? lift : 0));
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBioluminescentCoral(ctx, time, beatPulse) {
    ctx.save();
    for (let i = 0; i < CORAL_CLUSTERS.length; i++) {
      const c = CORAL_CLUSTERS[i];
      const sway = Math.sin(time * 1.1 + i * 0.9) * 0.04;
      const pulse = 0.8 + beatPulse * 0.25 + Math.sin(time * 2.2 + i) * 0.1;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(sway);
      ctx.scale(c.scale, c.scale);

      // Soft ambient glow halo
      const halo = ctx.createRadialGradient(0, -36, 4, 0, -36, 72);
      halo.addColorStop(0, c.glow);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -36, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = c.color;
      ctx.fillStyle = c.color;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 12 * pulse;
      ctx.lineCap = "round";

      if (c.kind === "branch") {
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -56);
        ctx.moveTo(0, -28);
        ctx.lineTo(-22, -52);
        ctx.moveTo(0, -36);
        ctx.lineTo(24, -60);
        ctx.moveTo(-12, -42);
        ctx.lineTo(-14, -68);
        ctx.stroke();

        // Glowing tips
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.72 * pulse;
        for (const [tx, ty] of [[0, -58], [-23, -53], [25, -61], [-14, -69]]) {
          ctx.beginPath();
          ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (c.kind === "fan") {
        ctx.lineWidth = 4;
        for (let b = -3; b <= 3; b++) {
          const angle = b * 0.28;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(
            Math.sin(angle) * 24,
            -32,
            Math.sin(angle) * 44,
            -Math.cos(angle) * 58
          );
          ctx.stroke();
        }
      } else {
        // Bioluminescent tube coral
        const tubes = [
          { x: -16, h: 46 },
          { x: -4, h: 64 },
          { x: 10, h: 52 },
          { x: 22, h: 38 },
        ];
        for (const t of tubes) {
          ctx.beginPath();
          ctx.roundRect(t.x - 5, -t.h, 10, t.h, 5);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.beginPath();
          ctx.arc(t.x, -t.h + 4, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = c.color;
        }
      }

      ctx.restore();
    }
    ctx.restore();
  }

  _drawMotes(ctx, motes, time, beatPulse) {
    ctx.save();
    for (const m of motes) {
      const twinkle = 0.55 + Math.sin(time * 2.6 + m.phase) * 0.45;
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.fillStyle = m.color;
      ctx.shadowColor = m.color;
      ctx.shadowBlur = 8 + beatPulse * 4;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBubbles(ctx, bubbles) {
    ctx.save();
    for (const b of bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(140, 240, 255, ${b.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.fillStyle = `rgba(45, 226, 230, ${b.alpha * 0.25})`;
      ctx.fill();
      ctx.stroke();

      // Tiny specular highlight
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.8, b.r * 0.24), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 1.1})`;
      ctx.fill();
    }
    ctx.restore();
  }

  _drawVignette(ctx) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.38,
      this.width / 2,
      this.height / 2,
      this.width * 0.72
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(3, 7, 18, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawPlatform(ctx, plat, beatIndex, beatPulse) {
    if (plat.collapseState === "collapsed") {
      return;
    }

    const isSpecial = plat.targetBpm != null;
    const isSynced = plat.synced !== false;
    const isCracking = plat.collapseState === "cracking";
    const crackRatio = isCracking
      ? Math.min(1, plat.collapseTimer / plat.collapseDuration)
      : 0;
    const shakeX = isCracking ? (Math.random() - 0.5) * (2 + crackRatio * 5) : 0;
    const shakeY = isCracking ? (Math.random() - 0.5) * (1.5 + crackRatio * 2.5) : 0;
    const isActiveGroup =
      plat.pulseGroup > 0 &&
      ((beatIndex % 2 === 0 && plat.pulseGroup === 1) ||
        (beatIndex % 2 === 1 && plat.pulseGroup === 2));

    ctx.save();
    ctx.translate(shakeX, shakeY);

    if (isSpecial && !isSynced) {
      // Unsynchronised ghost state
      ctx.fillStyle = "rgba(18, 42, 62, 0.35)";
      ctx.strokeStyle = "rgba(155, 220, 240, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Solid / synchronised state
      if (isSpecial) {
        ctx.shadowColor = "#2de2e6";
        ctx.shadowBlur = 12 + beatPulse * 8;
      }
      ctx.fillStyle = plat.color;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 10);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (isSpecial) {
        ctx.strokeStyle = "#7cf6ff";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (plat.isAnchor) {
        ctx.strokeStyle = "#14b8a6";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Progressive fracture cracks & warning pulse while collapsing
      if (isCracking) {
        ctx.strokeStyle = `rgba(255, 92, 168, ${0.45 + crackRatio * 0.5})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 10);
        ctx.stroke();

        ctx.strokeStyle = "rgba(18, 8, 22, 0.78)";
        ctx.lineWidth = 2;
        const midX = plat.x + plat.w * 0.5;
        ctx.beginPath();
        ctx.moveTo(midX - 24, plat.y);
        ctx.lineTo(midX - 10, plat.y + plat.h * 0.55);
        ctx.lineTo(midX - 20, plat.y + plat.h);
        if (crackRatio > 0.35) {
          ctx.moveTo(midX + 18, plat.y);
          ctx.lineTo(midX + 6, plat.y + plat.h * 0.45);
          ctx.lineTo(midX + 26, plat.y + plat.h);
        }
        ctx.stroke();

        // Shrinking 2.0s warning bar
        ctx.fillStyle = "#ff5ca8";
        ctx.beginPath();
        ctx.roundRect(plat.x + 8, plat.y + 2, (plat.w - 16) * (1 - crackRatio), 3, 2);
        ctx.fill();
      }

      // Top highlight ridge
      ctx.fillStyle = isActiveGroup
        ? `rgba(255, 232, 198, ${0.55 + beatPulse * 0.35})`
        : plat.isAnchor
          ? "rgba(45, 226, 230, 0.32)"
          : "rgba(255, 224, 210, 0.25)";
      ctx.beginPath();
      ctx.roundRect(plat.x + 6, plat.y + 3, plat.w - 12, 6, 4);
      ctx.fill();
    }

    // Platform label above special platforms or inside safe anchors
    if (plat.label) {
      ctx.textAlign = "center";
      ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
      if (plat.isAnchor) {
        ctx.fillStyle = "rgba(182, 240, 255, 0.85)";
        ctx.fillText(plat.label, plat.x + plat.w / 2, plat.y + 21);
      } else {
        ctx.fillStyle = isSynced ? "rgba(234, 248, 255, 0.85)" : "rgba(155, 232, 247, 0.55)";
        ctx.fillText(plat.label, plat.x + plat.w / 2, plat.y - 7);
      }
      ctx.textAlign = "left";
    }

    // Target BPM badge & next shift indicator for special platforms
    if (isSpecial) {
      const hasSeq = plat.bpmSequence && plat.bpmSequence.length > 1;
      const nextBpm = hasSeq
        ? plat.bpmSequence[(plat.sequenceIndex + 1) % plat.bpmSequence.length]
        : null;

      // Amber flash border on tempo shift
      if (plat.shiftFlash > 0) {
        ctx.strokeStyle = `rgba(255, 179, 71, ${plat.shiftFlash})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(plat.x - 2, plat.y - 2, plat.w + 4, plat.h + 4, 12);
        ctx.stroke();
      }

      ctx.textAlign = "center";
      ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = plat.shiftFlash > 0.2 ? "#ffb347" : isSynced ? "#ffffff" : "#9be8f7";
      const label = hasSeq
        ? `${plat.targetBpm}${isSynced ? " ✓" : ""}  →  ${nextBpm}`
        : isSynced
          ? `${plat.targetBpm} BPM ✓`
          : `${plat.targetBpm} BPM`;
      ctx.fillText(label, plat.x + plat.w / 2, plat.y + plat.h / 2 + 4.5);
      ctx.textAlign = "left";

      // Thin countdown bar along bottom edge showing beats until next shift
      if (hasSeq) {
        const beatInCycle = beatIndex % plat.beatsPerShift;
        const progress = 1 - beatInCycle / plat.beatsPerShift;
        ctx.fillStyle = "rgba(255, 179, 71, 0.75)";
        ctx.beginPath();
        ctx.roundRect(plat.x + 10, plat.y + plat.h - 4, (plat.w - 20) * progress, 2.5, 2);
        ctx.fill();
      }
    }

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

  _drawCoralBoulder(ctx, b) {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.strokeStyle = "rgba(182, 240, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 14);
    ctx.fill();
    ctx.stroke();

    // Glowing coral moss spots
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.arc(b.x + b.w * 0.28, b.y + b.h * 0.36, 4.5, 0, Math.PI * 2);
    ctx.arc(b.x + b.w * 0.68, b.y + b.h * 0.56, 3.8, 0, Math.PI * 2);
    ctx.arc(b.x + b.w * 0.48, b.y + b.h * 0.22, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawTideBarrier(ctx, b, beatPulse) {
    ctx.save();

    // Subtle motion track line
    ctx.strokeStyle = "rgba(155, 107, 255, 0.25)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    if (b.axis === "x") {
      ctx.moveTo(b.baseX - b.amplitude + b.w / 2, b.baseY + b.h / 2);
      ctx.lineTo(b.baseX + b.amplitude + b.w / 2, b.baseY + b.h / 2);
    } else {
      ctx.moveTo(b.baseX + b.w / 2, b.baseY - b.amplitude + b.h / 2);
      ctx.lineTo(b.baseX + b.w / 2, b.baseY + b.amplitude + b.h / 2);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Calcified barrier body
    ctx.shadowColor = "#9b6bff";
    ctx.shadowBlur = 12 + beatPulse * 6;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    grad.addColorStop(0, "#9b6bff");
    grad.addColorStop(0.5, "#ff5ca8");
    grad.addColorStop(1, "#6b3fa0");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();

    ctx.strokeStyle = "#f2dcff";
    ctx.lineWidth = 2;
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
    const cy = player.y + player.h / 2;
    const radius = player.w / 2;
    const scaleX = 1 / Math.sqrt(player.squash);
    const scaleY = player.squash;
    const auraStrength = 0.8 + (onBeat ? 0.25 : 0) + player.glow * 0.4;

    ctx.save();

    // Soft bioluminescent wake trail
    if (player.trail && player.trail.length > 0) {
      for (const node of player.trail) {
        const t = Math.max(0, node.life / 0.24);
        ctx.fillStyle = `rgba(45, 226, 230, ${t * 0.22})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius * 0.65 * t, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.translate(cx, cy);
    ctx.scale(scaleX, scaleY);

    // Outer bioluminescent aura
    const auraRadius = radius * (2.25 + Math.sin(time * 5) * 0.12 + (onBeat ? 0.25 : 0));
    const aura = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, auraRadius);
    aura.addColorStop(0, `rgba(45, 226, 230, ${0.42 * auraStrength})`);
    aura.addColorStop(0.45, `rgba(20, 184, 166, ${0.2 * auraStrength})`);
    aura.addColorStop(0.75, `rgba(155, 107, 255, ${0.1 * auraStrength})`);
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    // Translucent outer halo ring
    ctx.strokeStyle = onBeat
      ? "rgba(255, 179, 71, 0.85)"
      : "rgba(45, 226, 230, 0.65)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4 + (onBeat ? 2 : 0), 0, Math.PI * 2);
    ctx.stroke();

    // Circular core
    ctx.shadowColor = onBeat ? "#ffb347" : "#2de2e6";
    ctx.shadowBlur = 18;
    const core = ctx.createRadialGradient(-4, -5, 2, 0, 0, radius);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.55, "#aefbff");
    core.addColorStop(1, "#14b8a6");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner specular crescent / eye direction
    ctx.shadowBlur = 0;
    const lookX = player.facing * 4.5;
    ctx.fillStyle = "rgba(8, 34, 52, 0.85)";
    ctx.beginPath();
    ctx.arc(lookX - 3.5, -1, 2.5, 0, Math.PI * 2);
    ctx.arc(lookX + 3.5, -1, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(lookX - 4.2, -1.8, 1, 0, Math.PI * 2);
    ctx.arc(lookX + 2.8, -1.8, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _getRailNodePosition(level, index) {
    const railX = 415;
    const railW = 450;
    const railY = 50;
    const count = Math.max(2, level.bpmNodes.length);
    const t = index / (count - 1);
    return { x: railX + t * railW, y: railY, railX, railW, railY };
  }

  _drawRailConnections(ctx, level, beatIndex, beatPulse) {
    const activeNode = level.bpmNodes[level.activeNodeIndex];
    if (!activeNode) return;
    const origin = this._getRailNodePosition(level, level.activeNodeIndex);

    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -beatIndex * 12;

    // Connect active BPM node to active pulse-group coral platforms
    for (const plat of level.platforms) {
      if (plat.pulseGroup <= 0) continue;
      const isActiveGroup =
        (beatIndex % 2 === 0 && plat.pulseGroup === 1) ||
        (beatIndex % 2 === 1 && plat.pulseGroup === 2);
      if (!isActiveGroup) continue;

      const targetX = plat.x + plat.w / 2;
      const targetY = plat.y;
      ctx.strokeStyle = activeNode.color;
      ctx.globalAlpha = 0.22 + beatPulse * 0.3;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y + 12);
      ctx.quadraticCurveTo(
        (origin.x + targetX) * 0.5,
        origin.y + 95,
        targetX,
        targetY
      );
      ctx.stroke();
    }

    // Connect active BPM node to pendulum pivots
    ctx.setLineDash([4, 7]);
    for (const p of level.pendulums) {
      ctx.strokeStyle = "#ff5ca8";
      ctx.globalAlpha = 0.2 + beatPulse * 0.24;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y + 12);
      ctx.quadraticCurveTo(
        (origin.x + p.pivotX) * 0.5,
        origin.y + 52,
        p.pivotX,
        p.pivotY
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawMetronomeRail(ctx, level, beatPhase, beatIndex, beatPulse) {
    const railX = 415;
    const railW = 450;
    const railY = 50;
    const nodes = level.bpmNodes || [];
    const activeNode = nodes[level.activeNodeIndex] || { bpm: level.bpm, color: "#2de2e6" };

    ctx.save();

    // Housing panel
    ctx.fillStyle = "rgba(4, 16, 28, 0.72)";
    ctx.strokeStyle = "rgba(45, 226, 230, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(railX - 28, 16, railW + 56, 70, 14);
    ctx.fill();
    ctx.stroke();

    // Track line
    const trackGrad = ctx.createLinearGradient(railX, railY, railX + railW, railY);
    trackGrad.addColorStop(0, "rgba(20, 184, 166, 0.55)");
    trackGrad.addColorStop(0.5, "rgba(45, 226, 230, 0.85)");
    trackGrad.addColorStop(1, "rgba(255, 92, 168, 0.65)");
    ctx.strokeStyle = trackGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(railX, railY);
    ctx.lineTo(railX + railW, railY);
    ctx.stroke();

    // Sweeping metronome beat cursor
    const sweep = beatIndex % 2 === 0 ? beatPhase : 1 - beatPhase;
    const cursorX = railX + sweep * railW;
    ctx.fillStyle = activeNode.color;
    ctx.shadowColor = activeNode.color;
    ctx.shadowBlur = 14 + beatPulse * 10;
    ctx.beginPath();
    ctx.arc(cursorX, railY, 6 + beatPulse * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Individual BPM nodes
    ctx.textAlign = "center";
    nodes.forEach((node, idx) => {
      const pos = this._getRailNodePosition(level, idx);
      const isActive = idx === level.activeNodeIndex;
      const r = isActive ? 10 + beatPulse * 3 : 6.5;

      if (isActive) {
        ctx.shadowColor = node.color;
        ctx.shadowBlur = 16;
      }

      ctx.fillStyle = isActive ? node.color : "rgba(9, 30, 48, 0.95)";
      ctx.strokeStyle = node.color;
      ctx.lineWidth = isActive ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Key hint above node
      ctx.fillStyle = isActive ? "#ffffff" : "rgba(182, 232, 245, 0.65)";
      ctx.font = `${isActive ? "700" : "500"} 10px 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(`[${idx + 1}]`, pos.x, 32);

      // BPM label below node
      ctx.fillStyle = isActive ? "#ffffff" : "#9be8f7";
      ctx.font = `${isActive ? "700" : "500"} 12px 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(`${node.bpm}`, pos.x, 76);

      // Proximity lock ring when the sliding pendulum weight nears this node
      if (level.railWeight && level.railWeight.nearNodeIndex === idx && level.railWeight.proximity > 0.2) {
        ctx.strokeStyle = node.color;
        ctx.globalAlpha = level.railWeight.proximity * 0.7;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 15 + (1 - level.railWeight.proximity) * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });

    // Movable pendulum weight(s) sliding along the rail
    const weights = level.railWeights || (level.railWeight ? [level.railWeight] : []);
    weights.forEach((w, wIdx) => {
      const wx = railX + w.position * railW;
      const near = w.proximity;
      const wColor = w.color || (near > 0.45 ? activeNode.color : "#ffb347");

      ctx.save();
      ctx.translate(wx, railY);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 14);
      ctx.stroke();

      ctx.shadowColor = wColor;
      ctx.shadowBlur = 12 + near * 14 + beatPulse * 6;
      ctx.fillStyle = wColor;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = w.dragging ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Show live calculated BPM above primary weight
      if (wIdx === 0) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${level.bpm}`, 0, -20);
      }

      ctx.restore();
    });

    ctx.textAlign = "left";
    ctx.restore();
  }

  _drawHUD(ctx, level, progression, beatPhase, beatIndex, beatPulse, muted) {
    ctx.save();

    // Determine next expected target platform for Target BPM & sync badge
    let nextLabel = null;
    if (level.sequences) {
      for (const s of level.sequences) {
        if (s.progress < s.steps.length) {
          nextLabel = s.steps[s.progress];
          break;
        }
      }
    } else if (level.sequenceA && level.sequenceB) {
      if (level.sequenceAStep < level.sequenceA.length) {
        nextLabel = level.sequenceA[level.sequenceAStep];
      } else if (level.sequenceBStep < level.sequenceB.length) {
        nextLabel = level.sequenceB[level.sequenceBStep];
      }
    } else if (level.puzzleSequence && level.sequenceStep < level.puzzleSequence.length) {
      nextLabel = level.puzzleSequence[level.sequenceStep];
    }

    const nextPlat = nextLabel
      ? level.platforms.find((p) => p.label === nextLabel)
      : null;
    const specialPlats = level.platforms.filter((p) => p.targetBpm != null);
    const syncedCount = specialPlats.filter((p) => p.synced !== false).length;
    const crackingCount = specialPlats.filter((p) => p.collapseState === "cracking").length;
    const activeNode = level.bpmNodes[level.activeNodeIndex] || { label: "Node", bpm: level.bpm };

    // Top-left status bar (compact, non-intrusive)
    ctx.fillStyle = "rgba(4, 20, 31, 0.7)";
    ctx.strokeStyle = "rgba(45, 226, 230, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(18, 16, 372, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#eaf8ff";
    ctx.font = "700 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`Reef ${level.index + 1}: ${level.name}`, 32, 37);

    // Sync status pill on top-right of left panel
    const isTargetSynced = nextPlat ? nextPlat.synced !== false : true;
    ctx.fillStyle = isTargetSynced
      ? "rgba(45, 226, 230, 0.2)"
      : "rgba(255, 127, 107, 0.22)";
    ctx.beginPath();
    ctx.roundRect(284, 23, 94, 20, 6);
    ctx.fill();
    ctx.fillStyle = isTargetSynced ? "#2de2e6" : "#ff9b7a";
    ctx.font = "700 10.5px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isTargetSynced ? "SYNCED ✓" : "OFF SYNC", 331, 37);
    ctx.textAlign = "left";

    // Current BPM vs Target BPM line
    const targetText = nextPlat ? `${nextPlat.targetBpm} BPM (${nextPlat.label})` : "PORTAL OPEN";
    ctx.fillStyle = "#9be8f7";
    ctx.font = "600 12.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`BPM ${level.bpm}  •  Target: ${targetText}`, 32, 56);

    // Score, pearls, lives
    ctx.fillStyle = "#cbe9f2";
    ctx.font = "500 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Score ${progression.score}  •  Pearls ${progression.pearlsCollected}/${progression.pearlsTotal}  •  Lives ${"♥".repeat(progression.lives)}`,
      32,
      74
    );

    // Ordered puzzle sequence progress bar below top-left status
    if (level.sequences) {
      const fmtSeq = (s) =>
        `${s.name}:` +
        s.steps
          .map((label, idx) =>
            idx < s.progress ? `${label}✓` : idx === s.progress ? `[${label}]` : label
          )
          .join("→");
      const done = level.sequences.every((s) => s.progress >= s.steps.length);
      ctx.fillStyle = "rgba(4, 20, 31, 0.68)";
      ctx.beginPath();
      ctx.roundRect(18, 90, 440, 26, 8);
      ctx.fill();
      ctx.fillStyle = done ? "#2de2e6" : "#ffb347";
      ctx.font = "600 11px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(level.sequences.map(fmtSeq).join("  |  "), 30, 107);
    } else if (level.sequenceA && level.sequenceB) {
      const fmt = (seq, step) =>
        seq
          .map((label, idx) =>
            idx < step ? `${label} ✓` : idx === step ? `[${label}]` : label
          )
          .join(" → ");
      const done =
        level.sequenceAStep >= level.sequenceA.length &&
        level.sequenceBStep >= level.sequenceB.length;
      ctx.fillStyle = "rgba(4, 20, 31, 0.68)";
      ctx.beginPath();
      ctx.roundRect(18, 90, 372, 26, 8);
      ctx.fill();
      ctx.fillStyle = done ? "#2de2e6" : "#ffb347";
      ctx.font = "600 11.5px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(
        `A: ${fmt(level.sequenceA, level.sequenceAStep)}   |   B: ${fmt(level.sequenceB, level.sequenceBStep)}`,
        30,
        107
      );
    } else if (level.puzzleSequence && level.puzzleSequence.length > 0) {
      ctx.fillStyle = "rgba(4, 20, 31, 0.68)";
      ctx.beginPath();
      ctx.roundRect(18, 90, 372, 26, 8);
      ctx.fill();

      const text = level.puzzleSequence
        .map((label, idx) => {
          if (idx < level.sequenceStep) return `${label} ✓`;
          if (idx === level.sequenceStep) return `[${label}]`;
          return label;
        })
        .join(" → ");
      const done = level.sequenceStep >= level.puzzleSequence.length;
      ctx.fillStyle = done ? "#2de2e6" : "#ffb347";
      ctx.font = "600 11.5px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(done ? `SEQ COMPLETE: ${text}` : `SEQ: ${text}`, 30, 107);
    }

    // Central horizontal Metronome Rail with BPM nodes
    this._drawMetronomeRail(ctx, level, beatPhase, beatIndex, beatPulse);

    // Top-right node info, platform status & controls hint
    ctx.fillStyle = "rgba(4, 20, 31, 0.7)";
    ctx.strokeStyle = "rgba(45, 226, 230, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(this.width - 284, 16, 266, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "right";
    ctx.fillStyle = "#eaf8ff";
    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Node ${level.activeNodeIndex + 1}/${level.bpmNodes.length}: ${activeNode.label} (${activeNode.bpm})`,
      this.width - 32,
      37
    );

    ctx.fillStyle = crackingCount > 0 ? "#ff5ca8" : "#9be8f7";
    ctx.font = "500 12px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Platforms: ${syncedCount}/${specialPlats.length} Synced${crackingCount > 0 ? `  •  ${crackingCount} Cracking` : ""}`,
      this.width - 32,
      56
    );

    ctx.fillStyle = "#a8dce8";
    ctx.font = "500 11.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `P Pause  •  R Reset  •  M ${muted ? "Unmute" : "Mute"}`,
      this.width - 32,
      74
    );
    ctx.textAlign = "left";
    ctx.restore();
  }

  _drawBootOverlay(ctx, stateTimer) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 10, 22, 0.92)";
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    const cy = this.height / 2;
    const progress = Math.min(1, stateTimer / 1.1);

    ctx.textAlign = "center";
    ctx.fillStyle = "#2de2e6";
    ctx.font = "700 42px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("CORAL METRONOME", cx, cy - 24);

    ctx.fillStyle = "#c9eff7";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Tuning abyssal acoustics...", cx, cy + 16);

    const bw = 280;
    const bh = 8;
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy + 40, bw, bh, 4);
    ctx.fill();

    ctx.fillStyle = "#ff7f6b";
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy + 40, bw * progress, bh, 4);
    ctx.fill();

    ctx.restore();
  }

  _drawTitleOverlay(ctx, progression, beatPulse, time) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 14, 26, 0.48)";
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    const titleY = 205;

    ctx.strokeStyle = `rgba(45, 226, 230, ${0.22 + beatPulse * 0.3})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, titleY - 12, 118 + beatPulse * 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 62px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("CORAL METRONOME", cx, titleY);

    ctx.fillStyle = "#9be8f7";
    ctx.font = "500 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`Best Score: ${progression.bestScore}`, cx, titleY + 38);

    const items = MENU_ITEMS.TITLE;
    const startY = 330;
    items.forEach((label, idx) => {
      const selected = idx === progression.menuIndex;
      const y = startY + idx * 58;
      const w = 270;
      const h = 44;

      ctx.fillStyle = selected
        ? "rgba(45, 226, 230, 0.24)"
        : "rgba(9, 28, 46, 0.72)";
      ctx.strokeStyle = selected
        ? "#2de2e6"
        : "rgba(155, 220, 240, 0.25)";
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, y - h / 2, w, h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = selected ? "#ffffff" : "#cbe9f2";
      ctx.font = `${selected ? "700" : "500"} 20px 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(selected ? `▸  ${label}  ◂` : label, cx, y + 7);
    });

    const hintAlpha = 0.65 + Math.sin(time * 3.5) * 0.25;
    ctx.fillStyle = `rgba(255, 179, 71, ${hintAlpha})`;
    ctx.font = "500 15px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("↑/↓ Navigate   •   ENTER / SPACE Select", cx, 610);
    ctx.restore();
  }

  _drawLevelSelectOverlay(ctx, progression, levels) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 14, 26, 0.68)";
    ctx.fillRect(0, 0, this.width, this.height);

    const cx = this.width / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 40px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("SELECT A REEF", cx, 170);

    const cardW = 210;
    const cardH = 145;
    const gap = 22;
    const totalW = levels.length * cardW + (levels.length - 1) * gap;
    const startX = cx - totalW / 2;
    const y = 260;

    levels.forEach((lvl, idx) => {
      const selected = idx === progression.selectedLevel;
      const unlocked = progression.isLevelUnlocked(idx);
      const completed = progression.completedLevels.includes(idx);
      const x = startX + idx * (cardW + gap);

      ctx.fillStyle = !unlocked
        ? "rgba(8, 16, 28, 0.72)"
        : selected
          ? "rgba(20, 62, 86, 0.92)"
          : "rgba(9, 26, 44, 0.82)";
      ctx.strokeStyle = !unlocked
        ? "rgba(155, 200, 220, 0.16)"
        : selected
          ? "#ff7f6b"
          : completed
            ? "#2de2e6"
            : "rgba(45, 226, 230, 0.28)";
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = !unlocked ? "#708898" : selected ? "#ffb347" : "#2de2e6";
      ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(
        `REEF ${idx + 1}${completed ? " ✓" : ""}`,
        x + cardW / 2,
        y + 38
      );

      ctx.fillStyle = unlocked ? "#ffffff" : "#8098a8";
      ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(lvl.name, x + cardW / 2, y + 74);

      ctx.fillStyle = unlocked ? "#9be8f7" : "#6c8290";
      ctx.font = "500 14px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(unlocked ? `${lvl.bpm} BPM` : "LOCKED", x + cardW / 2, y + 108);
    });

    ctx.fillStyle = "#cbe9f2";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("←/→ Choose   •   ENTER Play   •   ESC Back", cx, 500);
    ctx.restore();
  }

  _drawSettingsOverlay(ctx, progression) {
    const rows = [
      { label: "Audio Mute", value: progression.settings.muted ? "ON" : "OFF" },
      { label: "Metronome Click", value: progression.settings.metronomeClick ? "ON" : "OFF" },
      { label: "Visual Beat Pulse", value: progression.settings.visualPulse ? "ON" : "OFF" },
      { label: "Back", value: "" },
    ];

    this._drawMenuCard(
      ctx,
      "SETTINGS",
      "Toggle options with ENTER or ←/→",
      rows.map((r) => (r.value ? `${r.label}:  ${r.value}` : r.label)),
      progression.menuIndex,
      "↑/↓ Select  •  ENTER Toggle  •  ESC Back"
    );
  }

  _drawInstructionsOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 14, 26, 0.7)";
    ctx.fillRect(0, 0, this.width, this.height);

    const w = 640;
    const h = 360;
    const x = (this.width - w) / 2;
    const y = (this.height - h) / 2;

    ctx.fillStyle = "rgba(8, 28, 46, 0.94)";
    ctx.strokeStyle = "rgba(45, 226, 230, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 34px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("HOW TO PLAY", this.width / 2, y + 58);

    ctx.textAlign = "left";
    const lines = [
      "WASD / Arrow Keys  —  Swim & move across coral platforms",
      "SPACE / W / ↑  —  Jump (extra boost when jumping on the beat!)",
      "P / ESC  —  Pause & freeze gameplay",
      "R  —  Restart current reef",
      "M  —  Toggle audio mute",
      "",
      "Collect glowing pearls, dodge metronome pendulums,",
      "and reach the coral portal before running out of lives.",
    ];
    ctx.font = "500 18px 'Segoe UI', system-ui, sans-serif";
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx >= 6 ? "#ffb347" : "#d9f4fb";
      ctx.fillText(line, x + 52, y + 112 + idx * 29);
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "#2de2e6";
    ctx.font = "600 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Press ENTER or ESC to return", this.width / 2, y + h - 28);
    ctx.restore();
  }

  _drawTransitionOverlay(ctx, progression, levels) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 24, 0.82)";
    ctx.fillRect(0, 0, this.width, this.height);

    const lvl = levels[progression.transitionTargetLevel] || { name: "Coral Reef", bpm: 96 };
    const cx = this.width / 2;
    const cy = this.height / 2;

    ctx.textAlign = "center";
    ctx.fillStyle = "#2de2e6";
    ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`ENTERING REEF ${progression.transitionTargetLevel + 1}`, cx, cy - 36);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 50px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(lvl.name.toUpperCase(), cx, cy + 16);

    ctx.fillStyle = "#ff7f6b";
    ctx.font = "600 20px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(`${lvl.bpm} BPM`, cx, cy + 56);
    ctx.restore();
  }

  _drawMenuCard(ctx, title, subtitle, items, activeIndex, footer) {
    ctx.save();
    ctx.fillStyle = "rgba(4, 14, 26, 0.68)";
    ctx.fillRect(0, 0, this.width, this.height);

    const w = 540;
    const h = 190 + items.length * 48;
    const x = (this.width - w) / 2;
    const y = (this.height - h) / 2;

    ctx.fillStyle = "rgba(8, 28, 46, 0.94)";
    ctx.strokeStyle = "rgba(45, 226, 230, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 34px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(title, this.width / 2, y + 58);

    ctx.fillStyle = "#9be8f7";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(subtitle, this.width / 2, y + 90);

    items.forEach((label, idx) => {
      const selected = idx === activeIndex;
      const iy = y + 132 + idx * 48;
      const iw = 340;
      const ih = 38;

      ctx.fillStyle = selected
        ? "rgba(45, 226, 230, 0.22)"
        : "rgba(255, 255, 255, 0.04)";
      ctx.strokeStyle = selected
        ? "#2de2e6"
        : "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = selected ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(this.width / 2 - iw / 2, iy - ih / 2, iw, ih, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = selected ? "#ffffff" : "#cbe9f2";
      ctx.font = `${selected ? "700" : "500"} 18px 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(label, this.width / 2, iy + 6);
    });

    ctx.fillStyle = "#8bc8da";
    ctx.font = "500 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(footer, this.width / 2, y + h - 22);
    ctx.restore();
  }
}
