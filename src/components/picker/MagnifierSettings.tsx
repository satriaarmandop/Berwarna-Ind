import { useColorStore } from '../../store/colorStore';
import type { MagnifierLevel, SamplingMode } from '../../types';
import { cn } from '../../lib/utils';

const MAGNIFIER_LEVELS: MagnifierLevel[] = [2, 4, 8, 12, 16];
const SAMPLING_MODES: SamplingMode[] = ['1x1', '3x3', '5x5', '9x9'];

const SAMPLING_LABELS: Record<SamplingMode, string> = {
  '1x1': '1×1',
  '3x3': '3×3',
  '5x5': '5×5',
  '9x9': '9×9',
};

const SAMPLING_DESCRIPTIONS: Record<SamplingMode, string> = {
  '1x1': 'Single pixel — most precise',
  '3x3': '9-pixel average — slight smoothing',
  '5x5': '25-pixel average — smoother',
  '9x9': '81-pixel average — most smoothed',
};

export default function MagnifierSettings() {
  const { magnifierLevel, setMagnifierLevel, samplingMode, setSamplingMode } = useColorStore();

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-5">
      <h3 className="text-sm font-semibold text-[var(--color-foreground)]">Picker Settings</h3>

      {/* Magnifier Zoom Level */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-[var(--color-muted-foreground)] uppercase tracking-wide">
            Magnifier Zoom
          </label>
          <span className="text-xs font-semibold text-[var(--color-primary)]">
            {magnifierLevel}×
          </span>
        </div>
        <div className="flex gap-1.5">
          {MAGNIFIER_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setMagnifierLevel(level)}
              className={cn(
                'flex-1 rounded-md py-1.5 text-xs font-medium transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                magnifierLevel === level
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm'
                  : 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] hover:bg-[var(--color-border)]',
              )}
              aria-pressed={magnifierLevel === level}
              aria-label={`Magnifier zoom ${level}x`}
            >
              {level}×
            </button>
          ))}
        </div>
      </div>

      {/* Sampling Mode */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-[var(--color-muted-foreground)] uppercase tracking-wide">
            Sampling Mode
          </label>
          <span className="text-xs font-semibold text-[var(--color-primary)]">
            {SAMPLING_LABELS[samplingMode]}
          </span>
        </div>
        <div className="flex gap-1.5">
          {SAMPLING_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSamplingMode(mode)}
              title={SAMPLING_DESCRIPTIONS[mode]}
              className={cn(
                'flex-1 rounded-md py-1.5 text-xs font-medium transition-all',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
                samplingMode === mode
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm'
                  : 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)] hover:bg-[var(--color-border)]',
              )}
              aria-pressed={samplingMode === mode}
              aria-label={`Sampling mode ${mode}`}
            >
              {SAMPLING_LABELS[mode]}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)]">
          {SAMPLING_DESCRIPTIONS[samplingMode]}
        </p>
      </div>
    </div>
  );
}
