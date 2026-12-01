# TFT Comp Recomendador (Overwolf)

Overlay para TFT no estilo Mobalytics/MetaTFT: lê **board, banco, itens, item bench, loja, estágio e ouro**
direto do jogo (Overwolf Game Events) e recomenda a comp meta do **TFTAcademy (Set 19)** que mais combina
com o que você tem — destacando as unidades que já são suas, os itens que dá pra montar e o que está na loja.

## Sem Overwolf: janela sempre por cima (modo manual)

Enquanto a conta Overwolf não for liberada para apps de desenvolvedor, use a janela em Electron:

1. Dê dois cliques em **`Abrir janela TFT.bat`** (na pasta principal do projeto). Na primeira vez ele instala o Electron.
2. No TFT, use o modo de tela **Sem bordas (Borderless)** ou **Janela** — em tela cheia exclusiva nenhuma janela fica por cima do jogo.
3. **Alt+C** mostra/oculta a janela (atalho global, funciona com o jogo em foco). Arraste pela barra de cima; a posição é lembrada.
4. Digite o nome do campeão e Enter para adicionar; clique nele para trocar ★; botão direito remove. Clique nos
   componentes para +1 (direito −1). O ✎ esconde o painel para sobrar espaço só para as comps.

É a mesma página do overlay (`windows/in_game.html`): fora do Overwolf ela entra em modo manual.

## Instalar no Overwolf (modo desenvolvedor)

1. Instale o [Overwolf](https://www.overwolf.com/).
2. Habilite o modo desenvolvedor: sua conta Overwolf precisa ter acesso de desenvolvedor
   (pedido em <https://dev.overwolf.com> — "Become a developer"/console de desenvolvedor).
3. Clique com o botão direito no ícone do Overwolf na bandeja → **Settings → About → Development options**.
4. Em **Load unpacked extension**, escolha esta pasta (`tft-overwolf`, a que tem o `manifest.json`).
5. Abra o TFT. O overlay aparece sozinho quando a partida carrega.

## Uso

| | |
|---|---|
| **Alt+C** | mostra/oculta o overlay (dá pra trocar em Overwolf → Settings → Hotkeys) |
| Clique numa comp | expande: early units, board final com itens, dica do estágio atual |
| Contorno verde | unidade que você já tem / item que dá pra montar |
| Contorno dourado | unidade da comp que está na sua loja agora |
| ↻ | baixa a tier list mais recente (atualiza sozinho a cada 30 min) |

Clicando no ícone do app no dock do Overwolf abre a **janela desktop** — o recomendador completo, onde
também dá pra montar o board manualmente (fora de partida).

## Como funciona

- `js/background.js` — detecta o jogo (ID 5426, compartilhado por LoL/TFT), assina as features
  `me, match_info, store, board, bench` e salva o estado bruto no `localStorage`.
- `js/gep.js` — converte os eventos (`board_pieces`, `bench_pieces`, `item_bench`, `shop_pieces`, `round_type`…)
  em unidades/estrelas/itens. Aceita nomes `DA_*` (atual) e `TFT19_*`/`TFT_Item_*` (antigo).
- `js/engine.js` — baixa comps/campeões/traits/itens da API pública do TFTAcademy e pontua cada comp:
  early units (peso maior no estágio 2), board final, carry 2★ em reroll, itens prontos/montáveis e tier.
- `windows/in_game.html` — overlay. Fora do Overwolf vira modo manual; com `?dev=1` mostra um **modo teste** com eventos simulados.

## Testar sem o jogo

```powershell
node tests/gep.test.mjs
```

```powershell
python -m http.server 5179
```

Depois abra <http://localhost:5179/windows/in_game.html?dev=1> e clique em "Simular próximo evento".

## Empacotar

```powershell
python tools/make_icons.py
```

```powershell
powershell -ExecutionPolicy Bypass -File tools/build.ps1
```

Gera `dist/tft-comp-recomendador.opk`.

## Observações

- Os dados são do TFTAcademy (API não-oficial que o site usa). Para uso pessoal tudo bem; para publicar na
  Overwolf Store, peça autorização a eles.
- Publicação na store: a Overwolf passou a exigir monetização Overwolf nos apps aprovados (a partir de 01/11/2026)
  e revisão de conformidade com as regras da Riot.
- O formato exato do `item_bench` não é 100% documentado; se algum nome aparecer em "Não reconheci" no
  overlay, me mande o texto que ajusto o mapeamento.
