'use strict';

const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const { fork } = require('node:child_process');
const path = require('node:path');

const PORT = Number(process.env.BCS_DESKTOP_PORT || 43189);
const APP_URL = `http://127.0.0.1:${PORT}`;
let serverProcess = null;
let mainWindow = null;
let quitting = false;

function waitForServer(timeoutMs = 20000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const check = async () => {
      if (quitting) return reject(new Error('App is closing.'));
      try {
        const response = await fetch(APP_URL + '/api/health', { cache: 'no-store' });
        if (response.ok) return resolve();
      } catch {
        // The bundled Express server may still be starting.
      }
      if (Date.now() - startedAt > timeoutMs) {
        return reject(new Error('BCS Man local service did not start in time.'));
      }
      setTimeout(check, 250);
    };
    check();
  });
}

function startLocalServer() {
  const serverFile = path.join(app.getAppPath(), 'dist-electron', 'server.mjs');
  serverProcess = fork(serverFile, [], {
    cwd: app.getPath('userData'),
    execPath: process.execPath,
    execArgv: [],
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      BCS_DESKTOP: 'true',
      BCS_DIST_DIR: path.join(app.getAppPath(), 'dist'),
      PORT: String(PORT),
    },
    stdio: 'ignore',
    windowsHide: true,
  });
  serverProcess.on('error', (error) => {
    dialog.showErrorBox('BCS Man service error', error.message);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: false,
    backgroundColor: '#f8fafc',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow && mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  mainWindow.loadURL(APP_URL);
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  startLocalServer();
  try {
    await waitForServer();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  } catch (error) {
    dialog.showErrorBox(
      'BCS Man could not start',
      error instanceof Error ? error.message : 'Unknown startup error.',
    );
    app.quit();
  }
});

app.on('before-quit', () => {
  quitting = true;
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
