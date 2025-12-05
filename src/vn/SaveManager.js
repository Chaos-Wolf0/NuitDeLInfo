export default class SaveManager {
  constructor() {
    this.api = (typeof window !== 'undefined' && window.electronAPI) ? window.electronAPI : null;
  }

  save(slot = 1, data = {}) {
    console.log('SaveManager.save called slot=', slot);
    if (this.api && this.api.saveGame) {
      try {
        const res = this.api.saveGame(slot, data);
        console.log('SaveManager: saved via electronAPI', res);
        return res;
      } catch (err) {
        console.error('SaveManager: electronAPI save failed', err);
        return { ok: false, error: String(err) };
      }
    }

    try {
      localStorage.setItem(`vn_save_${slot}`, JSON.stringify(data));
      console.log('SaveManager: saved to localStorage');
      return { ok: true };
    } catch (err) {
      console.error('SaveManager: localStorage save failed', err);
      return { ok: false, error: String(err) };
    }
  }

  load(slot = 1) {
    console.log('SaveManager.load called slot=', slot);
    if (this.api && this.api.loadGame) {
      try {
        const res = this.api.loadGame(slot);
        console.log('SaveManager: loaded via electronAPI', res);
        return res;
      } catch (err) {
        console.error('SaveManager: electronAPI load failed', err);
        return { ok: false, error: String(err) };
      }
    }

    try {
      const raw = localStorage.getItem(`vn_save_${slot}`);
      if (!raw) {
        console.log('SaveManager: no localStorage save found');
        return { ok: false, error: 'not_found' };
      }
      const data = JSON.parse(raw);
      console.log('SaveManager: loaded from localStorage', data);
      return { ok: true, data };
    } catch (err) {
      console.error('SaveManager: localStorage load failed', err);
      return { ok: false, error: String(err) };
    }
  }
}
