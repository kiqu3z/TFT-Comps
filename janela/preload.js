const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tftWin', {
  hide: () => ipcRenderer.send('hide'),
  quit: () => ipcRenderer.send('quit'),
  copy: text => ipcRenderer.send('copy', String(text)),
});
