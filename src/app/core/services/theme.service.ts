import { Injectable, signal, effect } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'tms-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  /** Tema atual ('light' | 'dark'), reativo via signal */
  readonly theme = signal<Theme>(this.getInitialTheme());

  constructor() {
    // Sempre que o tema mudar, aplica a classe no <html> e persiste a escolha
    effect(() => {
      const theme = this.theme();
      const root = document.documentElement;
      root.classList.toggle('dark-theme', theme === 'dark');
      root.style.colorScheme = theme;
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // localStorage indisponível (modo privado, etc.) - ignora
      }
    });
  }

  isDark(): boolean {
    return this.theme() === 'dark';
  }

  toggle(): void {
    this.theme.set(this.isDark() ? 'light' : 'dark');
  }

  setTheme(theme: Theme): void {
    this.theme.set(theme);
  }

  private getInitialTheme(): Theme {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // ignora
    }
    const prefersDark = typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
}
