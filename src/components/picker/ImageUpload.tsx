import { useRef, useState, useCallback, useEffect } from 'react';
import { Upload, Image as ImageIcon, X, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import Button from '../ui/Button';

interface ImageUploadProps {
  onImageLoad: (dataURL: string, naturalWidth: number, naturalHeight: number) => void;
  hasImage: boolean;
  onRemove: () => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 20;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

function validateFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Unsupported file type. Please use JPG, JPEG, PNG, or WebP.';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `File is too large. Maximum size is ${MAX_SIZE_MB}MB.`;
  }
  return null;
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function ImageUpload({ onImageLoad, hasImage, onRemove }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const dragCounterRef = useRef(0);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      setIsLoading(true);
      try {
        const dataURL = await readFileAsDataURL(file);
        const img = new Image();
        img.onload = () => {
          setPreview(dataURL);
          onImageLoad(dataURL, img.naturalWidth, img.naturalHeight);
          setIsLoading(false);
        };
        img.onerror = () => {
          setError('Failed to load image. The file may be corrupted.');
          setIsLoading(false);
        };
        img.src = dataURL;
      } catch {
        setError('Failed to read the file. Please try again.');
        setIsLoading(false);
      }
    },
    [onImageLoad],
  );

  // Drag & Drop handlers
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      dragCounterRef.current = 0;

      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  // File input change
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      // Reset so same file can be re-picked
      e.target.value = '';
    },
    [handleFile],
  );

  // Window paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFile]);

  const handleRemove = useCallback(() => {
    setPreview(null);
    setError(null);
    onRemove();
  }, [onRemove]);

  // Show preview state when image is loaded
  if (hasImage && preview) {
    return (
      <div className="relative rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
        <div className="relative">
          <img
            src={preview}
            alt="Uploaded image preview"
            className="w-full max-h-48 object-contain bg-[var(--color-muted)]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-[var(--color-muted-foreground)]">
            <ImageIcon className="h-4 w-4" />
            <span>Image loaded — click on the canvas to pick colors</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            className="text-[var(--color-muted-foreground)] hover:text-[var(--color-destructive)]"
          >
            <X className="h-4 w-4" />
            <span>Remove</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
        }}
        className={cn(
          'relative flex flex-col items-center justify-center gap-4',
          'rounded-xl border-2 border-dashed p-10 text-center',
          'cursor-pointer transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2',
          isDragging
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 scale-[1.01]'
            : 'border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-muted)]',
        )}
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            <p className="text-sm text-[var(--color-muted-foreground)]">Loading image…</p>
          </div>
        ) : (
          <>
            <div
              className={cn(
                'flex h-16 w-16 items-center justify-center rounded-full transition-colors',
                isDragging
                  ? 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]'
                  : 'bg-[var(--color-secondary)] text-[var(--color-muted-foreground)]',
              )}
            >
              <Upload className="h-7 w-7" />
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-[var(--color-foreground)]">
                {isDragging ? 'Drop your image here' : 'Upload an Image'}
              </p>
              <p className="text-sm text-[var(--color-muted-foreground)]">
                Drag & drop, click to browse, or paste from clipboard
              </p>
              <p className="text-xs text-[var(--color-muted-foreground)]">
                JPG, JPEG, PNG, WebP — max {MAX_SIZE_MB}MB
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="default"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Browse File
              </Button>
              <span className="text-xs text-[var(--color-muted-foreground)]">or paste with Ctrl+V</span>
            </div>
          </>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 px-4 py-3 text-sm text-[var(--color-destructive)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  );
}
