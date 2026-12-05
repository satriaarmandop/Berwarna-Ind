import { useState, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Crosshair,
  Palette,
  Camera,
  Layers,
  Upload,
  MousePointer,
  Copy,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { ColorInfo } from '../types';
import { useColorStore } from '../store/colorStore';
import ImageUpload from '../components/picker/ImageUpload';
import CanvasWorkspace from '../components/picker/CanvasWorkspace';
import ColorInfoPanel from '../components/picker/ColorInfoPanel';
import MagnifierSettings from '../components/picker/MagnifierSettings';
import Button from '../components/ui/Button';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// FAQ data
// ---------------------------------------------------------------------------

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'What image formats are supported?',
    a: 'Berwarna-Ind supports JPG, JPEG, PNG, and WebP files up to 20 MB. You can upload by clicking Browse, dragging and dropping onto the workspace, or pasting an image with Ctrl+V / Cmd+V.',
  },
  {
    q: 'What color formats does the picker provide?',
    a: 'Every picked color is shown in five formats simultaneously: HEX, RGB, HSL, HSV, and CMYK. Each has a one-click copy button so you can paste straight into your design tool or code editor.',
  },
  {
    q: 'How does the sampling mode affect the picked color?',
    a: 'The sampling mode controls how many pixels are averaged when you click. 1×1 gives you the exact pixel color. 3×3, 5×5, and 9×9 average a small area, which is useful for reducing noise from compressed images.',
  },
  {
    q: 'How do I zoom and pan the image?',
    a: 'Scroll the mouse wheel to zoom in or out at the cursor position. Click and drag to pan. Use the Zoom In, Zoom Out, Fit, and 100% buttons above the canvas. On mobile, use pinch-to-zoom and drag gestures.',
  },
  {
    q: 'Are my colors saved between sessions?',
    a: 'Yes. Your pick history and favorites are stored in your browser\'s localStorage, so they persist when you close and reopen the tab. You can view the full history on the History page.',
  },
];

// ---------------------------------------------------------------------------
// Feature cards
// ---------------------------------------------------------------------------

interface FeatureCard {
  icon: ReactNode;
  title: string;
  description: string;
}

const FEATURES: FeatureCard[] = [
  {
    icon: <Crosshair className="h-6 w-6" />,
    title: 'Pixel-Level Precision',
    description:
      'Zoom up to 1000%, pick individual pixels, or average small areas with configurable sampling modes.',
  },
  {
    icon: <Layers className="h-6 w-6" />,
    title: '5 Color Formats',
    description:
      'Get HEX, RGB, HSL, HSV, and CMYK values instantly. Copy any format with a single click.',
  },
  {
    icon: <Camera className="h-6 w-6" />,
    title: 'Live Camera Support',
    description:
      'Pick colors directly from your device camera in real-time — no screenshot required.',
  },
  {
    icon: <Palette className="h-6 w-6" />,
    title: 'Palette Extraction',
    description:
      'Automatically extract a cohesive color palette from any image with the Palette tool.',
  },
];

// ---------------------------------------------------------------------------
// FAQ accordion item
// ---------------------------------------------------------------------------

function FaqAccordion({ item }: { item: FaqItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[var(--color-border)] last:border-0">
      <button
        type="button"
        className="flex w-full items-center justify-between py-4 text-left gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] rounded-sm"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-[var(--color-foreground)]">{item.q}</span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-muted-foreground)]" />
        )}
      </button>
      {open && (
        <p className="pb-4 text-sm text-[var(--color-muted-foreground)] leading-relaxed pr-6">
          {item.a}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step card for "How It Works"
// ---------------------------------------------------------------------------

function StepCard({
  number,
  icon,
  title,
  description,
}: {
  number: number;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-3 px-4">
      <div className="relative">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
          {icon}
        </div>
        <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-primary-foreground)] text-[10px] font-bold">
          {number}
        </span>
      </div>
      <div>
        <p className="font-semibold text-[var(--color-foreground)] mb-1">{title}</p>
        <p className="text-sm text-[var(--color-muted-foreground)]">{description}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function HomePage() {
  const navigate = useNavigate();
  const workspaceRef = useRef<HTMLDivElement>(null);

  const { setCurrentColor } = useColorStore();
  const [imageDataURL, setImageDataURL] = useState<string | null>(null);
  const [currentColor, setLocalColor] = useState<ColorInfo | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleImageLoad = useCallback(
    (dataURL: string, _naturalWidth: number, _naturalHeight: number) => {
      setImageDataURL(dataURL);
    },
    [],
  );

  const handleRemoveImage = useCallback(() => {
    setImageDataURL(null);
    setLocalColor(null);
  }, []);

  const handleColorPick = useCallback(
    (color: ColorInfo) => {
      setLocalColor(color);
      setCurrentColor(color, 'picker');
    },
    [setCurrentColor],
  );

  const handleColorSelect = useCallback(
    (color: ColorInfo) => {
      setLocalColor(color);
    },
    [],
  );

  const scrollToWorkspace = useCallback(() => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="space-y-16">
      {/* ------------------------------------------------------------------ */}
      {/* Hero Section                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative py-10 sm:py-14 text-center px-4">
        {/* Soft background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-1/2 top-0 h-56 w-96 -translate-x-1/2 rounded-full bg-[var(--color-primary)]/10 blur-3xl" />
        </div>

        <div className="relative space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs font-medium text-[var(--color-muted-foreground)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] animate-pulse" />
            Berwarna-Ind
          </div>

          <h1 className="mx-auto max-w-2xl text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-foreground)] leading-tight">
            Find the Perfect Color{' '}
            <span className="text-[var(--color-primary)]">in Every Pixel.</span>
          </h1>

          <p className="mx-auto max-w-xl text-base sm:text-lg text-[var(--color-muted-foreground)]">
            Pick, inspect, and extract colors from any image with pixel-level precision.
            Copy in HEX, RGB, HSL, HSV, or CMYK — instantly.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={scrollToWorkspace}>
              Start Picking Colors
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/palette')}>
              Explore Features
            </Button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Workspace Section                                                   */}
      {/* ------------------------------------------------------------------ */}
      <section ref={workspaceRef} className="scroll-mt-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-foreground)]">Color Picker</h2>
            <p className="text-sm text-[var(--color-muted-foreground)]">
              {imageDataURL
                ? 'Click on the image to pick a color'
                : 'Upload an image to get started'}
            </p>
          </div>
          {imageDataURL && (
            <button
              type="button"
              onClick={handleRemoveImage}
              className="text-xs text-[var(--color-muted-foreground)] underline underline-offset-2 hover:text-[var(--color-foreground)] transition-colors"
            >
              Remove image
            </button>
          )}
        </div>

        {!imageDataURL ? (
          /* Upload state */
          <ImageUpload
            onImageLoad={handleImageLoad}
            hasImage={false}
            onRemove={handleRemoveImage}
          />
        ) : (
          /* Active workspace */
          <div className="space-y-4">
            {/* Desktop: two-column; Mobile: single column */}
            <div className="flex flex-col lg:flex-row gap-4 items-start">
              {/* Left: canvas */}
              <div className="flex-1 min-w-0">
                <CanvasWorkspace
                  imageDataURL={imageDataURL}
                  onColorPick={handleColorPick}
                />
              </div>

              {/* Right sidebar */}
              <div className="w-full lg:w-80 flex flex-col gap-3">
                {/* Mobile collapsible toggle */}
                <button
                  type="button"
                  className={cn(
                    'flex lg:hidden items-center justify-between w-full',
                    'rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5',
                    'text-sm font-medium text-[var(--color-foreground)]',
                  )}
                  onClick={() => setSidebarCollapsed((v) => !v)}
                  aria-expanded={!sidebarCollapsed}
                >
                  <span>Color Info & Settings</span>
                  {sidebarCollapsed ? (
                    <ChevronDown className="h-4 w-4 text-[var(--color-muted-foreground)]" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-[var(--color-muted-foreground)]" />
                  )}
                </button>

                <div
                  className={cn(
                    'flex flex-col gap-3',
                    sidebarCollapsed ? 'hidden lg:flex' : 'flex',
                  )}
                >
                  <ColorInfoPanel
                    color={currentColor}
                    onColorSelect={handleColorSelect}
                  />
                  <MagnifierSettings />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Feature Highlights                                                  */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
            Everything You Need
          </h2>
          <p className="text-[var(--color-muted-foreground)]">
            Professional-grade color tools, right in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className={cn(
                'flex flex-col gap-3 rounded-xl border border-[var(--color-border)]',
                'bg-[var(--color-card)] p-5 hover:border-[var(--color-primary)]/40',
                'transition-colors duration-200',
              )}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                {feature.icon}
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold text-[var(--color-foreground)]">{feature.title}</h3>
                <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* How It Works                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
            How It Works
          </h2>
          <p className="text-[var(--color-muted-foreground)]">
            Pick your first color in under 30 seconds.
          </p>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-8">
          {/* Connector line (desktop only) */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute top-7 left-[16.67%] right-[16.67%] h-px bg-[var(--color-border)]"
          />

          <StepCard
            number={1}
            icon={<Upload className="h-6 w-6" />}
            title="Upload your image"
            description="Drag and drop, click to browse, or paste an image directly from your clipboard."
          />
          <StepCard
            number={2}
            icon={<MousePointer className="h-6 w-6" />}
            title="Hover to preview"
            description="A live magnifier follows your cursor and shows you the exact pixel color before you pick it."
          />
          <StepCard
            number={3}
            icon={<Copy className="h-6 w-6" />}
            title="Click to copy"
            description="Click anywhere on the image to pick that color and instantly copy it in any format."
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* FAQ                                                                 */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-4 pb-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
            Frequently Asked Questions
          </h2>
          <p className="text-[var(--color-muted-foreground)]">
            Quick answers to common questions.
          </p>
        </div>

        <div className="mx-auto max-w-2xl rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-6 divide-y divide-[var(--color-border)]">
          {FAQ_ITEMS.map((item) => (
            <FaqAccordion key={item.q} item={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
