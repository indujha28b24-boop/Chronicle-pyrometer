(function (global) {
  'use strict';

  function initGame() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || !global.ParchmentGame || !global.ParchmentGame.GameEngine) {
      return;
    }
    global.ParchmentGame.instance = new global.ParchmentGame.GameEngine(canvas);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }
})(window);
