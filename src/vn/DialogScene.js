import VNManager from './VNManager.js';
import SaveManager from './SaveManager.js';

export default class DialogScene extends Phaser.Scene {
  constructor() {
    super({ key: 'VNScene', active: false });
    this.vn = null;
    this.saveManager = null;
    this.typing = false;
    this.bgMusic = null;
    this.currentBg = null;
  }

  init(data) {
    this.startChapterId = data && data.chapterId ? data.chapterId : null;
  }

  create() {
    console.log('DialogScene: create, startChapterId=', this.startChapterId);
    this.saveManager = new SaveManager();

    // try to attach background music (may not be preloaded)
    try {
      this.bgMusic = this.sound.add('bgMusic', { loop: true, volume: 0.5 });
    } catch (e) {
      console.warn('DialogScene: bgMusic not available yet', e);
      this.bgMusic = null;
    }

    // resume audio context on first user gesture
    try {
      this.input.once('pointerdown', async () => {
        try {
          if (this.sound && this.sound.context && this.sound.context.state === 'suspended') {
            await this.sound.context.resume();
            console.log('DialogScene: audio context resumed by user gesture');
          }
          if (this.bgMusic && !this.bgMusic.isPlaying) {
            try { this.bgMusic.play(); } catch (e) { /* ignore */ }
          }
        } catch (e) { console.warn('DialogScene: resume/play failed', e); }
      });
    } catch (e) { /* ignore */ }

    // background container (we'll display actual images directly)
    this.bg = this.add.container(0,0).setDepth(0);

    // portrait container
    this.portrait = this.add.container(0,0).setDepth(2);

    // dialog box
    const w = this.scale.width;
    const h = 140;
    this.dialogBg = this.add.rectangle(w/2, this.scale.height - h/2 - 20, w - 40, h, 0x111111, 0.8).setDepth(3);
    this.dialogWidth = w - 40;
    this.dialogHeight = h;
    this.dialogLeft = 20;
    this.dialogTop = this.scale.height - h - 20;
    this.speakerText = this.add.text(60, this.scale.height - h - 10, '', { font: '18px Arial', fill: '#fff' }).setDepth(4);
    this.dialogText = this.add.text(60, this.scale.height - h/2 - 10, '', { font: '20px Arial', fill: '#fff', wordWrap: { width: this.dialogWidth - 80 } }).setDepth(4);

    // return button
    this.returnBtn = this.add.text(10, 10, 'Retour', { font: '16px Arial', fill: '#fff', backgroundColor: '#111111' }).setDepth(100).setInteractive();
    this.returnBtn.setPadding(8,6);
    this.returnBtn.on('pointerdown', () => {
      console.log('DialogScene: return button pressed - ending chapter');
      this.endChapter({ chapter: this.vn ? this.vn.chapter : null });
    });

    // choices group
    this.choicesGroup = this.add.group();
    this._choicesPending = false;

    // VN manager and events
    this.vn = new VNManager(this);
    this.events.on('vn:scene', (s) => this.showScene(s));
    this.events.on('vn:end', (d) => this.endChapter(d));
    this.events.on('vn:error', (err) => this.showError(err && err.message ? err.message : 'Unknown error'));

    // keyboard handlers
    this.input.keyboard.on('keydown', (e) => this.onKeyDown(e));

    if (this.startChapterId) this.vn.startChapter(this.startChapterId);
  }

  showError(message) {
    console.error('VN Error:', message);
    const w = this.scale.width, h = this.scale.height;
    const overlay = this.add.rectangle(w/2, h/2, w - 200, 120, 0x000000, 0.85).setDepth(1000);
    const txt = this.add.text(w/2, h/2, `Erreur de chargement : ${message}`, { font: '18px Arial', fill: '#f88', align: 'center', wordWrap: { width: w - 240 } }).setOrigin(0.5).setDepth(1001);
    this.time.delayedCall(3000, ()=>{ overlay.destroy(); txt.destroy(); if (this.scene.isActive('VNScene')) this.scene.stop('VNScene'); if (this.scene.isSleeping('Menu')) this.scene.wake('Menu'); });
  }

  async showScene(s) {
    console.log('DialogScene: showScene called for', s && s.id);
    // attempt to play bg music (may be resumed by user gesture)
    try { if (this.bgMusic && !this.bgMusic.isPlaying) this.bgMusic.play(); } catch (e) { }
    this.typing = false;

    // remove old bg
    if (this.currentBg) { try { this.currentBg.destroy(); } catch(e){} }

    // load and display background
    const bgPath = s && s.background ? s.background : null;
    if (bgPath) {
      const normalized = bgPath.replace(/^public\//, '');
      const url = (normalized.startsWith('/') ? normalized : '/' + normalized);
      const key = 'bg_' + normalized.replace(/[^a-z0-9]/gi, '_');
      if (!this.textures.exists(key)) {
        await new Promise(resolve => {
          try {
            this.load.image(key, url);
            this.load.once('complete', resolve);
            this.load.once('loaderror', (file) => { console.warn('DialogScene: background load error', file); resolve(); });
            this.load.start();
          } catch (e) { console.warn('DialogScene: dynamic load failed', e); resolve(); }
        });
      }
      if (this.textures.exists(key)) {
        try {
          this.currentBg = this.add.image(0,0,key).setOrigin(0).setDisplaySize(this.scale.width, this.scale.height).setDepth(0);
          console.log('DialogScene: background image added using key=', key, 'src=', url);
        } catch (e) {
          console.warn('DialogScene: failed to add background image', e);
          this.currentBg = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x223344).setOrigin(0).setDepth(0);
        }
      } else {
        console.warn('DialogScene: texture key not found in cache for', key, ' — falling back to solid background');
        this.currentBg = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x223344).setOrigin(0).setDepth(0);
      }
    } else {
      this.currentBg = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x223344).setOrigin(0).setDepth(0);
      if (s && s.id) {
        let hash = 0; for (let i = 0; i < s.id.length; i++) hash = ((hash<<5)-hash) + s.id.charCodeAt(i);
        const tint = 0x223344 ^ (Math.abs(hash) & 0xffffff);
        try { this.currentBg.setFillStyle(tint); } catch (e) {}
      }
    }

    // Debug: list children and depths
    try {
      console.log('DialogScene: children count=', this.children.list.length);
      this.children.list.forEach(ch => {
        try {
          const info = { type: ch.type, name: ch.name || (ch.texture && ch.texture.key) || (ch.constructor && ch.constructor.name), depth: ch.depth };
          console.log('DialogScene: child:', info);
        } catch (e) {}
      });
      const minDepth = Math.min(...this.children.list.map(c => (typeof c.depth === 'number' ? c.depth : 0)));
      console.log('DialogScene: min child depth=', minDepth, ' background depth=', this.currentBg && this.currentBg.depth);
      if (this.currentBg && (typeof this.currentBg.depth === 'number') && this.currentBg.depth > minDepth) {
        console.warn('DialogScene: background depth is not minimum; lowering to', minDepth - 1);
        try { this.currentBg.setDepth(minDepth - 1); } catch (e) {}
      }
    } catch (e) { console.warn('DialogScene: child-depth debug failed', e); }

    // layout speaker + dialogText
    try {
      const left = this.dialogLeft + 20;
      const top = this.dialogTop + 10;
      this.speakerText.setPosition(left, top).setText(s.speaker || '');
      this.dialogText.setPosition(left, top + 26);
      if (this.dialogText.setWordWrapWidth) this.dialogText.setWordWrapWidth(this.dialogWidth - 40);
    } catch (e) {}

    // dialogue sequence
    let typedAnything = false;
    if (s && s.discussion && Array.isArray(s.discussion.dialogue) && s.discussion.dialogue.length) {
      for (let i = 0; i < s.discussion.dialogue.length; i++) {
        const block = s.discussion.dialogue[i] || {};
        try { this.speakerText.setText(block.speaker || ''); } catch (e) {}
        const line = block.line || block.text || '';
        if (line && line.length) typedAnything = true;
        await this.typeText(line);
      }
    } else {
      const fullText = Array.isArray(s.text) ? s.text.join('\n') : (s.text || '');
      if (fullText && fullText.length) typedAnything = true;
      await this.typeText(fullText);
    }

    // reveal / choices logic
    this.clearChoices();
    const reveal = (invokedByClick = false) => {
      const autoNext = (s && (s.next_scene || s.nextScene));
      const hasOptions = (s && ((s.replaceOptions && s.replaceOptions.length) || (s.choix && s.choix.options && s.choix.options.length) || (s.choices && s.choices.length)));
      if (autoNext && !hasOptions) { try { this.vn.gotoScene(autoNext); } catch (e) { console.warn('DialogScene: auto next failed', e); } return; }
      const clickNext = (s && (s.next_on_click || s.nextOnClick));
      if (clickNext && invokedByClick) { try { this.vn.gotoScene(clickNext); } catch (e) { console.warn('DialogScene: next_on_click failed', e); } return; }
      if ((s.replaceOptions && Array.isArray(s.replaceOptions) && s.replaceOptions.length) || (s.choix && Array.isArray(s.choix.options) && s.choix.options.length)) {
        try { this.speakerText.setText('CHOIX'); } catch (e) {}
        try { this.portrait && this.portrait.removeAll && this.portrait.removeAll(true); } catch (e) {}
        this.dialogText.setText('');
        const baseX = this.dialogText.x || (this.dialogLeft + 24);
        const wrapW = this.dialogWidth - 80;
        const lineH = 26;
        let y = (this.dialogText.y || 0) + (this.dialogText.height || 0) + 8;
        const opts = (s.replaceOptions && s.replaceOptions.length) ? s.replaceOptions : ((s.choix && s.choix.options) ? s.choix.options : []);
        const maxY = this.dialogTop + this.dialogHeight - 12 - (opts.length * lineH);
        if (y > maxY) y = Math.max(this.dialogTop + 12, maxY);
        opts.forEach((opt, idx) => {
          const text = typeof opt === 'string' ? opt : (opt.text || opt.line || '');
          const bg = this.add.rectangle(baseX - 8, y + (lineH/2), wrapW, lineH - 6, 0x000000, 0.35).setOrigin(0, 0.5).setDepth(5);
          const btn = this.add.text(baseX, y, `${idx+1}. ${text}`, { font: '20px Arial', fill: '#fff', wordWrap: { width: wrapW } }).setInteractive().setDepth(6);
          btn.on('pointerover', ()=>{ bg.setFillStyle(0x111111, 0.6); btn.setStyle({ fill: '#ff0' }); });
          btn.on('pointerout', ()=>{ bg.setFillStyle(0x000000, 0.35); btn.setStyle({ fill: '#fff' }); });
          btn.on('pointerdown', ()=>{
            if (s.choix && s.choix.options && s.choix.options[idx]) {
              this.vn.chooseOption(s.choix.options[idx]);
            } else if (s.choices && s.choices[idx]) {
              this.vn.choose(idx);
            } else {
              this.events.emit('vn:option', { index: idx, text });
            }
          });
          this.choicesGroup.addMultiple([bg, btn]);
          y += lineH;
        });
      }
      console.log('DialogScene: choices revealed for', s && s.id);
    };

    if (typedAnything) {
      this._choicesPending = true;
      console.log('DialogScene: typing finished — waiting for click to reveal choices');
      this.input.once('pointerdown', () => { this._choicesPending = false; reveal(true); });
    } else {
      reveal(false);
    }
  }

  typeText(text, speed = 20) {
    this.dialogText.setText('');
    this.typing = true;
    return new Promise(resolve => {
      let i = 0;
      const step = () => {
        if (!this.typing) {
          this.dialogText.setText(text);
          this.typing = false;
          return resolve();
        }
        if (i <= text.length) {
          this.dialogText.setText(text.substring(0, i));
          i++;
          this.time.delayedCall(speed, step);
        } else {
          this.typing = false;
          resolve();
        }
      };
      step();
    });
  }

  onKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
      const snapshot = { chapter: this.vn.chapter ? this.vn.chapter.meta && this.vn.chapter.meta.title : null, currentSceneId: this.vn.currentSceneId, vars: this.vn.vars };
      const res = this.saveManager.save(1, snapshot);
      console.log('Save:', res);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyL') {
      const res = this.saveManager.load(1);
      if (res.ok) {
        const data = res.data;
        if (data && data.currentSceneId) this.vn.gotoScene(data.currentSceneId);
      }
      console.log('Load:', res);
      return;
    }
    if (this.typing) { this.typing = false; return; }
    if (/^Digit[1-9]$/.test(e.code) || /^Numpad[1-9]$/.test(e.code)) {
      const digit = parseInt(e.key, 10);
      if (!isNaN(digit)) this.vn.choose(digit - 1);
      return;
    }
    if (e.code === 'Enter' || e.code === 'Space') {
      const s = this.vn.getSceneById(this.vn.currentSceneId);
      if (s) {
        if (s.choices && s.choices.length) this.vn.choose(0);
        else if (s.choix && s.choix.options && s.choix.options.length) this.vn.chooseOption(s.choix.options[0]);
      }
    }
  }

  clearChoices() { this.choicesGroup.clear(true, true); }

  endChapter(d) {
    try { this.scene.stop('VNScene'); } catch (e) { /* ignore */ }
    try { if (this.bgMusic && this.bgMusic.isPlaying) this.bgMusic.stop(); } catch (e) { /* ignore */ }
    const title = d && d.chapter && (d.chapter.title || (d.chapter.meta && d.chapter.meta.title));
    window.dispatchEvent(new CustomEvent('chapterEnded', { detail: { chapter: title } }));
  }
}

