export default class VNManager {
  constructor(scene) {
    this.scene = scene; // Phaser.Scene context
    this.chapter = null;
    this.currentSceneId = null;
    this.vars = {};
  }

  async loadChapter(chapterId) {
    // Try a relative path first (works when the renderer is served or packaged),
    // then fall back to an absolute dev-server URL (helps during Electron dev).
    const relUrl = `/assets/chapters/${chapterId}.json`;
    console.log('VNManager: attempting relative load from', relUrl);
    try {
      const r1 = await fetch(relUrl);
      if (r1.ok) {
        const data1 = await r1.json();
        this.chapter = data1;
        this.currentSceneId = data1.meta && data1.meta.start ? data1.meta.start : (data1.start_scene ? data1.start_scene : (data1.scenes[0] && data1.scenes[0].id));
        return data1;
      }
      console.warn('VNManager: relative load returned', r1.status, r1.statusText);
    } catch (err) {
      console.warn('VNManager: relative fetch failed', err && err.message);
    }

    // Build an absolute URL for the chapter JSON. Prefer window.location.origin when available.
    let base = '';
    if (typeof window !== 'undefined' && window.location && window.location.protocol && window.location.protocol !== 'file:') {
      base = window.location.origin;
    } else {
      // fallback to dev server host — this helps when Electron loads a file:// URL in some setups
      base = 'http://localhost:5173';
    }
    const url = `${base}/assets/chapters/${chapterId}.json`;
    console.log('VNManager: attempting absolute load from', url);
    const maxAttempts = 3;
    let attempt = 0;
    let lastErr = null;
    while (attempt < maxAttempts) {
      try {
        attempt++;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
        const data = await res.json();
        this.chapter = data;
        this.currentSceneId = data.meta && data.meta.start ? data.meta.start : (data.start_scene ? data.start_scene : (data.scenes[0] && data.scenes[0].id));
        return data;
      } catch (err) {
        lastErr = err;
        console.error(`VNManager.loadChapter attempt ${attempt} failed for ${url}:`, err && err.message);
        // small backoff
        await new Promise(r => setTimeout(r, 300 * attempt));
      }
    }

    // emit an error event on the scene to allow UI feedback
    try { this.scene && this.scene.events && this.scene.events.emit('vn:error', { message: String(lastErr), url }); } catch (e) { /* ignore */ }
    throw lastErr;
  }

  getSceneById(id) {
    if (!this.chapter) return null;
    return this.chapter.scenes.find(s => s.id === id) || null;
  }

  gotoScene(id) {
    const s = this.getSceneById(id);
    if (!s) return false;
    this.currentSceneId = id;
    console.log('VNManager: gotoScene -> emitting vn:scene for', id);
    this.scene.events.emit('vn:scene', s);
    return true;
  }

  startChapter(chapterId) {
    return this.loadChapter(chapterId).then(()=>{
      this.gotoScene(this.currentSceneId);
    });
  }

  choose(index) {
    const s = this.getSceneById(this.currentSceneId);
    // support old format: s.choices
    if (s && s.choices && s.choices[index]) {
      const next = s.choices[index].next;
      if (next === 'end') {
        this.scene.events.emit('vn:end', { chapter: this.chapter });
        return true;
      }
      return this.gotoScene(next);
    }
    // support new format: s.choix.options
    if (s && s.choix && s.choix.options && s.choix.options[index]) {
      return this.chooseOption(s.choix.options[index]);
    }
    return false;
  }

  chooseOption(opt) {
    if (!opt) return false;
    if (opt.next_scene) {
      return this.gotoScene(opt.next_scene);
    }
    if (opt.next_chapter) {
      return this.startChapter(opt.next_chapter).then(()=>{
        if (opt.next_scene) this.gotoScene(opt.next_scene);
      }).catch(err => { console.error('VNManager.chooseOption: failed to start chapter', err); });
    }
    if (opt.next === 'end' || opt.next_scene === 'end') {
      this.scene.events.emit('vn:end', { chapter: this.chapter });
      return true;
    }
    return false;
  }
}
