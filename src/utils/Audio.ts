// src/utils/Audio.ts — Web Audio API sintetizada (zero assets)
import { MUTE_STORAGE_KEY } from '../core/Config';

/** Singleton para áudio do jogo */
export class Audio {
  private static instance: Audio;
  private ctx: AudioContext | null = null;
  private initialized: boolean = false;
  private muted: boolean = false;

  private constructor() {
    this.muted = Audio.readMutedPreference();
  }

  static getInstance(): Audio {
    if (!Audio.instance) Audio.instance = new Audio();
    return Audio.instance;
  }

  /** Lê a preferência salva (padrão: som ligado) */
  private static readMutedPreference(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  /** Inicializa AudioContext (precisa de user gesture) */
  init(): void {
    if (this.initialized) return;

    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.initialized = true;
    } catch (e) {
      console.warn('[Audio] Web Audio API não suportada:', e);
    }
  }

  /** Resume context se suspenso (call no primeiro click/keydown) */
  resume(): void {
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /** Liga/desliga o som e persiste a escolha */
  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Modo privado / storage bloqueado: mantém só em memória
    }
  }

  /** Estado atual do som */
  isMuted(): boolean {
    return this.muted;
  }

  /** Toca beep sintetizado (não faz nada com o som desligado) */
  playBeep(frequency: number, duration: number, type: OscillatorType = 'sine'): void {
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;

    // Oscilador
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;

    // Envelope de ganho (attack rápido, release suave)
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.005); // Attack
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration); // Release

    // Conecta: osc -> gain -> destination
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    // Toca
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  /** Verifica se áudio está disponível */
  isAvailable(): boolean {
    return this.ctx !== null;
  }
}

/** Helper para obter instância única */
export const audio = Audio.getInstance();
