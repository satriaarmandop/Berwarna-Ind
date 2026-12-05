import {
  useRef,
  useEffect,
  useState,
  useCallback,
} from 'react';
import type { ColorInfo } from '../../types';
import { useColorStore } from '../../store/colorStore';
import { getColorInfo, samplePixels } from '../../utils/colorUtils';
import { drawMagnifier } from '../../utils/canvasUtils';

interface CanvasWorkspaceProps {
  imageDataURL: string;
  onColorPick: (color: ColorInfo) => void;
}

const MAGNIFIER_SIZE = 160;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;
const ZOOM_STEP = 0.15;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export default function CanvasWorkspace({ imageDataURL, onColorPick }: CanvasWorkspaceProps) {
  const { samplingMode, magnifierLevel } = useColorStore();

  // Canvas refs
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Transform — stored in refs for the RAF loop, mirrored to state only for zoom % display
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const [zoomDisplay, setZoomDisplay] = useState(1);

  // Cursor / interaction refs (drive RAF loop directly)
  const cursorPosRef = useRef({ x: 0, y: 0 });
  const isHoveringRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isTouchRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number } | null>(null);

  // State only for CSS cursor class (needs re-render)
  const [isDraggingState, setIsDraggingState] = useState(false);
  const [isHoveringState, setIsHoveringState] = useState(false);

  // RAF handle
  const rafRef = useRef<number>(0);

  // Sampling refs (always latest)
  const samplingModeRef = useRef(samplingMode);
  const magnifierLevelRef = useRef(magnifierLevel);
  useEffect(() => { samplingModeRef.current = samplingMode; }, [samplingMode]);
  useEffect(() => { magnifierLevelRef.current = magnifierLevel; }, [magnifierLevel]);

  // -------------------------------------------------------------------------
  // Load image → source canvas
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!imageDataURL) return;

    const img = new Image();
    img.onload = () => {
      imgRef.current = img;

      const src = sourceCanvasRef.current;
      if (src) {
        src.width = img.naturalWidth;
        src.height = img.naturalHeight;
        const ctx = src.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0);
      }

      const container = containerRef.current;
      if (container) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const fitZoom = Math.min(cw / img.naturalWidth, ch / img.naturalHeight, 1);
        const initZoom = Math.max(fitZoom, MIN_ZOOM);
        const initPanX = (cw - img.naturalWidth * initZoom) / 2;
        const initPanY = (ch - img.naturalHeight * initZoom) / 2;

        zoomRef.current = initZoom;
        panRef.current = { x: initPanX, y: initPanY };
        setZoomDisplay(initZoom);
      }
    };
    img.src = imageDataURL;
  }, [imageDataURL]);

  // -------------------------------------------------------------------------
  // Resize observer
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const display = displayCanvasRef.current;
        const overlay = overlayCanvasRef.current;
        if (display) {
          display.width = Math.round(width);
          display.height = Math.round(height);
        }
        if (overlay) {
          overlay.width = Math.round(width);
          overlay.height = Math.round(height);
        }
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // -------------------------------------------------------------------------
  // Coordinate conversion: display → image pixels
  // -------------------------------------------------------------------------
  const displayToImage = useCallback(
    (dx: number, dy: number): { x: number; y: number } => {
      const imgEl = imgRef.current;
      if (!imgEl) return { x: 0, y: 0 };
      const z = zoomRef.current;
      const { x: px, y: py } = panRef.current;
      return {
        x: clamp(Math.round((dx - px) / z), 0, imgEl.naturalWidth - 1),
        y: clamp(Math.round((dy - py) / z), 0, imgEl.naturalHeight - 1),
      };
    },
    [],
  );

  // -------------------------------------------------------------------------
  // Pick color at display coordinates
  // -------------------------------------------------------------------------
  const pickColorAt = useCallback(
    (dx: number, dy: number) => {
      const { x: imgX, y: imgY } = displayToImage(dx, dy);
      const src = sourceCanvasRef.current;
      if (!src) return;
      const ctx = src.getContext('2d');
      if (!ctx) return;
      const imageData = ctx.getImageData(0, 0, src.width, src.height);
      const { r, g, b } = samplePixels(imageData, imgX, imgY, samplingModeRef.current);
      onColorPick(getColorInfo(r, g, b));
    },
    [displayToImage, onColorPick],
  );

  // -------------------------------------------------------------------------
  // Draw display canvas
  // -------------------------------------------------------------------------
  const drawDisplay = useCallback(() => {
    const canvas = displayCanvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const z = zoomRef.current;
    const { x: px, y: py } = panRef.current;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Checkerboard
    const tileSize = 10;
    for (let ty = 0; ty < canvas.height; ty += tileSize) {
      for (let tx = 0; tx < canvas.width; tx += tileSize) {
        const isLight = ((Math.floor(tx / tileSize) + Math.floor(ty / tileSize)) % 2 === 0);
        ctx.fillStyle = isLight ? '#e5e7eb' : '#d1d5db';
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }
    }

    ctx.imageSmoothingEnabled = z < 1;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, px, py, img.naturalWidth * z, img.naturalHeight * z);
  }, []);

  // -------------------------------------------------------------------------
  // Draw overlay (magnifier)
  // -------------------------------------------------------------------------
  const drawOverlay = useCallback(() => {
    const overlay = overlayCanvasRef.current;
    const src = sourceCanvasRef.current;
    if (!overlay || !src) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, overlay.width, overlay.height);

    if (!isHoveringRef.current || isDraggingRef.current) return;

    // Cursor position in display coords
    const { x: cx, y: cy } = cursorPosRef.current;
    // Convert to source image coords (this is what gets sampled for color)
    const { x: imgX, y: imgY } = displayToImage(cx, cy);

    const halfMag = MAGNIFIER_SIZE / 2;
    const offset = 24;
    const level = magnifierLevelRef.current;

    // Position the loupe bubble away from the cursor
    let mx: number;
    let my: number;

    if (isTouchRef.current) {
      mx = clamp(cx, halfMag + 4, overlay.width - halfMag - 4);
      my = clamp(cy - halfMag - offset - 24, halfMag + 4, overlay.height - halfMag - 4);
    } else {
      mx = cx + offset + halfMag;
      if (mx + halfMag > overlay.width - 4) {
        mx = cx - offset - halfMag;
      }
      my = clamp(cy - halfMag / 2, halfMag + 4, overlay.height - halfMag - 4);
    }

    // Draw magnifier: loupe at (mx, my), pixels sampled from (imgX, imgY) on source canvas
    drawMagnifier(ctx, src, mx, my, imgX, imgY, level, MAGNIFIER_SIZE);

    // Hex label beneath magnifier — same pixel as what magnifier shows
    const srcCtx = src.getContext('2d');
    if (srcCtx) {
      const imageData = srcCtx.getImageData(0, 0, src.width, src.height);
      const { r, g, b } = samplePixels(imageData, imgX, imgY, samplingModeRef.current);
      const hex =
        '#' +
        [r, g, b]
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase();

      const labelY = my + halfMag + 14;
      const labelW = 76;
      const labelH = 20;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.beginPath();
      ctx.roundRect(mx - labelW / 2, labelY - labelH / 2, labelW, labelH, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hex, mx, labelY);
    }
  }, [displayToImage]);

  // -------------------------------------------------------------------------
  // RAF loop
  // -------------------------------------------------------------------------
  useEffect(() => {
    function loop() {
      drawDisplay();
      drawOverlay();
      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [drawDisplay, drawOverlay]);

  // -------------------------------------------------------------------------
  // Zoom helpers
  // -------------------------------------------------------------------------
  const applyZoom = useCallback(
    (newZoom: number, focalX: number, focalY: number) => {
      const clamped = clamp(newZoom, MIN_ZOOM, MAX_ZOOM);
      const oldZoom = zoomRef.current;
      const { x: px, y: py } = panRef.current;
      const newPanX = focalX - (focalX - px) * (clamped / oldZoom);
      const newPanY = focalY - (focalY - py) * (clamped / oldZoom);
      zoomRef.current = clamped;
      panRef.current = { x: newPanX, y: newPanY };
      setZoomDisplay(clamped);
    },
    [],
  );

  const fitToScreen = useCallback(() => {
    const container = containerRef.current;
    const img = imgRef.current;
    if (!container || !img) return;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const fitZoom = Math.min(cw / img.naturalWidth, ch / img.naturalHeight, 1);
    const newZoom = Math.max(fitZoom, MIN_ZOOM);
    zoomRef.current = newZoom;
    panRef.current = {
      x: (cw - img.naturalWidth * newZoom) / 2,
      y: (ch - img.naturalHeight * newZoom) / 2,
    };
    setZoomDisplay(newZoom);
  }, []);

  const zoomIn = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    applyZoom(zoomRef.current * (1 + ZOOM_STEP), container.clientWidth / 2, container.clientHeight / 2);
  }, [applyZoom]);

  const zoomOut = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    applyZoom(zoomRef.current * (1 - ZOOM_STEP), container.clientWidth / 2, container.clientHeight / 2);
  }, [applyZoom]);

  const resetZoom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    applyZoom(1, container.clientWidth / 2, container.clientHeight / 2);
  }, [applyZoom]);

  // -------------------------------------------------------------------------
  // Canvas coordinate helper
  // -------------------------------------------------------------------------
  const getCanvasPos = useCallback((clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  // -------------------------------------------------------------------------
  // Mouse events
  // -------------------------------------------------------------------------
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    isTouchRef.current = false;
    const pos = getCanvasPos(e.clientX, e.clientY);
    cursorPosRef.current = pos;

    if (isDraggingRef.current) {
      const dx = pos.x - dragStartRef.current.x;
      const dy = pos.y - dragStartRef.current.y;
      panRef.current = {
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      };
    }
  }, [getCanvasPos]);

  const handleMouseEnter = useCallback(() => {
    isHoveringRef.current = true;
    setIsHoveringState(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    isHoveringRef.current = false;
    isDraggingRef.current = false;
    setIsHoveringState(false);
    setIsDraggingState(false);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    isDraggingRef.current = true;
    setIsDraggingState(true);
    dragStartRef.current = {
      x: pos.x,
      y: pos.y,
      panX: panRef.current.x,
      panY: panRef.current.y,
    };
  }, [getCanvasPos]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    const dist = Math.hypot(pos.x - dragStartRef.current.x, pos.y - dragStartRef.current.y);
    isDraggingRef.current = false;
    setIsDraggingState(false);
    if (dist < 5) pickColorAt(pos.x, pos.y);
  }, [getCanvasPos, pickColorAt]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const pos = getCanvasPos(e.clientX, e.clientY);
    const delta = e.deltaY < 0 ? 1 + ZOOM_STEP : 1 - ZOOM_STEP;
    applyZoom(zoomRef.current * delta, pos.x, pos.y);
  }, [getCanvasPos, applyZoom]);

  // -------------------------------------------------------------------------
  // Touch events
  // -------------------------------------------------------------------------
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    isTouchRef.current = true;

    if (e.touches.length === 1) {
      const pos = getCanvasPos(e.touches[0].clientX, e.touches[0].clientY);
      lastTouchRef.current = pos;
      isDraggingRef.current = true;
      dragStartRef.current = { x: pos.x, y: pos.y, panX: panRef.current.x, panY: panRef.current.y };
      cursorPosRef.current = pos;
      isHoveringRef.current = true;
      setIsHoveringState(true);
    } else if (e.touches.length === 2) {
      const a = getCanvasPos(e.touches[0].clientX, e.touches[0].clientY);
      const b = getCanvasPos(e.touches[1].clientX, e.touches[1].clientY);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      pinchStartRef.current = {
        dist,
        zoom: zoomRef.current,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      };
    }
  }, [getCanvasPos]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    isTouchRef.current = true;

    if (e.touches.length === 1) {
      const pos = getCanvasPos(e.touches[0].clientX, e.touches[0].clientY);
      cursorPosRef.current = pos;

      if (isDraggingRef.current) {
        panRef.current = {
          x: dragStartRef.current.panX + (pos.x - dragStartRef.current.x),
          y: dragStartRef.current.panY + (pos.y - dragStartRef.current.y),
        };
      }
      lastTouchRef.current = pos;
    } else if (e.touches.length === 2 && pinchStartRef.current) {
      const a = getCanvasPos(e.touches[0].clientX, e.touches[0].clientY);
      const b = getCanvasPos(e.touches[1].clientX, e.touches[1].clientY);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const { dist: startDist, zoom: startZoom, midX, midY } = pinchStartRef.current;
      applyZoom(startZoom * (dist / startDist), midX, midY);
    }
  }, [getCanvasPos, applyZoom]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (e.changedTouches.length === 1 && isDraggingRef.current) {
      const pos = getCanvasPos(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      const dist = Math.hypot(pos.x - dragStartRef.current.x, pos.y - dragStartRef.current.y);
      isDraggingRef.current = false;
      setIsDraggingState(false);
      if (dist < 8) pickColorAt(pos.x, pos.y);
    }

    if (e.touches.length === 0) {
      isHoveringRef.current = false;
      setIsHoveringState(false);
      pinchStartRef.current = null;
      lastTouchRef.current = null;
    }
  }, [getCanvasPos, pickColorAt]);

  // -------------------------------------------------------------------------
  // Keyboard shortcuts (when container is focused)
  // -------------------------------------------------------------------------
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomIn(); }
    else if (e.key === '-') { e.preventDefault(); zoomOut(); }
    else if (e.key === '0') { e.preventDefault(); fitToScreen(); }
  }, [zoomIn, zoomOut, fitToScreen]);

  // Cursor class
  const cursorClass = isDraggingState ? 'cursor-grabbing' : 'cursor-crosshair';

  return (
    <div className="flex flex-col gap-2">
      {/* Zoom controls */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {[
          { label: 'Zoom In', title: 'Zoom In (+)', onClick: zoomIn },
          { label: 'Zoom Out', title: 'Zoom Out (-)', onClick: zoomOut },
          { label: 'Fit', title: 'Fit to Screen (0)', onClick: fitToScreen },
          { label: '100%', title: 'Reset to 100%', onClick: resetZoom },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={btn.onClick}
            title={btn.title}
            className="rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--color-secondary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
          >
            {btn.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-[var(--color-muted-foreground)] tabular-nums">
          {Math.round(zoomDisplay * 100)}%
        </span>
      </div>

      {/* Canvas container */}
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`relative w-full overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] ${cursorClass}`}
        style={{ height: 'clamp(300px, 55vh, 640px)' }}
      >
        {/* Offscreen source canvas */}
        <canvas ref={sourceCanvasRef} className="hidden" aria-hidden="true" />

        {/* Display canvas */}
        <canvas
          ref={displayCanvasRef}
          className="absolute inset-0 w-full h-full"
          onMouseMove={handleMouseMove}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          aria-label="Color picker canvas — click to pick a color"
          role="img"
        />

        {/* Overlay canvas (magnifier) */}
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />

        {/* Hint */}
        {!isHoveringState && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/90 backdrop-blur-sm whitespace-nowrap">
            Click to pick · Scroll to zoom · Drag to pan
          </div>
        )}
      </div>
    </div>
  );
}
