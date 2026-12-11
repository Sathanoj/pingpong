// src/core/Game.ts — Model + Loop completo com Systems (MVC)
import type { GameState, Screen, Difficulty, BallSpeed, Winner } from './Types';
import { WIN_SCORE } from './Config';
import { InputSystem } from '../systems/InputSystem';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { AISystem } from '../systems/AISystem';
import { ParticleSystem } from '../systems/ParticleSystem';
import { Paddle } from '../entities/Paddle';
import { Ball } from '../entities/Ball';
import { Audio } from '../utils/Audio';
import { drawArena, clearScreen, neonText, neonTextLeft } from '../utils/CanvasUtils';
import { ARENA, NEON_COLORS, GAMEPLAY, MULTI_BALL } from './Config';
import { clamp } from '../utils/MathUtils';

/** Verifica se usuário prefere movimento reduzido */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Rótulos em PT-BR para os valores do menu */
const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  EASY: 'FÁCIL',
  MEDIUM: 'MÉDIO',
  IMPOSSIBLE: 'IMPOSSÍVEL'
};

const SPEED_LABEL: Record<BallSpeed, string> = {
  SLOW: 'LENTA',
  NORMAL: 'NORMAL',
  FAST: 'RÁPIDA'
};

/** Estado inicial do jogo */
export const INITIAL_STATE: GameState = {
  screen: 'MENU',
  difficulty: 'MEDIUM',
  ballSpeed: 'NORMAL',
  score: { p1: 0, p2: 0 },
  winner: null,
  muted: false,
  isTouch: false
};

/** Classe principal do Model — gerencia estado e transições */
export class GameModel {
  state: GameState;

  constructor() {
    this.state = { ...INITIAL_STATE };
  }

  /** Inicia nova partida com configurações atuais */
  startGame(): void {
    this.state = {
      ...this.state,
      screen: 'PLAYING',
      score: { p1: 0, p2: 0 },
      winner: null
    };
  }

  /** Retorna ao menu mantendo seleções de dificuldade/velocidade */
  returnToMenu(): void {
    this.state = {
      ...this.state,
      screen: 'MENU',
      winner: null
    };
  }

  /** Registra ponto e checa vitória */
  registerPoint(player: 1 | 2): Winner {
    if (player === 1) {
      this.state.score.p1++;
      if (this.state.score.p1 >= WIN_SCORE) {
        this.state.winner = 1;
        this.state.screen = 'GAME_OVER';
        return 1;
      }
    } else {
      this.state.score.p2++;
      if (this.state.score.p2 >= WIN_SCORE) {
        this.state.winner = 2;
        this.state.screen = 'GAME_OVER';
        return 2;
      }
    }
    return null;
  }

  /** Atualiza configurações selecionadas no menu */
  setDifficulty(d: Difficulty): void {
    this.state.difficulty = d;
  }

  setBallSpeed(s: BallSpeed): void {
    this.state.ballSpeed = s;
  }

  setMuted(muted: boolean): void {
    this.state.muted = muted;
  }

  /** Getters de conveniência */
  get screen(): Screen { return this.state.screen; }
  get difficulty(): Difficulty { return this.state.difficulty; }
  get ballSpeed(): BallSpeed { return this.state.ballSpeed; }
  get score() { return this.state.score; }
  get winner(): Winner { return this.state.winner; }
  get muted(): boolean { return this.state.muted; }
  get isTouch(): boolean { return this.state.isTouch; }
  isPlaying(): boolean { return this.state.screen === 'PLAYING'; }
  isPaused(): boolean { return this.state.screen === 'PAUSED'; }
  isMenu(): boolean { return this.state.screen === 'MENU'; }
  isGameOver(): boolean { return this.state.screen === 'GAME_OVER'; }
}

/** View (Render) — separada para seguir MVC */
export class GameView {
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not supported');
    this.ctx = ctx;
  }

  get context(): CanvasRenderingContext2D { return this.ctx; }

  /** Render completo baseado no estado */
  render(model: GameModel, paddle1: Paddle, paddle2: Paddle, balls: Ball[], particles: ParticleSystem, menuSelection: 0 | 1 | 2 = 0, mouse: { x: number; y: number; clicked: boolean } = { x: 0, y: 0, clicked: false }): void {
    const ctx = this.ctx;

    // Limpa tela
    clearScreen(ctx, ARENA.W, ARENA.H);

    if (model.isMenu()) {
      this.renderMenu(model, menuSelection, mouse);
    } else if (model.isPlaying()) {
      this.renderGame(model, paddle1, paddle2, balls, particles);
    } else if (model.isGameOver()) {
      this.renderGameOver(model, mouse);
    }
  }

  /** Renderiza tela de jogo */
  private renderGame(model: GameModel, paddle1: Paddle, paddle2: Paddle, balls: Ball[], particles: ParticleSystem): void {
    const ctx = this.ctx;
    const reducedMotion = prefersReducedMotion();
    const glowBlur = reducedMotion ? 5 : 15;
    const glowBrightness = reducedMotion ? 1.0 : 1.3;

    // Arena (fundo + linha central)
    drawArena(ctx, ARENA.W, ARENA.H);

    // Entidades com glow reduzido se prefers-reduced-motion
    ctx.save();
    ctx.shadowBlur = glowBlur;
    ctx.filter = `brightness(${glowBrightness})`;
    paddle1.render(ctx);
    paddle2.render(ctx);
    for (const ball of balls) {
      ball.render(ctx);
    }
    ctx.restore();

    // Partículas (já respeita reduced-motion no ParticleSystem)
    particles.render(ctx);

    // HUD - Placar (só no desktop; no mobile vai no top-bar HTML)
    if (!model.isTouch) {
      this.renderHUD(model, balls.length);
    }
  }

  /** Renderiza HUD (placar) */
  private renderHUD(model: GameModel, ballsCount: number): void {
    const ctx = this.ctx;
    const { p1, p2 } = model.score;

    // Placar central
    neonText(ctx, `${p1}  -  ${p2}`, ARENA.W / 2, 60, 'bold 48px system-ui', NEON_COLORS.TEXT, 20);

    // Labels pequenos
    neonTextLeft(ctx, 'PLAYER', 40, 30, '14px system-ui', NEON_COLORS.P1, 10);
    neonText(ctx, 'AI', ARENA.W - 40, 30, '14px system-ui', NEON_COLORS.P2, 10);

    // Contador de bolas (só quando há multi-bola)
    if (ballsCount > 1) {
      neonText(ctx, `Bolas: ${ballsCount}/${MULTI_BALL.MAX}`, ARENA.W / 2, 92, '12px system-ui', '#aaaaaa', 6);
    }

    // Indicador de velocidade da bola
    const speedLabel = model.ballSpeed === 'SLOW' ? 'LENTA' : model.ballSpeed === 'FAST' ? 'RÁPIDA' : 'NORMAL';
    neonText(ctx, `Bola: ${speedLabel}`, ARENA.W / 2, ARENA.H - 25, '12px system-ui', NEON_COLORS.TEXT, 8);

    // Indicador de dificuldade
    const diffLabel = model.difficulty === 'EASY' ? 'FÁCIL' : model.difficulty === 'IMPOSSIBLE' ? 'IMPOSSÍVEL' : 'MÉDIO';
    neonText(ctx, `IA: ${diffLabel}`, ARENA.W / 2, ARENA.H - 10, '11px system-ui', NEON_COLORS.TEXT, 6);
  }

  /** Renderiza Menu */
  private renderMenu(model: GameModel, menuSelection: 0 | 1 | 2, mouse: { x: number; y: number; clicked: boolean }): void {
    const ctx = this.ctx;
    const cx = ARENA.W / 2;

    // Título
    neonText(ctx, 'PONG', cx, 120, 'bold 72px system-ui', NEON_COLORS.P1, 30);
    neonText(ctx, 'NEON ARCADE', cx, 180, '20px system-ui', NEON_COLORS.TEXT, 10);

    // Opções: dificuldade (0), velocidade (1), som (2)
    this.renderMenuOption('DIFICULDADE', cx, 230, DIFFICULTY_LABEL[model.difficulty], menuSelection === 0);
    this.renderMenuOption('VELOCIDADE DA BOLA', cx, 300, SPEED_LABEL[model.ballSpeed], menuSelection === 1);
    this.renderMenuOption('SOM', cx, 370, model.muted ? 'DESLIGADO' : 'LIGADO', menuSelection === 2);

    // Controles (acima do botão)
    neonText(ctx, '↑/↓ alterna  |  ←/→ altera  |  Enter/Click inicia', cx, 425, '12px system-ui', NEON_COLORS.TEXT, 6);

    // Botão iniciar
    const btnY = 445;
    const btnW = 200, btnH = 50;
    this.drawButton(ctx, 'INICIAR', cx - btnW / 2, btnY, btnW, btnH, NEON_COLORS.P1, NEON_COLORS.BALL, mouse);
  }

  /** Renderiza uma opção de menu (label + valor atual) */
  private renderMenuOption(label: string, cx: number, y: number, current: string, isSelected: boolean): void {
    const ctx = this.ctx;
    const reducedMotion = prefersReducedMotion();
    const labelColor = isSelected ? NEON_COLORS.BALL : NEON_COLORS.TEXT;
    const valueColor = isSelected ? NEON_COLORS.P1 : NEON_COLORS.BALL;
    const blink = isSelected && !reducedMotion && Date.now() % 1000 < 500; // Pisca quando selecionado (respeita reduced-motion)

    neonText(ctx, label, cx, y, '16px system-ui', labelColor, isSelected ? 12 : 8);
    neonText(ctx, blink ? `[  ${current}  ]` : `<  ${current}  >`, cx, y + 30, 'bold 24px system-ui', valueColor, isSelected ? 20 : 15);
  }

  /** Renderiza Game Over */
  private renderGameOver(model: GameModel, mouse: { x: number; y: number; clicked: boolean }): void {
    const ctx = this.ctx;
    const cx = ARENA.W / 2;
    const reducedMotion = prefersReducedMotion();
    const glowBlur = reducedMotion ? 5 : 15;
    const glowBrightness = reducedMotion ? 1.0 : 1.3;

    // Fundo semi-transparente sobre jogo
    ctx.fillStyle = 'rgba(10, 10, 18, 0.9)';
    ctx.fillRect(0, 0, ARENA.W, ARENA.H);

    // Título com glow reduzido se reduced-motion
    ctx.save();
    ctx.shadowBlur = glowBlur;
    ctx.filter = `brightness(${glowBrightness})`;
    const isVictory = model.winner === 1;
    neonText(ctx, isVictory ? 'VITÓRIA!' : 'DERROTA', cx, 160, 'bold 64px system-ui', isVictory ? '#00ff88' : '#ff4466', 30);
    ctx.restore();

    // Placar final
    neonText(ctx, `${model.score.p1}  -  ${model.score.p2}`, cx, 240, 'bold 48px system-ui', NEON_COLORS.TEXT, 20);

    // Botões
    const btnW = 220, btnH = 50;
    const btnY1 = 330;
    this.drawButton(ctx, 'JOGAR NOVAMENTE', cx - btnW / 2, btnY1, btnW, btnH, NEON_COLORS.P1, NEON_COLORS.BALL, mouse);

    const btnY2 = 400;
    this.drawButton(ctx, 'VOLTAR AO MENU', cx - btnW / 2, btnY2, btnW, btnH, NEON_COLORS.P2, NEON_COLORS.TEXT, mouse);

    // Dica
    neonText(ctx, 'Clique ou Enter para selecionar', cx, ARENA.H - 30, '13px system-ui', '#888', 5);
  }

  /** Desenha botão genérico com detecção de hover via mouse */
  private drawButton(
    ctx: CanvasRenderingContext2D,
    text: string, x: number, y: number, w: number, h: number,
    color: string, hoverColor: string, mouse: { x: number; y: number; clicked: boolean }
  ): void {
    // Verifica hover
    const hovered = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    const c = hovered ? hoverColor : color;
    const blur = hovered ? 25 : 15;

    ctx.save();
    ctx.shadowColor = c;
    ctx.shadowBlur = blur;
    ctx.fillStyle = c;

    const radius = 8;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = hovered ? '#ffffff' : '#e0e0e0';
    ctx.font = 'bold 20px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2);
    ctx.restore();
  }
}

/** Controller (Loop + Systems integration) */
export class GameController {
  private model: GameModel;
  private view: GameView;

  // Entidades
  private paddle1: Paddle;
  private paddle2: Paddle;
  private balls: Ball[] = [];

  // Systems
  private input: InputSystem;
  private physics: PhysicsSystem;
  private ai: AISystem;
  private particles: ParticleSystem;
  private audio: Audio;

  // Loop
  private running: boolean = false;
  private animationId: number | null = null;
  private lastFrame: number = 0;
  private ballResetTimer: number = 0;
  private waitingForReset: boolean = false;
  private lastScored: 1 | 2 | null = null;

  // Multi-bola
  private rallyHits: number = 0;
  private spawnOffset: 1 | -1 = 1;

  // Menu state
  private menuSelection: 0 | 1 | 2 = 0; // 0 = dificuldade, 1 = velocidade, 2 = som

  constructor(canvas: HTMLCanvasElement) {
    this.model = new GameModel();
    this.view = new GameView(canvas);

    // Entidades
    this.paddle1 = new Paddle('left');
    this.paddle2 = new Paddle('right');

    // Systems
    this.input = new InputSystem();
    this.audio = Audio.getInstance();
    this.physics = new PhysicsSystem(this.audio);
    this.ai = new AISystem();
    this.particles = new ParticleSystem();

    // Espelha a preferência de som salva no estado do menu
    this.model.setMuted(this.audio.isMuted());

    // Bola inicial (direção aleatória)
    this.spawnBall();

    // Configura input callbacks para menu
    this.setupInputCallbacks();

    // Inicializa áudio no primeiro gesto (redundante com main.ts, mas seguro)
    this.setupAudioInit();

    // Sincroniza isTouch do InputSystem para o Model
    this.model.state.isTouch = this.input.isTouch;
    this.setupMobileUI();
  }

  /** Configura callbacks de input para navegação de menu */
  private setupInputCallbacks(): void {
    this.input.onMenuUp = () => this.handleMenuUp();
    this.input.onMenuDown = () => this.handleMenuDown();
    this.input.onMenuLeft = () => this.handleMenuLeft();
    this.input.onMenuRight = () => this.handleMenuRight();
    this.input.onMenuSelect = () => this.handleMenuSelect();
    this.input.onMenuBack = () => this.handleMenuBack();
  }

  /** Inicializa áudio no primeiro gesto do usuário */
  private setupAudioInit(): void {
    const initAudio = () => {
      this.audio.init();
      this.audio.resume();
      window.removeEventListener('click', initAudio);
      window.removeEventListener('keydown', initAudio);
    };
    window.addEventListener('click', initAudio, { once: true });
    window.addEventListener('keydown', initAudio, { once: true });
  }

  /** Configura UI mobile: mostra/esconde controles, pausa, HUD topo */
  private setupMobileUI(): void {
    if (!this.input.isTouch) return;

    const mobileControls = document.getElementById('mobile-menu-controls');
    const touchHint = document.getElementById('touch-hint');
    const pauseBtn = document.getElementById('pause-btn');
    const resumeBtn = document.getElementById('resume-btn');
    const menuBtn = document.getElementById('menu-btn');

    // Mostra controles mobile no menu
    const updateMobileMenuUI = (inMenu: boolean) => {
      if (mobileControls) mobileControls.classList.toggle('hidden', !inMenu);
      if (touchHint) touchHint.classList.toggle('hidden', inMenu);
      if (pauseBtn) pauseBtn.hidden = inMenu;
    };

    // Botão pausa
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => this.togglePause());
    }
    // Overlay pausa
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => this.resumeGame());
    }
    if (menuBtn) {
      menuBtn.addEventListener('click', () => this.pauseMenu());
    }

    // Atualiza UI inicial
    updateMobileMenuUI(true);

    // Guarda referência para updatePlaying
    this.mobileUI = { updateMobileMenuUI, pauseBtn, mobileControls, touchHint };
  }

  // Referência aos elementos mobile para update
  private mobileUI: {
    updateMobileMenuUI: (inMenu: boolean) => void;
    pauseBtn: HTMLElement | null;
    mobileControls: HTMLElement | null;
    touchHint: HTMLElement | null;
  } | null = null;

  /** Inicia o loop principal */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.tick();
  }

  /** Para o loop */
  stop(): void {
    this.running = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /** Frame único do loop */
  private tick = (timestamp: number = performance.now()): void => {
    if (!this.running) return;

    const rawDt = timestamp - this.lastFrame;
    this.lastFrame = timestamp;

    // Normaliza dt para 60fps (clamp para evitar saltos grandes)
    const dt = Math.min(rawDt / (1000 / GAMEPLAY.TARGET_FPS), 3);

    this.update(dt);
    this.render();

    this.animationId = requestAnimationFrame(this.tick);
  };

  /** Atualização de lógica (Controller) */
  private update(dt: number): void {
    // Atualiza input
    this.input.update(dt, this.model.state);

    // Sincroniza isTouch (pode mudar se media query disparar)
    this.model.state.isTouch = this.input.isTouch;

    // Configura UI mobile se isTouch mudou para true
    if (this.input.isTouch && !this.mobileUI) {
      this.setupMobileUI();
    }

    // Lógica baseada na tela atual
    if (this.model.isMenu()) {
      this.updateMenu(dt);
      this.mobileUI?.updateMobileMenuUI(true);
    } else if (this.model.isPlaying()) {
      this.updatePlaying(dt);
      this.mobileUI?.updateMobileMenuUI(false);
    } else if (this.model.isPaused()) {
      // Pausado: só atualiza partículas (para não congelar visual)
      this.particles.update(dt);
      this.mobileUI?.updateMobileMenuUI(false);
    } else if (this.model.isGameOver()) {
      this.updateGameOver(dt);
      this.mobileUI?.updateMobileMenuUI(false);
    }
  }

  /** Update no Menu */
  private updateMenu(_dt: number): void {
    // Mouse click handling para botões
    if (this.input.wasClicked()) {
      this.handleMenuMouseClick();
    }

    // Atualiza dificuldade na IA e velocidade das bolas
    this.ai.setDifficulty(this.model.difficulty);
    for (const ball of this.balls) {
      ball.setSpeed(this.model.ballSpeed);
    }
  }

  /** Handle mouse click no menu */
  private handleMenuMouseClick(): void {
    const { x, y } = this.input.mouse;
    const cx = ARENA.W / 2;

    // Botão INICIAR (y: 445, h: 50, w: 200)
    const btnStartY = 445;
    const btnW = 200, btnH = 50;
    if (x >= cx - btnW / 2 && x <= cx + btnW / 2 && y >= btnStartY && y <= btnStartY + btnH) {
      this.startGame();
      return;
    }

    // Opção DIFICULDADE (y + 30 do renderMenuOption)
    const diffY = 260;
    if (x >= cx - 120 && x <= cx + 120 && y >= diffY - 20 && y <= diffY + 20) {
      this.menuSelection = 0;
      return;
    }

    // Opção VELOCIDADE
    const speedY = 330;
    if (x >= cx - 120 && x <= cx + 120 && y >= speedY - 20 && y <= speedY + 20) {
      this.menuSelection = 1;
      return;
    }

    // Opção SOM — clique alterna ligado/desligado
    const soundY = 400;
    if (x >= cx - 120 && x <= cx + 120 && y >= soundY - 20 && y <= soundY + 20) {
      this.menuSelection = 2;
      this.toggleMute();
      return;
    }
  }

  /** Alterna o som (menu) */
  private toggleMute(): void {
    const muted = !this.model.muted;
    this.model.setMuted(muted);
    this.audio.setMuted(muted);
  }

  /** Update durante partida */
  private updatePlaying(dt: number): void {
    // Jogador 1: touch (mobile) ou teclado (desktop)
    if (this.input.isTouch && this.input.isTouchActive()) {
      // Drag contínuo: segue o dedo com lerp
      const zoneY = this.input.getTouchZoneY();
      const zoneH = this.input.getTouchZoneHeight();
      const targetY = (zoneY / zoneH) * ARENA.H;
      this.paddle1.moveTowards(targetY, dt, GAMEPLAY.PADDLE_SPEED);
    } else if (this.input.isTouch && this.input.isTouchTap()) {
      // Tap: teleporta para Y do toque (clamp)
      const tapY = this.input.consumeTouchTap();
      if (tapY !== null) {
        const zoneH = this.input.getTouchZoneHeight();
        const targetY = (tapY / zoneH) * ARENA.H;
        this.paddle1.setY(clamp(targetY, this.paddle1.h / 2, ARENA.H - this.paddle1.h / 2));
      }
    } else {
      // Teclado (desktop)
      this.paddle1.update(dt, this.input.playerDir);
    }

    // IA (jogador 2) — mira a bola mais próxima do seu gol
    this.ai.update(this.paddle2, this.balls, dt);

    // Física (se não esperando reset)
    if (!this.waitingForReset) {
      const result = this.physics.update(this.balls, this.paddle1, this.paddle2, dt);

      // Partículas
      if (result.particles.length > 0) {
        this.particles.add(result.particles);
      }

      // Rebatidas alimentam o contador do multi-bola
      if (result.paddleHits > 0) {
        this.rallyHits += result.paddleHits;
        this.trySpawnExtraBall();
      }

      // Gols: remove só as bolas que saíram e computa 1 ponto por bola
      if (result.removedBalls.length > 0) {
        this.balls = this.balls.filter((ball) => !result.removedBalls.includes(ball));

        for (const scorer of result.goals) {
          this.model.registerPoint(scorer);
        }

        // O contador zera sempre que uma bola sai
        this.rallyHits = 0;

        // Última bola saiu → novo saque após o delay (se a partida continua)
        if (this.model.isPlaying() && this.balls.length === 0) {
          this.lastScored = result.goals[result.goals.length - 1] ?? null;
          this.waitingForReset = true;
          this.ballResetTimer = GAMEPLAY.RESET_DELAY;
        }
      }
    } else {
      // Timer de reset após gol
      this.ballResetTimer -= dt * (1000 / GAMEPLAY.TARGET_FPS);
      if (this.ballResetTimer <= 0 && this.lastScored) {
        this.serveAfterGoal(this.lastScored);
        this.lastScored = null;
        this.waitingForReset = false;
        this.ai.reset();
      }
    }

    // Partículas sempre atualizam
    this.particles.update(dt);
  }

  /** Cria uma bola já na velocidade configurada */
  private createBall(direction?: 1 | -1): Ball {
    const ball = new Ball();
    ball.setSpeed(this.model.ballSpeed);
    ball.reset(direction);
    return ball;
  }

  /** Adiciona uma bola ao jogo (com desvio se nascer sobre outra) */
  private spawnBall(direction?: 1 | -1): Ball {
    const ball = this.createBall(direction);
    const centerX = ARENA.W / 2;
    const centerY = ARENA.H / 2;
    const overlapping = this.balls.some(
      (other) => Math.hypot(other.pos.x - centerX, other.pos.y - centerY) < ball.r * 2
    );

    if (overlapping) {
      this.spawnOffset = this.spawnOffset === 1 ? -1 : 1;
      ball.pos.y = clamp(centerY + this.spawnOffset * MULTI_BALL.SPAWN_OFFSET, ball.r, ARENA.H - ball.r);
    }

    this.balls.push(ball);
    return ball;
  }

  /** Multi-bola: a cada N rebatidas entra uma bola extra (só no Impossível) */
  private trySpawnExtraBall(): void {
    if (this.rallyHits < MULTI_BALL.HITS_PER_BALL) return;

    this.rallyHits = 0;
    if (this.model.difficulty !== 'IMPOSSIBLE') return;
    if (this.balls.length >= MULTI_BALL.MAX) return;

    this.spawnBall();
  }

  /** Novo saque após gol — serve para quem sofreu o gol */
  private serveAfterGoal(scorer: 1 | 2): void {
    this.balls = [];
    // scorer 1 = jogador marcou → bola vai para a direita (lado da IA)
    this.spawnBall(scorer === 1 ? 1 : -1);
  }

  /** Alterna pausa (mobile) */
  private togglePause(): void {
    if (!this.model.isPlaying()) return;
    this.model.state.screen = 'PAUSED';
    const overlay = document.getElementById('pause-overlay');
    if (overlay) overlay.classList.add('visible');
  }

  /** Retoma jogo após pausa */
  private resumeGame(): void {
    if (this.model.state.screen !== 'PAUSED') return;
    this.model.state.screen = 'PLAYING';
    const overlay = document.getElementById('pause-overlay');
    if (overlay) overlay.classList.remove('visible');
  }

  /** Volta ao menu a partir da pausa */
  private pauseMenu(): void {
    this.resumeGame();
    this.model.returnToMenu();
    this.ai.reset();
    this.particles.clear();
    this.menuSelection = 0;
    this.mobileUI?.updateMobileMenuUI(true);
  }

  /** Update Game Over */
  private updateGameOver(dt: number): void {
    // Partículas continuam
    this.particles.update(dt);

    // Mouse click handling para botões
    if (this.input.wasClicked()) {
      this.handleGameOverMouseClick();
    }
  }

  /** Handle mouse click no Game Over */
  private handleGameOverMouseClick(): void {
    const { x, y } = this.input.mouse;
    const cx = ARENA.W / 2;
    const btnW = 220, btnH = 50;

    // Botão JOGAR NOVAMENTE (y: 330)
    const btnY1 = 330;
    if (x >= cx - btnW / 2 && x <= cx + btnW / 2 && y >= btnY1 && y <= btnY1 + btnH) {
      this.startGame();
      return;
    }

    // Botão VOLTAR AO MENU (y: 400)
    const btnY2 = 400;
    if (x >= cx - btnW / 2 && x <= cx + btnW / 2 && y >= btnY2 && y <= btnY2 + btnH) {
      this.model.returnToMenu();
      this.ai.reset();
      this.particles.clear();
      this.menuSelection = 0;
      return;
    }
  }

  /** Renderização (View) */
  private render(): void {
    this.view.render(this.model, this.paddle1, this.paddle2, this.balls, this.particles, this.menuSelection, this.input.mouse);
    this.syncTopBar();
  }

  /** Sincroniza top-bar HTML (mobile) com estado do jogo */
  private syncTopBar(): void {
    if (!this.model.isTouch) return;

    const scoreP1 = document.getElementById('score-p1');
    const scoreP2 = document.getElementById('score-p2');
    const diffSpeedInfo = document.getElementById('diff-speed-info');

    if (scoreP1) scoreP1.textContent = String(this.model.score.p1);
    if (scoreP2) scoreP2.textContent = String(this.model.score.p2);

    if (diffSpeedInfo) {
      const diffLabel = this.model.difficulty === 'EASY' ? 'FÁCIL' : this.model.difficulty === 'IMPOSSIBLE' ? 'IMPOSSÍVEL' : 'MÉDIO';
      const speedLabel = this.model.ballSpeed === 'SLOW' ? 'LENTA' : this.model.ballSpeed === 'FAST' ? 'RÁPIDA' : 'NORMAL';
      diffSpeedInfo.textContent = `${diffLabel}  |  ${speedLabel}`;
    }
  }

  // ===== Handlers de Menu (Keyboard Navigation) =====

  private handleMenuUp(): void {
    if (!this.model.isMenu()) return;
    // Alterna entre dificuldade (0) → velocidade (1) → som (2)
    this.menuSelection = ((this.menuSelection + 2) % 3) as 0 | 1 | 2;
  }

  private handleMenuDown(): void {
    if (!this.model.isMenu()) return;
    this.menuSelection = ((this.menuSelection + 1) % 3) as 0 | 1 | 2;
  }

  private handleMenuLeft(): void {
    if (!this.model.isMenu()) return;
    if (this.menuSelection === 0) {
      // Dificuldade
      const diffs: Difficulty[] = ['EASY', 'MEDIUM', 'IMPOSSIBLE'];
      const current = this.model.difficulty ?? 'MEDIUM';
      const idx = diffs.indexOf(current);
      const nextIdx = ((idx >= 0 ? idx : 1) - 1 + diffs.length) % diffs.length;
      const next = diffs[nextIdx];
      if (next) this.model.setDifficulty(next);
    } else if (this.menuSelection === 1) {
      // Velocidade
      const speeds: BallSpeed[] = ['SLOW', 'NORMAL', 'FAST'];
      const current = this.model.ballSpeed ?? 'NORMAL';
      const idx = speeds.indexOf(current);
      const nextIdx = ((idx >= 0 ? idx : 1) - 1 + speeds.length) % speeds.length;
      const next = speeds[nextIdx];
      if (next) this.model.setBallSpeed(next);
    } else {
      // Som
      this.toggleMute();
    }
  }

  private handleMenuRight(): void {
    if (!this.model.isMenu()) return;
    if (this.menuSelection === 0) {
      // Dificuldade
      const diffs: Difficulty[] = ['EASY', 'MEDIUM', 'IMPOSSIBLE'];
      const current = this.model.difficulty ?? 'MEDIUM';
      const idx = diffs.indexOf(current);
      const nextIdx = ((idx >= 0 ? idx : 1) + 1) % diffs.length;
      const next = diffs[nextIdx];
      if (next) this.model.setDifficulty(next);
    } else if (this.menuSelection === 1) {
      // Velocidade
      const speeds: BallSpeed[] = ['SLOW', 'NORMAL', 'FAST'];
      const current = this.model.ballSpeed ?? 'NORMAL';
      const idx = speeds.indexOf(current);
      const nextIdx = ((idx >= 0 ? idx : 1) + 1) % speeds.length;
      const next = speeds[nextIdx];
      if (next) this.model.setBallSpeed(next);
    } else {
      // Som
      this.toggleMute();
    }
  }

  private handleMenuSelect(): void {
    if (this.model.isMenu()) {
      this.startGame();
    } else if (this.model.isGameOver()) {
      this.startGame(); // Jogar novamente
    }
  }

  private handleMenuBack(): void {
    if (this.model.isGameOver()) {
      this.model.returnToMenu();
      this.ai.reset();
      this.particles.clear();
      this.menuSelection = 0;
    }
  }

  /** Inicia nova partida */
  private startGame(): void {
    this.model.startGame();
    this.paddle1.reset();
    this.paddle2.reset();
    this.ai.reset();
    this.particles.clear();
    this.waitingForReset = false;
    this.lastScored = null;
    this.ballResetTimer = 0;
    this.rallyHits = 0;
    // Aplica configurações atuais
    this.ai.setDifficulty(this.model.difficulty);
    this.balls = [];
    this.spawnBall();
  }

  /** Getters para debug/teste */
  get gameModel(): GameModel { return this.model; }
  get gameView(): GameView { return this.view; }
  get ballsInPlay(): Ball[] { return this.balls; }
  get ball(): Ball | undefined { return this.balls[0]; }
  get hitCounter(): number { return this.rallyHits; }
}