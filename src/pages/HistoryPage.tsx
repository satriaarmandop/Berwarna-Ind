import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Clock,
  Heart,
  Trash2,
  Edit2,
  Check,
  X,
  Plus,
} from 'lucide-react';
import { useColorStore } from '../store/colorStore';
import { storageService } from '../services/storageService';
import { formatHex, formatRgb } from '../utils/colorUtils';
import CopyButton from '../components/ui/CopyButton';
import Button from '../components/ui/Button';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;

  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function sourceLabel(source: 'picker' | 'camera' | 'palette'): string {
  if (source === 'camera') return 'Camera';
  if (source === 'palette') return 'Palette';
  return 'Picker';
}

// ---------------------------------------------------------------------------
// History item row
// ---------------------------------------------------------------------------

function HistoryItemRow({
  id,
  hex,
  rgb,
  timestamp,
  source,
  onDelete,
}: {
  id: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
  timestamp: number;
  source: 'picker' | 'camera' | 'palette';
  onDelete: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-2.5 px-4 hover:bg-[var(--color-secondary)] transition-colors group rounded-lg">
      {/* Swatch */}
      <div
        className="h-9 w-9 shrink-0 rounded-md border border-black/10 shadow-sm"
        style={{ backgroundColor: hex }}
        aria-label={`Color ${hex}`}
      />

      {/* Info */}
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm font-semibold text-[var(--color-foreground)]">
            {formatHex(hex)}
          </span>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {formatRgb(rgb)}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
          <Clock className="h-3 w-3 shrink-0" />
          <span>{timeAgo(timestamp)}</span>
          <span className="rounded-sm border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] font-medium">
            {sourceLabel(source)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <CopyButton text={formatHex(hex)} label="" />
        <button
          type="button"
          onClick={() => onDelete(id)}
          aria-label="Delete from history"
          className={cn(
            'inline-flex items-center justify-center rounded-[var(--radius)] h-7 w-7',
            'text-[var(--color-muted-foreground)] hover:text-[var(--color-destructive)]',
            'hover:bg-[var(--color-destructive)]/10 transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Favorite item row
// ---------------------------------------------------------------------------

function FavoriteItemRow({
  id,
  hex,
  rgb,
  name,
  onDelete,
  onRename,
}: {
  id: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
  name: string;
  onDelete: (id: string) => void;
  onRename: (id: string, newName: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commitRename = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== name) {
      onRename(id, trimmed);
    } else {
      setDraft(name);
    }
    setEditing(false);
  }, [draft, id, name, onRename]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') commitRename();
      if (e.key === 'Escape') {
        setDraft(name);
        setEditing(false);
      }
    },
    [commitRename, name],
  );

  return (
    <div className="flex items-center gap-3 py-2.5 px-4 hover:bg-[var(--color-secondary)] transition-colors group rounded-lg">
      {/* Swatch */}
      <div
        className="h-9 w-9 shrink-0 rounded-md border border-black/10 shadow-sm"
        style={{ backgroundColor: hex }}
        aria-label={`Color ${hex}`}
      />

      {/* Info */}
      <div className="flex-1 min-w-0 space-y-0.5">
        {editing ? (
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={handleKeyDown}
              className={cn(
                'flex-1 min-w-0 rounded-md border border-[var(--color-primary)] bg-[var(--color-background)]',
                'px-2 py-0.5 text-sm font-semibold text-[var(--color-foreground)]',
                'focus:outline-none focus:ring-1 focus:ring-[var(--color-ring)]',
              )}
              maxLength={64}
            />
            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); commitRename(); }}
              className="text-green-600 hover:text-green-700"
              aria-label="Confirm rename"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setDraft(name);
                setEditing(false);
              }}
              className="text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
              aria-label="Cancel rename"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-[var(--color-foreground)] truncate">
              {name}
            </span>
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Edit name"
              className={cn(
                'opacity-0 group-hover:opacity-100 inline-flex items-center justify-center',
                'rounded h-5 w-5 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]',
                'transition-opacity',
              )}
            >
              <Edit2 className="h-3 w-3" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs text-[var(--color-muted-foreground)]">
            {formatHex(hex)}
          </span>
          <span className="text-xs text-[var(--color-muted-foreground)]">
            {formatRgb(rgb)}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <CopyButton text={formatHex(hex)} label="" />
        <button
          type="button"
          onClick={() => onDelete(id)}
          aria-label="Remove from favorites"
          className={cn(
            'inline-flex items-center justify-center rounded-[var(--radius)] h-7 w-7',
            'text-[var(--color-muted-foreground)] hover:text-[var(--color-destructive)]',
            'hover:bg-[var(--color-destructive)]/10 transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

type Tab = 'history' | 'favorites';

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<Tab>('history');

  const {
    history,
    favorites,
    currentColor,
    removeFromHistory,
    clearHistory,
    addToFavorites,
    removeFromFavorites,
  } = useColorStore();

  // -------------------------------------------------------------------------
  // History actions
  // -------------------------------------------------------------------------

  const handleDelete = useCallback(
    (id: string) => removeFromHistory(id),
    [removeFromHistory],
  );

  const handleClearAll = useCallback(() => {
    if (window.confirm('Clear all color history? This cannot be undone.')) {
      clearHistory();
    }
  }, [clearHistory]);

  // -------------------------------------------------------------------------
  // Favorites actions
  // -------------------------------------------------------------------------

  const handleAddCurrentColor = useCallback(() => {
    if (!currentColor) return;
    const name = window.prompt(
      'Enter a name for this color:',
      currentColor.name ?? currentColor.hex,
    );
    if (name === null) return; // user cancelled
    addToFavorites(currentColor, name.trim() || currentColor.hex);
  }, [currentColor, addToFavorites]);

  const handleDeleteFavorite = useCallback(
    (id: string) => removeFromFavorites(id),
    [removeFromFavorites],
  );

  const handleRenameFavorite = useCallback(
    (id: string, newName: string) => {
      storageService.updateFavoriteName(id, newName);
      // Re-load favorites from storage to sync state
      useColorStore.getState().loadFavorites();
    },
    [],
  );

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  return (
    <div className="space-y-6 py-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
          History &amp; Favorites
        </h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Browse your previously picked colors and saved favorites.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-secondary)] p-1 w-fit">
        {(['history', 'favorites'] as Tab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]',
              activeTab === tab
                ? 'bg-[var(--color-background)] text-[var(--color-foreground)] shadow-sm'
                : 'text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]',
            )}
            aria-current={activeTab === tab ? 'page' : undefined}
          >
            {tab === 'history' ? (
              <Clock className="h-4 w-4" />
            ) : (
              <Heart className="h-4 w-4" />
            )}
            {tab === 'history' ? 'History' : 'Favorites'}
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                activeTab === tab
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]'
                  : 'bg-[var(--color-border)] text-[var(--color-muted-foreground)]',
              )}
            >
              {tab === 'history' ? history.length : favorites.length}
            </span>
          </button>
        ))}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* History tab                                                         */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {/* Toolbar */}
          {history.length > 0 && (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-sm text-[var(--color-muted-foreground)]">
                {history.length} color{history.length === 1 ? '' : 's'} in history
              </p>
              <Button variant="outline" size="sm" onClick={handleClearAll}>
                <Trash2 className="h-4 w-4" />
                Clear All
              </Button>
            </div>
          )}

          {/* List */}
          {history.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-16 px-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-muted-foreground)]">
                <Clock className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[var(--color-foreground)]">No colors picked yet</p>
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  Start by picking a color from an image on the home page.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)] overflow-hidden">
              {/* newest first — store already sorts newest-first */}
              {history.map((item) => (
                <HistoryItemRow
                  key={item.id}
                  id={item.id}
                  hex={item.color.hex}
                  rgb={item.color.rgb}
                  timestamp={item.timestamp}
                  source={item.source}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Favorites tab                                                       */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'favorites' && (
        <div className="space-y-3">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {favorites.length > 0 ? (
              <p className="text-sm text-[var(--color-muted-foreground)]">
                {favorites.length} saved color{favorites.length === 1 ? '' : 's'}
              </p>
            ) : (
              <span />
            )}
            <Button
              size="sm"
              onClick={handleAddCurrentColor}
              disabled={!currentColor}
              title={currentColor ? 'Save current color to favorites' : 'Pick a color first'}
            >
              <Plus className="h-4 w-4" />
              Add Current Color
            </Button>
          </div>

          {/* List */}
          {favorites.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] py-16 px-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-muted-foreground)]">
                <Heart className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[var(--color-foreground)]">No favorites yet</p>
                <p className="text-sm text-[var(--color-muted-foreground)]">
                  Save colors you love by clicking the heart icon in the color picker, or use "Add
                  Current Color" above.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)] overflow-hidden">
              {[...favorites].reverse().map((fav) => (
                <FavoriteItemRow
                  key={fav.id}
                  id={fav.id}
                  hex={fav.color.hex}
                  rgb={fav.color.rgb}
                  name={fav.name}
                  onDelete={handleDeleteFavorite}
                  onRename={handleRenameFavorite}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
