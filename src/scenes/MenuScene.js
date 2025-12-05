export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;

    // background filler
    this.add.rectangle(0,0,w,h,0x0b1020).setOrigin(0).setDepth(0);

    // Title
    this.add.text(w/2, h/2 - 120, 'Visual Novel', { font: '48px Arial', fill: '#fff' }).setOrigin(0.5);
    this.add.text(w/2, h/2 - 70, 'Bienvenue — sélectionnez un chapitre et démarrez', { font: '18px Arial', fill: '#ddd' }).setOrigin(0.5);

    // Chapter selector - default to the template chapter for quick testing
    this.chapterId = 'chapter-template-fixed';
    const chapterLabel = this.add.text(w/2, h/2 - 10, 'Chapitre: Template (fixed)', { font: '20px Arial', fill: '#fff' }).setOrigin(0.5);

    // Play button (always launch the template chapter for testing)
    const play = this.add.text(w/2, h/2 + 40, 'Jouer', { font: '24px Arial', fill: '#0f0', backgroundColor: '#003300' }).setOrigin(0.5).setPadding(10).setInteractive();
    play.on('pointerdown', ()=>{
      const forcedChapter = 'chapter-template-fixed';
      console.log('MenuScene: Play clicked, forcing chapter', forcedChapter);
      // launch VNScene with the template chapter regardless of selection
      if (!this.scene.isActive('VNScene')) {
        this.scene.launch('VNScene', { chapterId: forcedChapter });
      } else {
        const s = this.scene.get('VNScene');
        s.vn.startChapter(forcedChapter);
      }
      // hide and pause this menu scene so the VN scene is visible
      try { this.scene.setVisible('Menu', false); } catch (e) { /* ignore */ }
      // also hide individual children as a stronger measure
      try { this.children && this.children.list && this.children.list.forEach(ch => ch.setVisible && ch.setVisible(false)); } catch (e) { /* ignore */ }
      this.scene.sleep('Menu');
      // bring VNScene to top to ensure it renders above the menu
      try {
        if (this.game && this.game.scene) {
          console.log('MenuScene: bringing VNScene to top');
          this.game.scene.bringToTop('VNScene');
        }
      } catch (e) { console.warn('MenuScene: bringToTop failed', e); }
    });

    // Quit button
    const quit = this.add.text(w/2, h/2 + 100, 'Quitter', { font: '20px Arial', fill: '#f66' }).setOrigin(0.5).setInteractive();
    quit.on('pointerdown', ()=>{
      try { window.close(); } catch (e) { /* ignore */ }
    });

    // When a chapter ends, wake the menu
    window.addEventListener('chapterEnded', (ev)=>{
      console.log('MenuScene: chapterEnded event received', ev && ev.detail);
      // wake and show menu when a chapter ends
      try {
        if (this.scene.isSleeping('Menu')) this.scene.wake('Menu');
      } catch (e) { console.warn('MenuScene: wake failed', e); }
      try { this.scene.setVisible('Menu', true); } catch (e) { /* ignore */ }
      // restore visibility of children we previously hid
      try {
        if (this.children && this.children.list) {
          this.children.list.forEach(ch => { try { ch.setVisible && ch.setVisible(true); } catch(e){} });
        }
      } catch (e) { console.warn('MenuScene: restoring children visibility failed', e); }
      // ensure menu renders above any remaining scenes
      try { this.scene.bringToTop && this.scene.bringToTop('Menu'); } catch (e) { /* ignore */ }
    });
  }
}
