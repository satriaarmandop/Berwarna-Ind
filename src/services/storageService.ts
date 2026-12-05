/**
 * LocalStorage-based persistence layer for colour history, favourites, and palettes.
 */

import type {
  ColorInfo,
  ColorHistoryItem,
  FavoriteColor,
  ExtractedPalette,
} from '../types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_HISTORY = 100;

const KEYS = {
  HISTORY: 'berwarna_history',
  FAVORITES: 'berwarna_favorites',
  PALETTES: 'berwarna_palettes',
} as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[storageService] Failed to write "${key}":`, err);
  }
}

// ---------------------------------------------------------------------------
// Public service object
// ---------------------------------------------------------------------------

export const storageService = {
  // -------------------------------------------------------------------------
  // History
  // -------------------------------------------------------------------------

  getHistory(): ColorHistoryItem[] {
    return readJson<ColorHistoryItem[]>(KEYS.HISTORY, []);
  },

  addToHistory(
    color: ColorInfo,
    source: ColorHistoryItem['source'],
  ): ColorHistoryItem {
    const item: ColorHistoryItem = {
      id: generateId(),
      color,
      timestamp: Date.now(),
      source,
    };

    const history = this.getHistory();
    // Prepend newest first, then trim to MAX_HISTORY
    const updated = [item, ...history].slice(0, MAX_HISTORY);
    writeJson(KEYS.HISTORY, updated);

    return item;
  },

  removeFromHistory(id: string): void {
    const history = this.getHistory().filter((item) => item.id !== id);
    writeJson(KEYS.HISTORY, history);
  },

  clearHistory(): void {
    writeJson(KEYS.HISTORY, []);
  },

  // -------------------------------------------------------------------------
  // Favourites
  // -------------------------------------------------------------------------

  getFavorites(): FavoriteColor[] {
    return readJson<FavoriteColor[]>(KEYS.FAVORITES, []);
  },

  addToFavorites(color: ColorInfo, name: string): FavoriteColor {
    const favorite: FavoriteColor = {
      id: generateId(),
      color,
      name,
      createdAt: Date.now(),
    };

    const favorites = this.getFavorites();
    writeJson(KEYS.FAVORITES, [...favorites, favorite]);

    return favorite;
  },

  removeFromFavorites(id: string): void {
    const favorites = this.getFavorites().filter((f) => f.id !== id);
    writeJson(KEYS.FAVORITES, favorites);
  },

  updateFavoriteName(id: string, name: string): void {
    const favorites = this.getFavorites().map((f) =>
      f.id === id ? { ...f, name } : f,
    );
    writeJson(KEYS.FAVORITES, favorites);
  },

  // -------------------------------------------------------------------------
  // Palettes
  // -------------------------------------------------------------------------

  getSavedPalettes(): ExtractedPalette[] {
    return readJson<ExtractedPalette[]>(KEYS.PALETTES, []);
  },

  savePalette(palette: ExtractedPalette): void {
    const palettes = this.getSavedPalettes();
    // Replace if already exists, otherwise append
    const idx = palettes.findIndex((p) => p.id === palette.id);
    if (idx !== -1) {
      palettes[idx] = palette;
    } else {
      palettes.push(palette);
    }
    writeJson(KEYS.PALETTES, palettes);
  },

  removePalette(id: string): void {
    const palettes = this.getSavedPalettes().filter((p) => p.id !== id);
    writeJson(KEYS.PALETTES, palettes);
  },
};
