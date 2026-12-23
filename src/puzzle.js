(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  class PuzzleSession {
    constructor(levelConfig, audio) {
      this.level = levelConfig;
      this.audio = audio;

      this.time = 0;
      this.ink = 100;
      this.inkDrainRate = 100 / levelConfig.inkDuration;

      this.waterLevel = 0;
      this.maxWaterLevel = levelConfig.waterLevels.length - 1;
      this.waterTimer = 0;
      this.waterY = levelConfig.waterLevels[0];
      this.targetWaterY = levelConfig.waterLevels[0];

      this.score = 0;
      this.streak = 0;
      this.mistakes = 0;
      this.matchedCount = 0;
      this.totalTargets = 0;

      this.selectedFilamentId = null;
      this.dragging = false;
      this.dragX = 0;
      this.dragY = 0;
      this.hoveredId = null;
      this.focusedId = null;

      this.statusMessage = '';
      this.statusTimer = 0;

      this.particles = [];
      this.outcome = null; // null | { type: 'win' | 'lose', reason: string }

      this.filaments = [];
      this.kilns = [];
      this.levers = [];
      this.sluiceLever = null;
      this.finalSeal = null;

      this.setupBoard();
    }

    setupBoard() {
      // Build filament loom spools along left panel (x=115, y=125..595)
      const colors = this.level.colors;
      const trayTop = 130;
      const trayBottom = 590;
      const step = colors.length > 1 ? (trayBottom - trayTop) / (colors.length - 1) : 0;

      this.filaments = colors.map((colorId, idx) => ({
        id: 'fil_' + colorId,
        type: 'filament',
        color: colorId,
        x: 115,
        y: colors.length === 1 ? 360 : Math.round(trayTop + idx * step),
        r: 29
      }));

      // Build kilns, target sockets, and levers
      this.kilns = this.level.kilns.map((kCfg) => {
        const targets = kCfg.targets.map((tCfg, tIdx) => ({
          id: kCfg.id + '_t_' + tIdx,
          type: 'target',
          kilnId: kCfg.id,
          color: tCfg.color,
          x: kCfg.x + tCfg.rx,
          y: kCfg.y + tCfg.ry,
          r: 25,
          matched: false,
          wrongFlash: 0,
          orderIndex: kCfg.sequenced ? tIdx : null,
          lockedByOrder: kCfg.sequenced ? tIdx > 0 : false
        }));
        this.totalTargets += targets.length;

        const lever = {
          id: 'lev_' + kCfg.id,
          type: 'lever',
          kind: 'kiln',
          kilnId: kCfg.id,
          x: kCfg.lever.x,
          y: kCfg.lever.y,
          r: 30,
          label: kCfg.lever.label,
          pulled: false,
          ready: false,
          submerged: false,
          cooldown: 0,
          maxCooldown: 0
        };
        this.levers.push(lever);

        return {
          id: kCfg.id,
          name: kCfg.name,
          x: kCfg.x,
          y: kCfg.y,
          w: kCfg.w,
          h: kCfg.h,
          temperature: kCfg.startTemp,
          heatRate: kCfg.heatRate,
          coreHealth: 100,
          sequenced: Boolean(kCfg.sequenced),
          allMatched: false,
          sealed: false,
          shakeTimer: 0,
          targets: targets,
          lever: lever
        };
      });

      // Sluice Drain Valve if enabled
      if (this.level.hasSluice && this.level.sluicePos) {
        this.sluiceLever = {
          id: 'lev_sluice',
          type: 'lever',
          kind: 'sluice',
          kilnId: null,
          x: this.level.sluicePos.x,
          y: this.level.sluicePos.y,
          r: 30,
          label: 'SLUICE DRAIN',
          pulled: false,
          ready: false,
          submerged: false,
          cooldown: 0,
          maxCooldown: this.level.sluiceCooldown || 6
        };
        this.levers.push(this.sluiceLever);
      }

      // Final Ancient Seal structure for Level 4
      if (this.level.hasFinalSeal) {
        const cx = 660;
        const cy = 375;
        const radius = 155;
        const sealColors = ['crimson', 'azure', 'emerald', 'amber'];
        const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
        this.finalSeal = {
          active: false,
          cx: cx,
          cy: cy,
          radius: radius,
          step: 0,
          nodes: sealColors.map((col, idx) => ({
            id: 'seal_node_' + idx,
            type: 'sealNode',
            index: idx,
            color: col,
            x: cx + Math.cos(angles[idx]) * radius,
            y: cy + Math.sin(angles[idx]) * radius,
            r: 34,
            activated: false
          })),
          centerNode: {
            id: 'seal_center',
            type: 'sealCenter',
            x: cx,
            y: cy,
            r: 48
          }
        };
      }

      // Default keyboard focus on first filament
      if (this.filaments.length > 0) {
        this.focusedId = this.filaments[0].id;
      }
    }

    setStatus(msg, duration) {
      this.statusMessage = msg;
      this.statusTimer = duration || 3.0;
    }

    getTutorialPrompt() {
      const steps = this.level.tutorialSteps;
      if (!steps || steps.length === 0) return this.statusTimer > 0 ? this.statusMessage : '';
      if (this.statusTimer > 0 && this.statusMessage) return this.statusMessage;
      const k1 = this.kilns[0];
      if (!k1) return '';
      if (k1.allMatched && !k1.sealed) return steps[2];
      if (this.matchedCount > 0) return steps[1];
      return steps[0];
    }

    update(dt) {
      if (this.outcome) return;
      if (!Number.isFinite(dt) || dt <= 0) return;

      this.time += dt;
      if (this.statusTimer > 0) {
        this.statusTimer = Math.max(0, this.statusTimer - dt);
      }

      // 1. Marginalia Ink decay
      this.ink = Math.max(0, this.ink - this.inkDrainRate * dt);
      if (this.ink <= 0) {
        this.triggerOutcome('lose', 'Marginalia ink completely faded before the seal was restored.');
        return;
      }

      // 2. Rising water timer & smooth interpolation
      if (this.waterLevel < this.maxWaterLevel) {
        this.waterTimer += dt;
        if (this.waterTimer >= this.level.waterInterval) {
          this.waterTimer -= this.level.waterInterval;
          this.waterLevel++;
          this.targetWaterY = this.level.waterLevels[this.waterLevel];
          this.audio.playWaterRise();
          this.spawnParticles(640, this.targetWaterY, '#74c0fc', 16, 75);
          this.setStatus('Tidewater rises! Lower levers risk submersion.', 2.6);
        }
      }
      this.waterY += (this.targetWaterY - this.waterY) * Math.min(1, dt * 3.5);

      // Update lever submersion & cooldowns
      this.levers.forEach((lev) => {
        lev.submerged = this.waterY <= lev.y + 8;
        if (lev.cooldown > 0) {
          lev.cooldown = Math.max(0, lev.cooldown - dt);
        }
        if (lev.kind === 'sluice') {
          lev.ready = this.waterLevel > 0 && lev.cooldown <= 0;
        }
      });

      // 3. Kiln thermal simulation & fragile core damage
      const kilnById = {};
      this.kilns.forEach((k) => {
        kilnById[k.id] = k;
      });

      for (let i = 0; i < this.kilns.length; i++) {
        const kiln = this.kilns[i];
        if (kiln.shakeTimer > 0) kiln.shakeTimer = Math.max(0, kiln.shakeTimer - dt);

        kiln.targets.forEach((t) => {
          if (t.wrongFlash > 0) t.wrongFlash = Math.max(0, t.wrongFlash - dt);
        });

        if (kiln.sealed) {
          // Sealed kilns cool gently toward safe 34 degrees
          kiln.temperature += (34 - kiln.temperature) * Math.min(1, dt * 1.4);
          continue;
        }

        // Thermal coupling from interconnected hot kilns
        let conduitHeat = 0;
        if (this.level.conduits) {
          this.level.conduits.forEach(([a, b]) => {
            const otherId = a === kiln.id ? b : b === kiln.id ? a : null;
            if (otherId && kilnById[otherId] && !kilnById[otherId].sealed && kilnById[otherId].temperature > 65) {
              conduitHeat += 0.55;
            }
          });
        }

        // During Level 4 final seal sequence, pause further kiln heating so player finishes seal cleanly
        if (!this.finalSeal || !this.finalSeal.active) {
          kiln.temperature = Math.min(100, kiln.temperature + (kiln.heatRate + conduitHeat) * dt);
        }

        // Overheat damages Fragile Core
        if (kiln.temperature >= 75) {
          this.audio.playOverheat();
          const severity = 1 + (kiln.temperature - 75) / 20;
          kiln.coreHealth = Math.max(0, kiln.coreHealth - this.level.coreDamageRate * severity * dt);
          if (Math.random() < dt * 7) {
            this.spawnParticles(kiln.x + 84, kiln.y + 62, '#ff8787', 1, 35);
          }
          if (kiln.coreHealth <= 0) {
            this.triggerOutcome('lose', kiln.name + "'s fragile core melted from overheating!");
            return;
          }
        }
      }

      // 4. Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
      }
    }

    spawnParticles(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.7) * (speed || 90);
        this.particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 20,
          size: 3 + Math.random() * 3.5,
          color: color,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85
        });
      }
    }

    findEntityAt(px, py) {
      if (this.finalSeal && this.finalSeal.active) {
        for (let i = 0; i < this.finalSeal.nodes.length; i++) {
          const n = this.finalSeal.nodes[i];
          if (Math.hypot(px - n.x, py - n.y) <= n.r + 6) return n;
        }
        const c = this.finalSeal.centerNode;
        if (Math.hypot(px - c.x, py - c.y) <= c.r + 6) return c;
        return null;
      }

      for (let i = 0; i < this.filaments.length; i++) {
        const f = this.filaments[i];
        if (Math.hypot(px - f.x, py - f.y) <= f.r + 8) return f;
      }

      for (let i = 0; i < this.levers.length; i++) {
        const l = this.levers[i];
        if (Math.abs(px - l.x) <= 34 && Math.abs(py - l.y) <= 28) return l;
      }

      for (let i = 0; i < this.kilns.length; i++) {
        const k = this.kilns[i];
        for (let j = 0; j < k.targets.length; j++) {
          const t = k.targets[j];
          if (Math.hypot(px - t.x, py - t.y) <= t.r + 7) return t;
        }
      }
      return null;
    }

    getEntityById(id) {
      if (!id) return null;
      if (this.finalSeal && this.finalSeal.active) {
        if (this.finalSeal.centerNode.id === id) return this.finalSeal.centerNode;
        return this.finalSeal.nodes.find((n) => n.id === id) || null;
      }
      const f = this.filaments.find((item) => item.id === id);
      if (f) return f;
      const l = this.levers.find((item) => item.id === id);
      if (l) return l;
      for (let i = 0; i < this.kilns.length; i++) {
        const t = this.kilns[i].targets.find((item) => item.id === id);
        if (t) return t;
      }
      return null;
    }

    getInteractiveElements() {
      if (this.finalSeal && this.finalSeal.active) {
        return [...this.finalSeal.nodes, this.finalSeal.centerNode];
      }
      const list = [...this.filaments];
      this.kilns.forEach((k) => {
        k.targets.forEach((t) => {
          if (!t.matched) list.push(t);
        });
      });
      this.levers.forEach((l) => {
        if (l.kind === 'sluice' || !l.pulled) list.push(l);
      });
      return list;
    }

    moveFocus(dx, dy) {
      const items = this.getInteractiveElements();
      if (items.length === 0) return;

      const current = items.find((item) => item.id === this.focusedId) || items[0];

      let best = null;
      let bestScore = Infinity;

      for (let i = 0; i < items.length; i++) {
        const cand = items[i];

        if (cand.id === current.id) continue;

        const vx = cand.x - current.x;
        const vy = cand.y - current.y;
        const proj = vx * dx + vy * dy;

        if (proj <= 10) continue;

        const perp = Math.abs(vx * dy - vy * dx);
        const score = proj + perp * 2.1;

        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }

      // Wrap-around navigation
      if (!best) {
        let wrapScore = -Infinity;

        for (let i = 0; i < items.length; i++) {
          const cand = items[i];

          if (cand.id === current.id) continue;

          const vx = cand.x - current.x;
          const vy = cand.y - current.y;
          const proj = vx * dx + vy * dy;

          if (proj >= -10) continue;

          const perp = Math.abs(vx * dy - vy * dx);
          const score = proj - perp * 2.1;

          if (score > wrapScore) {
            wrapScore = score;
            best = cand;
          }
        }
      }

      this.focusedId = best ? best.id : items[0].id;
    }

    activateEntity(entity, viaDrag) {
      if (!entity || this.outcome) return;

      if (entity.type === 'filament') {
        if (this.selectedFilamentId === entity.id && !viaDrag) {
          this.selectedFilamentId = null;
        } else {
          this.selectedFilamentId = entity.id;
          this.audio.playSelect();
        }
        return;
      }

      if (entity.type === 'target') {
        this.attemptMatch(entity);
        return;
      }

      if (entity.type === 'lever') {
        this.pullLever(entity);
        return;
      }

      if (entity.type === 'sealNode') {
        this.activateSealNode(entity);
        return;
      }

      if (entity.type === 'sealCenter') {
        this.activateSealCenter();
      }
    }

    attemptMatch(target) {
      if (!this.selectedFilamentId) {
        this.setStatus('Select a colored filament from the left loom first!', 2.2);
        return;
      }
      if (target.matched) return;

      if (target.lockedByOrder) {
        this.audio.playMatchWrong();
        target.wrongFlash = 0.35;
        this.setStatus('Follow the Roman numeral sequence (I → II → III)!', 2.4);
        return;
      }

      const filament = this.filaments.find((f) => f.id === this.selectedFilamentId);
      const kiln = this.kilns.find((k) => k.id === target.kilnId);
      if (!filament || !kiln) return;

      if (filament.color === target.color) {
        target.matched = true;
        this.matchedCount++;
        this.streak++;
        this.score += 150 + Math.min(150, (this.streak - 1) * 25);

        // Unlock next sequenced target on this kiln
        if (kiln.sequenced) {
          const nextTarget = kiln.targets.find((t) => !t.matched);
          if (nextTarget) nextTarget.lockedByOrder = false;
        }

        // Stabilize / cool temperature on correct match
        kiln.temperature = Math.max(20, kiln.temperature - 15);
        const info = PG.FILAMENT_COLORS[target.color];
        this.spawnParticles(target.x, target.y, info ? info.light : '#ffd43b', 18, 110);
        this.audio.playMatchCorrect();

        if (kiln.targets.every((t) => t.matched)) {
          kiln.allMatched = true;
          kiln.lever.ready = true;
          this.setStatus(kiln.name + ' matched! Pull its Control Lever to seal!', 3.0);
          // Move keyboard focus directly to the newly ready lever for crisp flow
          this.focusedId = kiln.lever.id;
        } else {
          this.setStatus('Aligned ' + (info ? info.name : target.color) + '! Kiln cooled.', 1.8);
        }

        this.selectedFilamentId = null;
        this.dragging = false;
      } else {
        // Wrong color match!
        this.mistakes++;
        this.streak = 0;
        this.score = Math.max(0, this.score - 25);
        kiln.temperature = Math.min(100, kiln.temperature + 18);
        kiln.shakeTimer = 0.35;
        target.wrongFlash = 0.45;
        this.spawnParticles(target.x, target.y, '#ff4d4d', 14, 95);
        this.audio.playMatchWrong();
        this.setStatus('Mismatch! Kiln temperature spiked!', 2.2);
        this.selectedFilamentId = null;
        this.dragging = false;
      }
    }

    pullLever(lever) {
      if (lever.submerged) {
        this.audio.playSubmergedSplash();
        this.spawnParticles(lever.x, lever.y, '#74c0fc', 12, 70);
        this.setStatus(
          this.sluiceLever
            ? 'Lever submerged! Pull the upper SLUICE DRAIN valve first.'
            : 'Lever is submerged!',
          2.8
        );
        return;
      }

      if (lever.kind === 'sluice') {
        if (lever.cooldown > 0) {
          this.setStatus('Sluice pump recharging (' + Math.ceil(lever.cooldown) + 's)...', 1.8);
          return;
        }
        if (this.waterLevel <= 0) {
          this.setStatus('Archive floor is already clear of floodwater.', 2.0);
          return;
        }
        this.waterLevel = Math.max(0, this.waterLevel - 1);
        this.targetWaterY = this.level.waterLevels[this.waterLevel];
        this.waterTimer = 0;
        lever.cooldown = lever.maxCooldown;
        this.audio.playSluiceDrain();
        this.spawnParticles(lever.x, lever.y, '#74c0fc', 16, 90);
        this.setStatus('Sluice drained! Water level lowered.', 2.2);
        return;
      }

      const kiln = this.kilns.find((k) => k.id === lever.kilnId);
      if (!kiln || kiln.sealed) return;

      if (!kiln.allMatched) {
        this.audio.playLeverPull();
        kiln.shakeTimer = 0.2;
        this.setStatus('Match all rune sockets on ' + kiln.name + ' before pulling its lever!', 2.4);
        return;
      }

      // Seal the kiln!
      this.audio.playLeverPull();
      this.audio.playKilnSealed();
      kiln.sealed = true;
      lever.pulled = true;
      lever.ready = false;
      kiln.temperature = Math.min(kiln.temperature, 42);

      // Cooling wave to connected kilns
      if (this.level.conduits) {
        this.level.conduits.forEach(([a, b]) => {
          const otherId = a === kiln.id ? b : b === kiln.id ? a : null;
          const other = this.kilns.find((k) => k.id === otherId);
          if (other && !other.sealed) {
            other.temperature = Math.max(22, other.temperature - 10);
          }
        });
      }

      const healthBonus = Math.round(kiln.coreHealth * 2);
      this.score += 300 + healthBonus;
      this.spawnParticles(kiln.x + kiln.w / 2, kiln.y + kiln.h / 2, '#ffd43b', 24, 130);
      this.spawnParticles(lever.x, lever.y, '#69db7c', 14, 90);

      // Check if all kilns are sealed
      if (this.kilns.every((k) => k.sealed)) {
        if (this.finalSeal) {
          this.finalSeal.active = true;
          this.focusedId = this.finalSeal.nodes[0].id;
          this.setStatus('All four kilns stabilized! Activate the Ancient Seal!', 4.0);
        } else {
          this.finishWin();
        }
      } else {
        this.setStatus(kiln.name + ' stabilized and sealed!', 2.4);
      }
    }

    activateSealNode(node) {
      if (!this.finalSeal || !this.finalSeal.active) return;
      if (node.index === this.finalSeal.step) {
        node.activated = true;
        this.audio.playFinalSealStep(this.finalSeal.step);
        this.spawnParticles(node.x, node.y, '#ffd43b', 22, 120);
        this.finalSeal.step++;
        this.score += 200;

        if (this.finalSeal.step < this.finalSeal.nodes.length) {
          this.focusedId = this.finalSeal.nodes[this.finalSeal.step].id;
        } else {
          this.focusedId = this.finalSeal.centerNode.id;
        }
      } else if (!node.activated) {
        this.audio.playMatchWrong();
        this.setStatus('Activate Seal Runes in clockwise order (I → II → III → IV)!', 2.2);
      }
    }

    activateSealCenter() {
      if (!this.finalSeal || !this.finalSeal.active) return;
      if (this.finalSeal.step < this.finalSeal.nodes.length) {
        this.audio.playMatchWrong();
        this.setStatus('Activate all four outer Seal Runes first!', 2.2);
        return;
      }
      this.audio.playFinalSealVictory();
      this.spawnParticles(this.finalSeal.cx, this.finalSeal.cy, '#ffd43b', 42, 170);
      this.score += 1000;
      this.finishWin();
    }

    finishWin() {
      const inkBonus = Math.round(this.ink * 8);
      const avgCore =
        this.kilns.reduce((sum, k) => sum + k.coreHealth, 0) / Math.max(1, this.kilns.length);
      const coreBonus = Math.round(avgCore * 4);
      this.score += inkBonus + coreBonus;
      this.triggerOutcome(
        'win',
        this.level.hasFinalSeal
          ? 'THE ANCIENT SEAL IS RESTORED!'
          : 'All kiln zones stabilized with marginalia and cores intact!'
      );
    }

    triggerOutcome(type, reason) {
      this.outcome = {
        type: type,
        reason: reason,
        score: this.score,
        inkRemaining: Math.round(this.ink),
        avgCoreHealth: Math.round(
          this.kilns.reduce((sum, k) => sum + k.coreHealth, 0) / Math.max(1, this.kilns.length)
        ),
        mistakes: this.mistakes
      };
      if (type === 'win') {
        if (!this.level.hasFinalSeal) {
          this.audio.playLevelComplete();
        }
      } else {
        this.audio.playGameOver();
      }
    }
  }

  PG.PuzzleSession = PuzzleSession;
})(window);
