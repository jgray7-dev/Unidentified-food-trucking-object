// ===================== PLATFORM LAYER =====================
// Everything that differs between the desktop app (Electron + Steam) and a plain browser goes through here,
// so the game code never has to care where it's running.
//   window.ufto is provided by electron/preload.js when running as the desktop app.
const Platform = (() => {
  const desktop = typeof window !== 'undefined' && !!window.ufto;
  const storage = desktop ? window.ufto.storage : {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } },
    remove: k => { try { localStorage.removeItem(k); } catch (e) { } },
  };
  return {
    desktop,
    os: desktop ? window.ufto.os : 'web',           // 'darwin' | 'win32' | 'linux' | 'web'
    storage,                                         // save files (disk on desktop, localStorage on web)
    quit: () => desktop ? window.ufto.quit() : null,
    toggleFullscreen: () => desktop ? window.ufto.toggleFullscreen() : (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { })),
    steam: desktop ? window.ufto.steam : null,       // filled in when Steamworks is integrated (see docs/ROADMAP.md)
  };
})();
