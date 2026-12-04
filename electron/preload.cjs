const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('demirAPI', {
  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('window:setAlwaysOnTop', flag),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  onWindowStateChange: (callback) => {
    const listener = (_, state) => callback(state);
    ipcRenderer.on('window:state', listener);
    return () => ipcRenderer.removeListener('window:state', listener);
  },

  // Proxy & Network
  getProxyBaseUrl: () => ipcRenderer.invoke('proxy:getBaseUrl'),
  fetchText: (url, userAgent) => ipcRenderer.invoke('network:fetchText', url, userAgent),

  // Native File Dialogs
  openM3UFile: () => ipcRenderer.invoke('dialog:openM3U'),
  openEPGFile: () => ipcRenderer.invoke('dialog:openEPG'),
  openSubtitleFile: () => ipcRenderer.invoke('dialog:openSubtitle'),

  // Persistent Storage
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (data) => ipcRenderer.invoke('store:save', data),
});
