// Electron main process: opens the game window and owns anything that needs the OS (save files, Steam later).
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const SAVE_DIR = () => path.join(app.getPath('userData'), 'saves');
const saveFile = key => path.join(SAVE_DIR(), key.replace(/[^a-z0-9_-]/gi, '_') + '.json');

// ---- save files: plain JSON on disk (Steam Cloud can sync this folder later) ----
ipcMain.on('storage:get', (e, key) => {
  try { e.returnValue = fs.readFileSync(saveFile(key), 'utf8'); } catch (err) { e.returnValue = null; }
});
ipcMain.on('storage:set', (e, key, value) => {
  try {
    fs.mkdirSync(SAVE_DIR(), { recursive: true });
    const f = saveFile(key), tmp = f + '.tmp';
    fs.writeFileSync(tmp, value); fs.renameSync(tmp, f); // write-then-rename so a crash can't corrupt the save
  } catch (err) { console.error('save failed', err); }
});
ipcMain.on('storage:remove', (e, key) => { try { fs.unlinkSync(saveFile(key)); } catch (err) { } });
ipcMain.on('app:quit', () => app.quit());
ipcMain.on('app:fullscreen', e => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.setFullScreen(!w.isFullScreen()); });

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 800, minHeight: 500,
    backgroundColor: '#120c24', title: 'Unidentified Food-Trucking Object',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.loadFile(path.join(__dirname, '..', 'game', 'index.html'));
  // F11 / Ctrl+Cmd+F: fullscreen. F12: dev tools while developing.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
    if (input.key === 'F12' && !app.isPackaged) { win.webContents.toggleDevTools(); event.preventDefault(); }
  });
  // Steam Deck / gamescope launches fullscreen
  if (process.env.SteamDeck === '1' || process.env.SteamGamepadUI === '1') win.setFullScreen(true);
}

// macOS needs an app menu for Cmd+Q etc.; other platforms get no menu bar.
if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
else Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => app.quit());
