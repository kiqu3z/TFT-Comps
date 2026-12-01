// Converte os dados do Overwolf Game Events Provider (TFT) no estado usado pelo motor.
// Funções puras: dá pra testar fora do Overwolf (veja tests/gep.test.mjs).
(function (root) {
  const LIVE_KEY = 'tftrec.live.v1';

  const parse = v => {
    if (typeof v !== 'string') return v;
    try { return JSON.parse(v); } catch { return v; }
  };

  // info = { <categoria>: { <chave>: valor } }  (payload de onInfoUpdates2 / getInfo)
  function applyInfo(live, info) {
    for (const kv of Object.values(info || {})) {
      if (!kv || typeof kv !== 'object') continue;
      for (const [key, raw] of Object.entries(kv)) {
        const v = parse(raw);
        switch (key) {
          case 'board_pieces': live.boardRaw = v; break;
          case 'bench_pieces': live.benchRaw = v; break;
          case 'shop_pieces': live.shopRaw = v; break;
          case 'item_bench': live.itemBenchRaw = v; break;
          case 'round_type': live.round = v; break;
          case 'gold': live.gold = +v; break;
          case 'xp': live.level = v && typeof v === 'object' ? v.level : live.level; break;
          case 'health': live.health = +v; break;
          case 'summoner_name': live.summoner = v; break;
          case 'game_mode': live.gameMode = String(v).toLowerCase(); break;
          case 'match_state': live.matchState = v; break;
        }
      }
    }
    return live;
  }

  function pieces(raw) {
    if (!raw || typeof raw !== 'object') return [];
    return Object.values(raw)
      .filter(p => p && p.name && p.name !== 'Sold')
      .map(p => ({ name: p.name, stars: +p.level || 1, items: [p.item_1, p.item_2, p.item_3].filter(x => x && x !== '0') }));
  }

  // Formato do item_bench não é totalmente documentado: aceita {bench_items:[...]}, lista de
  // jogadores (pega o local) ou objeto direto com {name,count}.
  function benchItems(raw, summoner) {
    if (!raw) return [];
    const fromList = l => (Array.isArray(l) ? l : Object.values(l || {}))
      .filter(x => x && x.name).flatMap(x => Array(Math.max(1, +x.count || 1)).fill(x.name));
    if (raw.bench_items) return fromList(raw.bench_items);
    const players = Array.isArray(raw) ? raw : Object.values(raw);
    const mine = players.find(p => p && p.bench_items && (p.localplayer === true || p.localplayer === 'true' || (summoner && p.summoner === summoner)))
      || (players.filter(p => p && p.bench_items).length === 1 ? players.find(p => p && p.bench_items) : null);
    if (mine) return fromList(mine.bench_items);
    if (players.every(p => p && p.name)) return fromList(players);
    return [];
  }

  // Gera { stage, board, comps, items, shop, unknown } usando os resolvers do motor
  function toState(live, T) {
    const board = {}, comps = {}, items = [], shop = [], unknown = [];
    const addItem = name => {
      const api = T.resolveItem(name);
      if (!api) { unknown.push(name); return; }
      if (T.isComponent(api)) comps[api] = (comps[api] || 0) + 1; else items.push(api);
    };
    for (const p of [...pieces(live.boardRaw), ...pieces(live.benchRaw)]) {
      const api = T.resolveChamp(p.name);
      if (!api) { unknown.push(p.name); } else board[api] = Math.max(board[api] || 0, Math.min(3, p.stars));
      p.items.forEach(addItem);
    }
    benchItems(live.itemBenchRaw, live.summoner).forEach(addItem);
    for (const p of pieces(live.shopRaw)) { const api = T.resolveChamp(p.name); if (api && !shop.includes(api)) shop.push(api); }
    const st = String(live.round?.stage || '').split('-')[0];
    const stage = Math.min(4, Math.max(2, +st || 2));
    return { stage: String(stage), stageLabel: live.round?.stage || null, board, comps, items, shop, unknown,
      gold: live.gold, level: live.level, health: live.health };
  }

  root.TFTGep = { LIVE_KEY, applyInfo, pieces, benchItems, toState };
})(typeof window !== 'undefined' ? window : globalThis);
