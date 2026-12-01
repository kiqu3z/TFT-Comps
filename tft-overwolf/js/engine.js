// Motor de recomendação: baixa dados do TFTAcademy, normaliza nomes e pontua comps.
(function (root) {
  const SET = 19;
  const API_GUIDES = 'https://api.tftacademy.com/api/collections/better_guides/records?perPage=200&sort=displayIndex&filter=' +
    encodeURIComponent(`set=${SET} && isPublic=true`);
  const API_ASSET = k => `https://tftacademy.com/api/assets/${k}?set=${SET}`;
  const IMG = {
    champ: a => `https://assets.tftacademy.com/champions/champion_icons/${a}.webp`,
    item: a => `https://assets.tftacademy.com/items/${a}.webp`,
    trait: a => `https://assets.tftacademy.com/traits/${a}.webp`,
  };
  const CACHE_KEY = 'tftrec.data.v1';
  const CACHE_MS = 30 * 60 * 1000;
  const TIER_W = { S: 3, A: 2, B: 1, C: 0, X: -1 };
  const TIER_ORDER = ['S', 'A', 'B', 'C', 'X'];
  const STAR_W = { 1: 1, 2: 1.6, 3: 2.2 };

  // "TFT19_Kai'Sa", "DA_Seraphine19_Indie", "TFT_Item_BFSword", "DA_Component_BFSword" → chave comparável
  function norm(s) {
    let k = String(s || '').toLowerCase();
    let prev;
    do { prev = k; k = k.replace(/^(tft\d*|da|set\d+|item|component|\d+)_/, ''); } while (k !== prev);
    return k.replace(/set\d+/g, '').replace(/\d+/g, '').replace(/[^a-z]/g, '');
  }

  async function fetchAll() {
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    const [g, c, t, i] = await Promise.all([get(API_GUIDES), get(API_ASSET('champions')), get(API_ASSET('traits')), get(API_ASSET('items'))]);
    const raw = { guides: g.items, champions: c.champions, traits: t.traits, items: i.items, fetchedAt: new Date().toISOString() };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(raw)); } catch { }
    return raw;
  }

  function index(raw) {
    const traits = new Map();
    raw.traits.forEach(t => { traits.set(t.id, t); traits.set(t.apiName, t); });
    const champs = new Map();
    raw.champions.forEach(c => champs.set(c.apiName, { ...c, traitNames: c.traits.map(id => traits.get(id)?.name).filter(Boolean) }));
    const byName = {};
    champs.forEach(c => (byName[c.name] ??= []).push(c));
    Object.values(byName).forEach(list => list.forEach(c => {
      c.label = list.length > 1 ? `${c.name} (${c.traitNames[0] || c.apiName})` : c.name;
    }));
    const items = new Map(raw.items.map(x => [x.apiName, x]));
    const components = raw.items.filter(x => x.apiName.startsWith('DA_Component_'));

    // tabelas para traduzir nomes vindos do jogo (Overwolf) para os do TFTAcademy
    const champByKey = new Map(), champByName = new Map();
    champs.forEach(c => {
      champByKey.set(norm(c.apiName), c.apiName);
      const n = norm(c.name);
      champByName.set(n, champByName.has(n) ? null : c.apiName); // null = ambíguo
    });
    const itemByKey = new Map();
    raw.items.forEach(x => { if (!itemByKey.has(norm(x.apiName))) itemByKey.set(norm(x.apiName), x.apiName); });

    return { guides: raw.guides, champs, traits, items, components, fetchedAt: raw.fetchedAt, champByKey, champByName, itemByKey };
  }

  let D = null;
  async function load(force) {
    let raw = null;
    if (!force) { try { raw = JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { } }
    const stale = !raw || (Date.now() - new Date(raw.fetchedAt)) > CACHE_MS;
    if (force || stale) {
      try { raw = await fetchAll(); }
      catch (e) { if (!raw) throw e; }
    }
    D = index(raw);
    return D;
  }

  function resolveChamp(name) {
    if (!D || !name) return null;
    if (D.champs.has(name)) return name;
    const k = norm(name);
    if (D.champByKey.has(k)) return D.champByKey.get(k);
    if (D.champByName.get(k)) return D.champByName.get(k);
    // ex.: "TFT19_Seraphine" → "DA_Seraphine19_Indie" (prefixo)
    for (const [key, api] of D.champByKey) if (key.startsWith(k) || k.startsWith(key)) return api;
    return null;
  }
  function resolveItem(name) {
    if (!D || !name) return null;
    if (D.items.has(name)) return name;
    return D.itemByKey.get(norm(name)) || null;
  }
  const isComponent = api => /^DA_Component_/.test(api || '');

  function compTraits(g) {
    const cnt = {};
    g.finalComp.forEach(u => {
      const c = D.champs.get(u.apiName); if (!c) return;
      Object.entries(c.traitContributions || {}).forEach(([k, v]) => cnt[k] = (cnt[k] || 0) + v);
    });
    return Object.entries(cnt).map(([api, n]) => {
      const t = D.traits.get(api); if (!t) return null;
      const bps = t.breakpoints || []; let lvl = -1;
      bps.forEach((b, i) => { if (n >= b && (lvl < 0 || b >= bps[lvl])) lvl = i; });
      return lvl < 0 ? null : { t, n, color: (t.colors || [])[lvl] || 1 };
    }).filter(Boolean).sort((a, b) => b.color - a.color || b.n - a.n);
  }

  // S = { stage, board:{api:stars}, comps:{componentApi:n}, items:[finishedApi], shop:[api] }
  function scoreComp(g, S) {
    const stage = +S.stage || 2;
    const wEarly = stage <= 2 ? 1.6 : stage === 3 ? 1 : 0.5;
    const wFinal = stage <= 2 ? 0.7 : stage === 3 ? 1 : 1.5;
    const isReroll = /reroll/i.test(g.style || '');
    const early = new Set(g.earlyComp.map(u => u.apiName));
    const final = new Map(g.finalComp.map(u => [u.apiName, u]));
    const carries = g.finalComp.filter(u => (u.items || []).length >= 2);
    let score = 0; const why = []; const have = new Set();

    for (const [api, stars] of Object.entries(S.board || {})) {
      const sw = STAR_W[stars] || 1; let s = 0; const tags = [];
      if (early.has(api)) { s += 3 * wEarly; tags.push('early'); }
      const f = final.get(api);
      if (f) {
        s += 2 * wFinal; tags.push('final');
        if ((f.items || []).length >= 2) {
          s += 1.5 * wFinal; tags.push('carry');
          if (isReroll && stars >= 2) { s += 3; tags.push('reroll ' + stars + '★'); }
        }
      }
      if (s > 0) { score += s * sw; have.add(api); why.push(`${D.champs.get(api)?.label || api} ${stars}★ (${tags.join(', ')})`); }
    }

    // Itens: primeiro itens prontos que o carry quer, depois o que dá pra montar com componentes
    const wanted = carries.flatMap(u => u.items.map(it => ({ it, u: u.apiName })));
    const canBuild = new Set(); const used = new Set();
    const finished = [...(S.items || [])];
    let ready = 0;
    wanted.forEach((w, i) => {
      const k = finished.indexOf(w.it);
      if (k >= 0) { finished.splice(k, 1); used.add(i); ready++; canBuild.add(w.u + '|' + w.it); }
    });
    const pool = { ...(S.comps || {}) }; let full = 0;
    wanted.forEach((w, i) => {
      if (used.has(i)) return;
      const comp = D.items.get(w.it)?.composition || [];
      if (comp.length !== 2) return;
      const need = {}; comp.forEach(c => need[c] = (need[c] || 0) + 1);
      if (Object.entries(need).every(([c, n]) => (pool[c] || 0) >= n)) {
        Object.entries(need).forEach(([c, n]) => pool[c] -= n); full++; used.add(i); canBuild.add(w.u + '|' + w.it);
      }
    });
    const partial = Object.entries(pool).reduce((a, [c, n]) =>
      a + (n > 0 && wanted.some((w, i) => !used.has(i) && (D.items.get(w.it)?.composition || []).includes(c)) ? n : 0), 0);
    score += ready * 2.5 + full * 2 + partial * 0.6;
    if (ready) why.push(`${ready} item(ns) de carry pronto(s)`);
    if (full) why.push(`monta ${full} item(ns) de carry`);
    if (partial) why.push(`${partial} componente(s) úteis`);

    const shopHits = (S.shop || []).filter(a => early.has(a) || final.has(a));
    const tierBonus = TIER_W[g.tier] ?? 0;
    const hasInput = Object.keys(S.board || {}).length || Object.values(S.comps || {}).some(n => n > 0) || (S.items || []).length;
    return { g, score: hasInput ? score + tierBonus * 0.8 : tierBonus, fit: score, why, have, canBuild, shopHits, hasInput: !!hasInput };
  }

  function rank(S, filters = {}) {
    const list = D.guides.filter(g =>
      (!filters.style || filters.style === 'all' || (g.style || '').toLowerCase().includes(filters.style.toLowerCase())) &&
      !(filters.hideX && g.tier === 'X'));
    const scored = list.map(g => scoreComp(g, S))
      .sort((a, b) => b.score - a.score || TIER_ORDER.indexOf(a.g.tier) - TIER_ORDER.indexOf(b.g.tier));
    const max = Math.max(0.01, ...scored.map(s => s.fit));
    scored.forEach(s => s.pct = Math.round(100 * s.fit / max));
    return scored;
  }

  function tipForStage(g, stage) {
    const tips = g.tips || [];
    const n = Math.min(4, Math.max(2, +stage || 2));
    return tips.find(t => (t.stage || '').includes(String(n))) || tips[0] || null;
  }

  // Código do Team Planner do jogo (mesmo formato do botão "Copy Team Code" do TFTAcademy):
  // "02" + hexIndex de até 10 campeões (3 chars cada, completa com 0) + "TFTSet19"
  function teamCode(g) {
    const hex = g.finalComp
      .map(u => D.champs.get(u.apiName))
      .filter(c => c && c.traits?.length && c.hexIndex)
      .reduce((s, c) => s.length >= 30 ? s : s + c.hexIndex, '');
    return '02' + hex.padEnd(30, '0') + `TFTSet${SET}`;
  }

  async function copy(text) {
    if (typeof overwolf !== 'undefined' && overwolf.utils?.placeOnClipboard) { overwolf.utils.placeOnClipboard(text); return true; }
    if (typeof window !== 'undefined' && window.tftWin?.copy) { window.tftWin.copy(text); return true; }
    try { await navigator.clipboard.writeText(text); return true; } catch { }
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  root.TFT = {
    load, get data() { return D; }, set data(v) { D = v; }, index, norm, resolveChamp, resolveItem, isComponent,
    compTraits, scoreComp, rank, tipForStage, teamCode, copy, esc, IMG, TIER_ORDER,
  };
})(typeof window !== 'undefined' ? window : globalThis);
