(function (global) {
  'use strict';

  const PG = (global.ParchmentGame = global.ParchmentGame || {});

  const STORAGE_PROGRESS_KEY = 'parchment_pyrometer_progress_v1';

  class ProgressStore {
    constructor() {
      this.data = this.load();
    }

    load() {
      const defaults = {
        unlockedLevel: 1,
        completedLevels: {},
        bestScores: {}
      };
      try {
        const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.min(4, Math.max(1, Number(parsed.unlockedLevel) || 1)),
          completedLevels: parsed.completedLevels && typeof parsed.completedLevels === 'object' ? parsed.completedLevels : {},
          bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {}
        };
      } catch (_) {
        return defaults;
      }
    }

    save() {
      try {
        localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(this.data));
      } catch (_) {}
    }

    isUnlocked(levelNumber) {
      return levelNumber >= 1 && levelNumber <= this.data.unlockedLevel;
    }

    isCompleted(levelNumber) {
      return Boolean(this.data.completedLevels[levelNumber]);
    }

    getBestScore(levelNumber) {
      return this.data.bestScores[levelNumber] || 0;
    }

    getTotalBestScore() {
      return [1, 2, 3, 4].reduce((sum, n) => sum + this.getBestScore(n), 0);
    }

    recordWin(levelNumber, score) {
      this.data.completedLevels[levelNumber] = true;
      const prev = this.data.bestScores[levelNumber] || 0;
      if (score > prev) {
        this.data.bestScores[levelNumber] = score;
      }
      // Sequential unlock only: never skip unfinished locked levels
      if (levelNumber === this.data.unlockedLevel && this.data.unlockedLevel < 4) {
        this.data.unlockedLevel = levelNumber + 1;
      }
      this.save();
    }
  }

  class UIManager {
    constructor(audio, progress, callbacks) {
      this.audio = audio;
      this.progress = progress;
      this.cb = callbacks;
      this.activeScreen = 'menu';

      this.els = {
        gameplayHud: document.getElementById('gameplayHud'),
        hudLevelLabel: document.getElementById('hudLevelLabel'),
        hudKilnSummaries: document.getElementById('hudKilnSummaries'),
        hudInkFill: document.getElementById('hudInkFill'),
        hudInkText: document.getElementById('hudInkText'),
        hudWaterFill: document.getElementById('hudWaterFill'),
        hudWaterText: document.getElementById('hudWaterText'),
        hudProgressText: document.getElementById('hudProgressText'),
        hudScoreText: document.getElementById('hudScoreText'),
        btnHudPause: document.getElementById('btnHudPause'),
        btnHudRestart: document.getElementById('btnHudRestart'),
        btnHudMute: document.getElementById('btnHudMute'),

        overlayContainer: document.getElementById('overlayContainer'),
        screenMainMenu: document.getElementById('screenMainMenu'),
        screenLevelSelect: document.getElementById('screenLevelSelect'),
        screenInstructions: document.getElementById('screenInstructions'),
        screenPause: document.getElementById('screenPause'),
        screenLevelComplete: document.getElementById('screenLevelComplete'),
        screenGameOver: document.getElementById('screenGameOver'),
        screenVictory: document.getElementById('screenVictory'),

        btnMenuPlay: document.getElementById('btnMenuPlay'),
        btnMenuLevels: document.getElementById('btnMenuLevels'),
        btnMenuInstructions: document.getElementById('btnMenuInstructions'),
        btnMenuSound: document.getElementById('btnMenuSound'),
        menuProgressHint: document.getElementById('menuProgressHint'),

        levelCardsGrid: document.getElementById('levelCardsGrid'),
        btnLevelBack: document.getElementById('btnLevelBack'),

        btnInstructionsPlay: document.getElementById('btnInstructionsPlay'),
        btnInstructionsBack: document.getElementById('btnInstructionsBack'),

        btnPauseResume: document.getElementById('btnPauseResume'),
        btnPauseRestart: document.getElementById('btnPauseRestart'),
        btnPauseMute: document.getElementById('btnPauseMute'),
        btnPauseMenu: document.getElementById('btnPauseMenu'),

        completeTitle: document.getElementById('completeTitle'),
        completeSubtitle: document.getElementById('completeSubtitle'),
        completeStats: document.getElementById('completeStats'),
        btnCompleteNext: document.getElementById('btnCompleteNext'),
        btnCompleteReplay: document.getElementById('btnCompleteReplay'),
        btnCompleteMenu: document.getElementById('btnCompleteMenu'),

        gameOverReason: document.getElementById('gameOverReason'),
        gameOverStats: document.getElementById('gameOverStats'),
        btnGameOverRestart: document.getElementById('btnGameOverRestart'),
        btnGameOverMenu: document.getElementById('btnGameOverMenu'),

        victoryStats: document.getElementById('victoryStats'),
        btnVictoryReplay: document.getElementById('btnVictoryReplay'),
        btnVictoryMenu: document.getElementById('btnVictoryMenu')
      };

      this.bindEvents();
      this.refreshSoundButtons();
    }

    bindEvents() {
      const bindClick = (el, fn) => {
        if (el) {
          el.addEventListener('click', () => {
            this.audio.unlock();
            this.audio.playSelect();
            fn();
          });
        }
      };

      bindClick(this.els.btnMenuPlay, () => {
        const nextLevel = this.progress.data.unlockedLevel;
        this.cb.onStartLevel(nextLevel);
      });
      bindClick(this.els.btnMenuLevels, () => this.showScreen('levels'));
      bindClick(this.els.btnMenuInstructions, () => this.showScreen('instructions'));
      bindClick(this.els.btnMenuSound, () => this.toggleSound());

      bindClick(this.els.btnLevelBack, () => this.showScreen('menu'));
      bindClick(this.els.btnInstructionsPlay, () => this.cb.onStartLevel(1));
      bindClick(this.els.btnInstructionsBack, () => this.showScreen('menu'));

      bindClick(this.els.btnHudPause, () => this.cb.onPauseToggle());
      bindClick(this.els.btnHudRestart, () => this.cb.onRestart());
      bindClick(this.els.btnHudMute, () => this.toggleSound());

      bindClick(this.els.btnPauseResume, () => this.cb.onPauseToggle());
      bindClick(this.els.btnPauseRestart, () => this.cb.onRestart());
      bindClick(this.els.btnPauseMute, () => this.toggleSound());
      bindClick(this.els.btnPauseMenu, () => this.cb.onExitToMenu());

      bindClick(this.els.btnCompleteNext, () => this.cb.onNextLevel());
      bindClick(this.els.btnCompleteReplay, () => this.cb.onRestart());
      bindClick(this.els.btnCompleteMenu, () => this.cb.onExitToMenu());

      bindClick(this.els.btnGameOverRestart, () => this.cb.onRestart());
      bindClick(this.els.btnGameOverMenu, () => this.cb.onExitToMenu());

      bindClick(this.els.btnVictoryReplay, () => this.cb.onStartLevel(1));
      bindClick(this.els.btnVictoryMenu, () => this.cb.onExitToMenu());
    }

    toggleSound() {
      this.audio.toggleMute();
      this.refreshSoundButtons();
    }

    refreshSoundButtons() {
      const muted = this.audio.isMuted();
      const label = muted ? 'Sound: OFF' : 'Sound: ON';
      if (this.els.btnMenuSound) this.els.btnMenuSound.textContent = label;
      if (this.els.btnPauseMute) this.els.btnPauseMute.textContent = label;
      if (this.els.btnHudMute) {
        this.els.btnHudMute.textContent = muted ? 'Muted' : 'Audio';
        this.els.btnHudMute.classList.toggle('is-muted', muted);
      }
    }

    showScreen(name) {
      this.activeScreen = name;
      const screens = {
        menu: this.els.screenMainMenu,
        levels: this.els.screenLevelSelect,
        instructions: this.els.screenInstructions,
        pause: this.els.screenPause,
        complete: this.els.screenLevelComplete,
        gameover: this.els.screenGameOver,
        victory: this.els.screenVictory
      };

      Object.values(screens).forEach((s) => {
        if (s) s.classList.add('hidden');
      });

      if (name === 'playing') {
        this.els.overlayContainer.classList.add('hidden');
        this.els.gameplayHud.classList.remove('hidden');
      } else {
        this.els.overlayContainer.classList.remove('hidden');
        if (name === 'menu' || name === 'levels' || name === 'instructions') {
          this.els.gameplayHud.classList.add('hidden');
        } else {
          this.els.gameplayHud.classList.remove('hidden');
        }
        const target = screens[name];
        if (target) target.classList.remove('hidden');
      }

      if (name === 'menu') {
        this.updateMenuHint();
      } else if (name === 'levels') {
        this.renderLevelCards();
      }

      this.refreshSoundButtons();
      this.focusPrimaryButton(name);
    }

    focusPrimaryButton(screenName) {
      const focusMap = {
        menu: this.els.btnMenuPlay,
        levels: this.els.btnLevelBack,
        instructions: this.els.btnInstructionsPlay,
        pause: this.els.btnPauseResume,
        complete: this.els.btnCompleteNext,
        gameover: this.els.btnGameOverRestart,
        victory: this.els.btnVictoryMenu
      };
      const btn = focusMap[screenName];
      if (btn && !btn.classList.contains('hidden')) {
        global.setTimeout(() => btn.focus(), 30);
      }
    }

    updateMenuHint() {
      if (!this.els.menuProgressHint) return;
      const completedCount = [1, 2, 3, 4].filter((n) => this.progress.isCompleted(n)).length;
      if (completedCount === 0) {
        this.els.menuProgressHint.textContent = 'Begin your apprenticeship at Level 1 • Progress saves automatically.';
      } else if (completedCount < 4) {
        this.els.menuProgressHint.textContent = `Manuscript Progress: ${completedCount}/4 Seals Restored • Next: Level ${this.progress.data.unlockedLevel}`;
      } else {
        this.els.menuProgressHint.textContent = `Master Archivist: All 4 Seals Restored • Total Best Score: ${this.progress.getTotalBestScore()}`;
      }
    }

    renderLevelCards() {
      const grid = this.els.levelCardsGrid;
      if (!grid) return;
      grid.innerHTML = '';

      PG.LEVELS.forEach((lvl) => {
        const unlocked = this.progress.isUnlocked(lvl.number);
        const completed = this.progress.isCompleted(lvl.number);
        const best = this.progress.getBestScore(lvl.number);

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card' + (unlocked ? ' is-unlocked' : ' is-locked') + (completed ? ' is-completed' : '');
        card.disabled = !unlocked;

        const statusBadge = completed ? 'COMPLETED ✦' : unlocked ? 'UNLOCKED' : 'LOCKED';
        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">Level ${lvl.number}</span>
            <span class="level-diff diff-${lvl.difficulty.toLowerCase()}">${lvl.difficulty}</span>
          </div>
          <h3 class="level-card-title">${lvl.title}</h3>
          <p class="level-card-desc">${lvl.subtitle}</p>
          <div class="level-card-footer">
            <span class="level-status">${statusBadge}</span>
            <span class="level-best">${best > 0 ? 'Best: ' + best : unlocked ? 'Ready' : 'Complete Lv.' + (lvl.number - 1)}</span>
          </div>
        `;

        if (unlocked) {
          card.addEventListener('click', () => {
            this.audio.unlock();
            this.audio.playSelect();
            this.cb.onStartLevel(lvl.number);
          });
        }
        grid.appendChild(card);
      });
    }

    updateHUD(session) {
      if (!session) return;
      const lvl = session.level;
      this.els.hudLevelLabel.textContent = `Level ${lvl.number}: ${lvl.title}`;

      // Ink meter
      const inkPct = Math.max(0, Math.min(100, session.ink));
      this.els.hudInkFill.style.width = inkPct.toFixed(1) + '%';
      this.els.hudInkText.textContent = Math.ceil(inkPct) + '%';
      this.els.hudInkFill.classList.toggle('is-critical', inkPct < 25);

      // Water level meter
      const waterPct = session.maxWaterLevel > 0 ? (session.waterLevel / session.maxWaterLevel) * 100 : 0;
      const nextTide = Math.max(0, Math.ceil(lvl.waterInterval - session.waterTimer));
      this.els.hudWaterFill.style.width = waterPct.toFixed(1) + '%';
      this.els.hudWaterText.textContent =
        session.waterLevel >= session.maxWaterLevel
          ? `Max (${session.waterLevel}/${session.maxWaterLevel})`
          : `Tier ${session.waterLevel}/${session.maxWaterLevel} (${nextTide}s)`;

      // Progress & Score
      const sealedCount = session.kilns.filter((k) => k.sealed).length;
      this.els.hudProgressText.textContent = `Matches ${session.matchedCount}/${session.totalTargets} • Sealed ${sealedCount}/${session.kilns.length}`;
      this.els.hudScoreText.textContent = `Score: ${session.score}`;

      // Kiln mini summaries (Temp + Core)
      const summaryHtml = session.kilns
        .map((k, idx) => {
          const temp = Math.round(k.temperature);
          const core = Math.ceil(k.coreHealth);
          const cls = k.sealed ? 'is-sealed' : temp >= 75 ? 'is-hot' : '';
          return `<span class="hud-kiln-pill ${cls}">K${idx + 1}: ${temp}° / Core ${core}%</span>`;
        })
        .join('');
      if (this.els.hudKilnSummaries.innerHTML !== summaryHtml) {
        this.els.hudKilnSummaries.innerHTML = summaryHtml;
      }
    }

    showOutcome(session) {
      const out = session.outcome;
      if (!out) return;

      if (out.type === 'win') {
        if (session.level.number === 4) {
          this.els.victoryStats.innerHTML = `
            <div class="stat-row"><span>Level 4 Score</span><strong>${out.score}</strong></div>
            <div class="stat-row"><span>Total Best Score</span><strong>${this.progress.getTotalBestScore()}</strong></div>
            <div class="stat-row"><span>Remaining Ink</span><strong>${out.inkRemaining}%</strong></div>
            <div class="stat-row"><span>Average Core Integrity</span><strong>${out.avgCoreHealth}%</strong></div>
            <div class="stat-row"><span>Completion Status</span><strong>4 / 4 Levels Restored</strong></div>
          `;
          this.showScreen('victory');
        } else {
          this.els.completeTitle.textContent = `Level ${session.level.number} Complete`;
          this.els.completeSubtitle.textContent = `${session.level.title} stabilized! Level ${session.level.number + 1} unlocked.`;
          this.els.completeStats.innerHTML = `
            <div class="stat-row"><span>Score</span><strong>${out.score}</strong></div>
            <div class="stat-row"><span>Marginalia Ink Left</span><strong>${out.inkRemaining}%</strong></div>
            <div class="stat-row"><span>Core Stability</span><strong>${out.avgCoreHealth}%</strong></div>
            <div class="stat-row"><span>Mismatches</span><strong>${out.mistakes}</strong></div>
          `;
          this.showScreen('complete');
        }
      } else {
        this.els.gameOverReason.textContent = out.reason;
        this.els.gameOverStats.innerHTML = `
          <div class="stat-row"><span>Level</span><strong>${session.level.number} – ${session.level.title}</strong></div>
          <div class="stat-row"><span>Score Reached</span><strong>${out.score}</strong></div>
          <div class="stat-row"><span>Matches Completed</span><strong>${session.matchedCount} / ${session.totalTargets}</strong></div>
        `;
        this.showScreen('gameover');
      }
    }
  }

  PG.ProgressStore = ProgressStore;
  PG.UIManager = UIManager;
})(window);
