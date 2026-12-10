// src/systems/AISystem.ts — Sistema de IA com 3 níveis de dificuldade
import type { Difficulty } from '../core/Types';
import { Paddle } from '../entities/Paddle';
import { Ball } from '../entities/Ball';
import { DIFFICULTY, ARENA, GAMEPLAY } from '../core/Config';
import { randomRange } from '../utils/MathUtils';

interface DifficultyConfigExt {
  errorRate: number;
  reactionDelay: number;
  paddleSpeedMult: number;
}

export class AISystem {
  private difficulty: Difficulty = 'MEDIUM';
  private reactionTimer: number = 0;
  private targetY: number = ARENA.H / 2;
  private hasError: boolean = false;
  private errorOffset: number = 0;

  /** Atualiza configuração de dificuldade */
  setDifficulty(d: Difficulty): void {
    this.difficulty = d;
  }

  /** Atualiza IA a cada frame (N bolas: mira a mais próxima do gol da IA) */
  update(paddle: Paddle, balls: Ball[], dt: number): void {
    const cfg = DIFFICULTY[this.difficulty] as DifficultyConfigExt;
    const aiSpeed = GAMEPLAY.PADDLE_SPEED * cfg.paddleSpeedMult;

    // Atualiza timer de reação
    this.reactionTimer -= dt;
    if (this.reactionTimer <= 0) {
      this.calculateTarget(paddle, balls, cfg);
      this.reactionTimer = cfg.reactionDelay;
    }

    // Move raquete em direção ao alvo (com velocidade reduzida)
    paddle.moveTowards(this.targetY, dt, aiSpeed);
  }

  /** Calcula novo alvo Y: bola mais ameaçadora (sem prever trajetória) */
  private calculateTarget(paddle: Paddle, balls: Ball[], cfg: typeof DIFFICULTY[keyof typeof DIFFICULTY]): void {
    // Bola mais próxima do gol da IA (maior X) entre as que vêm na direção dela
    let nearest: Ball | null = null;
    for (const ball of balls) {
      if (ball.vel.x <= 0) continue; // indo para longe do gol da IA
      if (!nearest || ball.pos.x > nearest.pos.x) nearest = ball;
    }

    if (!nearest) {
      // Nenhuma bola vindo na direção da IA — volta ao centro lentamente
      this.targetY = ARENA.H / 2;
      this.hasError = false;
      this.errorOffset = 0;
      return;
    }

    // Reação ao Y atual da bola (a IA não "vê o futuro")
    this.hasError = Math.random() < cfg.errorRate;
    if (this.hasError) {
      // Erro: offset aleatório até metade da raquete
      this.errorOffset = randomRange(-paddle.h / 2, paddle.h / 2);
      this.targetY = nearest.pos.y + this.errorOffset;
    } else {
      this.errorOffset = 0;
      this.targetY = nearest.pos.y;
    }

    // Clamp para dentro da arena
    this.targetY = Math.max(paddle.h / 2, Math.min(ARENA.H - paddle.h / 2, this.targetY));
  }

  /** Reset da IA (nova partida) */
  reset(): void {
    this.reactionTimer = 0;
    this.targetY = ARENA.H / 2;
    this.hasError = false;
    this.errorOffset = 0;
  }

  /** Getters para debug/UI */
  get currentDifficulty(): Difficulty { return this.difficulty; }
  get currentTargetY(): number { return this.targetY; }
  get isErrorActive(): boolean { return this.hasError; }
}
