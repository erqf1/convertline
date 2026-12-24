'use strict';

// Prüft die Update-Logik ohne Electron und ohne Netz: node tools/updates-test.js
const assert = require('node:assert');
const { EventEmitter } = require('node:events');
const { setupUpdates, newer } = require('../src/updates.js');
const ui = require('../src/shared/updates-ui.js');

const tick = () => new Promise((r) => setImmediate(r));
function make({ packaged = true, answer = 1, saved = {}, latest = '9.0.0', portable = false } = {}) {
  const handlers = {};
  const log = { asked: 0, installed: 0, opened: 0, states: [] };
  const updater = new EventEmitter();
  updater.checkForUpdates = async () => {};
  updater.quitAndInstall = (silent, restart) => {
    assert(silent && restart, 'installs silently and restarts');
    log.installed++;
  };
  let file = saved;
  if (portable) process.env.PORTABLE_EXECUTABLE_DIR = 'x';
  else delete process.env.PORTABLE_EXECUTABLE_DIR;
  const electron = {
    app: { isPackaged: packaged, getVersion: () => '1.0.0', getPath: () => '/opt/Line/line' },
    dialog: { showMessageBox: async () => (log.asked++, { response: answer }) },
    ipcMain: { handle: (n, f) => { handlers[n] = f; } },
    net: { fetch: async () => ({ ok: true, json: async () => ({ tag_name: `v${latest}`, html_url: 'https://example.com' }) }) },
    shell: { openExternal: () => log.opened++ },
  };
  setupUpdates({ electron, repo: 'a/b', name: 'Line', t: (k) => k, win: () => null, load: () => file, save: (o) => { file = o; },
    install: (run) => run(), send: (s) => log.states.push(s), selfTest: false, getUpdater: () => updater });
  return { handlers, log, updater, file: () => file, call: (n, ...a) => handlers[n]({}, ...a) };
}

(async () => {
  // Timer (stündliche Suche) sollen den Test nicht offen halten
  for (const n of ['setTimeout', 'setInterval']) { const f = global[n]; global[n] = (...a) => { const h = f(...a); h.unref(); return h; }; }

  assert(newer('1.10.0', '1.9.9') && !newer('1.2.0', '1.2.0') && !newer('1.1.9', '1.2.0'), 'version order');

  let u = make(); // Hintergrund: fragt, "Später" wird gemerkt
  u.updater.emit('update-downloaded', { version: '2.0.0' });
  await tick();
  assert.deepStrictEqual([u.log.asked, u.log.installed, u.file().version], [1, 0, '2.0.0'], 'asks once, later is remembered');
  u.updater.emit('update-downloaded', { version: '2.0.0' });
  await tick();
  assert.strictEqual(u.log.asked, 1, 'does not ask again');

  u = make({ answer: 0 });
  u.updater.emit('update-downloaded', { version: '2.0.0' });
  await tick();
  assert.strictEqual(u.log.installed, 1, 'installs after "restart now"');

  u = make({ saved: { auto: true } }); // Automatisch: keine Frage
  assert.strictEqual((await u.call('updates:get')).auto, true);
  u.updater.emit('update-downloaded', { version: '2.0.0' });
  await tick();
  assert.deepStrictEqual([u.log.asked, u.updater.autoInstallOnAppQuit], [0, true], 'automatic: no question, installs on quit');

  u = make(); // Knopf: suchen -> laden -> installieren, ohne Dialog
  await u.call('updates:check');
  u.updater.emit('update-available', { version: '2.0.0' });
  u.updater.emit('download-progress', { percent: 41.7 });
  assert.deepStrictEqual([u.log.states.at(-1).phase, u.log.states.at(-1).percent], ['loading', 41]);
  await u.call('updates:install');
  assert.strictEqual(u.log.installed, 0, 'not before the download is complete');
  u.updater.emit('update-downloaded', { version: '2.0.0' });
  await tick();
  await u.call('updates:install');
  assert.deepStrictEqual([u.log.asked, u.log.installed], [0, 1], 'button installs without a dialog');

  u = make(); // Schalter merkt sich, ohne "Später" zu verlieren
  await u.call('updates:auto', true);
  assert.strictEqual(u.file().auto, true);
  u = make({ saved: { version: '2.0.0', until: Date.now() + 1e6 } });
  await u.call('updates:auto', true);
  assert.strictEqual(u.file().version, '2.0.0');

  u = make(); // Fehler: nur zeigen, wenn der Nutzer gesucht hat
  u.updater.emit('error', new Error('x'));
  assert.strictEqual(u.log.states.at(-1).phase, 'idle');
  u.updater.checkForUpdates = async () => { throw new Error('offline'); };
  await u.call('updates:check');
  assert.strictEqual(u.log.states.at(-1).phase, 'error');

  u = make({ portable: true }); // Portable: nur Download-Seite
  await u.call('updates:check');
  assert.deepStrictEqual([u.log.states.at(-1).phase, u.log.states.at(-1).selfInstall, u.log.asked], ['page', false, 0]);
  await u.call('updates:install');
  assert.strictEqual(u.log.opened, 1);
  u = make({ portable: true, latest: '1.0.0' });
  await u.call('updates:check');
  assert.strictEqual(u.log.states.at(-1).phase, 'none');

  for (const [k, row] of Object.entries(ui.STRINGS)) {
    assert.strictEqual(row.length, 12, `12 languages: ${k}`);
    for (const p of row[0].match(/\{\w+\}/g) || []) assert(row.every((s) => s.includes(p)), `placeholder ${p} everywhere: ${k}`);
  }
  assert.strictEqual(ui.view('de', { phase: 'ready', version: '2.0.0' }).button, 'Auf 2.0.0 updaten und neu starten');
  console.log('PASS updates');
})().catch((e) => { console.error('FAIL updates:', e.message); process.exit(1); });
