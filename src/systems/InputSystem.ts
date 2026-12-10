// src/systems/InputSystem.ts — Sistema de input unificado (teclado + mouse + touch)
import type { GameState } from '../core/Types';
import { MOBILE } from '../core/Config';

/** Teclas pressionadas atualmente */
const keysPressed = new Set<string>();

/** Mapeamento de teclas para ações de jogo (durante partida) */
const GAME_KEY_MAP: Record<string, 'UP' | 'DOWN'> = {
  'w': 'UP', 'arrowup': 'UP',
  's': 'DOWN', 'arrowdown': 'DOWN',
};

/** Mapeamento de teclas para ações de menu */
const MENU_KEY_MAP: Record<string, 'MENU_UP' | 'MENU_DOWN' | 'MENU_LEFT' | 'MENU_RIGHT' | 'MENU_SELECT' | 'MENU_BACK'> = {
  'arrowup': 'MENU_UP', 'w': 'MENU_UP',
  'arrowdown': 'MENU_DOWN', 's': 'MENU_DOWN',
  'arrowleft': 'MENU_LEFT', 'a': 'MENU_LEFT',
  'arrowright': 'MENU_RIGHT', 'd': 'MENU_RIGHT',
  'enter': 'MENU_SELECT', ' ': 'MENU_SELECT',
  'escape': 'MENU_BACK'
};

export interface MouseState {
  x: number;
  y: number;
  clicked: boolean;
}

export interface TouchState {
  /** Toque ativo na zona inferior */
  active: boolean;
  /** Y relativo na zona (0..zoneH) */
  zoneY: number;
  /** Altura da zona de toque */
  zoneH: number;
  /** Y inicial do toque (para tap detection) */
  startY: number;
  /** Timestamp do touchstart */
  startTime: number;
  /** true se toque curto < TAP_MAX_MS e movimento < TAP_MAX_DIST */
  isTap: boolean;
  /** Y do tap consumido (0..zoneH) — resetado após leitura */
  tapZoneY: number | null;
}

export class InputSystem {
  /** Direção vertical do jogador (-1, 0, 1) — teclado */
  playerDir = 0;

  /** Estado do mouse */
  mouse: MouseState = { x: 0, y: 0, clicked: false };

  /** Estado do touch (zona inferior) */
  touch: TouchState = {
    active: false,
    zoneY: 0,
    zoneH: 0,
    startY: 0,
    startTime: 0,
    isTap: false,
    tapZoneY: null
  };

  /** Detecta se dispositivo tem touch primário (pointer: coarse) */
  isTouch: boolean;

  private mediaQuery: MediaQueryList | null = null;

  /** Callbacks para ações de menu */
  onMenuUp?: () => void;
  onMenuDown?: () => void;
  onMenuLeft?: () => void;
  onMenuRight?: () => void;
  onMenuSelect?: () => void;
  onMenuBack?: () => void;

  constructor() {
    this.isTouch = this.checkIsTouch();
    this.setupMediaQueryListener();
    this.bindEvents();
  }

  private checkIsTouch(): boolean {
    // pointer: coarse é o padrão, mas não funciona na emulação do Chrome DevTools
    // Fallback: navigator.maxTouchPoints > 0
    return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  }

  private setupMediaQueryListener(): void {
    try {
      this.mediaQuery = window.matchMedia('(pointer: coarse)');
      this.mediaQuery.addEventListener?.('change', (e) => {
        this.isTouch = e.matches;
      });
    } catch {
      // Fallback para navegadores antigos
    }
  }

  /** Atualiza isTouch manualmente (útil se media query não disparou) */
  refreshIsTouch(): void {
    this.isTouch = this.checkIsTouch();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('click', (e) => this.onMouseClick(e));

    // Touch events na zona inferior (#touch-zone)
    const touchZone = document.getElementById('touch-zone');
    if (touchZone) {
      touchZone.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
      touchZone.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
      touchZone.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });
      touchZone.addEventListener('touchcancel', (e) => this.onTouchCancel(e), { passive: false });
    }

    // Botões do menu mobile
    this.bindMobileMenuButtons();
  }

  /** Vincula eventos dos botões do menu mobile */
  private bindMobileMenuButtons(): void {
    const buttons = document.querySelectorAll('.mbtn');
    buttons.forEach((btn) => {
      const action = btn.getAttribute('data-act');
      if (!action) return;
      const handler = () => {
        switch (action) {
          case 'up': this.onMenuUp?.(); break;
          case 'down': this.onMenuDown?.(); break;
          case 'left': this.onMenuLeft?.(); break;
          case 'right': this.onMenuRight?.(); break;
          case 'start': this.onMenuSelect?.(); break;
        }
      };
      btn.addEventListener('click', handler, { passive: true });
      // Touch para feedback visual imediato
      btn.addEventListener('touchstart', () => btn.classList.add('active'), { passive: true });
      btn.addEventListener('touchend', () => btn.classList.remove('active'), { passive: true });
      btn.addEventListener('touchcancel', () => btn.classList.remove('active'), { passive: true });
    });

    // Swipe na faixa inferior para navegação de menu (quando botões ocultos)
    const touchZone = document.getElementById('touch-zone');
    if (touchZone) {
      let swipeStartX = 0;
      let swipeStartY = 0;
      let swipeStartTime = 0;

      touchZone.addEventListener('touchstart', (e) => {
        if (this.isMenuMobileActive() && e.touches.length > 0) {
          const touch = e.touches[0]!;
          swipeStartX = touch.clientX;
          swipeStartY = touch.clientY;
          swipeStartTime = Date.now();
        }
      }, { passive: true });

      touchZone.addEventListener('touchend', (e) => {
        if (!this.isMenuMobileActive() || e.changedTouches.length === 0) return;
        const touch = e.changedTouches[0]!;
        const dx = touch.clientX - swipeStartX;
        const dy = touch.clientY - swipeStartY;
        const dt = Date.now() - swipeStartTime;
        const adx = Math.abs(dx), ady = Math.abs(dy);

        // Tap curto sem movimento -> INICIAR
        if (adx < MOBILE.TAP_MAX_DIST && ady < MOBILE.TAP_MAX_DIST && dt < MOBILE.TAP_MAX_MS) {
          this.onMenuSelect?.();
          return;
        }

        // Swipe vertical -> up/down
        if (ady > adx && ady > MOBILE.TAP_MAX_DIST) {
          if (dy < 0) this.onMenuUp?.(); else this.onMenuDown?.();
        }
        // Swipe horizontal -> left/right
        else if (adx > ady && adx > MOBILE.TAP_MAX_DIST) {
          if (dx < 0) this.onMenuLeft?.(); else this.onMenuRight?.();
        }
      }, { passive: true });
    }
  }

  /** Verifica se menu mobile está ativo (botões visíveis) */
  private isMenuMobileActive(): boolean {
    const controls = document.getElementById('mobile-menu-controls');
    return !!controls && !controls.classList.contains('hidden');
  }

  private onKeyDown(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    keysPressed.add(key);

    // Previne scroll com setas/espaço
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter'].includes(key)) {
      e.preventDefault();
    }

    const gameAction = GAME_KEY_MAP[key];
    const menuAction = MENU_KEY_MAP[key];

    if (gameAction) {
      switch (gameAction) {
        case 'UP': this.playerDir = -1; break;
        case 'DOWN': this.playerDir = 1; break;
      }
    }

    if (menuAction) {
      switch (menuAction) {
        case 'MENU_UP': this.onMenuUp?.(); break;
        case 'MENU_DOWN': this.onMenuDown?.(); break;
        case 'MENU_LEFT': this.onMenuLeft?.(); break;
        case 'MENU_RIGHT': this.onMenuRight?.(); break;
        case 'MENU_SELECT': this.onMenuSelect?.(); break;
        case 'MENU_BACK': this.onMenuBack?.(); break;
      }
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    keysPressed.delete(key);

    const gameAction = GAME_KEY_MAP[key];
    if (gameAction) {
      switch (gameAction) {
        case 'UP':
        case 'DOWN':
          const upPressed = keysPressed.has('w') || keysPressed.has('arrowup');
          const downPressed = keysPressed.has('s') || keysPressed.has('arrowdown');
          if (upPressed && !downPressed) this.playerDir = -1;
          else if (!upPressed && downPressed) this.playerDir = 1;
          else this.playerDir = 0;
          break;
      }
    }
  }

  private onMouseMove(e: MouseEvent): void {
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
  }

  private onMouseClick(_e: MouseEvent): void {
    this.mouse.clicked = true;
  }

  // --- Touch handlers (zona inferior) ---

  private onTouchStart(e: TouchEvent): void {
    // Ignora se tocou em botão (já tratado pelo click)
    const target = e.target as HTMLElement;
    if (target.closest('.mbtn') || target.closest('.pause-btn')) return;

    if (e.touches.length === 0) return;
    e.preventDefault();
    const touch = e.touches[0]!;
    const zone = document.getElementById('touch-zone');
    if (!zone) return;

    const rect = zone.getBoundingClientRect();
    const zoneY = touch.clientY - rect.top;
    const zoneH = rect.height;

    this.touch.active = true;
    this.touch.zoneY = Math.max(0, Math.min(zoneH, zoneY));
    this.touch.zoneH = zoneH;
    this.touch.startY = zoneY;
    this.touch.startTime = Date.now();
    this.touch.isTap = true;
    this.touch.tapZoneY = null;
  }

  private onTouchMove(e: TouchEvent): void {
    if (!this.touch.active) return;

    e.preventDefault();
    if (e.touches.length === 0) return;
    const touch = e.touches[0]!;
    const zone = document.getElementById('touch-zone');
    if (!zone) return;

    const rect = zone.getBoundingClientRect();
    const zoneY = touch.clientY - rect.top;
    const zoneH = rect.height;

    this.touch.zoneY = Math.max(0, Math.min(zoneH, zoneY));

    // Se moveu mais que TAP_MAX_DIST, não é tap
    if (Math.abs(zoneY - this.touch.startY) > MOBILE.TAP_MAX_DIST) {
      this.touch.isTap = false;
    }
  }

  private onTouchEnd(_e: TouchEvent): void {
    if (!this.touch.active) return;

    const dt = Date.now() - this.touch.startTime;
    const moved = Math.abs(this.touch.zoneY - this.touch.startY);

    // Tap curto: registra para teleporte
    if (this.touch.isTap && dt < MOBILE.TAP_MAX_MS && moved < MOBILE.TAP_MAX_DIST) {
      this.touch.tapZoneY = this.touch.zoneY;
    }

    this.touch.active = false;
  }

  private onTouchCancel(_e: TouchEvent): void {
    this.touch.active = false;
    this.touch.isTap = false;
    this.touch.tapZoneY = null;
  }

  /** Atualiza estado (chamado a cada frame) */
  update(_dt: number, state: GameState): void {
    // Durante a partida não há alvos de clique: descarta cliques pendentes
    if (state.screen === 'PLAYING') {
      this.mouse.clicked = false;
    }
  }

  /** Verifica se tecla está pressionada */
  isPressed(key: string): boolean {
    return keysPressed.has(key.toLowerCase());
  }

  /** Consome o clique pendente (um handler por frame) */
  wasClicked(): boolean {
    if (!this.mouse.clicked) return false;
    this.mouse.clicked = false;
    return true;
  }

  // --- Touch getters para GameController ---

  /** Retorna true se há toque ativo na zona inferior */
  isTouchActive(): boolean {
    return this.touch.active;
  }

  /** Retorna Y atual do toque na zona (0..zoneH) */
  getTouchZoneY(): number {
    return this.touch.zoneY;
  }

  /** Retorna altura da zona de toque */
  getTouchZoneHeight(): number {
    return this.touch.zoneH;
  }

  /** Retorna true se houve tap (toque curto) na zona */
  isTouchTap(): boolean {
    return this.touch.tapZoneY !== null;
  }

  /** Consome e retorna Y do tap (0..zoneH), ou null se não houve */
  consumeTouchTap(): number | null {
    const y = this.touch.tapZoneY;
    this.touch.tapZoneY = null;
    return y;
  }

  /** Força modo touch (para testes) */
  forceTouchMode(): void {
    this.isTouch = true;
  }

  /** Limpa callbacks (cleanup) */
  destroy(): void {
    this.onMenuUp = this.onMenuDown = this.onMenuLeft = this.onMenuRight = this.onMenuSelect = this.onMenuBack = undefined;
  }
}