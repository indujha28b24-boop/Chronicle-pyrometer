(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  class GameEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      this.audio = new PG.AudioEngine();
      this.progress = new PG.ProgressStore();
      this.renderer = new PG.ManuscriptRenderer();

      this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
      this.currentLevelNumber = 1;
      this.session = null;
      this.menuTime = 0;
      this.lastFrameTime = 0;
      this.rafId = null;

      this.pointer = {
        down: false,
        startX: 0,
        startY: 0,
        x: 0,
        y: 0,
        dragThresholdMet: false
      };

      this.ui = new PG.UIManager(this.audio, this.progress, {
        onStartLevel: (num) => this.startLevel(num),
        onPauseToggle: () => this.togglePause(),
        onRestart: () => this.restartLevel(),
        onNextLevel: () => this.startNextLevel(),
        onExitToMenu: () => this.exitToMenu()
      });

      this.bindInput();
      this.resizeCanvas();
      global.addEventListener('resize', () => this.resizeCanvas());

      this.ui.showScreen('menu');
      this.startLoop();
    }

    resizeCanvas() {
      const stage = this.canvas.parentElement;
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      const maxW = stage ? stage.clientWidth : global.innerWidth;
      const maxH = stage ? stage.clientHeight : global.innerHeight;

      const aspect = PG.LOGICAL_WIDTH / PG.LOGICAL_HEIGHT;
      let cssW = maxW;
      let cssH = cssW / aspect;
      if (cssH > maxH) {
        cssH = maxH;
        cssW = cssH * aspect;
      }

      cssW = Math.max(320, Math.floor(cssW));
      cssH = Math.max(180, Math.floor(cssH));

      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';
      this.canvas.width = Math.floor(PG.LOGICAL_WIDTH * dpr);
      this.canvas.height = Math.floor(PG.LOGICAL_HEIGHT * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    toLogicalCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = PG.LOGICAL_WIDTH / Math.max(1, rect.width);
      const scaleY = PG.LOGICAL_HEIGHT / Math.max(1, rect.height);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    bindInput() {
      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        this.audio.unlock();
        if (this.mode !== 'playing' || !this.session) return;

        const pt = this.toLogicalCoords(e.clientX, e.clientY);
        this.pointer.down = true;
        this.pointer.startX = pt.x;
        this.pointer.startY = pt.y;
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.dragThresholdMet = false;

        const hit = this.session.findEntityAt(pt.x, pt.y);
        if (hit && hit.type === 'filament') {
          this.session.focusedId = hit.id;
          // Begin potential drag on this filament
          this.session.selectedFilamentId = hit.id;
          this.session.dragging = true;
          this.session.dragX = pt.x;
          this.session.dragY = pt.y;
          this.audio.playSelect();
        }
      });

      global.addEventListener('mousemove', (e) => {
        if (this.mode !== 'playing' || !this.session) return;
        const pt = this.toLogicalCoords(e.clientX, e.clientY);
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;

        if (this.pointer.down && this.session.dragging) {
          const dist = Math.hypot(pt.x - this.pointer.startX, pt.y - this.pointer.startY);
          if (dist > 8) {
            this.pointer.dragThresholdMet = true;
          }
          this.session.dragX = pt.x;
          this.session.dragY = pt.y;
        }

        const hit = this.session.findEntityAt(pt.x, pt.y);
        this.session.hoveredId = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? 'pointer' : 'default';
      });

      global.addEventListener('mouseup', (e) => {
        if (e.button !== 0) return;
        if (!this.pointer.down) return;
        this.pointer.down = false;
        if (this.mode !== 'playing' || !this.session) return;

        const pt = this.toLogicalCoords(e.clientX, e.clientY);
        const hit = this.session.findEntityAt(pt.x, pt.y);

        if (this.session.dragging) {
          if (this.pointer.dragThresholdMet) {
            // Drag-and-drop release
            if (hit && hit.type === 'target') {
              this.session.focusedId = hit.id;
              this.session.activateEntity(hit, true);
            } else {
              // Released outside target -> drop drag, keep or clear selection cleanly
              this.session.dragging = false;
              if (!hit || hit.type !== 'filament') {
                this.session.selectedFilamentId = null;
              }
            }
          } else {
            // Short click on filament: leave selected for click-to-place mode
            this.session.dragging = false;
          }
        } else if (hit) {
          this.session.focusedId = hit.id;
          this.session.activateEntity(hit, false);
        }

        this.checkSessionOutcome();
      });

      global.addEventListener('keydown', (e) => {
        const key = e.key;
        const navKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar'];
        if (navKeys.includes(key)) {
          // Prevent accidental page scrolling during gameplay
          if (this.mode === 'playing' || document.activeElement === document.body || document.activeElement === this.canvas) {
            e.preventDefault();
          }
        }

        this.audio.unlock();

        if (key === 'm' || key === 'M') {
          this.ui.toggleSound();
          return;
        }

        if (key === 'p' || key === 'P') {
          if (this.mode === 'playing' || this.mode === 'paused') {
            this.togglePause();
          }
          return;
        }

        if (key === 'r' || key === 'R') {
          if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'ended') {
            this.restartLevel();
          }
          return;
        }

        if (key === 'Escape') {
          if (this.mode === 'playing' && this.session) {
            if (this.session.selectedFilamentId) {
              this.session.selectedFilamentId = null;
              this.session.dragging = false;
            } else {
              this.togglePause();
            }
          } else if (this.mode === 'paused' || this.mode === 'ended' || this.ui.activeScreen === 'levels' || this.ui.activeScreen === 'instructions') {
            this.exitToMenu();
          }
          return;
        }

        if (this.mode !== 'playing' || !this.session) return;

        if (key === 'ArrowLeft') {
          this.session.moveFocus(-1, 0);
        } else if (key === 'ArrowRight') {
          this.session.moveFocus(1, 0);
        } else if (key === 'ArrowUp') {
          this.session.moveFocus(0, -1);
        } else if (key === 'ArrowDown') {
          this.session.moveFocus(0, 1);
        } else if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
          const ent = this.session.getEntityById(this.session.focusedId);
          if (ent) {
            this.session.activateEntity(ent, false);
            this.checkSessionOutcome();
          }
        }
      });
    }

    startLevel(levelNumber) {
      if (!this.progress.isUnlocked(levelNumber)) {
        return;
      }
      const cfg = PG.LEVELS.find((l) => l.number === levelNumber);
      if (!cfg) return;

      this.currentLevelNumber = levelNumber;
      this.session = new PG.PuzzleSession(cfg, this.audio);
      this.mode = 'playing';
      this.ui.showScreen('playing');
      this.ui.updateHUD(this.session);
      this.resizeCanvas();
    }

    restartLevel() {
      this.startLevel(this.currentLevelNumber);
    }

    startNextLevel() {
      const next = this.currentLevelNumber + 1;
      if (next <= 4 && this.progress.isUnlocked(next)) {
        this.startLevel(next);
      } else {
        this.exitToMenu();
      }
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.ui.showScreen('pause');
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this.ui.showScreen('playing');
      }
    }

    exitToMenu() {
      this.mode = 'menu';
      this.session = null;
      this.ui.showScreen('menu');
    }

    checkSessionOutcome() {
      if (!this.session || !this.session.outcome || this.mode === 'ended') return;
      this.mode = 'ended';
      if (this.session.outcome.type === 'win') {
        this.progress.recordWin(this.session.level.number, this.session.outcome.score);
      }
      this.ui.showOutcome(this.session);
    }

    startLoop() {
      const tick = (timestamp) => {
        if (!this.lastFrameTime) this.lastFrameTime = timestamp;
        const dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastFrameTime) / 1000));
        this.lastFrameTime = timestamp;

        this.update(dt);
        this.render();
        this.rafId = global.requestAnimationFrame(tick);
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    update(dt) {
      this.menuTime += dt;
      if (this.mode === 'playing' && this.session) {
        this.session.update(dt);
        this.ui.updateHUD(this.session);
        this.checkSessionOutcome();
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, PG.LOGICAL_WIDTH, PG.LOGICAL_HEIGHT);

      if (!this.session) {
        this.renderer.drawMenuBackdrop(ctx, this.menuTime);
        return;
      }

      const s = this.session;
      const inkRatio = s.ink / 100;

      // 1. Aged parchment & fading marginalia drawings
      this.renderer.drawBackground(ctx, inkRatio, s.time);

      // 2. Thermal conduits between interconnected kilns
      this.renderer.drawConduits(ctx, s.kilns, s.level.conduits, s.time);

      // 3. Left Filament Loom tray & colored filaments
      this.renderer.drawTrayPanel(ctx, 32, 68, 166, 588, 'FILAMENTS');
      s.filaments.forEach((fil) => {
        this.renderer.drawFilamentNode(ctx, fil, s, s.time);
      });

      // 4. Kiln zones
      s.kilns.forEach((kiln) => {
        this.renderer.drawKiln(ctx, kiln, s, s.time);
      });

      // 5. Rising animated water (drawn before levers? Wait: water covers lower levers!)
      // Draw levers first, then translucent water OVER submerged levers so underwater look is unmistakable!
      s.levers.forEach((lev) => {
        this.renderer.drawLever(ctx, lev, s, s.time);
      });

      const nextWaterY =
        s.waterLevel < s.maxWaterLevel ? s.level.waterLevels[s.waterLevel + 1] : s.waterY;
      this.renderer.drawWater(ctx, s.waterY, nextWaterY, s.waterLevel, s.maxWaterLevel, s.time);

      // 6. Active glowing filament drag/carry strand
      if (s.selectedFilamentId && !s.finalSeal?.active) {
        const fil = s.filaments.find((f) => f.id === s.selectedFilamentId);
        if (fil) {
          let tx = s.dragX;
          let ty = s.dragY;
          if (!s.dragging) {
            const focused = s.getEntityById(s.focusedId);
            if (focused && focused.id !== fil.id) {
              tx = focused.x;
              ty = focused.y;
            } else {
              tx = fil.x + 56;
              ty = fil.y;
            }
          }
          this.renderer.drawDragStrand(ctx, fil.x, fil.y, tx, ty, fil.color, s.time);
        }
      }

      // 7. Final Ancient Seal overlay (Level 4 after 4 kilns stabilized)
      if (s.finalSeal && s.finalSeal.active) {
        this.renderer.drawFinalSeal(ctx, s.finalSeal, s, s.time);
      }

      // 8. Particle effects
      this.renderer.drawParticles(ctx, s.particles);

      // 9. Tutorial / dynamic status banner
      const bannerText = s.getTutorialPrompt();
      if (bannerText) {
        this.renderer.drawTutorialBanner(ctx, bannerText, s.time);
      }
    }
  }

  PG.GameEngine = GameEngine;
})(window);
