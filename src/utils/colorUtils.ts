import type { ColorInfo, SamplingMode } from '../types';

// ---------------------------------------------------------------------------
// Conversion: RGB ↔ Hex
// ---------------------------------------------------------------------------

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  // Strip leading '#' and handle both 3- and 6-digit forms
  const clean = hex.replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const int = parseInt(full, 16);
  return {
    r: (int >> 16) & 0xff,
    g: (int >> 8) & 0xff,
    b: int & 0xff,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()
  );
}

// ---------------------------------------------------------------------------
// Conversion: RGB → HSL
// ---------------------------------------------------------------------------

export function rgbToHsl(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

// ---------------------------------------------------------------------------
// Conversion: HSL → RGB
// ---------------------------------------------------------------------------

export function hslToRgb(
  h: number,
  s: number,
  l: number,
): { r: number; g: number; b: number } {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c; g = x; b = 0;
  } else if (h < 120) {
    r = x; g = c; b = 0;
  } else if (h < 180) {
    r = 0; g = c; b = x;
  } else if (h < 240) {
    r = 0; g = x; b = c;
  } else if (h < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

// ---------------------------------------------------------------------------
// Conversion: RGB → HSV
// ---------------------------------------------------------------------------

export function rgbToHsv(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  const s = max === 0 ? 0 : delta / max;
  const v = max;

  if (delta !== 0) {
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    v: Math.round(v * 100),
  };
}

// ---------------------------------------------------------------------------
// Conversion: RGB → CMYK
// ---------------------------------------------------------------------------

export function rgbToCmyk(
  r: number,
  g: number,
  b: number,
): { c: number; m: number; y: number; k: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);

  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);

  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}

// ---------------------------------------------------------------------------
// Color name lookup (~20 named colors via RGB distance)
// ---------------------------------------------------------------------------

const NAMED_COLORS: Array<{ name: string; r: number; g: number; b: number }> =
  [
    { name: 'Red',     r: 255, g: 0,   b: 0   },
    { name: 'Green',   r: 0,   g: 128, b: 0   },
    { name: 'Blue',    r: 0,   g: 0,   b: 255 },
    { name: 'Yellow',  r: 255, g: 255, b: 0   },
    { name: 'Orange',  r: 255, g: 165, b: 0   },
    { name: 'Purple',  r: 128, g: 0,   b: 128 },
    { name: 'Pink',    r: 255, g: 192, b: 203 },
    { name: 'Brown',   r: 139, g: 69,  b: 19  },
    { name: 'Black',   r: 0,   g: 0,   b: 0   },
    { name: 'White',   r: 255, g: 255, b: 255 },
    { name: 'Gray',    r: 128, g: 128, b: 128 },
    { name: 'Cyan',    r: 0,   g: 255, b: 255 },
    { name: 'Magenta', r: 255, g: 0,   b: 255 },
    { name: 'Lime',    r: 0,   g: 255, b: 0   },
    { name: 'Maroon',  r: 128, g: 0,   b: 0   },
    { name: 'Navy',    r: 0,   g: 0,   b: 128 },
    { name: 'Teal',    r: 0,   g: 128, b: 128 },
    { name: 'Olive',   r: 128, g: 128, b: 0   },
    { name: 'Silver',  r: 192, g: 192, b: 192 },
    { name: 'Coral',   r: 255, g: 127, b: 80  },
    { name: 'Indigo',  r: 75,  g: 0,   b: 130 },
    { name: 'Violet',  r: 238, g: 130, b: 238 },
  ];

function colorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number,
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted Euclidean distance for perceptual accuracy
  return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db);
}

export function getColorName(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  let closestName = 'Unknown';
  let minDist = Infinity;

  for (const entry of NAMED_COLORS) {
    const dist = colorDistance(r, g, b, entry.r, entry.g, entry.b);
    if (dist < minDist) {
      minDist = dist;
      closestName = entry.name;
    }
  }

  return closestName;
}

// ---------------------------------------------------------------------------
// Master builder
// ---------------------------------------------------------------------------

export function getColorInfo(r: number, g: number, b: number): ColorInfo {
  const hex = rgbToHex(r, g, b);
  return {
    hex,
    rgb: { r, g, b },
    hsl: rgbToHsl(r, g, b),
    hsv: rgbToHsv(r, g, b),
    cmyk: rgbToCmyk(r, g, b),
    name: getColorName(hex),
  };
}

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

export function formatHex(hex: string): string {
  const clean = hex.replace(/^#/, '').toUpperCase();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  return '#' + full;
}

export function formatRgb(rgb: { r: number; g: number; b: number }): string {
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatHsl(hsl: { h: number; s: number; l: number }): string {
  return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
}

export function formatHsv(hsv: { h: number; s: number; v: number }): string {
  return `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`;
}

export function formatCmyk(cmyk: {
  c: number;
  m: number;
  y: number;
  k: number;
}): string {
  return `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
}

// ---------------------------------------------------------------------------
// Pixel sampling
// ---------------------------------------------------------------------------

/** Returns the average RGB of pixels within the sampling area centered on (x, y). */
export function samplePixels(
  imageData: ImageData,
  x: number,
  y: number,
  mode: SamplingMode,
): { r: number; g: number; b: number } {
  const sizeMap: Record<SamplingMode, number> = {
    '1x1': 1,
    '3x3': 3,
    '5x5': 5,
    '9x9': 9,
  };
  const size = sizeMap[mode];
  const half = Math.floor(size / 2);
  const { width, height, data } = imageData;

  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  let count = 0;

  for (let dy = -half; dy <= half; dy++) {
    for (let dx = -half; dx <= half; dx++) {
      const px = Math.max(0, Math.min(width - 1, x + dx));
      const py = Math.max(0, Math.min(height - 1, y + dy));
      const idx = (py * width + px) * 4;
      totalR += data[idx];
      totalG += data[idx + 1];
      totalB += data[idx + 2];
      count++;
    }
  }

  return {
    r: Math.round(totalR / count),
    g: Math.round(totalG / count),
    b: Math.round(totalB / count),
  };
}
