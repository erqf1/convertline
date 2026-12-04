'use strict';

// Mit dem System starten: Eintrag beim Anmelden, Start unsichtbar mit --hidden.
// Windows/macOS über die Anmeldeelemente von Electron, Linux über ~/.config/autostart/<id>.desktop.
// testHome: Tests schreiben NUR dorthin (immer als .desktop-Datei) und fassen den echten Autostart nie an.
const fs = require('fs');
const os = require('os');
const path = require('path');

const FLAG = '--hidden';

module.exports = function createAutostart(app, { id, name, testHome = null }) {
  const exe = () => process.env.APPIMAGE || process.execPath;
  // im Entwicklungsmodus (electron .) muss der App-Ordner mit
  const args = () => (process.defaultApp && process.argv[1] ? [path.resolve(process.argv[1])] : []).concat(FLAG);
  const useFile = () => !!testHome || process.platform === 'linux';
  const file = () => path.join(testHome || process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'autostart', `${id}.desktop`);
  const quote = (s) => (/[\s"]/.test(s) ? `"${s.replace(/(["\\$`])/g, '\\$1')}"` : s);

  function set(on) {
    try {
      if (useFile()) {
        const f = file();
        if (on) {
          fs.mkdirSync(path.dirname(f), { recursive: true });
          fs.writeFileSync(f, ['[Desktop Entry]', 'Type=Application', `Name=${name}`, `Exec=${[exe(), ...args()].map(quote).join(' ')}`,
            'Terminal=false', 'NoDisplay=true', 'X-GNOME-Autostart-enabled=true', ''].join('\n'));
        } else if (fs.existsSync(f)) fs.unlinkSync(f);
        return true;
      }
      app.setLoginItemSettings({ openAtLogin: !!on, path: exe(), args: args() });
      return true;
    } catch {
      return false;
    }
  }
  function get() {
    try {
      if (useFile()) return fs.existsSync(file());
      return !!app.getLoginItemSettings({ path: exe(), args: args() }).openAtLogin;
    } catch {
      return false;
    }
  }
  function entry() {
    try {
      return useFile() && fs.existsSync(file()) ? fs.readFileSync(file(), 'utf8') : '';
    } catch {
      return '';
    }
  }
  // unsichtbar gestartet? (macOS meldet den Start beim Anmelden selbst)
  const hiddenStart = process.argv.includes(FLAG) || (process.platform === 'darwin' && !!app.getLoginItemSettings().wasOpenedAtLogin);
  return { set, get, entry, hiddenStart, FLAG };
};
