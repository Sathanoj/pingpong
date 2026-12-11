# PONG — Neon Arcade

Jogo Pong clássico single-player com IA em 3 níveis, estilo neon/arcade, construído com **TypeScript + Vite + HTML5 Canvas**.

> 🦎 Construído com o [Motor Kamelon](https://github.com/Sathanoj/Kamelon) — protocolo de engenharia guiado por IA (escopo → planejamento → execução com validação humana). O processo completo (BRD, TRD, PLAN, SESSION, CONTEXT_COMPACT) está em [`docs/`](docs/).
>
> ⚠️ **Motor não versionado** — fica em `Kamelon/`; instale com `npx kamelon init` (veja [README do Kamelon](https://github.com/Sathanoj/Kamelon#instala%C3%A7%C3%A3o)).

## 🎮 Jogar Online
**[sathanoj.github.io/pingpong](https://sathanoj.github.io/pingpong/)** — roda no navegador, sem instalar nada.

![Arena do PONG em jogo: raquetes neon, bola com trilha e placar 0–0](https://raw.githubusercontent.com/Sathanoj/Kamelon-Projects/main/pingpong/screenshot.webp)

*Print do build publicado. Case study na [vitrine do Kamelon Projects](https://github.com/Sathanoj/Kamelon-Projects/tree/main/pingpong).*

## 🕹️ Controles
| Ação | Teclas (Desktop) | Touch (Mobile) |
|------|------------------|----------------|
| Mover raquete (jogo) | `W` / `S` ou `↑` / `↓` | Arrastar na área inferior (faixa de toque) |
| Teleportar raquete | — | Tap rápido na área inferior |
| Navegar menu (↑/↓) | `↑` / `↓` ou `W` / `S` | Botões ▲/▼ ou swipe vertical |
| Alterar opção (←/→) | `←` / `→` ou `A` / `D` | Botões ◄/► ou swipe horizontal |
| Confirmar / Iniciar | `Enter` / `Espaço` / `Click` | Botão INICIAR ou tap na área inferior |
| Pausar (em jogo) | `Escape` | Botão ⏸ (canto sup. dir. da faixa inferior) |
| Voltar (Game Over) | `Escape` / `Click` | Botão VOLTAR AO MENU no overlay |

## 📱 Mobile (One-Handed)
O jogo detecta automaticamente dispositivos touch (`pointer: coarse`) e ativa o layout **3 faixas**:
1. **Faixa superior**: Info dos jogadores (PLAYER/IA, placar, strikes)
2. **Faixa central**: Canvas do jogo (aspect ratio 8:5, escala para caber)
3. **Faixa inferior**: **Zona de toque do polegar** — arraste para mover a raquete, tap para teleportar; botões de menu (▲/▼/◄/►/INICIAR); botão ⏸ pausa

> 💡 Funciona em **retrato** e **paisagem**. Em desktop (≥768px) mantém layout clássico (canvas 800×500 centralizado, teclado/mouse).

## ⚙️ Configurações do Menu
- **Dificuldade da IA:** Fácil (erra ~50%) • Médio (erra ~25%) • Impossível (erra ~5%)
- **Velocidade da Bola:** Lenta (5) • Normal (7) • Rápida (9)
- **Som:** Ligado • Desligado — a escolha fica salva no navegador (`localStorage`)

No **Impossível**, a cada 6 rebatidas entra uma bola extra no centro (até 5 simultâneas).
Cada bola perdida vale 1 ponto e sai de jogo; as demais continuam.

## 🏗️ Desenvolvimento

### Pré-requisitos
- Node.js 18+
- npm 9+

### Instalação
```bash
# 1. Instale as dependências do jogo
npm install

# 2. Instale o Motor Kamelon (para continuar o desenvolvimento com IA)
npx kamelon init
```

O motor (`v0.0.4`) é instalado em `Kamelon/` e **não é versionado**; o produto — código e
`docs/` — é a raiz do repositório. Com ele instalado:

| Comando | O que faz |
|---|---|
| `npx kamelon status` | fase da sessão, contexto e progresso do `PLAN.md` |
| `npx kamelon doctor` | confere a integridade dos arquivos do motor |
| `npx kamelon upgrade` | atualiza o motor para a última versão |

A partir da v0.0.4 os comandos acham o motor em `Kamelon/` sozinhos; `--motor Kamelon`
continua valendo se você rodar de outra pasta.

### Servidor de desenvolvimento (com HMR)
```bash
npm run dev
# Abre em http://localhost:5173
```

### Build de produção
```bash
npm run build
# Gera pasta dist/ pronta para deploy estático
```

### Preview da build local
```bash
npm run preview
# Serve dist/ em http://localhost:4173
```

### Type-check
```bash
npm run typecheck
```

### Lint
```bash
npm run lint
```

## 📁 Estrutura do Projeto
```
src/
├── core/
│   ├── Types.ts      # Interfaces compartilhadas (Vec2, GameState, etc.)
│   ├── Config.ts     # Constantes: dificuldades, velocidades, arena, cores, áudio
│   └── Game.ts       # MVC: GameModel + GameView + GameController
├── entities/
│   ├── Paddle.ts     # Raquete: movimento, clamp, render neon
│   ├── Ball.ts       # Bola: física, trail, bounce com ângulo, reset
│   └── Particle.ts   # Partícula: vida, fade, render neon
├── systems/
│   ├── InputSystem.ts    # Teclado (W/S/Setas) + Mouse (posição + click)
│   ├── PhysicsSystem.ts  # Colisão preditiva (anti-tunneling), gols, partículas, áudio
│   ├── AISystem.ts       # IA 3 níveis: interceptação + erro + velocidade variável
│   └── ParticleSystem.ts # Pool de partículas
├── utils/
│   ├── MathUtils.ts  # clamp, lerp, intercept, colisão círculo-rect
│   ├── Audio.ts      # Web Audio API: beeps sintetizados (square/triangle/sawtooth)
│   └── CanvasUtils.ts # Helpers neon: rect, circle, text, arena, botões
└── main.ts           # Bootstrap: init canvas, GameController, loop
```

## 🎨 Características Técnicas
- **MVC simplificado**: Model (estado) / View (render Canvas) / Controller (loop + systems)
- **Colisão preditiva (swept)**: Evita *tunneling* da bola em altas velocidades
- **IA determinística por nível**: Interceptação perfeita + erro aleatório + delay de reação + velocidade da raquete escalada
- **Zero assets externos**: Tudo gerado via código (Canvas 2D, Web Audio API)
- **TypeScript strict**: `noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`
- **Build otimizado**: Vite + esbuild, hash nos assets, `dist/` pronto para static hosting

## 🚀 Deploy

Publicado em **GitHub Pages** por GitHub Actions: cada push na `main` roda
`npm ci` + `npm run build` e publica `dist/`. O workflow está em
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) e exige
**Settings → Pages → Source: GitHub Actions**.

O build é estático e relativo (`base: './'`), então o mesmo `dist/` funciona em
subdiretório ou em outra plataforma:

| Plataforma | Build | Output |
|---|---|---|
| Netlify / Vercel | `npm run build` | `dist` |

## 📝 Licença

[MIT](LICENSE) © 2026 Jonathas Menezes — livre para uso, estudo e modificação.
