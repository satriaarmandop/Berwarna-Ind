import {
  Upload,
  MousePointer,
  Copy,
  Palette,
  Eye,
  Shield,
  Cpu,
  ArrowRight,
  FileImage,
  Layers,
  Lightbulb,
  ZoomIn,
  Crosshair,
  Clipboard,
} from 'lucide-react';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// Step card
// ---------------------------------------------------------------------------

function StepCard({
  number,
  icon,
  title,
  description,
}: {
  number: number;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4">
      {/* Step indicator */}
      <div className="flex flex-col items-center">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
            'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-bold text-sm',
          )}
        >
          {number}
        </div>
        {/* Connector line */}
        <div className="mt-1 flex-1 w-px bg-[var(--color-border)]" />
      </div>

      {/* Content */}
      <div className="pb-7 min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1 text-[var(--color-primary)]">
          {icon}
          <h3 className="font-semibold text-[var(--color-foreground)]">{title}</h3>
        </div>
        <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Privacy item
// ---------------------------------------------------------------------------

function PrivacyItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
        {icon}
      </div>
      <p className="text-sm text-[var(--color-foreground)] leading-relaxed">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Format badge
// ---------------------------------------------------------------------------

function FormatBadge({ label, detail }: { label: string; detail: string }) {
  return (
    <div className="flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-secondary)] px-4 py-3 gap-0.5">
      <span className="font-mono font-semibold text-sm text-[var(--color-foreground)]">{label}</span>
      <span className="text-xs text-[var(--color-muted-foreground)]">{detail}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tip card
// ---------------------------------------------------------------------------

function TipCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
        {icon}
      </div>
      <div className="space-y-0.5">
        <p className="font-semibold text-sm text-[var(--color-foreground)]">{title}</p>
        <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function AboutPage() {
  return (
    <div className="space-y-16 py-6 pb-16">
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative text-center space-y-5">
        {/* Background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-48 overflow-hidden"
        >
          <div className="absolute left-1/2 top-0 h-48 w-80 -translate-x-1/2 rounded-full bg-[var(--color-primary)]/10 blur-3xl" />
        </div>

        <div className="relative space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs font-medium text-[var(--color-muted-foreground)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
            Berwarna-Ind
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-foreground)]">
            Tentang Berwarna-Ind
          </h1>
          <p className="mx-auto max-w-xl text-lg text-[var(--color-muted-foreground)]">
            Pick Every Pixel.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Apa itu Berwarna-Ind                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-5">
        <h2 className="text-xl font-bold tracking-tight text-[var(--color-foreground)]">
          Apa itu Berwarna-Ind?
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Crosshair className="h-5 w-5" />
            </div>
            <p className="font-semibold text-[var(--color-foreground)]">Pixel-Level Precision</p>
            <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">
              Berwarna-Ind adalah alat color picker profesional untuk desainer, developer, dan
              kreator. Upload gambar apa saja dan langsung ambil warna dengan akurasi satu piksel
              menggunakan magnifier interaktif.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Cpu className="h-5 w-5" />
            </div>
            <p className="font-semibold text-[var(--color-foreground)]">Runs Locally</p>
            <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">
              Everything runs entirely in your browser — no uploads to any server. Your images stay
              on your device. No account, no installation, and no internet connection needed after
              the page loads.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* How to Use                                                          */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight text-[var(--color-foreground)]">
          How to Use
        </h2>

        <div className="max-w-lg">
          <StepCard
            number={1}
            icon={<Upload className="h-4 w-4" />}
            title="Upload an Image"
            description="Drag and drop an image onto the picker, click Browse to open the file dialog, or paste an image directly from your clipboard with Ctrl+V / Cmd+V."
          />
          <StepCard
            number={2}
            icon={<Eye className="h-4 w-4" />}
            title="Hover to Inspect"
            description="Move your cursor over the image. A magnifier loupe follows your cursor and shows a zoomed-in view of the pixels beneath it, letting you see exactly what you're about to pick."
          />
          <StepCard
            number={3}
            icon={<MousePointer className="h-4 w-4" />}
            title="Click to Pick"
            description="Click anywhere on the image to capture that pixel's color. The color info panel instantly shows the color in all five formats."
          />
          <StepCard
            number={4}
            icon={<Copy className="h-4 w-4" />}
            title="Copy Your Color"
            description="Use the one-click copy buttons next to HEX, RGB, HSL, HSV, or CMYK to copy the value you need straight to your clipboard."
          />
          <div className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-primary-foreground)] font-bold text-sm">
                5
              </div>
            </div>
            <div className="pb-0 min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 text-[var(--color-primary)]">
                <Palette className="h-4 w-4" />
                <h3 className="font-semibold text-[var(--color-foreground)]">
                  Extract Full Palettes
                </h3>
              </div>
              <p className="text-sm text-[var(--color-muted-foreground)] leading-relaxed">
                Head to the Palette page to automatically extract 5–16 dominant colors from any
                image. Download the results as PNG, JSON, or CSS variables.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Supported Formats                                                   */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-5">
        <h2 className="text-xl font-bold tracking-tight text-[var(--color-foreground)]">
          Supported Formats
        </h2>

        <div className="grid sm:grid-cols-2 gap-6">
          {/* Image formats */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-foreground)]">
              <FileImage className="h-4 w-4 text-[var(--color-primary)]" />
              Image Formats
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'JPG', detail: 'JPEG compressed' },
                { label: 'PNG', detail: 'Lossless / transparent' },
                { label: 'WebP', detail: 'Modern web format' },
              ].map((f) => (
                <FormatBadge key={f.label} label={f.label} detail={f.detail} />
              ))}
            </div>
            <p className="text-xs text-[var(--color-muted-foreground)]">
              Maximum file size: 20 MB
            </p>
          </div>

          {/* Color formats */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-foreground)]">
              <Layers className="h-4 w-4 text-[var(--color-primary)]" />
              Color Formats
            </div>
            <div className="grid grid-cols-1 gap-2">
              {[
                { label: 'HEX', detail: '#RRGGBB — used in CSS & design tools' },
                { label: 'RGB', detail: 'rgb(r, g, b) — red, green, blue channels' },
                { label: 'HSL', detail: 'hsl(h, s%, l%) — hue, saturation, lightness' },
                { label: 'HSV', detail: 'hsv(h, s%, v%) — hue, saturation, value' },
                { label: 'CMYK', detail: 'cmyk(c%, m%, y%, k%) — for print workflows' },
              ].map((f) => (
                <FormatBadge key={f.label} label={f.label} detail={f.detail} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Privacy                                                             */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
          <h2 className="text-xl font-bold tracking-tight text-[var(--color-foreground)]">
            Privacy First
          </h2>
        </div>

        <div className="rounded-xl border border-green-200 bg-green-50/50 dark:border-green-900/40 dark:bg-green-900/10 p-5 space-y-4">
          <PrivacyItem
            icon={<Shield className="h-4 w-4" />}
            text="Your images never leave your device. All image processing happens entirely in the browser using the Canvas API."
          />
          <PrivacyItem
            icon={<Cpu className="h-4 w-4" />}
            text="Tidak ada data yang dikirim ke server — tidak ada backend. Berwarna-Ind adalah aplikasi fully client-side."
          />
          <PrivacyItem
            icon={<ArrowRight className="h-4 w-4" />}
            text="No account required. Open the page, pick colors, done."
          />
          <PrivacyItem
            icon={<ArrowRight className="h-4 w-4" />}
            text="History and favorites are stored only in your browser's localStorage and are never transmitted."
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Tips & Tricks                                                       */}
      {/* ------------------------------------------------------------------ */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-[var(--color-primary)]" />
          <h2 className="text-xl font-bold tracking-tight text-[var(--color-foreground)]">
            Tips &amp; Tricks
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <TipCard
            icon={<ZoomIn className="h-4 w-4" />}
            title="Use the magnifier for precision"
            body="Scroll to zoom in on the canvas before clicking. The magnifier shows an enlarged view of the area under your cursor, making it easy to target individual pixels."
          />
          <TipCard
            icon={<Layers className="h-4 w-4" />}
            title="Adjust sampling mode"
            body="Switch sampling from 1×1 to 3×3 or 5×5 in the picker settings. Averaging nearby pixels smooths out noise from compressed images and gives more representative results."
          />
          <TipCard
            icon={<Clipboard className="h-4 w-4" />}
            title="Paste images instantly"
            body="Press Ctrl+V (or Cmd+V on Mac) anywhere on the picker page to paste a screenshot or copied image directly — no need to save it to disk first."
          />
          <TipCard
            icon={<Palette className="h-4 w-4" />}
            title="Build palettes from photos"
            body='Upload a photo to the Palette page and extract up to 16 dominant colors. Download the result as CSS variables and paste them straight into your project.'
          />
        </div>
      </section>
    </div>
  );
}
