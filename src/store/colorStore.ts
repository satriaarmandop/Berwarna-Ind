/**
 * Global Zustand store untuk Berwarna-Ind.
 *
 * State is seeded from localStorage on creation via storageService, and every
 * mutating action keeps both the in-memory store and localStorage in sync.
 */

import { create } from 'zustand';
import type {
  ColorInfo,
  ColorHistoryItem,
  FavoriteColor,
  ExtractedPalette,
  SamplingMode,
  MagnifierLevel,
} from '../types';
import { storageService } from '../services/storageService';

// ---------------------------------------------------------------------------
// Store shape
// ---------------------------------------------------------------------------

interface ColorStore {
  // State
  currentColor: ColorInfo | null;
  history: ColorHistoryItem[];
  favorites: FavoriteColor[];
  savedPalettes: ExtractedPalette[];
  samplingMode: SamplingMode;
  magnifierLevel: MagnifierLevel;

  // Actions
  setCurrentColor: (
    color: ColorInfo,
    source?: ColorHistoryItem['source'],
  ) => void;
  setSamplingMode: (mode: SamplingMode) => void;
  setMagnifierLevel: (level: MagnifierLevel) => void;

  // History
  loadHistory: () => void;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;

  // Favourites
  addToFavorites: (color: ColorInfo, name: string) => void;
  removeFromFavorites: (id: string) => void;
  loadFavorites: () => void;

  // Palettes
  loadSavedPalettes: () => void;
  savePalette: (palette: ExtractedPalette) => void;
  removePalette: (id: string) => void;
}

// ---------------------------------------------------------------------------
// Store implementation
// ---------------------------------------------------------------------------

export const useColorStore = create<ColorStore>((set) => ({
  // -------------------------------------------------------------------------
  // Initial state — seeded from localStorage immediately
  // -------------------------------------------------------------------------
  currentColor: null,
  history: storageService.getHistory(),
  favorites: storageService.getFavorites(),
  savedPalettes: storageService.getSavedPalettes(),
  samplingMode: '1x1',
  magnifierLevel: 4,

  // -------------------------------------------------------------------------
  // Current colour
  // -------------------------------------------------------------------------

  setCurrentColor(color, source = 'picker') {
    const item = storageService.addToHistory(color, source);
    set((state) => ({
      currentColor: color,
      // Prepend to in-memory list, honour MAX_HISTORY (100) via slice
      history: [item, ...state.history].slice(0, 100),
    }));
  },

  // -------------------------------------------------------------------------
  // Settings
  // -------------------------------------------------------------------------

  setSamplingMode(mode) {
    set({ samplingMode: mode });
  },

  setMagnifierLevel(level) {
    set({ magnifierLevel: level });
  },

  // -------------------------------------------------------------------------
  // History actions
  // -------------------------------------------------------------------------

  loadHistory() {
    set({ history: storageService.getHistory() });
  },

  removeFromHistory(id) {
    storageService.removeFromHistory(id);
    set((state) => ({
      history: state.history.filter((item) => item.id !== id),
    }));
  },

  clearHistory() {
    storageService.clearHistory();
    set({ history: [] });
  },

  // -------------------------------------------------------------------------
  // Favourite actions
  // -------------------------------------------------------------------------

  loadFavorites() {
    set({ favorites: storageService.getFavorites() });
  },

  addToFavorites(color, name) {
    const favorite = storageService.addToFavorites(color, name);
    set((state) => ({ favorites: [...state.favorites, favorite] }));
  },

  removeFromFavorites(id) {
    storageService.removeFromFavorites(id);
    set((state) => ({
      favorites: state.favorites.filter((f) => f.id !== id),
    }));
  },

  // -------------------------------------------------------------------------
  // Palette actions
  // -------------------------------------------------------------------------

  loadSavedPalettes() {
    set({ savedPalettes: storageService.getSavedPalettes() });
  },

  savePalette(palette) {
    storageService.savePalette(palette);
    set((state) => {
      const idx = state.savedPalettes.findIndex((p) => p.id === palette.id);
      if (idx !== -1) {
        const updated = [...state.savedPalettes];
        updated[idx] = palette;
        return { savedPalettes: updated };
      }
      return { savedPalettes: [...state.savedPalettes, palette] };
    });
  },

  removePalette(id) {
    storageService.removePalette(id);
    set((state) => ({
      savedPalettes: state.savedPalettes.filter((p) => p.id !== id),
    }));
  },
}));
