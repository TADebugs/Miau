import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type Api, type Status } from "../shared/ipc";
const api: Api = {
  status: () => ipcRenderer.invoke(CHANNELS.status),
  action: (action) => ipcRenderer.invoke(CHANNELS.action, action),
  drag: (value) => ipcRenderer.invoke(CHANNELS.drag, value),
  hitTest: (value) => ipcRenderer.invoke(CHANNELS.hitTest, value),
  subscribe: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, status: Status) =>
      callback(status);
    ipcRenderer.on(CHANNELS.changed, listener);
    return () => ipcRenderer.removeListener(CHANNELS.changed, listener);
  },
};
contextBridge.exposeInMainWorld("api", api);
