// src/systems/PhysicsSystem.ts — Sistema de física (movimento, colisão, gols por bola)
import { Paddle } from '../entities/Paddle';
import { Ball } from '../entities/Ball';
import { Particle } from '../entities/Particle';
import { ARENA, GAMEPLAY, AUDIO } from '../core/Config';
import { Audio } from '../utils/Audio';

/** Resultado da atualização de física (um frame, N bolas) */
export interface PhysicsResult {
  /** Gols do frame: 1 = jogador marcou, 2 = IA marcou (pode haver mais de um) */
  goals: Array<1 | 2>;
  /** Bolas que saíram da arena neste frame — devem ser removidas do jogo */
  removedBalls: Ball[];
  /** Rebatidas em raquetes neste frame (alimenta o contador do multi-bola) */
  paddleHits: number;
  /** Evento de áudio mais relevante do frame: 'paddle' | 'wall' | 'score' | null */
  hitType: 'paddle' | 'wall' | 'score' | null;
  /** Partículas geradas */
  particles: Particle[];
}

/** Resultado da física de uma bola */
interface BallResult {
  goal: 1 | 2 | null;
  paddleHit: boolean;
  hitType: 'paddle' | 'wall' | 'score' | null;
  particles: Particle[];
}

const HIT_PRIORITY: Record<'wall' | 'paddle' | 'score', number> = {
  wall: 1,
  paddle: 2,
  score: 3
};

export class PhysicsSystem {
  private audio: Audio;

  constructor(audio: Audio) {
    this.audio = audio;
  }

  /** Atualiza a física de todas as bolas - retorna os eventos do frame */
  update(balls: Ball[], paddle1: Paddle, paddle2: Paddle, dt: number): PhysicsResult {
    const goals: Array<1 | 2> = [];
    const removedBalls: Ball[] = [];
    const particles: Particle[] = [];
    let paddleHits = 0;
    let hitType: 'paddle' | 'wall' | 'score' | null = null;

    for (const ball of balls) {
      const result = this.updateBall(ball, paddle1, paddle2, dt);

      particles.push(...result.particles);
      if (result.paddleHit) paddleHits++;

      // Mantém o evento de maior prioridade no frame
      if (result.hitType && (!hitType || HIT_PRIORITY[result.hitType] > HIT_PRIORITY[hitType])) {
        hitType = result.hitType;
      }

      if (result.goal) {
        goals.push(result.goal);
        removedBalls.push(ball);
      }
    }

    if (hitType) {
      this.playHitSound(hitType);
    }

    return { goals, removedBalls, paddleHits, hitType, particles };
  }

  /** Física de uma única bola */
  private updateBall(ball: Ball, paddle1: Paddle, paddle2: Paddle, dt: number): BallResult {
    const particles: Particle[] = [];
    let hitType: 'paddle' | 'wall' | 'score' | null = null;
    let goal: 1 | 2 | null = null;
    let paddleHit = false;

    // --- Colisão com paredes superior/inferior (prevê posição futura) ---
    const nextY = ball.pos.y + ball.vel.y * dt;
    if (nextY - ball.r <= 0) {
      ball.pos.y = ball.r;
      ball.bounceWall();
      hitType = 'wall';
      particles.push(...this.createParticles(ball.pos.x, ball.r, '#ffff00'));
    } else if (nextY + ball.r >= ARENA.H) {
      ball.pos.y = ARENA.H - ball.r;
      ball.bounceWall();
      hitType = 'wall';
      particles.push(...this.createParticles(ball.pos.x, ARENA.H - ball.r, '#ffff00'));
    }

    // --- Colisão com raquetes (prevê posição futura para evitar tunneling) ---
    const nextX = ball.pos.x + ball.vel.x * dt;

    // Raquete do jogador (esquerda) - bola vindo da direita (vel.x < 0)
    if (ball.vel.x < 0) {
      const paddleRightEdge = paddle1.bounds.x + paddle1.bounds.w;
      // Bola vai cruzar a borda direita da raquete neste frame?
      if (ball.pos.x - ball.r > paddleRightEdge && nextX - ball.r <= paddleRightEdge) {
        // Verifica se Y está dentro da raquete
        if (nextY + ball.r >= paddle1.bounds.y && nextY - ball.r <= paddle1.bounds.y + paddle1.bounds.h) {
          ball.pos.x = paddleRightEdge + ball.r;
          ball.pos.y = nextY;
          ball.bouncePaddle(paddle1.centerY, paddle1.h);
          hitType = 'paddle';
          paddleHit = true;
          particles.push(...this.createParticles(ball.pos.x, ball.pos.y, '#00ffff'));
        }
      }
    }

    // Raquete da IA (direita) - bola vindo da esquerda (vel.x > 0)
    if (ball.vel.x > 0) {
      const paddleLeftEdge = paddle2.bounds.x;
      // Bola vai cruzar a borda esquerda da raquete neste frame?
      if (ball.pos.x + ball.r < paddleLeftEdge && nextX + ball.r >= paddleLeftEdge) {
        // Verifica se Y está dentro da raquete
        if (nextY + ball.r >= paddle2.bounds.y && nextY - ball.r <= paddle2.bounds.y + paddle2.bounds.h) {
          ball.pos.x = paddleLeftEdge - ball.r;
          ball.pos.y = nextY;
          ball.bouncePaddle(paddle2.centerY, paddle2.h);
          hitType = 'paddle';
          paddleHit = true;
          particles.push(...this.createParticles(ball.pos.x, ball.pos.y, '#ff00ff'));
        }
      }
    }

    // --- Move bola (aplica posição final se não colidiu) ---
    if (!paddleHit) {
      ball.pos.x = nextX;
      ball.pos.y = nextY;
    }
    ball.updateTrailOnly(dt); // Atualiza só o trail, sem mover novamente

    // --- Verifica gols (após movimento final) ---
    if (ball.checkLeftGoal()) {
      goal = 2; // Ponto da IA
      hitType = 'score';
      particles.push(...this.createParticles(0, ball.pos.y, '#ff00ff', 16));
    } else if (ball.checkRightGoal()) {
      goal = 1; // Ponto do jogador
      hitType = 'score';
      particles.push(...this.createParticles(ARENA.W, ball.pos.y, '#00ffff', 16));
    }

    return { goal, paddleHit, hitType, particles };
  }

  /** Cria partículas de colisão */
  private createParticles(x: number, y: number, color: string, count?: number): Particle[] {
    const num = count ?? GAMEPLAY.PARTICLE_COUNT;
    const particles: Particle[] = [];
    for (let i = 0; i < num; i++) {
      particles.push(new Particle(x, y, color));
    }
    return particles;
  }

  /** Toca som baseado no tipo de colisão */
  private playHitSound(type: 'paddle' | 'wall' | 'score'): void {
    switch (type) {
      case 'paddle':
        this.audio.playBeep(AUDIO.PADDLE_HIT, AUDIO.DURATION, 'square');
        break;
      case 'wall':
        this.audio.playBeep(AUDIO.WALL_HIT, AUDIO.DURATION, 'triangle');
        break;
      case 'score':
        this.audio.playBeep(AUDIO.SCORE, AUDIO.DURATION * 1.5, 'sawtooth');
        break;
    }
  }
}
