import { app, BrowserWindow, Menu, dialog, shell, type MenuItemConstructorOptions } from 'electron';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRpsApp } from '../src/server/createApp';
import { getSqliteDbPath } from '../src/db/sqlite';

let mainWindow: BrowserWindow | null = null;
let httpServer: http.Server | null = null;
let serverUrl = '';

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

function isDirWritable(dirPath: string): boolean {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    fs.accessSync(dirPath, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveDatabasePath(): string {
  if (process.env.SQLITE_DB_PATH) {
    return path.resolve(process.cwd(), process.env.SQLITE_DB_PATH);
  }

  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
  if (portableDir) {
    const portableDataDir = path.join(portableDir, 'data');
    if (isDirWritable(portableDataDir)) {
      return path.join(portableDataDir, 'rpsku.sqlite');
    }
  }

  return path.join(app.getPath('userData'), 'rpsku.sqlite');
}

function resolveAssetPaths() {
  const isPackaged = app.isPackaged;
  const appPath = app.getAppPath();
  const rootDir = isPackaged ? appPath : process.cwd();

  const distDir = path.join(rootDir, 'dist');

  const samplePdfCandidates = [
    isPackaged ? path.join(process.resourcesPath, 'rps-sample.pdf') : '',
    path.join(rootDir, 'rps-sample.pdf'),
    path.join(process.cwd(), 'rps-sample.pdf'),
  ].filter(Boolean);
  const samplePdfPath =
    samplePdfCandidates.find((p) => fs.existsSync(p)) || samplePdfCandidates[0];

  const logoCandidates = [
    isPackaged ? path.join(process.resourcesPath, 'umdp-logo.png') : '',
    path.join(rootDir, 'src', 'assets', 'umdp-logo.png'),
    path.join(process.cwd(), 'src', 'assets', 'umdp-logo.png'),
  ].filter(Boolean);
  const logoPath = logoCandidates.find((p) => fs.existsSync(p)) || '';

  const iconCandidates = [
    isPackaged ? path.join(process.resourcesPath, 'icon.png') : '',
    path.join(rootDir, 'build', 'icon.png'),
    path.join(process.cwd(), 'build', 'icon.png'),
  ].filter(Boolean);
  const iconPath = iconCandidates.find((p) => fs.existsSync(p)) || undefined;

  return { distDir, samplePdfPath, logoPath, iconPath };
}

async function startEmbeddedServer(): Promise<string> {
  if (process.env.ELECTRON_START_URL) {
    return process.env.ELECTRON_START_URL;
  }

  const dbPath = resolveDatabasePath();
  process.env.SQLITE_DB_PATH = dbPath;

  const { distDir, samplePdfPath, logoPath } = resolveAssetPaths();
  if (logoPath) {
    process.env.RPSKU_LOGO_PATH = logoPath;
  }

  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(
      `Berkas build frontend tidak ditemukan di: ${distDir}. Jalankan "npm run build" terlebih dahulu.`,
    );
  }

  const expressApp = createRpsApp({
    distDir,
    samplePdfPath,
    serveStatic: true,
  });

  return await new Promise<string>((resolve, reject) => {
    const server = http.createServer(expressApp);
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      httpServer = server;
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Gagal mendapatkan port server lokal RPSKu.'));
        return;
      }
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

function buildAppMenu(iconPath?: string): Menu {
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Berkas',
      submenu: [
        {
          label: 'Cetak / Simpan PDF',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            mainWindow?.webContents.print({ printBackground: true });
          },
        },
        {
          label: 'Buka Lokasi Database SQLite',
          click: () => {
            const dbPath = getSqliteDbPath();
            if (fs.existsSync(dbPath)) {
              shell.showItemInFolder(dbPath);
            } else {
              void shell.openPath(path.dirname(dbPath));
            }
          },
        },
        { type: 'separator' },
        { label: 'Keluar', role: 'quit' },
      ],
    },
    {
      label: 'Sunting',
      submenu: [
        { label: 'Urungkan', role: 'undo' },
        { label: 'Ulangi', role: 'redo' },
        { type: 'separator' },
        { label: 'Potong', role: 'cut' },
        { label: 'Salin', role: 'copy' },
        { label: 'Tempel', role: 'paste' },
        { label: 'Pilih Semua', role: 'selectAll' },
      ],
    },
    {
      label: 'Tampilan',
      submenu: [
        { label: 'Muat Ulang', role: 'reload' },
        { type: 'separator' },
        { label: 'Perbesar', role: 'zoomIn' },
        { label: 'Perkecil', role: 'zoomOut' },
        { label: 'Ukuran Normal', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Layar Penuh', role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Bantuan',
      submenu: [
        {
          label: 'Tentang RPSKu',
          click: () => {
            const dbPath = getSqliteDbPath();
            const msgOpts: Electron.MessageBoxOptions = {
              type: 'info',
              title: 'Tentang RPSKu',
              message: `RPSKu Desktop v${app.getVersion()}`,
              detail:
                `Aplikasi penyusunan Rencana Pembelajaran Semester (RPS) dan Evaluasi Ketercapaian CPL.\n\n` +
                `Database SQLite:\n${dbPath}`,
              icon: iconPath,
            };
            if (mainWindow) {
              void dialog.showMessageBox(mainWindow, msgOpts);
            } else {
              void dialog.showMessageBox(msgOpts);
            }
          },
        },
      ],
    },
  ];
  return Menu.buildFromTemplate(template);
}

function createMainWindow(url: string): BrowserWindow {
  const { iconPath } = resolveAssetPaths();
  const preloadPath = path.join(__dirname, 'preload.cjs');

  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'RPSKu — Penyusunan RPS & Evaluasi Ketercapaian CPL',
    backgroundColor: '#f8fafc',
    icon: iconPath,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(buildAppMenu(iconPath));

  win.once('ready-to-show', () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (serverUrl && targetUrl.startsWith(serverUrl)) {
      const child = new BrowserWindow({
        width: 1050,
        height: 800,
        title: 'Pratinjau Dokumen — RPSKu',
        icon: iconPath,
        autoHideMenuBar: true,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      void child.loadURL(targetUrl);
      return { action: 'deny' };
    }
    if (/^https?:\/\//i.test(targetUrl)) {
      void shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  void win.loadURL(url);
  return win;
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(async () => {
  try {
    serverUrl = await startEmbeddedServer();
    mainWindow = createMainWindow(serverUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    dialog.showErrorBox('Gagal Menjalankan RPSKu', message);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
});
