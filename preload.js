// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
    getDirectoryTree: (dirPath, options) => ipcRenderer.invoke('fs:getDirectoryTree', { dirPath, options }),
    savePNG: (dataURL) => ipcRenderer.invoke('dialog:savePNG', dataURL),
    copyToClipboard: (text) => navigator.clipboard.writeText(text)
});