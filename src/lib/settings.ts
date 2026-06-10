export type Settings = {
  hlRefreshSeconds: number; // Hyperliquid poll interval, 2..30
  pmRefreshSeconds: number; // Polymarket poll interval, 10..60
};

export const DEFAULT_SETTINGS: Settings = {
  hlRefreshSeconds: 5,
  pmRefreshSeconds: 15,
};

const KEY = "dugout.settings";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}
