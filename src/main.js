import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import MainScene from './scenes/MainScene.js';
import MenuScene from './scenes/MenuScene.js';
import DialogScene from './vn/DialogScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#1d1d1d',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // width/height are managed by the container size when using RESIZE
    width: window.innerWidth,
    height: window.innerHeight
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  scene: [BootScene, MenuScene, MainScene, DialogScene]
};

window.addEventListener('load', () => {
  console.log('main: window.load - creating Phaser game with scenes:', config.scene.map(s=> s.key || s.name || s));
  const game = new Phaser.Game(config);
  // expose game for other code to reference reliably
  try { window.game = game; window.__PHASER_GAME__ = game; } catch (e) { /* ignore */ }
  console.log('main: Phaser game created, games count=', (Phaser && Phaser.GAMES) ? Phaser.GAMES.length : 'n/a');
});

// listen for UI menu event to start a chapter
window.addEventListener('startChapter', (e) => {
  const chapterId = e.detail && e.detail.chapterId;
  // prefer the window-global game instance we set at startup, fall back to Phaser.GAMES
  const game = (typeof window !== 'undefined' && window.game) ? window.game : (Phaser && Phaser.GAMES ? Phaser.GAMES[0] : null);
  console.log('main: startChapter event received for', chapterId, 'resolvedGame=', !!game);
  if (!game) {
    console.warn('main: no Phaser game instance available to start chapter', chapterId);
    return;
  }
  // launch VNScene if not already
  if (!game.scene.isActive('VNScene')) {
    game.scene.launch('VNScene', { chapterId });
  } else {
    const s = game.scene.getScene('VNScene');
    s.vn.startChapter(chapterId);
  }
});
