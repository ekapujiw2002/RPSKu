import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('rpskuDesktop', {
  isElectron: true,
  platform: process.platform,
  arch: process.arch,
});
