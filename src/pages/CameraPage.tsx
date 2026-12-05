import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Crosshair,
  AlertCircle,
  FlipHorizontal,
  CheckCircle,
} from 'lucide-react';
import type { ColorInfo } from '../types';
import { getColorInfo, formatHex, formatRgb, formatHsl, formatHsv } from '../utils/colorUtils';
import { useColorStore } from '../store/colorStore';
import ColorInfoPanel from '../components/picker/ColorInfoPanel';
import Button from '../components/ui/Button';
import CopyButton from '../components/ui/CopyButton';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type CameraStatus = 'idle' | 'requesting' | 'active' | 'error';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ColorBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="w-10 shrink-0 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
        {label}
      </span>
      <span className="flex-1 font-mono text-sm text-[var(--color-foreground)] truncate">{value}</span>
      <CopyButton text={value} label="" className="shrink-0" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function CameraPage() {
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [liveColor, setLiveColor] = useState<ColorInfo | null>(null);
  const [capturedColor, setCapturedColor] = useState<ColorInfo | null>(null);
  const [justCaptured, setJustCaptured] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const sampleIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { setCurrentColor } = useColorStore();

  // -------------------------------------------------------------------------
  // Stop stream
  // -------------------------------------------------------------------------

  const stopStream = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (sampleIntervalRef.current) {
      clearInterval(sampleIntervalRef.current);
      sampleIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // -------------------------------------------------------------------------
  // Draw video loop
  // -------------------------------------------------------------------------

  const drawLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(drawLoop);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Keep canvas sized to video
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Draw crosshair at center
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const crossLen = 20;
    const gapLen = 6;

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Horizontal (left of gap, right of gap)
    ctx.moveTo(cx - crossLen, cy);
    ctx.lineTo(cx - gapLen, cy);
    ctx.moveTo(cx + gapLen, cy);
    ctx.lineTo(cx + crossLen, cy);
    // Vertical
    ctx.moveTo(cx, cy - crossLen);
    ctx.lineTo(cx, cy - gapLen);
    ctx.moveTo(cx, cy + gapLen);
    ctx.lineTo(cx, cy + crossLen);
    ctx.stroke();

    // Shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.restore();

    rafRef.current = requestAnimationFrame(drawLoop);
  }, []);

  // -------------------------------------------------------------------------
  // Sample center pixel
  // -------------------------------------------------------------------------

  const sampleCenter = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width === 0 || canvas.height === 0) return;

    const cx = Math.round(canvas.width / 2);
    const cy = Math.round(canvas.height / 2);

    try {
      const data = ctx.getImageData(cx, cy, 1, 1).data;
      const color = getColorInfo(data[0], data[1], data[2]);
      setLiveColor(color);
    } catch {
      // canvas may be tainted or empty — ignore
    }
  }, []);

  // -------------------------------------------------------------------------
  // Start camera
  // -------------------------------------------------------------------------

  const startCamera = useCallback(
    async (facing: 'user' | 'environment') => {
      stopStream();
      setStatus('requesting');
      setErrorMessage('');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStatus('active');
        rafRef.current = requestAnimationFrame(drawLoop);
        sampleIntervalRef.current = setInterval(sampleCenter, 100);
      } catch (err) {
        stopStream();
        setStatus('error');
        if (err instanceof Error) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setErrorMessage(
              'Camera permission denied. Please allow camera access in your browser settings and try again.',
            );
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            setErrorMessage('No camera found on this device.');
          } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            setErrorMessage('Camera is in use by another application. Please close it and try again.');
          } else {
            setErrorMessage(`Camera error: ${err.message}`);
          }
        } else {
          setErrorMessage('An unknown error occurred while accessing the camera.');
        }
      }
    },
    [stopStream, drawLoop, sampleCenter],
  );

  // -------------------------------------------------------------------------
  // Switch camera
  // -------------------------------------------------------------------------

  const handleSwitchCamera = useCallback(() => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (status === 'active') {
      startCamera(next);
    }
  }, [facingMode, status, startCamera]);

  // -------------------------------------------------------------------------
  // Capture
  // -------------------------------------------------------------------------

  const handleCapture = useCallback(() => {
    if (!liveColor) return;
    setCurrentColor(liveColor, 'camera');
    setCapturedColor(liveColor);
    setJustCaptured(true);
    setTimeout(() => setJustCaptured(false), 1500);
  }, [liveColor, setCurrentColor]);

  // -------------------------------------------------------------------------
  // Cleanup on unmount
  // -------------------------------------------------------------------------

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="space-y-6 py-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
          Live Camera Color Picker
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Pick colors directly from your camera in real-time.
        </p>
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left: camera feed */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Canvas / placeholders */}
          <div
            className={cn(
              'relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)]',
              'aspect-video flex items-center justify-center',
            )}
          >
            {/* Hidden video element (drives the canvas) */}
            <video
              ref={videoRef}
              className="hidden"
              playsInline
              muted
              aria-hidden="true"
            />

            {/* Canvas where frames are drawn */}
            <canvas
              ref={canvasRef}
              className={cn(
                'w-full h-full object-contain',
                status !== 'active' && 'hidden',
              )}
              aria-label="Live camera feed"
            />

            {/* Idle state */}
            {status === 'idle' && (
              <div className="flex flex-col items-center gap-4 p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-muted-foreground)]">
                  <Camera className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-[var(--color-foreground)]">Camera is off</p>
                  <p className="text-sm text-[var(--color-muted-foreground)]">
                    Start the camera to pick colors in real-time.
                  </p>
                </div>
                <Button onClick={() => startCamera(facingMode)}>
                  <Camera className="h-4 w-4" />
                  Start Camera
                </Button>
              </div>
            )}

            {/* Requesting permission */}
            {status === 'requesting' && (
              <div className="flex flex-col items-center gap-4 p-8 text-center">
                <div className="h-10 w-10 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  Requesting camera permission…
                </p>
              </div>
            )}

            {/* Error state */}
            {status === 'error' && (
              <div className="flex flex-col items-center gap-4 p-8 text-center max-w-sm">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-destructive)]/10 text-[var(--color-destructive)]">
                  <CameraOff className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-[var(--color-foreground)]">Camera unavailable</p>
                  <p className="text-sm text-[var(--color-muted-foreground)]">{errorMessage}</p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 px-4 py-3 text-xs text-[var(--color-destructive)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Check browser settings to re-enable camera access.</span>
                </div>
                <Button onClick={() => startCamera(facingMode)}>
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
              </div>
            )}

            {/* Live color dot overlay (top-left badge when active) */}
            {status === 'active' && liveColor && (
              <div className="absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 backdrop-blur-sm">
                <div
                  className="h-4 w-4 rounded-full border border-white/30 shrink-0"
                  style={{ backgroundColor: liveColor.hex }}
                />
                <span className="font-mono text-xs font-medium text-white">
                  {formatHex(liveColor.hex)}
                </span>
              </div>
            )}
          </div>

          {/* Camera controls */}
          <div className="flex flex-wrap items-center gap-2">
            {status === 'idle' || status === 'error' ? (
              <Button onClick={() => startCamera(facingMode)}>
                <Camera className="h-4 w-4" />
                Start Camera
              </Button>
            ) : status === 'active' ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    stopStream();
                    setStatus('idle');
                    setLiveColor(null);
                  }}
                >
                  <CameraOff className="h-4 w-4" />
                  Stop Camera
                </Button>
                <Button variant="outline" onClick={handleSwitchCamera}>
                  <FlipHorizontal className="h-4 w-4" />
                  Switch Camera
                </Button>
                <Button
                  onClick={handleCapture}
                  disabled={!liveColor}
                  className={cn(justCaptured && 'bg-green-600 hover:bg-green-600')}
                >
                  {justCaptured ? (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      Captured!
                    </>
                  ) : (
                    <>
                      <Crosshair className="h-4 w-4" />
                      Capture Color
                    </>
                  )}
                </Button>
              </>
            ) : null}
          </div>

          {/* Live color info (compact) */}
          {status === 'active' && liveColor && (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
                Live Center Pixel
              </p>
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 shrink-0 rounded-md border border-black/10"
                  style={{ backgroundColor: liveColor.hex }}
                />
                <div className="flex-1 min-w-0 divide-y divide-[var(--color-border)]">
                  <ColorBadge label="HEX" value={formatHex(liveColor.hex)} />
                  <ColorBadge label="RGB" value={formatRgb(liveColor.rgb)} />
                  <ColorBadge label="HSL" value={formatHsl(liveColor.hsl)} />
                  <ColorBadge label="HSV" value={formatHsv(liveColor.hsv)} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: captured color info panel */}
        <div className="w-full lg:w-80 space-y-3">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)] mb-1">
              Captured Color
            </p>
            <p className="text-xs text-[var(--color-muted-foreground)]">
              Press "Capture Color" to save the current center pixel.
            </p>
          </div>
          <ColorInfoPanel color={capturedColor} />

          {/* Tips */}
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Tips
            </p>
            <ul className="space-y-1.5">
              {[
                'Point the crosshair at your subject.',
                'The color updates every 100 ms automatically.',
                'Use "Switch Camera" to flip between front and back.',
                'Captured colors are saved to your history.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs text-[var(--color-muted-foreground)]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
