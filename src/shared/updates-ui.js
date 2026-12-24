// Abschnitt "Updates" in den Einstellungen (in allen Line-Programmen mit Electron gleich): ein Knopf, der sucht, lädt und
// installiert, und der Schalter "automatisch". Texte in 12 Sprachen: en de es fr it pt nl pl tr ru ja zh
(function (root) {
  'use strict';
  const CODES = ['en', 'de', 'es', 'fr', 'it', 'pt', 'nl', 'pl', 'tr', 'ru', 'ja', 'zh'];
  const S = {
    title: ['Updates', 'Updates', 'Actualizaciones', 'Mises à jour', 'Aggiornamenti', 'Atualizações', 'Updates', 'Aktualizacje', 'Güncellemeler', 'Обновления', 'アップデート', '更新'],
    check: ['Check for updates', 'Nach Updates suchen', 'Buscar actualizaciones', 'Rechercher des mises à jour', 'Cerca aggiornamenti', 'Procurar atualizações', 'Zoeken naar updates', 'Sprawdź aktualizacje', 'Güncellemeleri denetle', 'Проверить обновления', 'アップデートを確認', '检查更新'],
    checking: ['Checking…', 'Suche…', 'Buscando…', 'Recherche…', 'Ricerca…', 'A procurar…', 'Zoeken…', 'Sprawdzanie…', 'Denetleniyor…', 'Проверка…', '確認しています…', '正在检查…'],
    loading: ['Downloading {version}… {percent} %', '{version} wird geladen… {percent} %', 'Descargando {version}… {percent} %', 'Téléchargement de {version}… {percent} %', 'Download di {version}… {percent} %', 'A transferir {version}… {percent} %', '{version} downloaden… {percent} %', 'Pobieranie {version}… {percent} %', '{version} indiriliyor… %{percent}', 'Загрузка {version}… {percent} %', '{version} をダウンロード中… {percent} %', '正在下载 {version}… {percent} %'],
    ready: ['Update to {version} and restart', 'Auf {version} updaten und neu starten', 'Actualizar a {version} y reiniciar', 'Passer à {version} et redémarrer', 'Aggiorna a {version} e riavvia', 'Atualizar para {version} e reiniciar', 'Bijwerken naar {version} en herstarten', 'Zaktualizuj do {version} i uruchom ponownie', '{version} sürümüne güncelle ve yeniden başlat', 'Обновить до {version} и перезапустить', '{version} に更新して再起動', '更新到 {version} 并重启'],
    page: ['Download {version}', '{version} herunterladen', 'Descargar {version}', 'Télécharger {version}', 'Scarica {version}', 'Transferir {version}', '{version} downloaden', 'Pobierz {version}', '{version} sürümünü indir', 'Скачать {version}', '{version} をダウンロード', '下载 {version}'],
    current: ['Version {current}', 'Version {current}', 'Versión {current}', 'Version {current}', 'Versione {current}', 'Versão {current}', 'Versie {current}', 'Wersja {current}', 'Sürüm {current}', 'Версия {current}', 'バージョン {current}', '版本 {current}'],
    none: ['Version {current} is up to date', 'Version {current} ist aktuell', 'La versión {current} está al día', 'La version {current} est à jour', 'La versione {current} è aggiornata', 'A versão {current} está atualizada', 'Versie {current} is up-to-date', 'Wersja {current} jest aktualna', '{current} sürümü güncel', 'Версия {current} актуальна', 'バージョン {current} は最新です', '版本 {current} 已是最新'],
    error: ['Could not check for updates. Are you online?', 'Suche fehlgeschlagen. Bist du online?', 'No se pudo buscar. ¿Hay conexión?', 'Échec de la recherche. Êtes-vous en ligne ?', 'Ricerca non riuscita. Sei online?', 'A procura falhou. Está online?', 'Zoeken mislukt. Ben je online?', 'Nie udało się sprawdzić. Czy jesteś online?', 'Denetlenemedi. Çevrimiçi misiniz?', 'Не удалось проверить. Есть ли интернет?', '確認できませんでした。オンラインですか？', '检查失败。是否已联网？'],
    auto: ['Install updates automatically', 'Updates automatisch installieren', 'Instalar actualizaciones automáticamente', 'Installer les mises à jour automatiquement', 'Installa gli aggiornamenti automaticamente', 'Instalar atualizações automaticamente', 'Updates automatisch installeren', 'Instaluj aktualizacje automatycznie', 'Güncellemeleri otomatik yükle', 'Устанавливать обновления автоматически', 'アップデートを自動でインストール', '自动安装更新'],
    autoHint: ['Without asking, the next time you quit.', 'Ohne Nachfrage, beim nächsten Beenden.', 'Sin preguntar, la próxima vez que salgas.', 'Sans demander, à la prochaine fermeture.', 'Senza chiedere, alla prossima chiusura.', 'Sem perguntar, da próxima vez que sair.', 'Zonder te vragen, de volgende keer dat je afsluit.', 'Bez pytania, przy następnym zamknięciu.', 'Sormadan, bir sonraki kapatışta.', 'Без вопросов, при следующем закрытии.', '次に終了するとき、確認なしで。', '下次退出时安装，不再询问。'],
    manualHint: ['This version can’t install updates itself.', 'Diese Version kann Updates nicht selbst installieren.', 'Esta versión no puede instalar actualizaciones por sí misma.', 'Cette version ne peut pas installer elle-même les mises à jour.', 'Questa versione non può installare gli aggiornamenti da sola.', 'Esta versão não consegue instalar atualizações sozinha.', 'Deze versie kan updates niet zelf installeren.', 'Ta wersja nie potrafi sama instalować aktualizacji.', 'Bu sürüm güncellemeleri kendisi yükleyemez.', 'Эта версия не умеет устанавливать обновления сама.', 'このバージョンは自動でインストールできません。', '此版本无法自行安装更新。'],
  };

  function text(lang, key, vars) {
    const row = S[key];
    let s = row[Math.max(0, CODES.indexOf(String(lang || 'en').slice(0, 2)))] || row[0];
    for (const [k, v] of Object.entries(vars || {})) s = s.replace(`{${k}}`, v);
    return s;
  }

  /** Was Knopf und Zeile daneben bei welchem Stand zeigen */
  function view(lang, st) {
    const tx = (k) => text(lang, k, st);
    const busy = st.phase === 'checking' || st.phase === 'loading';
    return {
      button: st.phase === 'ready' || st.phase === 'page' ? tx(st.phase) : busy ? tx(st.phase) : tx('check'),
      action: st.phase === 'ready' || st.phase === 'page' ? 'install' : 'check',
      primary: st.phase === 'ready',
      disabled: busy,
      info: st.phase === 'none' || st.phase === 'error' ? tx(st.phase) : tx('current'),
    };
  }

  /** api = { get, check, install, setAuto, onState } aus dem Preload; cls = Klassen des Programms */
  function updatesBox(api, lang, cls) {
    const c = { check: 'check', hint: 'hint', button: 'btn', ...cls };
    const doc = root.document;
    const make = (tag, className, txt) => {
      const e = doc.createElement(tag);
      if (className) e.className = className;
      if (txt) e.textContent = txt;
      return e;
    };
    const box = make('div', 'updates');
    const row = make('div');
    row.style.cssText = 'display:flex;align-items:center;gap:12px;flex-wrap:wrap';
    const button = make('button', c.button);
    button.type = 'button';
    button.id = 'updates-button';
    const info = make('span', c.hint);
    info.style.margin = '0';
    info.setAttribute('role', 'status');
    row.append(button, info);
    const label = make('label', c.check);
    const auto = make('input');
    auto.type = 'checkbox';
    auto.id = 'updates-auto';
    if (c.checkLast) label.append(make('span', '', text(lang, 'auto')), auto);
    else label.append(auto, make('span', '', text(lang, 'auto')));
    const hint = make('p', c.hint);
    box.append(row, label, hint);

    let action = 'check';
    const paint = (st) => {
      const v = view(lang, st);
      button.textContent = v.button;
      button.disabled = v.disabled;
      button.classList.toggle('primary', v.primary);
      info.textContent = v.info;
      action = v.action;
      auto.checked = !!st.auto && st.selfInstall;
      auto.disabled = !st.selfInstall;
      hint.textContent = text(lang, st.selfInstall ? 'autoHint' : 'manualHint');
    };
    button.addEventListener('click', () => (action === 'install' ? api.install() : api.check()));
    auto.addEventListener('change', () => api.setAuto(auto.checked));
    // Fenster zu: nicht weiter zeichnen
    let seen = false;
    const off = api.onState((st) => {
      if (box.isConnected) seen = true;
      else if (seen) return off && off();
      paint(st);
    });
    api.get().then(paint);
    return box;
  }

  const lib = { updatesBox, updatesTitle: (lang) => text(lang, 'title'), view, STRINGS: S, CODES };
  if (typeof module !== 'undefined' && module.exports) module.exports = lib;
  else root.LineUpdates = lib;
})(typeof window !== 'undefined' ? window : globalThis);
