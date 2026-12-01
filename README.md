# ⚔️ TFT Comps

Janelinha que fica **por cima do TFT** e diz qual comp meta você deve jogar com o que você já tem —
usando o tier list do [TFTAcademy](https://tftacademy.com/tierlist/comps) (Set 19), sempre atualizado.

## ⬇️ Baixar

### 👉 [Clique aqui para baixar o TFT-Comps.exe](https://github.com/kiqu3z/TFT-Comps/releases/latest/download/TFT-Comps.exe)

Não precisa instalar nada: é só baixar e dar **dois cliques**.

> **O Windows pode mostrar "O Windows protegeu o computador".** Isso acontece com qualquer programa
> novo que não é de uma empresa grande. Clique em **Mais informações** → **Executar assim mesmo**.

## 🎮 Como usar

1. Abra o **TFT-Comps.exe**. A janela aparece no canto esquerdo da tela.
2. No TFT, vá em **Configurações → Vídeo → Modo de janela: Sem bordas** (*Borderless*).
   Em tela cheia o Windows não deixa nada ficar por cima do jogo.
3. Durante a partida:
   - **Digite o nome do campeão** que você tem (ex.: `kenn`) e aperte **Enter**.
   - **Clique no campeão** para mudar as estrelas (★ → ★★ → ★★★). **Botão direito** remove.
   - **Clique nos itens** (componentes) que você tem. Botão direito tira um.
   - Escolha o **estágio** (2, 3 ou 4+).
4. A lista mostra as comps que mais combinam com você, com **%** de afinidade:
   - contorno **verde** = você já tem essa unidade / dá pra montar esse item
   - a **dica do estágio** atual aparece embaixo da comp
   - o botão **📋** copia o código da comp — cole no **Team Planner** dentro do jogo

| Atalho | O que faz |
|---|---|
| **Alt + C** | mostra / esconde a janela (funciona dentro do jogo) |
| ✎ | esconde o painel de digitar, deixando só as comps |
| ↻ | baixa o tier list mais novo |
| Ícone perto do relógio | clique para mostrar/esconder; botão direito → **Sair** |

A janela lembra onde você deixou. Para fechar de vez: **✕** no topo ou **Sair** no ícone perto do relógio.

## ❓ Problemas comuns

- **A janela não aparece por cima do jogo** → o TFT está em tela cheia. Mude para **Sem bordas**.
- **Alt+C não funciona** → outro programa (ex.: Discord, Overwolf) pode estar usando esse atalho. Use o ícone perto do relógio.
- **"Sem conexão com o TFTAcademy"** → precisa de internet para baixar o tier list. Clique em ↻.

---

<details>
<summary>Para desenvolvedores</summary>

- `janela/` — app Electron (janela sempre por cima, atalho global, ícone na bandeja).
- `tft-overwolf/` — mesma interface empacotada como app **Overwolf**, que lê board/banco/itens/loja automaticamente
  pelo Game Events Provider (precisa de conta Overwolf liberada como desenvolvedor). Detalhes em
  [tft-overwolf/README.md](tft-overwolf/README.md).
- `tft-recomendador/index.html` — versão web simples (abre no navegador).

```powershell
npm install
npm start          # roda a janela
npm test           # testa o parser de eventos e o código do Team Planner
npm run dist       # gera release/TFT-Comps.exe
npm run overwolf   # gera tft-overwolf/dist/tft-comp-recomendador.opk
```

Os dados vêm da API pública que o site do TFTAcademy usa. Este projeto não é afiliado ao TFTAcademy nem à Riot Games.
</details>
