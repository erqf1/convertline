'use strict';

// Updates für alle Line-Programme mit Electron (diese Datei ist überall gleich: Tuneline, Textline, Picline, Webline,
// Gitline, Convertline). Sucht nach dem Start und dann regelmäßig, lädt im Hintergrund und fragt dann nach - oder
// installiert ohne Nachfrage beim Beenden, wenn "automatisch" an ist. Bedienung in den Einstellungen: shared/updates-ui.js.
const HOUR = 60 * 60 * 1000;

function newer(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}

/**
 * repo 'erqf1/textline', name 'Textline', t(key, vars) Texte, win() Fenster für Fragen (darf null sein),
 * load()/save(obj) eigene kleine Merkdatei, install(run) führt run() aus, sobald das Programm bereit zum Beenden ist
 * (z. B. nach der Frage nach ungespeicherten Dateien), send(state) schickt den Stand an die Oberfläche
 */
function setupUpdates({ electron, repo, name, t, win, load, save, install, send, selfTest, getUpdater = () => require('electron-updater').autoUpdater }) {
  const { app, dialog, ipcMain, net, shell } = electron;
  const linuxFolder = () => process.platform === 'linux' && !/^\/(usr|opt)\//.test(app.getPath('exe'));
  // Portable Version, Mac (nicht signiert) und tar.gz können sich nicht selbst ersetzen: dort nur Bescheid geben
  const selfInstall = app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR && process.platform !== 'darwin' && !linuxFolder();
  let updater = null;
  if (selfInstall && !selfTest) {
    try {
      updater = getUpdater();
    } catch {
      updater = null;
    }
  }
  const state = { phase: 'idle', version: '', percent: 0, current: app.getVersion(), auto: !!load().auto, selfInstall: !!updater };
  let page = `https://github.com/${repo}/releases/latest`;
  let byUser = false;
  let asking = false;
  const set = (patch) => {
    Object.assign(state, patch);
    send({ ...state });
  };
  const later = (version) => {
    const l = load();
    return l.version === version && Date.now() < l.until;
  };
  const ask = async (message, detail, yes) => {
    if (asking) return false;
    asking = true;
    const options = { type: 'info', buttons: [yes, t('later')], defaultId: 0, cancelId: 1, title: t('updateTitle'), message, detail };
    try {
      const w = win();
      const { response } = w ? await dialog.showMessageBox(w, options) : await dialog.showMessageBox(options);
      return response === 0;
    } finally {
      asking = false;
    }
  };
  const run = () => install(() => updater.quitAndInstall(true, true)); // still, danach wieder starten

  // ---- lädt und installiert selbst
  let retry = null;
  if (updater) {
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true;
    updater.on('update-available', (info) => set({ phase: 'loading', version: info.version, percent: 0 }));
    updater.on('download-progress', (p) => {
      const percent = Math.floor(p.percent || 0);
      if (percent !== state.percent) set({ phase: 'loading', percent });
    });
    updater.on('update-not-available', () => set({ phase: 'none' }));
    updater.on('error', () => {
      // offline oder GitHub-Limit: in 10 Minuten nochmal
      clearTimeout(retry);
      retry = setTimeout(() => check(false), HOUR / 6);
      if (state.phase !== 'ready') set({ phase: byUser ? 'error' : 'idle' });
    });
    updater.on('update-downloaded', async (info) => {
      set({ phase: 'ready', version: info.version, percent: 100 });
      // Automatisch: keine Frage, es installiert sich beim Beenden. Vom Nutzer gesucht: der Knopf steht schon da.
      if (state.auto || byUser || later(info.version)) return;
      if (await ask(t('updateReady', { version: info.version }), t('updateDetail'), t('restartNow'))) run();
      else save({ ...load(), version: info.version, until: Date.now() + 14 * 24 * HOUR });
    });
  }

  // ---- kann nur Bescheid geben
  const look = async () => {
    const res = await net.fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': name },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rel = await res.json();
    const version = String(rel.tag_name || '').replace(/^v/, '');
    if (!version || !newer(version, state.current)) return set({ phase: 'none' });
    page = rel.html_url || page;
    set({ phase: 'page', version });
    if (byUser || later(version)) return;
    if (await ask(t('updateAvailable', { version }), t('updateManualDetail'), t('openDownloadPage'))) shell.openExternal(page);
    else save({ ...load(), version, until: Date.now() + 14 * 24 * HOUR });
  };

  async function check(manual) {
    if (selfTest) return;
    if (['checking', 'loading', 'ready'].includes(state.phase)) return;
    byUser = manual;
    if (manual) set({ phase: 'checking' });
    try {
      if (updater) await updater.checkForUpdates();
      else await look();
    } catch {
      if (!['loading', 'ready'].includes(state.phase)) set({ phase: manual ? 'error' : 'idle' });
    }
  }

  ipcMain.handle('updates:get', () => ({ ...state }));
  ipcMain.handle('updates:check', () => check(true));
  ipcMain.handle('updates:install', () => {
    if (state.phase === 'ready' && updater) run();
    else if (state.phase === 'page') shell.openExternal(page);
  });
  ipcMain.handle('updates:auto', (_e, on) => {
    save({ ...load(), auto: !!on });
    set({ auto: !!on });
  });

  if (!app.isPackaged || selfTest) return { check, state };
  setTimeout(() => check(false), updater ? 5000 : 8000);
  setInterval(() => check(false), updater ? HOUR : 6 * HOUR);
  return { check, state };
}

module.exports = { setupUpdates, newer };
