import { parseSettings, type Settings } from '../core/settings';

const KEY = 'smart-timer:settings';

// O armazenamento pode estar bloqueado (aba anônima); o app funciona sem ele.
export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    return parseSettings(null);
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Sem armazenamento, os ajustes valem só para esta visita.
  }
}
