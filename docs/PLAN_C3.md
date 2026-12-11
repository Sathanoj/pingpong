# PLAN — Ciclo 3: Mobile One-Handed (Touch)

> Derivado do `BRD_C3.md` (aprovado) e `TRD.md` (seção Ciclo 3).
> Cada etapa = uma entrega testável + validação humana.

---

## Etapas

### Etapa 11: Layout 3 Faixas + CSS Responsivo
- **Status:** `[x] Concluída`
- **Objetivo:** `index.html` com `<header#top-bar>`, `<main#game-area><canvas></main>`, `<footer#touch-zone>`; CSS Grid `auto 1fr auto`; `transform: scale()` no canvas; breakpoints 768px (desktop esconde faixas); `safe-area-inset-*`; tokens de cor novos.
- **Arquivos:** `index.html`, `vite.config.ts` (se precisar), `src/utils/CanvasUtils.ts` (tokens), `src/core/Config.ts` (`MOBILE` constants).
- **Critério de Aceite (observável):**
  - Mobile (<768px): vê 3 faixas — topo (PLAYER/IA/placar), centro (canvas), base (zona toque com hint "ARRASTE PARA MOVER" + ⏸ canto dir.).
  - Desktop (≥768px): faixas somem, canvas centralizado com padding, HUD no canvas (comportamento atual).
  - Redimensiona janela / abre DevTools device toolbar → transição suave, sem overflow, canvas mantém 8:5.
  - `npm run typecheck` 0 erros; `npm run build` ok.
- **Dados do Cliente:** Nenhum.

---

### Etapa 12: InputSystem Unificado (Teclado + Touch)
- **Status:** `[x] Concluída`
- **Objetivo:** `InputSystem` detecta `isTouch` (`pointer: coarse`); na faixa inferior: `touchstart/move/end` → `touchActive`, `touchZoneY`, `touchZoneH`, `tapZoneY` (consumível); expõe `isTouchActive()`, `getTouchZoneY()`, `getTouchZoneHeight()`, `isTouchTap()`, `consumeTouchTap()`; menu mobile: botões ↑/↓/←/→/INICIAR na faixa + swipe vertical/horizontal; `AudioContext` unlock no primeiro `touchstart`/`click` do documento.
- **Arquivos:** `src/systems/InputSystem.ts`, `src/core/Types.ts` (se precisar), `src/main.ts` (unlock audio).
- **Critério de Aceite (observável):**
  - Mobile: arrasta na faixa inferior → `console.log` mostra `zoneY` atualizando suave; solta → para; tap rápido → `tapZoneY` consumido uma vez.
  - Menu mobile: botões funcionam (tap ▲/▼ muda opção, ◄/► altera valor, INICIAR inicia); swipe vertical/horizontal também navega/altera.
  - Desktop: teclado/mouse continuam idênticos (nenhuma regressão).
  - Som desbloqueia no primeiro toque (iOS/Safari) — sem erro de `AudioContext suspended`.
  - `npm run typecheck` 0 erros; `npm run build` ok.
- **Dados do Cliente:** Nenhum.

---

### Etapa 13: Controller Usa Touch + Pausa + HUD Topo
- **Status:** `[x] Concluída`
- **Objetivo:** `GameController.updatePlaying()` lê `input.isTouchActive()` → `paddle1.moveTowards(targetY)` com mapeamento Y (faixa→arena) + lerp 0.15; `input.isTouchTap()` → `paddle1.setY(clamp(...))`; botão ⏸ na faixa inferior abre overlay modal `#pause-overlay` (CONTINUAR / VOLTAR AO MENU); `GameModel` ganha `isTouch` espelhado; `GameView.render()` mostra HUD no topo (`#top-bar`) quando `isTouch` e HUD no canvas quando desktop; placar sincroniza nos dois lugares.
- **Arquivos:** `src/core/Game.ts` (Model, View, Controller), `src/core/Types.ts` (`GameState.isTouch`), `index.html` (`#pause-overlay`).
- **Critério de Aceite (observável):**
  - Mobile: jogue só com o polegar na faixa inferior — raquete segue suave, tap teleporta, pontuação/multi-bola/mute funcionam.
  - ⏸ pausa → overlay abre; CONTINUAR retoma; VOLTAR AO MENU volta.
  - Placar aparece no topo (faixa superior) e **não** no canvas em mobile; no desktop aparece no canvas (atual).
  - Desktop: zero regressão — teclado/mouse, HUD no canvas, clique, tudo igual.
  - `npm run typecheck` 0 erros; `npm run build` ok; CDP suite (pontuação, multi-bola, mute) passa.
- **Dados do Cliente:** Nenhum.

---

### Etapa 14: Polimento, Acessibilidade e Testes Finais
- **Status:** `[x] Concluída`
- **Objetivo:** `prefers-reduced-motion` desativa partículas de fundo (se houver) e reduz `shadowBlur`; `aria-label`/`role` em todos os botões mobile; `focus-visible` visível; `touch-action: manipulation` nos botões; `-webkit-tap-highlight-color: transparent`; teste em iOS Safari real / Chrome Android real / Firefox Android; `npm run lint` (se configurado); documentação no README (como jogar no mobile).
- **Arquivos:** `src/utils/CanvasUtils.ts`, `index.html`, `src/core/Game.ts`, `README.md`.
- **Critério de Aceite (observável):**
  - `prefers-reduced-motion: reduce` → partículas somem / ficam sutis, sem quebrar jogo.
  - Navegação por teclado (Tab) nos botões mobile mostra foco neon.
  - Leitor de tela anuncia "Controle do jogador", "Pausar", "Iniciar jogo", etc.
  - Build final ≤ 24 kB gzip (acréscimo ≤ 2 kB vs. ciclo 2).
  - README atualizado com seção "📱 Mobile (One-Handed)".
  - `npm run typecheck` 0 erros; `npm run build` ok; CDP suite completa passa.
- **Dados do Cliente:** Nenhum.

---

## Tabela de Cobertura (RF → Etapa)

| RF | Etapa |
|----|-------|
| RF13 (touch zona move raquete) | 12, 13 |
| RF14 (faixa topo info) | 11, 13 |
| RF15 (botão pausa) | 11, 13 |
| RF16 (menu mobile botões+swipe) | 11, 12 |
| RF17 (prevenção zoom/scroll) | 11 (CSS) |
| RF18 (audio unlock) | 12 (`main.ts`) |
| RF19 (layout responsivo) | 11 |
| RF20 (orientação) | 11 (CSS mantém vertical) |
| RF21 (detecção isTouch) | 12 |

---

## Rastreabilidade RN

| RN | Onde Verificado |
|----|-----------------|
| RN11 (latência <16ms) | Etapa 12 — `touchmove` `passive:false` + `preventDefault` |
| RN12 (zero regressão desktop) | Cada etapa — CDP suite roda no final |
| RN13 (build +≤2kB gzip) | Etapa 14 — `npm run build` compara |
| RN14 (acessibilidade) | Etapa 14 — `aria`, `focus`, `reduced-motion` |
| RN15 (compatibilidade) | Etapa 14 — testes reais iOS/Android |

---

## Critérios de Parada do Ciclo
Todas as 4 etapas `[x] Concluída` + validação humana em cada uma.
Entregável final: jogo jogável **one-handed no mobile** + **desktop intacto**.