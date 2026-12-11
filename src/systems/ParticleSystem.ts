// src/systems/ParticleSystem.ts — Sistema de partículas
import { Particle } from '../entities/Particle';

/** Verifica se usuário prefere movimento reduzido */
function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class ParticleSystem {
  private particles: Particle[] = [];

  /** Adiciona partículas ao sistema (respeita prefers-reduced-motion) */
  add(particles: Particle[]): void {
    if (prefersReducedMotion()) return;
    this.particles.push(...particles);
  }

  /** Atualiza todas as partículas - remove mortas */
  update(dt: number): void {
    this.particles = this.particles.filter(p => p.update(dt));
  }

  /** Renderiza todas as partículas */
  render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      p.render(ctx);
    }
  }

  /** Limpa todas as partículas */
  clear(): void {
    this.particles.length = 0;
  }

  /** Número atual de partículas */
  get count(): number {
    return this.particles.length;
  }
}