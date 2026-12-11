// Bridge between the game page and the main process. Only these functions are exposed to the game.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ufto', {
  os: process.platform,
  storage: {
    get: key => ipcRenderer.sendSync('storage:get', key), // sync on purpose: the save is read once at boot
    set: (key, value) => ipcRenderer.send('storage:set', key, value),
    remove: key => ipcRenderer.send('storage:remove', key),
  },
  quit: () => ipcRenderer.send('app:quit'),
  toggleFullscreen: () => ipcRenderer.send('app:fullscreen'),
  steam: null, // step 3: Steamworks (achievements, cloud saves, lobbies, P2P networking)
});
