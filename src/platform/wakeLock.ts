/** Mantém a tela acesa enquanto o treino roda. */
export class ScreenWakeLock {
  private wanted = false;
  private sentinel: WakeLockSentinel | null = null;

  constructor() {
    // O navegador solta o bloqueio quando a página sai da tela.
    document.addEventListener('visibilitychange', () => {
      if (this.wanted && !document.hidden) void this.acquire();
    });
  }

  /** Devolve `false` quando o navegador não deixa manter a tela acesa. */
  async acquire(): Promise<boolean> {
    this.wanted = true;
    if (this.sentinel) return true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!this.wanted || this.sentinel) {
        void sentinel.release();
        return true;
      }
      this.sentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (this.sentinel === sentinel) this.sentinel = null;
      });
      return true;
    } catch {
      return false;
    }
  }

  release(): void {
    this.wanted = false;
    void this.sentinel?.release();
    this.sentinel = null;
  }
}
