// src/core/Config.ts — Constantes de configuração do jogo
import type { DifficultyConfig, BallSpeedConfig, ArenaConfig, NeonColors } from './Types';

/** Configurações de dificuldade da IA */
export const DIFFICULTY: Record<'EASY' | 'MEDIUM' | 'IMPOSSIBLE', DifficultyConfig> = {
  EASY: { errorRate: 0.5, reactionDelay: 150, paddleSpeedMult: 0.5 },
  MEDIUM: { errorRate: 0.25, reactionDelay: 80, paddleSpeedMult: 0.7 },
  IMPOSSIBLE: { errorRate: 0.05, reactionDelay: 20, paddleSpeedMult: 1.0 }
} as const;

/** Velocidades da bola em px/frame (assumindo 60fps ~ 16.67ms) */
export const BALL_SPEED: BallSpeedConfig = {
  SLOW: 5,
  NORMAL: 7,
  FAST: 9
} as const;

/** Dimensões da arena e entidades */
export const ARENA: ArenaConfig = {
  W: 800,
  H: 500,
  PADDLE_W: 12,
  PADDLE_H: 90,
  BALL_R: 8
} as const;

/** Paleta de cores neon */
export const NEON_COLORS: NeonColors = {
  P1: '#00ffff',      // Ciano - jogador
  P2: '#ff00ff',      // Magenta - IA
  BALL: '#ffff00',    // Amarelo - bola
  BG: '#0a0a12',      // Azul quase preto - fundo
  PARTICLE: '#ffffff', // Branco - partículas
  TEXT: '#00ffff'     // Ciano - texto
} as const;

/** Pontuação para vitória */
export const WIN_SCORE = 7 as const;

/** Configurações de gameplay */
export const GAMEPLAY = {
  /** Atraso antes de reiniciar bola após gol (ms) */
  RESET_DELAY: 1000,
  /** Fator de ângulo na colisão com raquete (0 a 1) */
  ANGLE_FACTOR: 0.15,
  /** Velocidade da raquete do jogador (px/frame) */
  PADDLE_SPEED: 8,
  /** Vida máxima das partículas (frames) */
  PARTICLE_LIFE: 30,
  /** Número de partículas por colisão */
  PARTICLE_COUNT: 8,
  /** FPS alvo para normalização de dt */
  TARGET_FPS: 60
} as const;

/** Multi-bola (só na dificuldade IMPOSSIBLE) */
export const MULTI_BALL = {
  /** Máximo de bolas simultâneas */
  MAX: 5,
  /** Rebatidas em raquetes para entrar uma bola extra */
  HITS_PER_BALL: 6,
  /** Deslocamento vertical ao nascer sobre outra bola (px) */
  SPAWN_OFFSET: 24
} as const;

/** Configurações de áudio (frequências em Hz) */
export const AUDIO = {
  PADDLE_HIT: 440,   // Lá4 - rebate na raquete
  WALL_HIT: 220,     // Lá3 - rebate na parede
  SCORE: 110,        // Lá2 - ponto marcado
  DURATION: 0.08     // Duração dos beeps (segundos)
} as const;

/** Chave da preferência de som no localStorage */
export const MUTE_STORAGE_KEY = 'pong:muted' as const;

/** Configurações mobile (Ciclo 3) */
export const MOBILE = {
  /** Altura mínima da zona de toque (px) */
  TOUCH_ZONE_MIN_H: 120,
  /** Altura máxima da zona de toque (% da viewport) */
  TOUCH_ZONE_MAX_VH: 25,
  /** Tempo máximo para considerar tap (ms) */
  TAP_MAX_MS: 180,
  /** Distância máxima de movimento para tap (px) */
  TAP_MAX_DIST: 10,
  /** Fator de lerp para suavizar drag (0-1) */
  LERP_FACTOR: 0.15,
  /** Tamanho mínimo botões mobile (px, WCAG 2.5.5) */
  MENU_BTN_MIN_SIZE: 48,
  /** Tamanho botão pausa (px) */
  PAUSE_BTN_SIZE: 48,
  /** Breakpoint desktop (px) — acima disto usa layout desktop */
  BREAKPOINT_DESKTOP: 768
} as const;