export interface ColorInfo {
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
  hsv: { h: number; s: number; v: number };
  cmyk: { c: number; m: number; y: number; k: number };
  name?: string;
  alpha?: number;
}

export interface ColorHistoryItem {
  id: string;
  color: ColorInfo;
  timestamp: number;
  source: 'picker' | 'camera' | 'palette';
}

export interface FavoriteColor {
  id: string;
  color: ColorInfo;
  name: string;
  createdAt: number;
}

export type SamplingMode = '1x1' | '3x3' | '5x5' | '9x9';
export type MagnifierLevel = 2 | 4 | 8 | 12 | 16;
export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'hsv' | 'cmyk';
export type PaletteSize = 5 | 8 | 12 | 16;
export type DownloadFormat = 'png' | 'json' | 'css';

export interface ExtractedPalette {
  id: string;
  colors: ColorInfo[];
  sourceImage?: string;
  createdAt: number;
}
