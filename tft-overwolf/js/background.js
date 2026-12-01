// Janela de fundo: detecta o TFT, assina os eventos do jogo e abre/fecha as janelas.
const LOL_CLASS_ID = 5426; // TFT e LoL compartilham o mesmo ID no Overwolf
const FEATURES = ['gep_internal', 'game_info', 'me', 'match_info', 'store', 'board', 'bench'];
const WIN = { inGame: 'in_game', desktop: 'desktop' };

let live = { inGame: false };
let featuresSet = false;

function log(...a) { console.log('[tftrec]', ...a); }

function publish() {
  live.ts = Date.now();
  // o estado bruto vai pro localStorage; as janelas escutam o evento "storage"
  localStorage.setItem(TFTGep.LIVE_KEY, JSON.stringify(live));
}

function windowAction(name, action) {
  overwolf.windows.obtainDeclaredWindow(name, r => {
    if (!r.success) return log('obtainDeclaredWindow falhou', name, r);
    overwolf.windows[action](r.window.id, () => { });
  });
}

function toggleInGame() {
  overwolf.windows.getWindowState(WIN.inGame, r => {
    const st = r && (r.window_state_ex || r.window_state);
    windowAction(WIN.inGame, st === 'normal' || st === 'maximized' ? 'minimize' : 'restore');
  });
}

function setFeatures(tries = 0) {
  overwolf.games.events.setRequiredFeatures(FEATURES, r => {
    if (r.success) { featuresSet = true; log('features ok', r.supportedFeatures); readInitial(); return; }
    if (tries < 20) setTimeout(() => setFeatures(tries + 1), 3000);
    else log('não consegui registrar features', r);
  });
}

function readInitial() {
  overwolf.games.events.getInfo(r => {
    if (r && r.res) { TFTGep.applyInfo(live, r.res); onLiveChanged(); }
  });
}

function onLiveChanged() {
  if (live.gameMode === 'lol') { windowAction(WIN.inGame, 'close'); return; } // partida de LoL, não TFT
  publish();
}

function onGameStarted() {
  live = { inGame: true };
  publish();
  windowAction(WIN.inGame, 'restore');
  if (!featuresSet) setFeatures();
}

function onGameEnded() {
  live = { inGame: false };
  featuresSet = false;
  publish();
  windowAction(WIN.inGame, 'close');
}

function isLol(gameInfo) { return gameInfo && Math.floor(gameInfo.id / 10) === LOL_CLASS_ID || gameInfo?.classId === LOL_CLASS_ID; }

overwolf.games.events.onInfoUpdates2.addListener(e => { TFTGep.applyInfo(live, e.info); onLiveChanged(); });
overwolf.games.events.onNewEvents.addListener(e => {
  if ((e.events || []).some(ev => ev.name === 'match_end')) { live.matchEnded = true; publish(); }
});

overwolf.games.onGameInfoUpdated.addListener(r => {
  if (!r || !r.gameInfo || !isLol(r.gameInfo)) return;
  if (r.runningChanged || r.gameChanged) r.gameInfo.isRunning ? onGameStarted() : onGameEnded();
});

overwolf.settings.hotkeys.onPressed.addListener(e => {
  if (e.name === 'toggle_overlay') toggleInGame();
});

// clicou no ícone do app no dock do Overwolf
overwolf.extensions.onAppLaunchTriggered.addListener(() => windowAction(WIN.desktop, 'restore'));

overwolf.games.getRunningGameInfo(info => {
  if (info && info.isRunning && isLol(info)) onGameStarted();
  else { publish(); windowAction(WIN.desktop, 'restore'); }
});
