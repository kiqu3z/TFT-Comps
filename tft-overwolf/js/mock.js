// Payloads de exemplo no formato do Overwolf GEP (TFT) para testar fora do jogo.
// Mistura nomes "DA_" (formato atual) e "TFT19_" (formato antigo) para exercitar o mapeamento.
window.TFTMock = {
  frames: [
    { info: { match_info: { game_mode: 'tft', round_type: '{"stage":"2-1","name":"PVP","type":"PVP"}' }, me: { gold: '6', xp: '{"level":3,"current_xp":2,"xp_max":6}', health: '100' } } },
    { info: { board: { board_pieces: JSON.stringify({
        cell_9: { name: 'DA_Kennen19', level: '2', item_1: 'TFT_Item_BFSword', item_2: '', item_3: '' },
        cell_10: { name: 'DA_Ekko19', level: '1', item_1: '', item_2: '', item_3: '' },
        cell_11: { name: 'TFT19_Qiyana', level: '2', item_1: 'DA_GuinsoosRageblade', item_2: '', item_3: '' },
      }) } } },
    { info: { bench: { bench_pieces: JSON.stringify({
        slot_1: { name: 'DA_Lillia19', level: '1', item_1: '', item_2: '', item_3: '' },
        slot_2: { name: 'DA_Samira19', level: '1', item_1: '', item_2: '', item_3: '' },
      }) } } },
    { info: { bench: { item_bench: JSON.stringify({ bench_items: [{ name: 'DA_Component_RecurveBow', count: 1 }, { name: 'TFT_Item_SparringGloves', count: 1 }] }) } } },
    { info: { store: { shop_pieces: JSON.stringify({
        slot_1: { name: 'DA_Ekko19' }, slot_2: { name: 'DA_Ziggs19' }, slot_3: { name: 'Sold' },
        slot_4: { name: 'DA_Yasuo19' }, slot_5: { name: 'DA_Lulu19' },
      }) } } },
    { info: { match_info: { round_type: '{"stage":"3-2","name":"PVP","type":"PVP"}' }, me: { gold: '34' } } },
  ],
};
