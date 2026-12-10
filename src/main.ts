// src/main.ts — Bootstrap: inicializa canvas, controller e loop
import { GameController } from './core/Game';
import { Audio } from './utils/Audio';

console.log('[PONG] Bootstrap v1.0.0 — MVC completo (Model/View/Controller)')

const canvas = document.getElementById('game') as HTMLCanvasElement
const ctx = canvas.getContext('2d')

if (!ctx) {
  throw new Error('Canvas 2D context not supported')
}

// Controller (integra Model + View + Systems)
const game = new GameController(canvas)
game.start()

// --- Canvas scaling (responsivo, mantém aspect ratio 8:5) ---
function resizeCanvas(): void {
  const gameArea = document.getElementById('game-area')
  if (!gameArea) return
  const rect = gameArea.getBoundingClientRect()
  const scale = Math.min(rect.width / 800, rect.height / 500)
  canvas.style.transform = `scale(${scale})`
  canvas.style.transformOrigin = 'top left'
}

// Resize observer para reagir a mudanças de layout (teclado virtual, rotação, etc.)
const resizeObserver = new ResizeObserver(resizeCanvas)
resizeObserver.observe(document.getElementById('game-area')!)
resizeCanvas()

// --- AudioContext unlock no primeiro gesto do usuário ---
function unlockAudio(): void {
  const audio = Audio.getInstance()
  audio.init()
  audio.resume()
  document.removeEventListener('touchstart', unlockAudio)
  document.removeEventListener('click', unlockAudio)
}
document.addEventListener('touchstart', unlockAudio, { passive: true })
document.addEventListener('click', unlockAudio)

// Debug: expõe no window para inspeção no console
;(window as any).__PONG__ = game

console.log('[PONG] Jogo iniciado — Menu ativo')
export {} // Torna módulo ES