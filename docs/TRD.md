# TRD — Documento de Requisitos Técnicos

## Stack Escolhida
- **Linguagem:** TypeScript (strict mode)
- **Build:** Vite 5+ → `dist/` para deploy estático
- **Runtime:** Navegador (HTML5 Canvas 2D API)
- **Estilo:** Neon/arcade via `CanvasRenderingContext2D` (shadowBlur, filter, gradients)
- **Assets:** Zero externos — tudo gerado via código (fontes system, sons via Web Audio API oscillators, partículas via draw calls)
- **Deploy:** GitHub Pages / Netlify / Vercel (static hosting)

## Árvore de Diretórios
```text
src/
├── core/
│   ├── Game.ts           # Loop principal, estado global, transições de tela, orquestração de balls[]
│   ├── Config.ts         # Constantes: dificuldades, velocidades, cores, dimensões, multi-bola
│   └── Types.ts          # Interfaces compartilhadas (Vec2, Entity, GameState)
├── entities/
│   ├── Paddle.ts         # Raquete: posição, dimensões, cor, update/render
│   ├── Ball.ts           # Bola: posição, velocidade, raio, trail/partículas
│   └── Particle.ts       # Partícula de colisão: vida curta, fade out
├── systems/
│   ├── InputSystem.ts    # Teclado W/S + Setas + mouse (posição e clique consumível)
│   ├── PhysicsSystem.ts  # Movimento, colisão parede/raquete, gols (por bola), hits
│   ├── AISystem.ts       # IA 3 níveis; com 2+ bolas mira a mais próxima do seu gol
│   └── ParticleSystem.ts # Spawn/update/render de partículas neon
├── ui/
│   ├── Menu.ts           # Tela inicial: título, botões, seletores dificuldade/velocidade
│   ├── HUD.ts            # Placar durante o jogo
│   └── GameOver.ts       # Tela final: resultado, placar, botões reiniciar/sair
├── utils/
│   ├── CanvasUtils.ts    # Helpers: glow, neon rect, gradient, texto centralizado
│   ├── Audio.ts          # Web Audio API: beeps sintetizados (oscillator + gain)
│   └── MathUtils.ts      # Clamp, lerp, random range, intercept calculation
└── main.ts               # Bootstrap: init canvas, audio context, start Game
index.html                # Entry point Vite
vite.config.ts            # Config Vite (build: outDir=dist, base=/)
tsconfig.json             # Strict, ES2022, moduleResolution=bundler
package.json              # Scripts: dev, build, preview
```

## Modelagem de Dados / Entidades

### Config (src/core/Config.ts)
```ts
const DIFFICULTY = {
  EASY:   { errorRate: 0.5, reactionDelay: 150, paddleSpeedMult: 0.5 },  // ms
  MEDIUM: { errorRate: 0.25, reactionDelay: 80, paddleSpeedMult: 0.7 },
  IMPOSSIBLE: { errorRate: 0.05, reactionDelay: 20, paddleSpeedMult: 1.0 }
} as const;

const BALL_SPEED = { SLOW: 5, NORMAL: 7, FAST: 9 }; // px/frame @ 60fps
const WIN_SCORE = 7;
const ARENA = { W: 800, H: 500, PADDLE_W: 12, PADDLE_H: 90, BALL_R: 8 };
const MULTI_BALL = { MAX: 5, HITS_PER_BALL: 6 };   // só no IMPOSSIBLE
const NEON_COLORS = { P1: '#00ffff', P2: '#ff00ff', BALL: '#ffff00', BG: '#0a0a12' };
```

### GameState (src/core/Types.ts)
```ts
type Screen = 'MENU' | 'PLAYING' | 'GAME_OVER';
type Difficulty = 'EASY' | 'MEDIUM' | 'IMPOSSIBLE';
type BallSpeed = 'SLOW' | 'NORMAL' | 'FAST';

interface GameState {
  screen: Screen;
  difficulty: Difficulty;
  ballSpeed: BallSpeed;
  score: { p1: number; p2: number };
  winner: 1 | 2 | null;
  muted: boolean;   // Ciclo 2 — espelho da preferência de som
}
```

### Entidades (Position + Velocity + Renderable)
- **Paddle:** `{ x, y, w, h, color, speed }` — `update(dt, inputDir)`, `render(ctx)`
- **Ball:** `{ x, y, r, vx, vy, color, trail: Particle[] }` — `update(dt)`, `render(ctx)`
- **Particle:** `{ x, y, r, color, life, maxLife }` — `update(dt)`, `render(ctx)`

## Fluxos Técnicos

### Bootstrap (main.ts)
1. `canvas = document.querySelector('canvas')` → `ctx = canvas.getContext('2d')`
2. `Audio.init()` — cria `AudioContext` (suspended → resume on first user gesture)
3. `Game.init(canvas, ctx)` — injeta dependências, seta `screen = 'MENU'`
4. `requestAnimationFrame(loop)`

### Game Loop (Game.ts)
```ts
loop(timestamp) {
  dt = timestamp - lastFrame; lastFrame = timestamp;
  input.update();                    // InputSystem: lê teclas
  if (state.screen === 'PLAYING') {
    physics.update(balls, paddle1, paddle2, dt);  // move cada bola, colisões, gols
    ai.update(paddle2, balls, dt);                // mira a bola mais próxima do gol da IA
    particles.update(dt);                         // decay
  }
  render();                          // View: clear → entities → ui → particles
  requestAnimationFrame(loop);
}
```

### IA (AISystem.ts) — multi-alvo
- **Alvo** = a bola com **menor distância até a face da raquete da IA** (`min(paddle.x - ball.pos.x)`), não a trajetória futura.
- **Sem previsão:** a IA usa a posição atual da bola alvo (reação), nunca `calculateInterceptY`. "Tentar pegar todas" = a cada frame olha todas as bolas e escolhe a mais ameaçadora; não existe lógica de abandonar bola.
- **Erro/delay por nível:** `reactionDelay` define a cada quantos ms o alvo é recalculado; `errorRate` sorteia um offset de até `±paddle.h/2`; `paddleSpeedMult` define a velocidade.
- Quando todas as bolas se afastam da IA, o alvo é o centro da arena.
- Se a bola-alvo sai da arena, o alvo é recalculado no próximo frame com as bolas restantes.

### Física (PhysicsSystem.ts) — N bolas
- Para cada bola: `x += vx * dt`, `y += vy * dt` (dt normalizado para 60fps: `dt/16.67`), colisão topo/fundo (`vy *= -1`), colisão raquete (`vx *= -1` + ângulo), partículas e beep.
- Gols são avaliados **por bola**: uma bola com `x < 0` vale 1 ponto à IA; `x > W` vale 1 ponto ao jogador. O `PhysicsResult` devolve `goals: Array<1 | 2>` (pode haver mais de um gol no mesmo frame) e `paddleHits: number`.
- Cada gol remove **somente aquela bola** do array. Se ainda restarem bolas, o jogo continua; se o array esvaziar, um novo saque entra no centro servindo para quem sofreu o gol.
- **Vitória** é checada após aplicar todos os pontos do frame: `score >= 7 → screen = 'GAME_OVER'`.
- Bolas **não** colidem entre si (sem física ball-ball).

### Multi-bola (Ciclo 2)
- Contador `rallyHits` no `GameController`, incrementado a cada rebatida em qualquer raquete.
- Ao atingir `MULTI_BALL.HITS_PER_BALL` (6): se `difficulty === 'IMPOSSIBLE'` e `balls.length < MULTI_BALL.MAX` (5), nasce uma bola no centro com direção X aleatória e ângulo de `-0.3..0.3` rad; o contador zera.
- O contador **zera sempre que uma bola sai** (gol), independentemente de ainda restarem outras.
- Anti-sobreposição no nascimento: se já houver bola a menos de `2 * BALL_R` do centro, o novo saque é deslocado em Y (alternando `+20`/`-20` px, dentro da arena).

### Áudio (Audio.ts)
- `AudioContext` singleton
- `playBeep(freq, duration, type='square')` — oscillator + gain envelope (attack 0.001, release duration); retorna imediatamente se `muted`
- Frequências: paddle hit 440Hz, wall hit 220Hz, score 110Hz
- **Mute (Ciclo 2):** `setMuted(boolean)` / `isMuted()`; a preferência é lida de `localStorage['pong:muted']` (`'1'`/`'0'`) no `init()` e regravada a cada toggle, com `try/catch` (modo privado pode lançar). O padrão é ligado.

### Render (View (MVC))
- `ctx.fillStyle = BG` → `fillRect(0,0,W,H)`
- Entidades: `renderNeonRect(ctx, paddle)`, `renderNeonCircle(ctx, ball)` para cada bola, `renderParticles(ctx)`
- `ctx.shadowBlur = 15`, `ctx.shadowColor = entity.color`, `ctx.filter = 'brightness(1.3)'`
- HUD: `fillText(`${p1} - ${p2}`, W/2, 50)` neon glow; quando há 2+ bolas, `Bolas: N/5` em `y = 90` (12px, `#aaaaaa`)
- Menu/GameOver: centralizado, botões com hover glow

## Ciclo 2 — UI e acessibilidade

### Menu (3 opções)
| Índice | Opção | ←/→ |
|---|---|---|
| 0 | DIFICULDADE | Fácil / Médio / Impossível |
| 1 | VELOCIDADE DA BOLA | Lenta / Normal / Rápida |
| 2 | SOM | LIGADO / DESLIGADO |

As opções ficam em `y = 230 / 300 / 370`, a dica de controles em `y = 425` e o botão INICIAR em `y = 445` (h 50). As áreas clicáveis acompanham essas coordenadas.

### Tokens de cor (contraste WCAG sobre `#0a0a12`)
| Token | Cor | Contraste | Uso |
|---|---|---|---|
| `P1` | `#00ffff` | 15.7:1 (AAA) | raquete/placar do jogador |
| `P2` | `#ff00ff` | 6.3:1 (AA) | raquete da IA |
| `BALL` | `#ffff00` | 18.4:1 (AAA) | bola |
| `TEXT` | `#00ffff` | 15.7:1 (AAA) | rótulos e valores |
| `TEXT_DIM` | `#aaaaaa` | 8.5:1 (AAA) | dicas e contador de bolas |
| `SUCCESS` | `#00ff88` | 14.7:1 (AAA) | "VITÓRIA" |
| `DANGER` | `#ff4466` | 5.9:1 (AA) | "DERROTA" |

### Matriz de navegação de teclado
| Contexto | Tecla | Ação |
|---|---|---|
| Menu | ↑ / ↓, W / S | alterna entre DIFICULDADE → VELOCIDADE → SOM |
| Menu | ← / →, A / D | altera o valor da opção selecionada (inclui LIGADO/DESLIGADO) |
| Menu | Enter / Space / clique | inicia a partida |
| Jogo | W / S, ↑ / ↓ | move a raquete do jogador |
| Game Over | Enter / Space / clique | jogar novamente |
| Game Over | Esc | volta ao menu |

**Clique do mouse:** `InputSystem.wasClicked()` consome o clique (retorna `true` uma única vez e zera o flag) e `update()` descarta cliques pendentes enquanto `screen === 'PLAYING'` — assim um clique no jogo não aciona um botão do Menu/Game Over seguinte.

## Tratamento de Erros
- **Canvas não suportado:** `fallback` → alerta + `document.body.innerHTML = 'Seu navegador não suporta Canvas 2D'`
- **AudioContext bloqueado:** `resume()` no primeiro `click`/`keydown` (user gesture)
- **Resize:** `window.addEventListener('resize', debounce(resizeCanvas, 100))` — mantém aspect ratio, escala via CSS `transform: scale()`
- **TypeScript strict:** `noImplicitAny`, `strictNullChecks` — erros de compilação = build falha
- **Try/catch** em `Audio.init()` e `main.ts` bootstrap — loga no console, não quebra jogo