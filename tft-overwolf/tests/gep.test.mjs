// Testa o caminho "eventos do Overwolf → estado → ranking" com dados reais do TFTAcademy.
// Rode: node tests/gep.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const dir = new URL('../js/', import.meta.url);
globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } };
globalThis.window = globalThis;
for (const f of ['engine.js', 'gep.js', 'mock.js']) (0, eval)(readFileSync(fileURLToPath(new URL(f, dir)), 'utf8'));

const { TFT, TFTGep, TFTMock } = globalThis;
await TFT.load(true);

// normalização de nomes
assert.equal(TFT.resolveChamp('DA_Kennen19'), 'DA_Kennen19');
assert.equal(TFT.resolveChamp('TFT19_Qiyana'), 'DA_Qiyana19');
assert.equal(TFT.resolveChamp("TFT19_KaiSa"), 'DA_Kaisa19');
assert.equal(TFT.resolveItem('TFT_Item_BFSword'), 'DA_Component_BFSword');
assert.equal(TFT.resolveItem('TFT_Item_GuinsoosRageblade'), 'DA_GuinsoosRageblade');
assert.equal(TFT.resolveItem('TFT_Item_SparringGloves'), 'DA_Component_SparringGloves');

const live = { inGame: true };
TFTMock.frames.forEach(f => TFTGep.applyInfo(live, f.info));
const S = TFTGep.toState(live, TFT);
console.log('estado:', JSON.stringify(S));
assert.equal(S.stage, '3');
assert.equal(S.gold, 34);
assert.equal(S.board.DA_Kennen19, 2);
assert.equal(S.board.DA_Qiyana19, 2);
assert.ok(S.board.DA_Lillia19 && S.board.DA_Samira19);
assert.deepEqual(S.items, ['DA_GuinsoosRageblade']);
assert.equal(S.comps.DA_Component_BFSword, 1);
assert.equal(S.comps.DA_Component_RecurveBow, 1);
assert.equal(S.comps.DA_Component_SparringGloves, 1);
assert.ok(!S.shop.includes('Sold') && S.shop.includes('DA_Ekko19'));
assert.deepEqual(S.unknown, []);

const top = TFT.rank(S, { hideX: true }).slice(0, 5);
top.forEach(s => console.log(`${s.pct}%  [${s.g.tier}] ${s.g.title}  | loja: ${s.shopHits.join(',')} | ${s.why.join('; ')}`));
assert.ok(top[0].fit > 0);
// código do Team Planner: deve bater com o botão "Copy Team Code" do próprio TFTAcademy
const td = TFT.data.guides.find(g => g.compSlug === 'set-19-gu-damage');
const code = TFT.teamCode(td);
console.log('team code True Damage Cashout:', code);
assert.match(code, /^02[0-9A-Fa-f]{30}TFTSet19$/);
const ref = '0240F4213FC43E43D43F3EA420000000TFTSet19'; // copiado do TFTAcademy em 01/12/2026
const chunks = c => c.slice(2, 32).match(/.{3}/g).filter(x => x !== '000').sort().join();
assert.equal(chunks(code), chunks(ref), 'mesmos campeões que o código do TFTAcademy');
for (const g of TFT.data.guides) assert.match(TFT.teamCode(g), /^02[0-9A-Fa-f]{30}TFTSet19$/, g.title);

console.log('\nOK — todos os testes passaram');
