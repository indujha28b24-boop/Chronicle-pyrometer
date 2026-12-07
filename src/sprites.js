(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const FILAMENT_COLORS = {
    crimson: {
      id: 'crimson',
      name: 'Vermilion Flame',
      short: 'Flame',
      hex: '#c92a2a',
      dark: '#7c1414',
      light: '#ff8787',
      glow: 'rgba(201, 42, 42, 0.45)',
      rune: 'flame'
    },
    azure: {
      id: 'azure',
      name: 'Lapis Wave',
      short: 'Wave',
      hex: '#1971c2',
      dark: '#0e4273',
      light: '#74c0fc',
      glow: 'rgba(25, 113, 194, 0.45)',
      rune: 'wave'
    },
    emerald: {
      id: 'emerald',
      name: 'Verdigris Leaf',
      short: 'Leaf',
      hex: '#2b8a3e',
      dark: '#164d21',
      light: '#8ce99a',
      glow: 'rgba(43, 138, 62, 0.45)',
      rune: 'leaf'
    },
    amber: {
      id: 'amber',
      name: 'Saffron Sun',
      short: 'Sun',
      hex: '#d97706',
      dark: '#7c3f00',
      light: '#ffd43b',
      glow: 'rgba(217, 119, 6, 0.45)',
      rune: 'sun'
    },
    violet: {
      id: 'violet',
      name: 'Tyrian Star',
      short: 'Star',
      hex: '#6741d9',
      dark: '#3b2185',
      light: '#b197fc',
      glow: 'rgba(103, 65, 217, 0.45)',
      rune: 'star'
    },
    teal: {
      id: 'teal',
      name: 'Aether Moon',
      short: 'Moon',
      hex: '#099268',
      dark: '#04523a',
      light: '#63e6be',
      glow: 'rgba(9, 146, 104, 0.45)',
      rune: 'moon'
    }
  };

  class ManuscriptRenderer {
    constructor() {
      this.parchmentCache = null;
    }

    getColorInfo(colorId) {
      return FILAMENT_COLORS[colorId] || FILAMENT_COLORS.crimson;
    }

    buildParchmentCache() {
      const off = document.createElement('canvas');
      off.width = LOGICAL_WIDTH;
      off.height = LOGICAL_HEIGHT;
      const ctx = off.getContext('2d');

      // Base warm vellum gradient
      const bg = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.46,
        80,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.5,
        LOGICAL_WIDTH * 0.68
      );
      bg.addColorStop(0, '#f7ebd1');
      bg.addColorStop(0.6, '#eedbb4');
      bg.addColorStop(1, '#d7b987');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle parchment fibers and age speckles (deterministic pseudo-random)
      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      ctx.strokeStyle = 'rgba(120, 82, 40, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 220; i++) {
        const x = rand() * LOGICAL_WIDTH;
        const y = rand() * LOGICAL_HEIGHT;
        const len = 8 + rand() * 24;
        const ang = rand() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }

      for (let i = 0; i < 420; i++) {
        const x = rand() * LOGICAL_WIDTH;
        const y = rand() * LOGICAL_HEIGHT;
        const r = 0.6 + rand() * 1.8;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 74, 34, 0.06)' : 'rgba(255, 248, 230, 0.14)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint manuscript ruling lines
      ctx.strokeStyle = 'rgba(139, 98, 52, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 76; y < LOGICAL_HEIGHT - 36; y += 36) {
        ctx.beginPath();
        ctx.moveTo(36, y);
        ctx.lineTo(LOGICAL_WIDTH - 36, y);
        ctx.stroke();
      }

      // Ornate double manuscript border
      this.drawManuscriptFrame(ctx, 14, 14, LOGICAL_WIDTH - 28, LOGICAL_HEIGHT - 28);

      this.parchmentCache = off;
    }

    drawManuscriptFrame(ctx, x, y, w, h) {
      ctx.save();
      // Outer ink border
      ctx.strokeStyle = '#3d2614';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Gold inner trim
      ctx.strokeStyle = '#c89222';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

      // Inner crimson hairline
      ctx.strokeStyle = 'rgba(156, 34, 27, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 13, y + 13, w - 26, h - 26);

      // Corner illuminated rosettes
      const corners = [
        [x + 13, y + 13],
        [x + w - 13, y + 13],
        [x + 13, y + h - 13],
        [x + w - 13, y + h - 13]
      ];
      corners.forEach(([cx, cy]) => {
        ctx.fillStyle = '#9c221b';
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f2c94c';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f2c94c';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawBackground(ctx, inkRatio, time) {
      if (!this.parchmentCache) {
        this.buildParchmentCache();
      }
      ctx.drawImage(this.parchmentCache, 0, 0);

      // Fading marginalia ink illustrations around margins & center watermark
      this.drawFadingMarginalia(ctx, inkRatio, time);
    }

    drawFadingMarginalia(ctx, inkRatio, time) {
      const clamped = Math.max(0.03, Math.min(1, inkRatio));
      // Subtle flicker when ink is critically low
      const flicker = clamped < 0.25 ? 0.85 + 0.15 * Math.sin(time * 9) : 1;
      const alpha = clamped * 0.78 * flicker;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#3b2412';
      ctx.fillStyle = '#3b2412';

      // Center faint celestial astrolabe watermark
      ctx.save();
      ctx.translate(LOGICAL_WIDTH * 0.56, LOGICAL_HEIGHT * 0.5);
      ctx.rotate(time * 0.03);
      ctx.globalAlpha = alpha * 0.22;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 175, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 175, Math.sin(a) * 175);
        ctx.lineTo(Math.cos(a) * 210, Math.sin(a) * 210);
        ctx.stroke();
      }
      ctx.restore();

      // Top-right medieval sun & moon marginalia
      ctx.save();
      ctx.translate(1212, 72);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#7c4c12';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + time * 0.15;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
        ctx.stroke();
      }
      ctx.restore();

      // Bottom-left scroll flourish & ink quill emblem
      ctx.save();
      ctx.translate(58, 668);
      ctx.strokeStyle = '#4a2b13';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.quadraticCurveTo(0, -18, 22, -12);
      ctx.quadraticCurveTo(8, 2, -18, 12);
      ctx.stroke();
      ctx.restore();

      // Margin vine & rune inscriptions along top & bottom edges
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillStyle = 'rgba(59, 36, 18, 0.85)';
      ctx.textAlign = 'center';
      const inscription =
        inkRatio > 0.3
          ? '✦ IGNIS ET AQUA • CUSTODI COR FRAGILE • SIGILLUM ANTIQUUM ✦'
          : '✦ INK FADING • COMPLETE THE SEAL BEFORE THE SCRIPT VANISHES ✦';
      ctx.fillText(inscription, LOGICAL_WIDTH * 0.54, 42);

      // Decorative margin stars
      const stars = [
        [248, 52],
        [1050, 52],
        [248, 682],
        [1050, 682],
        [1238, 360]
      ];
      stars.forEach(([sx, sy]) => {
        this.drawStarGlyph(ctx, sx, sy, 8, '#8a5a18');
      });

      ctx.restore();
    }

    drawStarGlyph(ctx, x, y, r, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawRuneSymbol(ctx, rune, x, y, size, color, strokeColor) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.strokeStyle = strokeColor || '#2b1d12';
      ctx.lineWidth = 1.6;

      switch (rune) {
        case 'flame': {
          ctx.beginPath();
          ctx.moveTo(0, -size);
          ctx.quadraticCurveTo(size * 0.9, -size * 0.1, size * 0.65, size * 0.7);
          ctx.quadraticCurveTo(0, size * 1.05, -size * 0.65, size * 0.7);
          ctx.quadraticCurveTo(-size * 0.9, -size * 0.1, 0, -size);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'wave': {
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = color;
          for (let row = -1; row <= 1; row += 2) {
            ctx.beginPath();
            const oy = row * size * 0.34;
            ctx.moveTo(-size * 0.75, oy);
            ctx.quadraticCurveTo(-size * 0.35, oy - size * 0.45, 0, oy);
            ctx.quadraticCurveTo(size * 0.35, oy + size * 0.45, size * 0.75, oy);
            ctx.stroke();
          }
          break;
        }
        case 'leaf': {
          ctx.beginPath();
          ctx.moveTo(0, -size * 0.95);
          ctx.lineTo(size * 0.8, 0);
          ctx.lineTo(0, size * 0.95);
          ctx.lineTo(-size * 0.8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -size * 0.7);
          ctx.lineTo(0, size * 0.7);
          ctx.stroke();
          break;
        }
        case 'sun': {
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62);
            ctx.lineTo(Math.cos(a) * size * 0.95, Math.sin(a) * size * 0.95);
            ctx.stroke();
          }
          break;
        }
        case 'star': {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const rad = i % 2 === 0 ? size * 0.95 : size * 0.42;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'moon':
        default: {
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.82, 0.35 * Math.PI, 1.65 * Math.PI);
          ctx.quadraticCurveTo(size * 0.1, 0, Math.cos(0.35 * Math.PI) * size * 0.82, Math.sin(0.35 * Math.PI) * size * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    }

    drawConduits(ctx, kilns, links, time) {
      if (!links || links.length === 0) return;
      const byId = {};
      kilns.forEach((k) => {
        byId[k.id] = k;
      });

      links.forEach(([idA, idB]) => {
        const a = byId[idA];
        const b = byId[idB];
        if (!a || !b) return;

        const ax = a.x + a.w / 2;
        const ay = a.y + a.h / 2;
        const bx = b.x + b.w / 2;
        const by = b.y + b.h / 2;

        const hot = a.temperature > 65 || b.temperature > 65;
        const bothSealed = a.sealed && b.sealed;

        ctx.save();
        // Outer brass pipe
        ctx.strokeStyle = '#4e351e';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Inner conduit channel
        ctx.strokeStyle = bothSealed ? '#d49b27' : hot ? '#e03131' : '#8d6e47';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Animated energy pulse along pipe
        const t = (time * (hot ? 0.9 : 0.4)) % 1;
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        ctx.fillStyle = bothSealed ? '#ffe066' : hot ? '#ff6b6b' : '#f4d06f';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    drawTrayPanel(ctx, x, y, w, h, title) {
      ctx.save();
      ctx.fillStyle = 'rgba(227, 200, 152, 0.88)';
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();

      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.strokeStyle = '#d49b27';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
      ctx.stroke();

      ctx.fillStyle = '#3b2412';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + w / 2, y + 26);

      ctx.strokeStyle = 'rgba(90, 58, 30, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 34);
      ctx.lineTo(x + w - 16, y + 34);
      ctx.stroke();
      ctx.restore();
    }

    drawFilamentNode(ctx, node, state, time) {
      const info = this.getColorInfo(node.color);
      const { x, y, r } = node;
      const isSelected = state.selectedFilamentId === node.id;
      const isHovered = state.hoveredId === node.id;
      const isFocused = state.focusedId === node.id;
      const pulse = 1 + 0.06 * Math.sin(time * 5 + x * 0.05);

      ctx.save();
      // Glow halo
      if (isSelected || isHovered || isFocused) {
        const g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.75);
        g.addColorStop(0, info.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wooden/brass spool backing
      ctx.fillStyle = '#4a2f18';
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#ffd43b' : '#b8862b';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();

      // Glowing filament core
      const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, 2, x, y, r * pulse);
      grad.addColorStop(0, info.light);
      grad.addColorStop(0.55, info.hex);
      grad.addColorStop(1, info.dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Coiled filament sheen lines
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.65, -0.8, 1.4);
      ctx.stroke();

      // Rune symbol
      this.drawRuneSymbol(ctx, info.rune, x, y, r * 0.48, '#fff7e6', '#2b1d12');

      // Label underneath
      ctx.fillStyle = '#2b1d12';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.short.toUpperCase(), x, y + r + 18);

      // Keyboard / Selection reticle
      if (isSelected || isFocused) {
        this.drawFocusReticle(ctx, x, y, r + 10, isSelected ? '#ffd43b' : '#3b2412', time);
      }

      ctx.restore();
    }

    drawKiln(ctx, kiln, state, time) {
      const { x, y, w, h } = kiln;
      const shakeX = kiln.shakeTimer > 0 ? Math.sin(time * 55) * 4 : 0;
      const shakeY = kiln.shakeTimer > 0 ? Math.cos(time * 48) * 2 : 0;
      const overheat = !kiln.sealed && kiln.temperature >= 72;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Drop shadow
      ctx.fillStyle = 'rgba(43, 29, 18, 0.18)';
      this.roundRect(ctx, x + 5, y + 6, w, h, 16);
      ctx.fill();

      // Main medieval stone & brass kiln casing
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
      if (kiln.sealed) {
        bodyGrad.addColorStop(0, '#efe1bd');
        bodyGrad.addColorStop(1, '#d7be83');
      } else if (overheat) {
        bodyGrad.addColorStop(0, '#f3d1c2');
        bodyGrad.addColorStop(1, '#df9e85');
      } else {
        bodyGrad.addColorStop(0, '#ead8b7');
        bodyGrad.addColorStop(1, '#cfb382');
      }
      ctx.fillStyle = bodyGrad;
      this.roundRect(ctx, x, y, w, h, 16);
      ctx.fill();

      ctx.strokeStyle = kiln.sealed ? '#2b8a3e' : overheat ? '#b51d1d' : '#4a301a';
      ctx.lineWidth = kiln.sealed || overheat ? 3 : 2.5;
      ctx.stroke();

      // Inner brass trim & corner rivets
      ctx.strokeStyle = '#c89222';
      ctx.lineWidth = 1.4;
      this.roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 12);
      ctx.stroke();

      const rivets = [
        [x + 14, y + 14],
        [x + w - 14, y + 14],
        [x + 14, y + h - 14],
        [x + w - 14, y + h - 14]
      ];
      ctx.fillStyle = '#9c6f1d';
      rivets.forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Kiln header title & status badge
      ctx.fillStyle = '#2b1d12';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(kiln.name, x + 22, y + 26);

      const statusText = kiln.sealed ? 'SEALED' : overheat ? 'OVERHEAT!' : kiln.allMatched ? 'PULL LEVER' : 'ACTIVE';
      const statusColor = kiln.sealed ? '#2b8a3e' : overheat ? '#c92a2a' : kiln.allMatched ? '#b86e00' : '#5a3a1e';
      ctx.fillStyle = statusColor;
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(statusText, x + w - 22, y + 26);

      // Thermometer column (left side inside kiln)
      this.drawThermometer(ctx, x + 20, y + 42, 18, h - 62, kiln.temperature, kiln.sealed, time);

      // Fragile Core Crystal chamber (upper-middle)
      const coreX = x + 84;
      const coreY = y + 84;
      this.drawFragileCore(ctx, coreX, coreY, 27, kiln.coreHealth, kiln.temperature, kiln.sealed, time);

      // Target Sockets area (right side of kiln)
      kiln.targets.forEach((target) => {
        this.drawTargetSocket(ctx, target, kiln, state, time);
      });

      ctx.restore();
    }

    drawThermometer(ctx, x, y, w, h, temp, sealed, time) {
      ctx.save();
      // Glass tube backing
      ctx.fillStyle = '#3b2412';
      this.roundRect(ctx, x, y, w, h, 8);
      ctx.fill();

      const innerPad = 3;
      const ih = h - innerPad * 2;
      const ratio = Math.max(0, Math.min(1, temp / 100));
      const fillH = ih * ratio;

      // Safe zone indicator band (25% - 60%)
      ctx.fillStyle = 'rgba(43, 138, 62, 0.25)';
      ctx.fillRect(x + innerPad, y + innerPad + ih * 0.4, w - innerPad * 2, ih * 0.35);

      // Mercury/alchemical fill
      const fillGrad = ctx.createLinearGradient(x, y + h, x, y);
      fillGrad.addColorStop(0, '#f59f00');
      fillGrad.addColorStop(0.6, '#e8590c');
      fillGrad.addColorStop(1, '#c92a2a');
      ctx.fillStyle = sealed ? '#37b24d' : fillGrad;
      ctx.fillRect(x + innerPad, y + innerPad + (ih - fillH), w - innerPad * 2, fillH);

      // Danger line at 75%
      const dangerY = y + innerPad + ih * 0.25;
      ctx.strokeStyle = '#ff8787';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 2, dangerY);
      ctx.lineTo(x + w + 2, dangerY);
      ctx.stroke();

      // Temperature numeric readout
      ctx.fillStyle = temp >= 75 && !sealed ? '#a81c1c' : '#2b1d12';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(temp) + '°', x + w / 2, y + h + 13);
      ctx.restore();
    }

    drawFragileCore(ctx, x, y, r, health, temp, sealed, time) {
      ctx.save();
      const ratio = Math.max(0, Math.min(1, health / 100));
      const danger = !sealed && temp >= 75;

      // Chamber ring
      ctx.fillStyle = '#2d1c10';
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = danger ? '#ff6b6b' : '#c89222';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Crystal facet
      const pulse = danger ? 1 + 0.06 * Math.sin(time * 12) : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);

      const coreGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, r);
      if (sealed) {
        coreGrad.addColorStop(0, '#e6fcf5');
        coreGrad.addColorStop(0.6, '#20c997');
        coreGrad.addColorStop(1, '#087f5b');
      } else if (ratio > 0.6) {
        coreGrad.addColorStop(0, '#e7f5ff');
        coreGrad.addColorStop(0.55, '#4dabf7');
        coreGrad.addColorStop(1, '#1864ab');
      } else if (ratio > 0.3) {
        coreGrad.addColorStop(0, '#fff3bf');
        coreGrad.addColorStop(0.55, '#fab005');
        coreGrad.addColorStop(1, '#d9480f');
      } else {
        coreGrad.addColorStop(0, '#ffe3e3');
        coreGrad.addColorStop(0.55, '#ff6b6b');
        coreGrad.addColorStop(1, '#a51111');
      }

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * r * 0.88;
        const py = Math.sin(a) * r * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Procedural fracture cracks as health drops
      if (ratio < 0.85) {
        ctx.strokeStyle = '#2b0909';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, -12);
        ctx.lineTo(1, -2);
        ctx.lineTo(-4, 9);
        if (ratio < 0.55) {
          ctx.moveTo(1, -2);
          ctx.lineTo(13, 6);
          ctx.moveTo(-12, 4);
          ctx.lineTo(5, 14);
        }
        if (ratio < 0.3) {
          ctx.moveTo(-2, -16);
          ctx.lineTo(10, -8);
          ctx.moveTo(6, -12);
          ctx.lineTo(-10, 14);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Core health bar underneath
      const barW = 58;
      const barH = 7;
      const bx = x - barW / 2;
      const by = y + r + 12;
      ctx.fillStyle = '#3b2412';
      this.roundRect(ctx, bx, by, barW, barH, 3);
      ctx.fill();
      ctx.fillStyle = ratio > 0.5 ? '#2b8a3e' : ratio > 0.25 ? '#e67700' : '#c92a2a';
      this.roundRect(ctx, bx + 1, by + 1, Math.max(0, (barW - 2) * ratio), barH - 2, 2);
      ctx.fill();

      ctx.fillStyle = '#2b1d12';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CORE ' + Math.ceil(health) + '%', x, by + 19);
      ctx.restore();
    }

    drawTargetSocket(ctx, target, kiln, state, time) {
      const info = this.getColorInfo(target.color);
      const { x, y, r, matched, lockedByOrder, orderIndex, wrongFlash } = target;
      const isHovered = state.hoveredId === target.id;
      const isFocused = state.focusedId === target.id;

      ctx.save();

      // Socket brass bezel
      ctx.fillStyle = matched ? info.dark : '#362211';
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = wrongFlash > 0 ? '#ff4d4d' : matched ? '#ffd43b' : info.hex;
      ctx.lineWidth = matched || isHovered ? 3 : 2.2;
      ctx.stroke();

      if (matched) {
        // Seated glowing filament
        const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, r);
        grad.addColorStop(0, info.light);
        grad.addColorStop(0.6, info.hex);
        grad.addColorStop(1, info.dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.fill();

        this.drawRuneSymbol(ctx, info.rune, x, y, r * 0.48, '#fff7e6', '#2b1d12');
      } else {
        // Empty target socket showing faint target color & rune outline
        ctx.fillStyle = 'rgba(247, 235, 209, 0.16)';
        ctx.beginPath();
        ctx.arc(x, y, r - 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = lockedByOrder ? 0.35 : 0.78;
        this.drawRuneSymbol(ctx, info.rune, x, y, r * 0.45, info.hex, '#1f1208');
        ctx.globalAlpha = 1;

        if (lockedByOrder) {
          // Small lock / sequence chain indicator
          ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f2c94c';
          ctx.font = 'bold 11px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('LOCK', x, y);
        }
      }

      // Optional sequence badge (I, II, III)
      if (orderIndex !== null && orderIndex !== undefined) {
        const romans = ['I', 'II', 'III', 'IV'];
        ctx.fillStyle = matched ? '#2b8a3e' : '#3b2412';
        ctx.beginPath();
        ctx.arc(x + r - 2, y - r + 2, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f2c94c';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#fff5d6';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(romans[orderIndex] || String(orderIndex + 1), x + r - 2, y - r + 2.5);
      }

      if (isHovered || isFocused) {
        this.drawFocusReticle(ctx, x, y, r + 9, state.selectedFilamentId ? '#ffd43b' : '#3b2412', time);
      }

      ctx.restore();
    }

    drawLever(ctx, lever, state, time) {
      const { x, y, r, pulled, submerged, ready, label, kind, cooldown, maxCooldown } = lever;
      const isHovered = state.hoveredId === lever.id;
      const isFocused = state.focusedId === lever.id;

      ctx.save();

      // Base mounting plate
      ctx.fillStyle = submerged ? '#244554' : '#4a2f18';
      this.roundRect(ctx, x - 30, y - 22, 60, 44, 10);
      ctx.fill();

      ctx.strokeStyle = submerged
        ? '#66a3be'
        : ready && !pulled
          ? '#ffd43b'
          : pulled
            ? '#37b24d'
            : '#b8862b';
      ctx.lineWidth = ready && !pulled ? 3 : 2;
      ctx.stroke();

      // Ready pulse halo
      if (ready && !pulled && !submerged) {
        const glowAlpha = 0.25 + 0.2 * Math.sin(time * 6);
        ctx.strokeStyle = `rgba(255, 212, 59, ${glowAlpha})`;
        ctx.lineWidth = 6;
        this.roundRect(ctx, x - 34, y - 26, 68, 52, 12);
        ctx.stroke();
      }

      // Lever arm angle
      const angle = pulled ? 0.55 : -0.55;
      ctx.save();
      ctx.translate(x, y + 6);
      ctx.rotate(angle);
      ctx.fillStyle = submerged ? '#607d8b' : '#c89222';
      ctx.fillRect(-3.5, -24, 7, 24);
      ctx.fillStyle = submerged ? '#455a64' : pulled ? '#2b8a3e' : kind === 'sluice' ? '#1971c2' : '#a8241c';
      ctx.beginPath();
      ctx.arc(0, -25, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b1d12';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Cooldown ring for Sluice Drain Lever
      if (kind === 'sluice' && cooldown > 0 && maxCooldown > 0) {
        const frac = cooldown / maxCooldown;
        ctx.strokeStyle = '#74c0fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - frac));
        ctx.stroke();
      }

      // Label below
      ctx.fillStyle = submerged ? '#0c3547' : '#2b1d12';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 36);

      if (submerged) {
        ctx.fillStyle = '#e7f5ff';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.fillText('SUBMERGED', x, y - 28);
      } else if (ready && !pulled) {
        ctx.fillStyle = '#9c221b';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.fillText('PULL!', x, y - 28);
      } else if (kind === 'sluice' && cooldown > 0) {
        ctx.fillStyle = '#1971c2';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.fillText(Math.ceil(cooldown) + 's', x, y - 28);
      }

      if (isHovered || isFocused) {
        this.drawFocusReticle(ctx, x, y, r + 10, submerged ? '#74c0fc' : '#ffd43b', time);
      }

      ctx.restore();
    }

    drawWater(ctx, waterY, nextWaterY, waterLevel, maxWaterLevel, time) {
      // Draw subtle next-tide warning line if water can rise further
      if (waterLevel < maxWaterLevel && nextWaterY < LOGICAL_HEIGHT - 10) {
        ctx.save();
        ctx.strokeStyle = 'rgba(25, 113, 194, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(22, nextWaterY);
        ctx.lineTo(LOGICAL_WIDTH - 22, nextWaterY);
        ctx.stroke();

        ctx.fillStyle = 'rgba(18, 76, 130, 0.78)';
        ctx.font = 'bold 10px Georgia, serif';
        ctx.textAlign = 'right';
        ctx.fillText('NEXT TIDE ▲', LOGICAL_WIDTH - 34, nextWaterY - 5);
        ctx.restore();
      }

      if (waterY >= LOGICAL_HEIGHT - 2) return;

      ctx.save();
      // Clip inside manuscript inner border
      ctx.beginPath();
      ctx.rect(22, 22, LOGICAL_WIDTH - 44, LOGICAL_HEIGHT - 44);
      ctx.clip();

      // Back wave
      ctx.fillStyle = 'rgba(22, 88, 126, 0.34)';
      ctx.beginPath();
      ctx.moveTo(20, LOGICAL_HEIGHT);
      for (let wx = 20; wx <= LOGICAL_WIDTH - 20; wx += 24) {
        const wy = waterY + Math.sin(wx * 0.018 + time * 2.4) * 5;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(LOGICAL_WIDTH - 20, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Front translucent water body
      const wGrad = ctx.createLinearGradient(0, waterY, 0, LOGICAL_HEIGHT);
      wGrad.addColorStop(0, 'rgba(32, 118, 162, 0.42)');
      wGrad.addColorStop(1, 'rgba(12, 49, 74, 0.62)');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(20, LOGICAL_HEIGHT);
      for (let wx = 20; wx <= LOGICAL_WIDTH - 20; wx += 20) {
        const wy = waterY + Math.cos(wx * 0.022 - time * 3.1) * 4.5 + 2;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(LOGICAL_WIDTH - 20, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Foam crest highlight
      ctx.strokeStyle = 'rgba(215, 244, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let wx = 20; wx <= LOGICAL_WIDTH - 20; wx += 20) {
        const wy = waterY + Math.cos(wx * 0.022 - time * 3.1) * 4.5 + 2;
        if (wx === 20) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // Rising bubbles
      ctx.fillStyle = 'rgba(220, 246, 255, 0.45)';
      const depth = LOGICAL_HEIGHT - waterY;
      for (let i = 0; i < 16; i++) {
        const bx = 60 + ((i * 79) % (LOGICAL_WIDTH - 120));
        const by = LOGICAL_HEIGHT - ((time * 28 + i * 37) % Math.max(16, depth));
        if (by > waterY + 8) {
          ctx.beginPath();
          ctx.arc(bx + Math.sin(time * 3 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    drawDragStrand(ctx, fromX, fromY, toX, toY, colorId, time) {
      const info = this.getColorInfo(colorId);
      ctx.save();
      ctx.strokeStyle = info.glow;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const midX = (fromX + toX) / 2;
      const midY = (fromY + toY) / 2 + Math.sin(time * 8) * 8;
      ctx.moveTo(fromX, fromY);
      ctx.quadraticCurveTo(midX, midY, toX, toY);
      ctx.stroke();

      ctx.strokeStyle = info.light;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.quadraticCurveTo(midX, midY, toX, toY);
      ctx.stroke();

      // Glowing tip orb
      ctx.fillStyle = info.hex;
      ctx.beginPath();
      ctx.arc(toX, toY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff7e6';
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawRuneSymbol(ctx, info.rune, toX, toY, 7, '#fff7e6', '#2b1d12');
      ctx.restore();
    }

    drawFinalSeal(ctx, finalSeal, state, time) {
      if (!finalSeal || !finalSeal.active) return;

      const cx = finalSeal.cx;
      const cy = finalSeal.cy;
      const radius = finalSeal.radius;

      ctx.save();
      // Soft parchment veil behind the seal mandala
      ctx.fillStyle = 'rgba(244, 229, 194, 0.86)';
      ctx.fillRect(28, 28, LOGICAL_WIDTH - 56, LOGICAL_HEIGHT - 56);

      // Rotating outer astrolabe rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.2);
      ctx.strokeStyle = '#c89222';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Banner prompt
      ctx.fillStyle = '#3b2412';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ACTIVATE THE ANCIENT PARCHMENT SEAL', cx, 92);
      ctx.font = 'italic 15px Georgia, serif';
      ctx.fillStyle = '#7c2d12';
      const hint =
        finalSeal.step < 4
          ? `Click or press Space on Seal Rune ${['I', 'II', 'III', 'IV'][finalSeal.step]} in clockwise order`
          : 'All four runes aligned! Stamp the Central Wax Seal!';
      ctx.fillText(hint, cx, 120);

      // Draw connecting gold lines for completed runes
      ctx.strokeStyle = '#d49b27';
      ctx.lineWidth = 3;
      for (let i = 0; i < finalSeal.nodes.length; i++) {
        const node = finalSeal.nodes[i];
        if (node.activated) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(node.x, node.y);
          ctx.stroke();
        }
      }

      // Draw 4 outer rune seal nodes
      finalSeal.nodes.forEach((node, idx) => {
        const info = this.getColorInfo(node.color);
        const isNext = idx === finalSeal.step;
        const isHovered = state.hoveredId === node.id;
        const isFocused = state.focusedId === node.id;

        ctx.save();
        if (isNext) {
          const glowR = node.r + 14 + Math.sin(time * 7) * 4;
          ctx.fillStyle = 'rgba(242, 201, 76, 0.35)';
          ctx.beginPath();
          ctx.arc(node.x, node.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = node.activated ? info.hex : '#3b2412';
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = node.activated ? '#ffd43b' : isNext ? '#ffd43b' : '#b8862b';
        ctx.lineWidth = isNext ? 3.5 : 2;
        ctx.stroke();

        this.drawRuneSymbol(ctx, info.rune, node.x, node.y, node.r * 0.45, node.activated ? '#fff7e6' : info.light, '#2b1d12');

        ctx.fillStyle = '#2b1d12';
        ctx.font = 'bold 14px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(['I', 'II', 'III', 'IV'][idx], node.x, node.y + node.r + 18);

        if (isHovered || isFocused) {
          this.drawFocusReticle(ctx, node.x, node.y, node.r + 9, '#ffd43b', time);
        }
        ctx.restore();
      });

      // Central Wax Seal Stamp
      const centerReady = finalSeal.step >= 4;
      const centerHovered = state.hoveredId === finalSeal.centerNode.id;
      const centerFocused = state.focusedId === finalSeal.centerNode.id;
      const cr = finalSeal.centerNode.r;

      ctx.save();
      if (centerReady) {
        ctx.fillStyle = `rgba(201, 42, 42, ${0.25 + 0.15 * Math.sin(time * 8)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, cr + 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerReady ? '#9c221b' : '#6c5338';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = centerReady ? '#ffd43b' : '#b8862b';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = '#fff5d6';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(centerReady ? 'STAMP SEAL' : 'LOCKED', cx, cy);

      if (centerHovered || centerFocused) {
        this.drawFocusReticle(ctx, cx, cy, cr + 10, '#ffd43b', time);
      }
      ctx.restore();

      ctx.restore();
    }

    drawFocusReticle(ctx, x, y, r, color, time) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawTutorialBanner(ctx, text, time) {
      if (!text) return;
      ctx.save();
      const bw = 720;
      const bh = 42;
      const bx = (LOGICAL_WIDTH - bw) / 2 + 60;
      const by = LOGICAL_HEIGHT - 66;

      ctx.fillStyle = 'rgba(250, 238, 210, 0.94)';
      this.roundRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = '#9c221b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#2b1d12';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw / 2, by + bh / 2);
      ctx.restore();
    }

    drawMenuBackdrop(ctx, time) {
      if (!this.parchmentCache) {
        this.buildParchmentCache();
      }
      ctx.drawImage(this.parchmentCache, 0, 0);

      // Slow rotating alchemical astrolabe & floating glowing embers
      ctx.save();
      ctx.translate(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
      ctx.rotate(time * 0.08);
      ctx.strokeStyle = 'rgba(200, 146, 34, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 210, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const rx = Math.cos(a) * 235;
        const ry = Math.sin(a) * 235;
        const colorKeys = Object.keys(FILAMENT_COLORS);
        const info = FILAMENT_COLORS[colorKeys[i % colorKeys.length]];
        ctx.fillStyle = info.glow;
        ctx.beginPath();
        ctx.arc(rx, ry, 18, 0, Math.PI * 2);
        ctx.fill();
        this.drawRuneSymbol(ctx, info.rune, rx, ry, 10, info.hex, '#2b1d12');
      }
      ctx.restore();

      // Gentle floating gold motes
      for (let i = 0; i < 24; i++) {
        const mx = (i * 137 + time * 14) % LOGICAL_WIDTH;
        const my = LOGICAL_HEIGHT - ((i * 89 + time * (18 + (i % 5) * 4)) % LOGICAL_HEIGHT);
        ctx.fillStyle = 'rgba(212, 155, 39, 0.38)';
        ctx.beginPath();
        ctx.arc(mx, my, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  PG.LOGICAL_WIDTH = LOGICAL_WIDTH;
  PG.LOGICAL_HEIGHT = LOGICAL_HEIGHT;
  PG.FILAMENT_COLORS = FILAMENT_COLORS;
  PG.ManuscriptRenderer = ManuscriptRenderer;
})(window);
