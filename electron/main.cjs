const { app, BrowserWindow, ipcMain, dialog, session } = require('electron');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const { createProxyServer, fetchTextRemote } = require('./proxy.cjs');

let mainWindow = null;
let proxyInfo = null;

function getStorePath() {
  return path.join(app.getPath('userData'), 'demir-player-data.json');
}

function sendWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('window:state', {
    isMaximized: mainWindow.isMaximized(),
    isFullScreen: mainWindow.isFullScreen(),
    isAlwaysOnTop: mainWindow.isAlwaysOnTop(),
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    title: 'Demir Player',
    backgroundColor: '#09090c',
    frame: false,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    sendWindowState();
  });

  mainWindow.on('maximize', sendWindowState);
  mainWindow.on('unmaximize', sendWindowState);
  mainWindow.on('enter-full-screen', sendWindowState);
  mainWindow.on('leave-full-screen', sendWindowState);

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173';
  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');

  if (!app.isPackaged && process.env.NODE_ENV !== 'production') {
    try {
      await mainWindow.loadURL(devUrl);
    } catch {
      if (fs.existsSync(distIndex)) {
        await mainWindow.loadFile(distIndex);
      }
    }
  } else {
    await mainWindow.loadFile(distIndex);
  }
}

app.whenReady().then(async () => {
  // Ignore TLS cert errors inside renderer for channel logos / direct streams
  session.defaultSession.setCertificateVerifyProc((_, callback) => {
    callback(0);
  });

  try {
    proxyInfo = await createProxyServer();
    console.log(`[Demir Player] Local CORS-Free Proxy aktif: ${proxyInfo.baseProxyUrl}`);
  } catch (err) {
    console.error('[Demir Player] Proxy başlatılamadı:', err);
  }

  // IPC Handlers: Window
  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });
  ipcMain.handle('window:toggleMaximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
    sendWindowState();
  });
  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });
  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() || false;
  });
  ipcMain.handle('window:setAlwaysOnTop', (_, flag) => {
    mainWindow?.setAlwaysOnTop(Boolean(flag));
    sendWindowState();
    return mainWindow?.isAlwaysOnTop() || false;
  });
  ipcMain.handle('window:toggleFullscreen', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    sendWindowState();
    return next;
  });

  // IPC Handlers: Proxy & Remote Fetch
  ipcMain.handle('proxy:getBaseUrl', () => {
    return proxyInfo?.baseProxyUrl || '';
  });

  ipcMain.handle('network:fetchText', async (_, url, userAgent) => {
    try {
      const text = await fetchTextRemote(url, userAgent || undefined);
      return { ok: true, text };
    } catch (err) {
      return { ok: false, error: err.message || 'İstek başarısız oldu.' };
    }
  });

  // IPC Handlers: File Dialogs
  ipcMain.handle('dialog:openM3U', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'M3U / M3U8 Oynatma Listesi Seç',
      filters: [
        { name: 'IPTV Oynatma Listeleri', extensions: ['m3u', 'm3u8', 'txt'] },
        { name: 'Tüm Dosyalar', extensions: ['*'] },
      ],
      properties: ['openFile'],
    });
    if (result.canceled || !result.filePaths.length) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      return {
        canceled: false,
        filePath,
        fileName: path.basename(filePath),
        content,
      };
    } catch (err) {
      return { canceled: false, error: err.message };
    }
  });

  ipcMain.handle('dialog:openEPG', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'XMLTV EPG Dosyası Seç',
      filters: [
        { name: 'XMLTV EPG Dosyaları', extensions: ['xml', 'gz'] },
        { name: 'Tüm Dosyalar', extensions: ['*'] },
      ],
      properties: ['openFile'],
    });
    if (result.canceled || !result.filePaths.length) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    try {
      let content;
      if (filePath.toLowerCase().endsWith('.gz')) {
        const raw = fs.readFileSync(filePath);
        content = zlib.gunzipSync(raw).toString('utf8');
      } else {
        content = fs.readFileSync(filePath, 'utf8');
      }
      return {
        canceled: false,
        filePath,
        fileName: path.basename(filePath),
        content,
      };
    } catch (err) {
      return { canceled: false, error: err.message };
    }
  });

  ipcMain.handle('dialog:openSubtitle', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Altyazı Dosyası Seç (.srt / .vtt / .ass)',
      filters: [
        { name: 'Altyazı Dosyaları', extensions: ['srt', 'vtt', 'ass', 'ssa', 'txt'] },
        { name: 'Tüm Dosyalar', extensions: ['*'] },
      ],
      properties: ['openFile'],
    });
    if (result.canceled || !result.filePaths.length) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    try {
      const raw = fs.readFileSync(filePath);
      let content = '';
      // Detect UTF-8 BOM or valid UTF-8, otherwise fall back to Windows-1254 (Turkish)
      try {
        const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
        content = utf8Decoder.decode(raw);
      } catch {
        const trDecoder = new TextDecoder('windows-1254');
        content = trDecoder.decode(raw);
      }
      return {
        canceled: false,
        filePath,
        fileName: path.basename(filePath),
        content,
      };
    } catch (err) {
      return { canceled: false, error: err.message };
    }
  });

  // IPC Handlers: Local JSON Persistence
  ipcMain.handle('store:load', () => {
    const filePath = getStorePath();
    try {
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  ipcMain.handle('store:save', (_, data) => {
    const filePath = getStorePath();
    try {
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tmpPath, filePath);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (proxyInfo?.server) {
    try {
      proxyInfo.server.close();
    } catch {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
