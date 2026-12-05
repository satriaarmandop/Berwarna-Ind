/**
 * Palette extraction using a Modified Median Cut algorithm.
 *
 * Steps:
 *   1. Sample pixels from ImageData (skip transparent ones).
 *   2. Place all pixels in a single colour bucket.
 *   3. Repeatedly split the bucket with the largest colour range along its
 *      widest channel until we have `colorCount` buckets.
 *   4. Average each bucket → representative colour.
 *   5. Deduplicate colours that are perceptually too close to each other.
 */

import { getColorInfo } from './colorUtils';
import type { ColorInfo } from '../types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

interface ColorBucket {
  pixels: RGB[];
}

// ---------------------------------------------------------------------------
// Median cut helpers
// ---------------------------------------------------------------------------

function bucketRange(bucket: ColorBucket): { channel: 0 | 1 | 2; range: number } {
  let minR = 255, maxR = 0;
  let minG = 255, maxG = 0;
  let minB = 255, maxB = 0;

  for (const [r, g, b] of bucket.pixels) {
    if (r < minR) minR = r; if (r > maxR) maxR = r;
    if (g < minG) minG = g; if (g > maxG) maxG = g;
    if (b < minB) minB = b; if (b > maxB) maxB = b;
  }

  const rangeR = maxR - minR;
  const rangeG = maxG - minG;
  const rangeB = maxB - minB;
  const max = Math.max(rangeR, rangeG, rangeB);

  if (max === rangeR) return { channel: 0, range: rangeR };
  if (max === rangeG) return { channel: 1, range: rangeG };
  return { channel: 2, range: rangeB };
}

function splitBucket(bucket: ColorBucket, channel: 0 | 1 | 2): [ColorBucket, ColorBucket] {
  const sorted = [...bucket.pixels].sort((a, b) => a[channel] - b[channel]);
  const mid = Math.floor(sorted.length / 2);
  return [
    { pixels: sorted.slice(0, mid) },
    { pixels: sorted.slice(mid) },
  ];
}

function bucketAverage(bucket: ColorBucket): RGB {
  const len = bucket.pixels.length;
  if (len === 0) return [0, 0, 0];
  let r = 0, g = 0, b = 0;
  for (const [pr, pg, pb] of bucket.pixels) {
    r += pr; g += pg; b += pb;
  }
  return [Math.round(r / len), Math.round(g / len), Math.round(b / len)];
}

// ---------------------------------------------------------------------------
// Deduplication
// ---------------------------------------------------------------------------

function colorDistanceSq(a: RGB, b: RGB): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  // Weighted squared distance (perceptual)
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

/** Remove colours that are closer than `threshold` to any already-kept colour. */
function deduplicate(colors: RGB[], threshold = 30): RGB[] {
  const kept: RGB[] = [];
  for (const color of colors) {
    const tooClose = kept.some(
      (k) => Math.sqrt(colorDistanceSq(color, k)) < threshold,
    );
    if (!tooClose) kept.push(color);
  }
  return kept;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Quantize pixels in `data` (RGBA flat array) into `colorCount` representative
 * colours using Median Cut.
 */
export function quantizeColors(
  pixels: Uint8ClampedArray,
  colorCount: number,
): Array<RGB> {
  // Build pixel list, skipping near-transparent pixels
  const pixelList: RGB[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue; // skip transparent
    pixelList.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
  }

  if (pixelList.length === 0) return [];

  // Sub-sample for performance on large images (keep at most 10 000 pixels)
  const MAX_PIXELS = 10_000;
  const sampled: RGB[] =
    pixelList.length <= MAX_PIXELS
      ? pixelList
      : (() => {
          const step = Math.ceil(pixelList.length / MAX_PIXELS);
          return pixelList.filter((_, i) => i % step === 0);
        })();

  // Median cut
  let buckets: ColorBucket[] = [{ pixels: sampled }];

  while (buckets.length < colorCount) {
    // Find the bucket with the largest colour range
    let maxRange = -1;
    let splitIdx = 0;
    for (let i = 0; i < buckets.length; i++) {
      const { range } = bucketRange(buckets[i]);
      if (range > maxRange) {
        maxRange = range;
        splitIdx = i;
      }
    }
    if (maxRange === 0) break; // All buckets have no variance, cannot split further

    const { channel } = bucketRange(buckets[splitIdx]);
    const [left, right] = splitBucket(buckets[splitIdx], channel);
    buckets.splice(splitIdx, 1, left, right);
  }

  // Average each bucket
  const averaged = buckets.map(bucketAverage);

  // Sort by frequency proxy (bucket size, descending)
  const withSize = buckets.map((bkt, i) => ({ color: averaged[i], size: bkt.pixels.length }));
  withSize.sort((a, b) => b.size - a.size);

  return withSize.map((entry) => entry.color);
}

/**
 * Extract a palette of `colorCount` colours from `imageData`.
 * Applies deduplication to avoid near-duplicate swatches.
 */
export function extractPalette(
  imageData: ImageData,
  colorCount: number,
): ColorInfo[] {
  // Over-extract to allow for deduplication losses
  const oversample = Math.min(colorCount * 3, colorCount + 12);
  const raw = quantizeColors(imageData.data, oversample);

  // Deduplicate with perceptual threshold
  const deduped = deduplicate(raw);

  // Take the first `colorCount` unique colours
  const final = deduped.slice(0, colorCount);

  return final.map(([r, g, b]) => getColorInfo(r, g, b));
}
