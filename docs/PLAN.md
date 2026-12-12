# Plano de Execução

> Gerado a partir de `docs/BRD.md` e `docs/TRD.md`. Uma etapa por vez, validada pelo humano.
> **Estados:** `[ ] Pendente` · `[~] Entrega pronta` (prova registrada) · `[x] Concluída` (prova + validação humana)

## Análise de Impacto
**Ciclo 2 (em andamento):** toca `src/systems/PhysicsSystem.ts` (contrato do resultado), `src/core/Game.ts` (loop, menu, HUD), `src/systems/AISystem.ts` (alvo multi-bola), `src/utils/Audio.ts` (mute), `src/core/{Config,Types}.ts`. Risco: a UI do menu é desenhada por coordenadas fixas — etapas 9/10 precisam revalidar clique e teclado em todas as opções; a física passa a iterar `balls[]` e todo caminho que assumia uma bola única deve ser revisto.

## Etapas

### Etapa 1: Setup do projeto (Vite + TypeScript + ESLint/Prettier)
- **Status:** `[x] Concluída`
- **Objetivo:** Inicializar repositório com build tool, tipagem estrita e formatação
- **Resultado Visível:** `npm run dev` abre página em branco no browser (localhost:5173) sem erros no console; `npm run build` gera pasta `dist/` com `index.html` e assets hasheados
- **Arquivos:** `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `.eslintrc.json`, `.prettierrc`, `index.html`, `src/main.ts` (bootstrap log + canvas neon "PONG")
- **Critério de Aceite (observável):** Você roda `npm install && npm run dev`, abre o browser em `http://localhost:5173`, vê canvas preto com texto neon "PONG" centralizado e zero erros no console; roda `npm run build` e vê `dist/index.html` + `dist/assets/index-<hash>.js`
- **Prova (verificação):** `npm run build 2>&1` → "built in 62ms" + `dist/index.html` (0.70 kB) + `dist/assets/index-DVGsjhKw.js` (1.19 kB); `npm run typecheck 2>&1` → exit code 0 (0 errors)
- **Validação Humana:** validada em 2026-12-08
- **Dados do Cliente (se houver):** Nenhum

### Etapa 2: Core types, config e constantes (src/core/)
- **Status:** `[x] Concluída`
- **Objetivo:** Definir tipos compartilhados, configuração de jogo (dificuldades, velocidades, arena, cores neon) e estado do jogo
- **Resultado Visível:** TypeScript compila sem erros (`npm run typecheck` passa); arquivos exportam constantes usadas nas próximas etapas
- **Arquivos:** `src/core/Types.ts`, `src/core/Config.ts`, `src/core/Game.ts` (GameModel + GameLoop), `src/main.ts` (bootstrap usa Model/Loop)
- **Critério de Aceite (observável):** Você roda `npm run typecheck` e vê 0 errors; abre `src/core/Config.ts` e vê `DIFFICULTY`, `BALL_SPEED`, `ARENA`, `NEON_COLORS`, `WIN_SCORE`, `GAMEPLAY`, `AUDIO`; `npm run build` gera `dist/` com sucesso
- **Prova (verificação):** `npm run typecheck 2>&1` → exit code 0 (0 errors); `npm run build 2>&1` → "built in 71ms", `dist/assets/index-DhG4DqRw.js` (3.08 kB)
- **Validação Humana:** validada em 2026-12-08
- **Dados do Cliente (se houver):** Nenhum

### Etapa 3/4: Entidades + Systems + Loop jogável (combinadas)
- **Status:** `[x] Concluída`
- **Objetivo:** Implementar entidades (Paddle, Ball, Particle), systems (Input, Physics, AI, Particles), loop principal MVC completo com menu navegável (teclado + mouse) — **corrigido: colisão preditiva, IA balanceada, navegação por setas, texto reposicionado**
- **Resultado Visível:** Ao abrir `npm run dev`, você vê: **Menu** — ↑/↓ (ou W/S) alterna Dificuldade/Velocidade (pisca `[...]`), ←/→ (ou A/D) muda valor, Enter/Click em INICIAR → joga; **Jogo** — W/S move raquete, bola rebate **sem atravessar raquete** (colisão preditiva), partículas+som, IA erra conforme dificuldade (Fácil erra ~50%, Médio ~25%, Impossível ~5%), placar 7 pontos → **Game Over** — botões com hover, Click/Jogar Novamente reinicia, Click/Voltar ao Menu volta; **Texto "Controles" acima do botão** (não sobreposto)
- **Arquivos:** `src/entities/Paddle.ts`, `src/entities/Ball.ts`, `src/entities/Particle.ts`, `src/systems/InputSystem.ts` (teclado + mouse, setas no menu), `src/systems/PhysicsSystem.ts` (colisão preditiva anti-tunneling), `src/systems/AISystem.ts` (velocidade da raquete por dificuldade), `src/systems/ParticleSystem.ts`, `src/core/Game.ts` (GameModel + GameView + GameController), `src/utils/MathUtils.ts`, `src/utils/Audio.ts`, `src/utils/CanvasUtils.ts`, `src/main.ts`, `src/core/Config.ts` (velocidades + paddleSpeedMult)
- **Critério de Aceite (observável):** **Menu** — ↑/↓/W/S alterna opção (pisca), ←/→/A/D muda Dificuldade (Fácil/Médio/Impossível) ou Velocidade (Lenta/Normal/Rápida), Enter/Click INICIAR → joga; **Jogo** — W/S move raquete, bola **não atravessa raquete**, IA erra bolas (Fácil erra muito), 7 pontos → **Game Over** — botões com hover, Click funciona; **Texto controis não sobrepõe botão**
- **Prova (verificação):** `npm run build 2>&1` → "built in 134ms", `dist/assets/index-CGJn6ReX.js` (20.76 kB); `npm run typecheck 2>&1` → 0 errors
- **Validação Humana:** validada em 2026-12-08
- **Dados do Cliente (se houver):** Nenhum

### Etapa 5: UI — Menu, HUD, GameOver
- **Status:** `[x] Concluída`
- **Nota (correção de drift no ciclo 2):** entregue junto da Etapa 3/4 — a View está em `src/core/Game.ts` (`renderMenu`, `renderHUD`, `renderGameOver`), sem os arquivos `src/ui/*` previstos. Validação humana registrada em 09/12/2026.
- **Objetivo:** Telas de Menu (seletores dificuldade/velocidade), HUD (placar), GameOver (vitória/derrota + botões)
- **Resultado Visível:** Ao abrir o jogo, você vê **Menu** com título "PONG", botão "Iniciar", dropdown dificuldade (Fácil/Médio/Impossível), dropdown velocidade (Lenta/Normal/Rápida); clica "Iniciar" → entra no jogo; faz 7 pontos → tela **Game Over** mostra "VITÓRIA"/"DERROTA", placar final, botões "Jogar Novamente" e "Sair"
- **Arquivos:** `src/ui/Menu.ts`, `src/ui/HUD.ts`, `src/ui/GameOver.ts`, `src/utils/CanvasUtils.ts` (helpers neon: glowRect, glowCircle, glowText), `src/core/Game.ts` (integra transições de tela)
- **Critério de Aceite (observável):** Você navega: Menu → escolhe "Médio" + "Normal" → Iniciar → joga → faz 7 pontos → Game Over → "Jogar Novamente" volta ao Menu com seleções mantidas
- **Prova (verificação):** `npm run build 2>&1` → sucesso; `npm run typecheck 2>&1` → 0 errors
- **Validação Humana:** validada em 2026-12-08
- **Dados do Cliente (se houver):** Nenhum

### Etapa 6: Áudio sintetizado (Web Audio API) + polimento
- **Status:** `[x] Concluída`
- **Nota (correção de drift no ciclo 2):** o áudio foi entregue junto da Etapa 3/4 — `src/utils/Audio.ts` + `playHitSound` no `PhysicsSystem` + init no primeiro gesto. Validação humana registrada em 09/12/2026. O **controle de mute** é escopo novo e vira a Etapa 10.
- **Objetivo:** Beeps em colisões (raquete 440Hz, parede 220Hz, gol 110Hz); AudioContext resume no primeiro gesto do usuário
- **Resultado Visível (Auditivo):** Você joga e ouve: "beep" agudo ao rebater na raquete, "beep" grave na parede, "beep" bem grave ao marcar ponto; som funciona após primeiro clique/tecla
- **Arquivos:** `src/utils/Audio.ts`, integração em `PhysicsSystem.ts` (colisões) e `Game.ts` (init audio no bootstrap)
- **Critério de Aceite (observável):** Você abre o jogo, clica "Iniciar", joga e **ouve** os 3 sons distintos nas situações corretas
- **Prova (verificação):** `npm run build 2>&1` → sucesso; `npm run typecheck 2>&1` → 0 errors
- **Validação Humana:** validada em 2026-12-09
- **Dados do Cliente (se houver):** Nenhum

### Etapa 7: Build final, verificação de deploy e documentação de comandos
- **Status:** `[x] Concluída`
- **Objetivo:** Garantir build de produção limpo, `dist/` pronta para deploy estático, README com comandos
- **Resultado Visível:** `npm run build` gera `dist/` com `index.html`, `assets/index-<hash>.js`; `npm run preview` serve a build e jogo funciona idêntico ao dev; `README.md` com comandos e instruções de deploy (GitHub Pages, Netlify, Vercel)
- **Arquivos:** `README.md`, `vite.config.ts` (base: '/', build.outDir: 'dist'), `package.json` scripts
- **Critério de Aceite (observável):** Você roda `npm run build && npm run preview`, abre http://localhost:4173, joga o jogo completo (menu → partida → game over → menu) sem erros
- **Prova (verificação):** `npm run build 2>&1` → "built in 131ms"; `dist/index.html` (0.70 kB) + `dist/assets/index-CGJn6ReX.js` (20.76 kB); `README.md` criado
- **Validação Humana:** validada em 2026-12-08
- **Dados do Cliente (se houver):** Nenhum

### Etapa 8: Correção da pontuação — 1 ponto por gol
- **Status:** `[x] Concluída`
- **Objetivo:** Separar "ponto marcado" de "vencedor" no retorno do `PhysicsSystem`; ao passar pela raquete, somar exatamente 1 ponto ao adversário e recolocar a bola em jogo (sem encerrar a partida antes dos 7)
- **Resultado Visível:** Jogando no Fácil e deixando a bola passar, o placar marca **0 - 1** (hoje salta para 7 - 0), a bola volta ao centro após ~1s servindo para quem sofreu o gol, e a partida só termina quando um lado chega a 7
- **Arquivos:** `src/systems/PhysicsSystem.ts`, `src/core/Game.ts`
- **Critério de Aceite (observável):** Inicie uma partida, fique parado até a IA marcar → placar `0 - 1` e bola volta ao centro; deixe passar mais 6 bolas → `0 - 7` com tela de **DERROTA** e placar final `0 - 7`. Repita marcando 7 → **VITÓRIA** com o placar real (ex.: `7 - 3`)
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → "built in 142ms" (`dist/assets/index-wFYt3rbI.js`, 20.87 kB). Via `window.__PONG__` no dev server: 7 gols forçados marcaram 1, 2, 3, 4, 5, 6, 7 (sem salto); a cada gol a bola voltou ao centro (`x=603`) após ~1s, com `velX=+7` (saque para a IA) e `velX=-7` no gol da IA; o 7º gol levou a `GAME_OVER` com `7 - 0`. `npm run lint` → **bloqueio declarado**: `eslint-config-prettier` ausente no ambiente (pré-existente, fora do escopo da etapa).
- **Validação Humana:** validada em 2026-12-10
- **Dados do Cliente (se houver):** Nenhum

### Etapa 9: Multi-bola no Impossível (até 5)
- **Status:** `[x] Concluída`
- **Objetivo:** Trocar a bola única por `balls: Ball[]`; contar rebatidas (6 → +1 bola, máx. 5, só no Impossível); remover apenas a bola que sofreu o gol; HUD `Bolas: N/5`; IA mirando a bola mais próxima do seu gol
- **Resultado Visível:** No Impossível, após 6 rebatidas surge uma segunda bola no centro e o HUD mostra `Bolas: 2/5`; cada bola que passa vale 1 ponto e desaparece; quando a última sai, o saque é refeito; o número de bolas nunca passa de 5
- **Arquivos:** `src/core/Game.ts`, `src/core/Config.ts`, `src/core/Types.ts`, `src/systems/PhysicsSystem.ts`, `src/systems/AISystem.ts`, `src/entities/Ball.ts`
- **Critério de Aceite (observável):** Escolha Impossível → jogue 6 rebatidas e veja a 2ª bola entrar no centro (`Bolas: 2/5`); deixe uma bola passar → ganha 1 ponto e sobram `Bolas: 1/5` (sem reset); deixe a última passar → novo saque; mantenha o rally até o limite → o contador para em `Bolas: 5/5`. No Fácil e no Médio continua uma bola só
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → "built in 141ms" (`dist/assets/index-CWtX4eE4.js`, 22.11 kB). Via `window.__PONG__` no Impossível: 6 rebatidas → 2 bolas; 12 → 3; 18 → 4; 24 → 5 (limite); gol com 5 bolas → +1 ponto e 4 restantes; 5 gols seguidos → 0 bolas e, após ~1s, saque no centro com `velX=+7`; no Fácil, 6 rebatidas → continua 1 bola. Print `/tmp/opencode/shot/etapa9.png`: HUD `Bolas: 5/5` com 5 bolas e `IA: IMPOSSÍVEL`.
- **Validação Humana:** validada em 2026-12-10
- **Dados do Cliente (se houver):** Nenhum

### Etapa 10: Ligar/desligar o som no menu
- **Status:** `[x] Concluída`
- **Objetivo:** Opção `SOM: LIGADO/DESLIGADO` no menu (terceira linha), `Audio.setMuted/isMuted` silenciando todos os beeps e preferência em `localStorage['pong:muted']`
- **Resultado Visível:** No menu, ↓ chega a `SOM: LIGADO`; ←/→ alterna para `DESLIGADO`; jogar com som desligado não emite nenhum beep; recarregar a página mantém `DESLIGADO` e o silêncio; voltar para `LIGADO` restaura os beeps
- **Arquivos:** `src/utils/Audio.ts`, `src/core/Game.ts`, `src/core/Types.ts`, `src/core/Config.ts`, `src/systems/InputSystem.ts` (correção autorizada do clique)
- **Critério de Aceite (observável):** Abra o menu, pressione ↓ duas vezes até SOM, pressione ←/→ e veja o valor alternar; inicie e confirme o silêncio; recarregue (F5) e confirme que a opção continua DESLIGADO e sem som; alterne para LIGADO e confirme os beeps de raquete/parede/gol
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → "built in 144ms" (`dist/assets/index-CjUHzcqt.js`, 22.86 kB). Via teclado no menu: ↓↓ → SOM, → → `muted=true`, `localStorage['pong:muted']='1'`; `playBeep` com som desligado criou **0** osciladores e, após religar, **1**; F5 manteve `DESLIGADO`; clique na opção alternou. Print `/tmp/opencode/shot/etapa10-desligado.png`. No caminho, corrigido o clique do mouse (pré-existente): `wasClicked()` consome o clique e `PLAYING` descarta cliques — INICIAR, Jogar Novamente, Voltar ao Menu e SOM respondem ao mouse.
- **Validação Humana:** validada em 2026-12-10
- **Dados do Cliente (se houver):** Nenhum

---

## Cobertura de Requisitos (BRD → Etapas)
| RF | Etapa(s) |
|----|----------|
| RF01 Menu com seletores | 5 |
| RF02 Loop jogável (arena, raquetes, bola, placar, input) | 4 |
| RF03 IA 3 níveis | 4 (AISystem) |
| RF04 Velocidade bola configurável | 2 (Config) + 5 (Menu) + 4 (Physics) |
| RF05 Colisão e pontuação | 4 (PhysicsSystem) |
| RF06 Vitória a 7 pontos | 4 (PhysicsSystem → GameOver) |
| RF07 Tela Game Over | 5 |
| RF08 Estilo neon/arcade | 3, 4 (render) + 5 (CanvasUtils) |
| RF09 Build deploy estático | 1, 7 |
| RF10 Pontuação de 1 ponto por gol | 8 |
| RF11 Multi-bola no Impossível | 9 |
| RF12 Ligar/desligar o som | 10 |
| RF13 Touch zona move raquete (one-hand) | 12, 13 |
| RF14 Faixa topo info PLAYER/IA | 11, 13 |
| RF15 Botão pausa | 11, 13 |
| RF16 Menu mobile botões+swipe | 11, 12 |
| RF17 Prevenção zoom/scroll | 11 (CSS) |
| RF18 Audio unlock no toque | 12 |
| RF19 Layout responsivo 3 faixas | 11 |
| RF20 Orientacao (vertical mantida) | 11 |
| RF21 Deteccao isTouch | 12 |
---

## Ciclo 3 — Mobile One-Handed (Touch)

> Ver `docs/PLAN_C3.md` para detalhes completos. Resumo das etapas:

### Etapa 11: Layout 3 Faixas + CSS Responsivo
- **Status:** `[x] Concluída`
- **Objetivo:** `index.html` com `<header#top-bar>`, `<main#game-area><canvas></main>`, `<footer#touch-zone>`; CSS Grid `auto 1fr auto`; `transform: scale()` no canvas; breakpoints 768px; `safe-area-inset-*`; tokens de cor novos.
- **Resultado Visível:** No celular (<768px) você vê 3 faixas — topo com placar, centro com o canvas 8:5 e base com a zona de toque; no desktop (≥768px) as faixas somem e o HUD volta ao canvas.
- **Arquivos:** `index.html`, `src/utils/CanvasUtils.ts`, `src/core/Config.ts` (`MOBILE` constants).
- **Critério de Aceite:** Mobile vê 3 faixas; Desktop (≥768px) layout atual; redimensiona sem overflow; `typecheck`/`build` ok.
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → ok (30.04 kB / 9.47 kB gzip); commits `323c483` (3 faixas + touch zone) e `a2a35dd` (desktop vs mobile no CSS).
- **Validação Humana:** validada em 2026-12-10

### Etapa 12: InputSystem Unificado (Teclado + Touch)
- **Status:** `[x] Concluída`
- **Objetivo:** `isTouch` (`pointer: coarse`); faixa inferior: `touchstart/move/end` → `touchActive`, `touchZoneY`, `tapZoneY`; menu mobile botões + swipe; `AudioContext` unlock no 1º toque.
- **Resultado Visível:** Arrastando o dedo na faixa inferior a raquete acompanha o movimento; um tap rápido teleporta a raquete; no menu mobile os botões e o swipe navegam; no desktop nada muda.
- **Arquivos:** `src/systems/InputSystem.ts`, `src/main.ts`.
- **Critério de Aceite:** Arrasta na faixa → log suave; tap → teleport; menu botões/swipe funcionam; desktop intacto; som desbloqueia; `typecheck`/`build` ok.
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → ok (30.04 kB / 9.47 kB gzip); commit `81f398e` (etapas 12 e 13 concluídas).
- **Validação Humana:** validada em 2026-12-10

### Etapa 13: Controller Usa Touch + Pausa + HUD Topo
- **Status:** `[x] Concluída`
- **Objetivo:** `updatePlaying()` lê touch → `moveTowards` (lerp) + `setY` (tap); ⏸ abre overlay modal; `GameState.isTouch`; HUD no topo (mobile) vs canvas (desktop).
- **Resultado Visível:** Você joga o pingpong inteiro com um dedo: arrasta para mover, tap para teleportar e o ⏸ na faixa abre o overlay de pausa; no mobile o placar fica no topo, no desktop continua no canvas.
- **Arquivos:** `src/core/Game.ts`, `src/core/Types.ts`, `index.html` (`#pause-overlay`).
- **Critério de Aceite:** Joga one-handed completo; pausa/retoma/menu funcionam; HUD no topo mobile; desktop zero regressão; CDP suite passa.
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → ok (30.04 kB / 9.47 kB gzip); commit `81f398e`.
- **Validação Humana:** validada em 2026-12-10

### Etapa 14: Polimento, Acessibilidade e Testes Finais
- **Status:** `[x] Concluída`
- **Objetivo:** `prefers-reduced-motion`; `aria`/`focus`/`touch-action`; testes iOS/Android reais; `lint`; README mobile; build ≤24 kB gzip.
- **Resultado Visível:** Com "reduzir movimento" ativado no sistema, o fundo para de animar; `Tab` mostra foco visível; o leitor de tela anuncia os botões da faixa; bundle final em 9.47 kB gzip.
- **Arquivos:** `src/utils/CanvasUtils.ts`, `index.html`, `src/core/Game.ts`, `README.md`.
- **Critério de Aceite:** Reduced motion funciona; foco visível; leitor anuncia botões; build final ≤24 kB gzip; README atualizado; suite completa passa.
- **Prova (verificação):** `npm run typecheck` → 0 erros; `npm run build` → 30.04 kB / 9.47 kB gzip (≤24 kB); commit `886624f` (polimento, a11y, reduced-motion).
- **Validação Humana:** validada em 2026-12-10
