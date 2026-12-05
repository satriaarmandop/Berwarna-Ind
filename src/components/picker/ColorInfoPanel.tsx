import { useState, useCallback } from 'react';
import { Heart, Clock } from 'lucide-react';
import type { ColorInfo } from '../../types';
import { useColorStore } from '../../store/colorStore';
import {
  formatHex,
  formatRgb,
  formatHsl,
  formatHsv,
  formatCmyk,
} from '../../utils/colorUtils';
import CopyButton from '../ui/CopyButton';
import { cn } from '../../lib/utils';

interface ColorInfoPanelProps {
  color: ColorInfo | null;
  onColorSelect?: (color: ColorInfo) => void;
}

function ColorSwatch({
  hex,
  size = 'lg',
  onClick,
  title,
}: {
  hex: string;
  size?: 'sm' | 'lg';
  onClick?: () => void;
  title?: string;
}) {
  return (
    <div
      className={cn(
        'relative shrink-0 rounded-md overflow-hidden',
        size === 'lg' ? 'h-14 w-14' : 'h-8 w-8',
        onClick && 'cursor-pointer hover:scale-110 transition-transform',
      )}
      style={{ backgroundImage: 'repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%)', backgroundSize: '8px 8px' }}
      title={title}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined}
    >
      <div
        className="absolute inset-0 rounded-md"
        style={{ backgroundColor: hex }}
        aria-label={`Color ${hex}`}
      />
      {/* Inset border for visibility on white/dark */}
      <div className="absolute inset-0 rounded-md ring-1 ring-inset ring-black/10" />
    </div>
  );
}

function ColorRow({ label, value, copyText }: { label: string; value: string; copyText: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <span className="w-10 shrink-0 text-xs font-semibold text-[var(--color-muted-foreground)] uppercase tracking-wide">
        {label}
      </span>
      <span className="flex-1 font-mono text-sm text-[var(--color-foreground)] truncate">
        {value}
      </span>
      <CopyButton text={copyText} label="" className="shrink-0" />
    </div>
  );
}

export default function ColorInfoPanel({ color, onColorSelect }: ColorInfoPanelProps) {
  const { history, addToFavorites } = useColorStore();
  const [favAdded, setFavAdded] = useState(false);

  const recentColors = history.slice(0, 8);

  const handleAddFavorite = useCallback(() => {
    if (!color) return;
    addToFavorites(color, color.name ?? color.hex);
    setFavAdded(true);
    setTimeout(() => setFavAdded(false), 1500);
  }, [color, addToFavorites]);

  if (!color) {
    return (
      <div className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 gap-4">
        {/* Empty swatch */}
        <div className="flex items-center gap-3">
          <div
            className="h-14 w-14 shrink-0 rounded-md bg-[var(--color-secondary)] border border-[var(--color-border)]"
            style={{ backgroundImage: 'repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%)', backgroundSize: '8px 8px' }}
            aria-label="No color selected"
          />
          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--color-foreground)]">No color picked</p>
            <p className="text-xs text-[var(--color-muted-foreground)]">
              Click anywhere on the image to pick a color
            </p>
          </div>
        </div>

        {/* Recent history */}
        {recentColors.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Clock className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" />
              <span className="text-xs font-medium text-[var(--color-muted-foreground)] uppercase tracking-wide">
                Recent
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentColors.map((item) => (
                <ColorSwatch
                  key={item.id}
                  hex={item.color.hex}
                  size="sm"
                  title={item.color.hex}
                  onClick={() => onColorSelect?.(item.color)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 gap-4">
      {/* Header: swatch + name + favorite */}
      <div className="flex items-start gap-3">
        <ColorSwatch hex={color.hex} size="lg" />
        <div className="flex-1 min-w-0 space-y-0.5">
          {color.name && (
            <p className="text-sm font-semibold text-[var(--color-foreground)] truncate">
              {color.name}
            </p>
          )}
          <p className="font-mono text-xs text-[var(--color-muted-foreground)]">
            {formatHex(color.hex)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddFavorite}
          title="Add to favorites"
          className={cn(
            'shrink-0 flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium',
            'border border-[var(--color-border)] transition-all',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
            favAdded
              ? 'bg-pink-50 text-pink-600 border-pink-200 dark:bg-pink-900/20 dark:text-pink-400'
              : 'bg-transparent text-[var(--color-muted-foreground)] hover:text-pink-500 hover:border-pink-200',
          )}
        >
          <Heart
            className={cn('h-3.5 w-3.5', favAdded && 'fill-current')}
          />
          <span>{favAdded ? 'Saved!' : 'Save'}</span>
        </button>
      </div>

      {/* Color format values */}
      <div className="divide-y divide-[var(--color-border)]">
        <ColorRow label="HEX" value={formatHex(color.hex)} copyText={formatHex(color.hex)} />
        <ColorRow label="RGB" value={formatRgb(color.rgb)} copyText={formatRgb(color.rgb)} />
        <ColorRow label="HSL" value={formatHsl(color.hsl)} copyText={formatHsl(color.hsl)} />
        <ColorRow label="HSV" value={formatHsv(color.hsv)} copyText={formatHsv(color.hsv)} />
        <ColorRow label="CMYK" value={formatCmyk(color.cmyk)} copyText={formatCmyk(color.cmyk)} />
      </div>

      {/* Recent history */}
      {recentColors.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2.5">
            <Clock className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" />
            <span className="text-xs font-medium text-[var(--color-muted-foreground)] uppercase tracking-wide">
              Recent
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentColors.map((item) => (
              <ColorSwatch
                key={item.id}
                hex={item.color.hex}
                size="sm"
                title={`${item.color.hex}${item.color.name ? ` — ${item.color.name}` : ''}`}
                onClick={() => onColorSelect?.(item.color)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

