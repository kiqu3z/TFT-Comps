// Janela "sempre por cima" para usar o recomendador ao lado do TFT, sem Overwolf.
// O TFT precisa estar em modo "Sem bordas" (Borderless) ou "Janela" para a janela aparecer por cima.
const { app, BrowserWindow, Menu, Tray, clipboard, globalShortcut, ipcMain, nativeImage, screen, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const PAGE = path.join(__dirname, '..', 'tft-overwolf', 'windows', 'in_game.html');
const BOUNDS_FILE = () => path.join(app.getPath('userData'), 'bounds.json');
const ICON = path.join(__dirname, '..', 'tft-overwolf', 'icons', 'icon.png');
const HOTKEY = 'Alt+C';
let win, tray;

// só uma cópia aberta: abrir de novo apenas mostra a janela existente
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });

function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(BOUNDS_FILE(), 'utf8'));
    const visible = screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return b.x >= a.x - 50 && b.y >= a.y - 50 && b.x < a.x + a.width && b.y < a.y + a.height;
    });
    if (visible) return b;
  } catch { }
  const a = screen.getPrimaryDisplay().workArea;
  return { width: 400, height: 720, x: a.x + 20, y: a.y + 100 };
}

function createWindow() {
  win = new BrowserWindow({
    ...loadBounds(),
    minWidth: 320,
    minHeight: 300,
    frame: false,
    backgroundColor: '#0c0f14',
    alwaysOnTop: true,
    skipTaskbar: false,
    title: 'TFT Comps',
    icon: ICON,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.setAlwaysOnTop(true, 'screen-saver'); // nível mais alto: fica acima de jogos em modo sem bordas
  win.setVisibleOnAllWorkspaces(true);
  win.loadFile(PAGE);

  const saveBounds = () => { try { fs.writeFileSync(BOUNDS_FILE(), JSON.stringify(win.getBounds())); } catch { } };
  win.on('moved', saveBounds);
  win.on('resized', saveBounds);
  // links externos abrem no navegador padrão
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function toggle() {
  if (!win) return;
  if (win.isVisible()) win.hide();
  else { win.showInactive(); win.setAlwaysOnTop(true, 'screen-saver'); }
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip(`TFT Comps — ${HOTKEY} mostra/oculta`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `Mostrar / ocultar (${HOTKEY})`, click: toggle },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() },
  ]));
  tray.on('click', toggle);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  // autoteste: TFT_SELFTEST=caminho.png → espera carregar, salva print da janela e fecha
  if (process.env.TFT_SELFTEST) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      if (process.env.TFT_SELFTEST_JS) {
        const out = await win.webContents.executeJavaScript(fs.readFileSync(process.env.TFT_SELFTEST_JS, 'utf8'));
        console.log('selftest-js', JSON.stringify(out));
        console.log('selftest-clipboard', await clipboard.readText());
        await new Promise(r => setTimeout(r, 1500));
      }
      const img = await Promise.race([win.webContents.capturePage(), new Promise(r => setTimeout(r, 4000))]);
      if (img) fs.writeFileSync(process.env.TFT_SELFTEST, img.toPNG());
      console.log('selftest', JSON.stringify({ onTop: win.isAlwaysOnTop(), bounds: win.getBounds() }));
      app.quit();
    }, 5000));
  }
  if (!globalShortcut.register(HOTKEY, toggle)) console.warn(`Atalho ${HOTKEY} já está em uso por outro programa.`);
});
ipcMain.on('hide', () => win && win.hide());
ipcMain.on('quit', () => app.quit());
ipcMain.on('copy', (_e, text) => clipboard.writeText(text));
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
