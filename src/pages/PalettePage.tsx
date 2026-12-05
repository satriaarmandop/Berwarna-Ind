import { useState, useRef, useCallback } from 'react';
import {
  Palette,
  Download,
  Copy,
  Save,
  CheckCircle,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import type { ColorInfo, PaletteSize, ExtractedPalette } from '../types';
import { formatHex, formatRgb } from '../utils/colorUtils';
import { extractPalette } from '../utils/paletteUtils';
import { useColorStore } from '../store/colorStore';
import ImageUpload from '../components/picker/ImageUpload';
import Button from '../components/ui/Button';
import CopyButton from '../components/ui/CopyButton';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PALETTE_SIZES: PaletteSize[] = [5, 8, 12, 16];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function downloadText(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPalettePng(colors: ColorInfo[]) {
  const swatchW = 100;
  const swatchH = 120;
  const labelH = 36;
  const canvas = document.createElement('canvas');
  canvas.width = swatchW * colors.length;
  canvas.height = swatchH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  colors.forEach((color, i) => {
    const x = i * swatchW;
    // Color block
    ctx.fillStyle = color.hex;
    ctx.fillRect(x, 0, swatchW, swatchH - labelH);
    // Label area
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x, swatchH - labelH, swatchW, labelH);
    // HEX text
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(formatHex(color.hex), x + swatchW / 2, swatchH - labelH + 14);
    ctx.font = '9px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(
      `${color.rgb.r},${color.rgb.g},${color.rgb.b}`,
      x + swatchW / 2,
      swatchH - labelH + 27,
    );
  });

  const link = document.createElement('a');
  link.download = 'pixlora-palette.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// ---------------------------------------------------------------------------
// Swatch card
// ---------------------------------------------------------------------------

function SwatchCard({ color, index }: { color: ColorInfo; index: number }) {
  return (
    <div className="flex flex-col rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-card)]">
      {/* Color block */}
      <div
        className="h-20 w-full shrink-0"
        style={{ backgroundColor: color.hex }}
        aria-label={`Color ${color.hex}`}
      />
      {/* Info */}
      <div className="p-2.5 space-y-1">
        <div className="flex items-center justify-between gap-1">
          <span className="font-mono text-xs font-semibold text-[var(--color-foreground)] truncate">
            {formatHex(color.hex)}
          </span>
          <CopyButton text={formatHex(color.hex)} label="" className="shrink-0 !px-1.5 !py-1" />
        </div>
        <p className="font-mono text-[10px] text-[var(--color-muted-foreground)]">
          {formatRgb(color.rgb)}
        </p>
        {color.name && (
          <p className="text-[10px] text-[var(--color-muted-foreground)] truncate">
            #{index + 1} · {color.name}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function PalettePage() {
  const [imageDataURL, setImageDataURL] = useState<string | null>(null);
  const [hasImage, setHasImage] = useState(false);
  const [colorCount, setColorCount] = useState<PaletteSize>(8);
  const [extractedColors, setExtractedColors] = useState<ColorInfo[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);
  const [showSizeMenu, setShowSizeMenu] = useState(false);

  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);
  const { savePalette } = useColorStore();

  // -------------------------------------------------------------------------
  // Image load
  // -------------------------------------------------------------------------

  const handleImageLoad = useCallback((dataURL: string) => {
    setImageDataURL(dataURL);
    setHasImage(true);
    setExtractedColors([]);
    setExtractError(null);
  }, []);

  const handleRemoveImage = useCallback(() => {
    setImageDataURL(null);
    setHasImage(false);
    setExtractedColors([]);
    setExtractError(null);
  }, []);

  // -------------------------------------------------------------------------
  // Extract palette
  // -------------------------------------------------------------------------

  const handleExtract = useCallback(async () => {
    if (!imageDataURL) return;
    setIsExtracting(true);
    setExtractError(null);

    try {
      // Draw image to hidden canvas and get ImageData
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = imageDataURL;
      });

      const canvas = hiddenCanvasRef.current ?? document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      // extractPalette is synchronous in this codebase
      const result = extractPalette(imageData, colorCount);
      setExtractedColors(result);
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Failed to extract palette. Please try again.',
      );
    } finally {
      setIsExtracting(false);
    }
  }, [imageDataURL, colorCount]);

  // -------------------------------------------------------------------------
  // Copy helpers
  // -------------------------------------------------------------------------

  const handleCopyAllHex = useCallback(async () => {
    if (!extractedColors.length) return;
    const text = extractedColors.map((c) => formatHex(c.hex)).join(', ');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      /* silent */
    }
  }, [extractedColors]);

  const handleCopyCssVars = useCallback(async () => {
    if (!extractedColors.length) return;
    const lines = extractedColors
      .map((c, i) => `  --color-${i + 1}: ${formatHex(c.hex)};`)
      .join('\n');
    const text = `:root {\n${lines}\n}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 2000);
    } catch {
      /* silent */
    }
  }, [extractedColors]);

  // -------------------------------------------------------------------------
  // Download helpers
  // -------------------------------------------------------------------------

  const handleDownloadJson = useCallback(() => {
    if (!extractedColors.length) return;
    const data = extractedColors.map((c) => ({
      hex: formatHex(c.hex),
      rgb: c.rgb,
      hsl: c.hsl,
      name: c.name,
    }));
    downloadText(JSON.stringify(data, null, 2), 'pixlora-palette.json', 'application/json');
  }, [extractedColors]);

  const handleDownloadCss = useCallback(() => {
    if (!extractedColors.length) return;
    const lines = extractedColors
      .map((c, i) => `  --color-${i + 1}: ${formatHex(c.hex)};`)
      .join('\n');
    const content = `/* Berwarna-Ind Palette — ${new Date().toLocaleDateString()} */\n:root {\n${lines}\n}\n`;
    downloadText(content, 'berwarna-ind-palette.css', 'text/css');
  }, [extractedColors]);

  // -------------------------------------------------------------------------
  // Save palette
  // -------------------------------------------------------------------------

  const handleSavePalette = useCallback(() => {
    if (!extractedColors.length) return;
    const palette: ExtractedPalette = {
      id: generateId(),
      colors: extractedColors,
      sourceImage: imageDataURL ?? undefined,
      createdAt: Date.now(),
    };
    savePalette(palette);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  }, [extractedColors, imageDataURL, savePalette]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="space-y-6 py-6">
      {/* Hidden canvas for extraction */}
      <canvas ref={hiddenCanvasRef} className="hidden" aria-hidden="true" />

      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
          Extract Color Palette
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Discover the dominant colors in any image.
        </p>
      </div>

      {/* Upload area */}
      <ImageUpload
        onImageLoad={handleImageLoad}
        hasImage={hasImage}
        onRemove={handleRemoveImage}
      />

      {/* Controls (shown when image is loaded) */}
      {imageDataURL && (
        <div className="flex flex-wrap items-center gap-3">
          {/* Color count selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSizeMenu((v) => !v)}
              className={cn(
                'inline-flex items-center gap-2 rounded-[var(--radius)] h-9 px-4 text-sm font-medium',
                'border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)]',
                'hover:bg-[var(--color-secondary)] transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
              )}
            >
              <Palette className="h-4 w-4 text-[var(--color-muted-foreground)]" />
              {colorCount} colors
              <ChevronDown className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" />
            </button>
            {showSizeMenu && (
              <div className="absolute top-full left-0 mt-1 z-10 w-32 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] shadow-md overflow-hidden">
                {PALETTE_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setColorCount(size);
                      setShowSizeMenu(false);
                    }}
                    className={cn(
                      'w-full px-4 py-2 text-left text-sm transition-colors',
                      'hover:bg-[var(--color-secondary)]',
                      colorCount === size
                        ? 'font-semibold text-[var(--color-primary)]'
                        : 'text-[var(--color-foreground)]',
                    )}
                  >
                    {size} colors
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleExtract} disabled={isExtracting}>
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting…
              </>
            ) : (
              <>
                <Palette className="h-4 w-4" />
                Extract Palette
              </>
            )}
          </Button>
        </div>
      )}

      {/* Error */}
      {extractError && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm text-[var(--color-destructive)]">
          <span>{extractError}</span>
        </div>
      )}

      {/* Results */}
      {extractedColors.length > 0 && (
        <div className="space-y-5">
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-[var(--color-foreground)]">
              {extractedColors.length} colors extracted
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* Copy All HEX */}
              <button
                type="button"
                onClick={handleCopyAllHex}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius)] px-3 py-1.5 text-xs font-medium',
                  'border border-[var(--color-border)] bg-[var(--color-background)]',
                  'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-secondary)]',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                )}
              >
                {copiedAll ? (
                  <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedAll ? 'Copied!' : 'Copy All HEX'}
              </button>

              {/* Copy as CSS Variables */}
              <button
                type="button"
                onClick={handleCopyCssVars}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius)] px-3 py-1.5 text-xs font-medium',
                  'border border-[var(--color-border)] bg-[var(--color-background)]',
                  'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-secondary)]',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                )}
              >
                {copiedCss ? (
                  <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedCss ? 'Copied!' : 'Copy as CSS'}
              </button>

              {/* Download PNG */}
              <button
                type="button"
                onClick={() => downloadPalettePng(extractedColors)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius)] px-3 py-1.5 text-xs font-medium',
                  'border border-[var(--color-border)] bg-[var(--color-background)]',
                  'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-secondary)]',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                )}
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </button>

              {/* Download JSON */}
              <button
                type="button"
                onClick={handleDownloadJson}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius)] px-3 py-1.5 text-xs font-medium',
                  'border border-[var(--color-border)] bg-[var(--color-background)]',
                  'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-secondary)]',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                )}
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>

              {/* Download CSS */}
              <button
                type="button"
                onClick={handleDownloadCss}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-[var(--radius)] px-3 py-1.5 text-xs font-medium',
                  'border border-[var(--color-border)] bg-[var(--color-background)]',
                  'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] hover:bg-[var(--color-secondary)]',
                  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                )}
              >
                <Download className="h-3.5 w-3.5" />
                CSS
              </button>

              {/* Save palette */}
              <Button size="sm" onClick={handleSavePalette}>
                {savedMsg ? (
                  <>
                    <CheckCircle className="h-4 w-4" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Palette
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Swatches grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {extractedColors.map((color, i) => (
              <SwatchCard key={`${color.hex}-${i}`} color={color} index={i} />
            ))}
          </div>

          {/* CSS preview */}
          <details className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-[var(--color-foreground)] hover:bg-[var(--color-secondary)] transition-colors">
              Preview CSS Variables
            </summary>
            <pre className="px-4 pb-4 pt-2 text-xs font-mono text-[var(--color-muted-foreground)] overflow-x-auto whitespace-pre">
              {`:root {\n${extractedColors.map((c, i) => `  --color-${i + 1}: ${formatHex(c.hex)};`).join('\n')}\n}`}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
}
