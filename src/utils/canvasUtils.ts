/**
 * Canvas utility functions for image rendering, pixel sampling,
 * magnifier overlay, and file export.
 */

// ---------------------------------------------------------------------------
// Draw image fitting a canvas (object-fit: contain behaviour)
// ---------------------------------------------------------------------------

export function drawImageFit(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement | HTMLVideoElement,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const srcWidth =
    img instanceof HTMLVideoElement ? img.videoWidth : img.naturalWidth;
  const srcHeight =
    img instanceof HTMLVideoElement ? img.videoHeight : img.naturalHeight;

  if (srcWidth === 0 || srcHeight === 0) return;

  const canvasAspect = canvas.width / canvas.height;
  const imgAspect = srcWidth / srcHeight;

  let drawWidth: number;
  let drawHeight: number;
  let offsetX: number;
  let offsetY: number;

  if (imgAspect > canvasAspect) {
    // Image is wider relative to canvas → letterbox top/bottom
    drawWidth = canvas.width;
    drawHeight = canvas.width / imgAspect;
    offsetX = 0;
    offsetY = (canvas.height - drawHeight) / 2;
  } else {
    // Image is taller relative to canvas → pillarbox left/right
    drawHeight = canvas.height;
    drawWidth = canvas.height * imgAspect;
    offsetX = (canvas.width - drawWidth) / 2;
    offsetY = 0;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
}

// ---------------------------------------------------------------------------
// Read a single pixel's RGBA value from a canvas
// ---------------------------------------------------------------------------

export function getPixelColor(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
): { r: number; g: number; b: number; a: number } {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { r: 0, g: 0, b: 0, a: 255 };

  // Clamp coordinates
  const px = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
  const py = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
  const data = ctx.getImageData(px, py, 1, 1).data;

  return { r: data[0], g: data[1], b: data[2], a: data[3] };
}

// ---------------------------------------------------------------------------
// Draw magnifier overlay (circular with crosshair and optional pixel grid)
// ---------------------------------------------------------------------------

/**
 * Renders a magnified circular loupe on the destination context.
 * The loupe is DRAWN at (displayCenterX, displayCenterY) but samples pixels
 * from (srcCenterX, srcCenterY) on the source canvas — these two positions are
 * independent so the loupe can float away from the cursor without reading the
 * wrong pixels.
 *
 * @param ctx            - overlay 2D context to draw onto
 * @param sourceCanvas   - the full-resolution source image canvas
 * @param displayCenterX - where to draw the loupe (display coords)
 * @param displayCenterY - where to draw the loupe (display coords)
 * @param srcCenterX     - pixel centre to magnify (source image coords)
 * @param srcCenterY     - pixel centre to magnify (source image coords)
 * @param zoom           - magnification factor (2, 4, 8, 12, 16)
 * @param size           - diameter of the circular loupe in pixels
 */
export function drawMagnifier(
  ctx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  displayCenterX: number,
  displayCenterY: number,
  srcCenterX: number,
  srcCenterY: number,
  zoom: number,
  size: number,
): void {
  const radius = size / 2;

  // --- Clip to circle ---
  ctx.save();
  ctx.beginPath();
  ctx.arc(displayCenterX, displayCenterY, radius, 0, Math.PI * 2);
  ctx.clip();

  // How many source pixels fit inside the loupe
  const srcSize = size / zoom;
  const srcX = srcCenterX - srcSize / 2;
  const srcY = srcCenterY - srcSize / 2;

  // Pixelated rendering so individual pixels are visible at high zoom
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sourceCanvas,
    srcX, srcY, srcSize, srcSize,
    displayCenterX - radius, displayCenterY - radius, size, size,
  );

  // --- Pixel grid (visible at zoom ≥ 4) ---
  if (zoom >= 4) {
    const cellSize = zoom;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 0.5;
    for (let gx = 0; gx <= size; gx += cellSize) {
      ctx.beginPath();
      ctx.moveTo(displayCenterX - radius + gx, displayCenterY - radius);
      ctx.lineTo(displayCenterX - radius + gx, displayCenterY + radius);
      ctx.stroke();
    }
    for (let gy = 0; gy <= size; gy += cellSize) {
      ctx.beginPath();
      ctx.moveTo(displayCenterX - radius, displayCenterY - radius + gy);
      ctx.lineTo(displayCenterX + radius, displayCenterY - radius + gy);
      ctx.stroke();
    }
  }

  ctx.restore();

  // --- Loupe border ---
  ctx.save();
  ctx.beginPath();
  ctx.arc(displayCenterX, displayCenterY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // --- Crosshair at centre ---
  const crossLen = 12;
  const crossGap = 3;
  ctx.save();
  // White stroke
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // Horizontal (with gap at centre)
  ctx.moveTo(displayCenterX - crossLen, displayCenterY);
  ctx.lineTo(displayCenterX - crossGap, displayCenterY);
  ctx.moveTo(displayCenterX + crossGap, displayCenterY);
  ctx.lineTo(displayCenterX + crossLen, displayCenterY);
  // Vertical (with gap at centre)
  ctx.moveTo(displayCenterX, displayCenterY - crossLen);
  ctx.lineTo(displayCenterX, displayCenterY - crossGap);
  ctx.moveTo(displayCenterX, displayCenterY + crossGap);
  ctx.lineTo(displayCenterX, displayCenterY + crossLen);
  ctx.stroke();
  // Dark shadow for contrast
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(displayCenterX - crossLen, displayCenterY);
  ctx.lineTo(displayCenterX - crossGap, displayCenterY);
  ctx.moveTo(displayCenterX + crossGap, displayCenterY);
  ctx.lineTo(displayCenterX + crossLen, displayCenterY);
  ctx.moveTo(displayCenterX, displayCenterY - crossLen);
  ctx.lineTo(displayCenterX, displayCenterY - crossGap);
  ctx.moveTo(displayCenterX, displayCenterY + crossGap);
  ctx.lineTo(displayCenterX, displayCenterY + crossLen);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Export helpers
// ---------------------------------------------------------------------------

export function downloadCanvasAsPng(
  canvas: HTMLCanvasElement,
  filename: string,
): void {
  const link = document.createElement('a');
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Canvas toBlob returned null'));
      }
    }, 'image/png');
  });
}
