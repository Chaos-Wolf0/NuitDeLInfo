export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // preload minimal UI assets (dialog box) if any
    // we keep it light; chapter assets are loaded by the VN scene
    // Preload a background music track (place your mp3 in `public/assets/audio/bg-music.mp3`)
    try {
      this.load.audio('bgMusic', '/assets/audio/bg-music.mp3');
    } catch (e) { console.warn('BootScene: audio preload failed', e); }
    // Preload the project's background images so scenes can use them immediately.
    try {
      const backgrounds = [
        'public/assets/backgrounds/IMG_3024.jpg',
        'public/assets/backgrounds/IMG_3027.jpg',
        'public/assets/backgrounds/IMG_3028.jpg',
        'public/assets/backgrounds/IMG_3029.jpg',
        'public/assets/backgrounds/IMG_3030.jpg',
        'public/assets/backgrounds/IMG_3032.jpg'
      ];
      backgrounds.forEach(p => {
        const normalized = p.replace(/^public\//, '');
        const url = (normalized.startsWith('/') ? normalized : '/' + normalized);
        const key = 'bg_' + normalized.replace(/[^a-z0-9]/gi, '_');
        try {
          this.load.image(key, url);
        } catch (e) {
          console.warn('BootScene: failed to queue background', p, e);
        }
      });
      // log load errors
      this.load.on('loaderror', (file) => { console.warn('BootScene: loaderror', file && file.key, file && file.src); });
      // when loader completes, print loaded texture keys and cache info
      this.load.on('complete', () => {
        try {
          const texKeys = Object.keys(this.textures.list || {});
          console.log('BootScene: loader complete. Textures cached:', texKeys);
          // report whether our background textures and audio are present
          ['bg_assets_backgrounds_IMG_3024_jpg','bg_assets_backgrounds_IMG_3027_jpg','bg_assets_backgrounds_IMG_3028_jpg','bg_assets_backgrounds_IMG_3029_jpg','bg_assets_backgrounds_IMG_3030_jpg','bg_assets_backgrounds_IMG_3032_jpg'].forEach(k => {
            console.log('BootScene: texture', k, 'exists=', !!this.textures.exists && this.textures.exists(k));
          });
          try { console.log('BootScene: audio cached bgMusic exists=', this.cache && this.cache.audio && this.cache.audio.exists && this.cache.audio.exists('bgMusic')); } catch(e) {}
        } catch (e) { console.warn('BootScene: loader complete logging failed', e); }
      });
    } catch (e) { console.warn('BootScene: background preload failed', e); }
  }

  create() {
    console.log('BootScene: create - generating player texture and starting Menu');
    // generate a simple square texture to use as a player sprite
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x4caf50, 1);
    g.fillRect(0, 0, 32, 32);
    g.generateTexture('player', 32, 32);
    g.destroy();

    this.scene.start('Menu');
  }
}
