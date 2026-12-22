import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS, type Api, type Status, type Gaze } from "../shared/ipc";
const api: Api = {
  captureStatus: () => ipcRenderer.invoke(CHANNELS.captureStatus),
  captureCommand: (command) =>
    ipcRenderer.invoke(CHANNELS.captureCommand, command),
  captureReady: (token) => ipcRenderer.invoke(CHANNELS.captureReady, token),
  subscribeCapture: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      state: import("../shared/capture").CaptureState,
    ) => callback(state);
    ipcRenderer.on(CHANNELS.captureChanged, listener);
    return () => ipcRenderer.removeListener(CHANNELS.captureChanged, listener);
  },
  setupStatus: () => ipcRenderer.invoke(CHANNELS.setupStatus),
  setupCommand: (command) => ipcRenderer.invoke(CHANNELS.setupCommand, command),
  subscribeGaze: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, gaze: Gaze) =>
      callback(gaze);
    ipcRenderer.on(CHANNELS.gaze, listener);
    return () => ipcRenderer.removeListener(CHANNELS.gaze, listener);
  },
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
