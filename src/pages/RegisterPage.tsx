import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Pipette, Mail, Lock, Eye, EyeOff, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: 'Minimal 8 karakter', pass: password.length >= 8 },
    { label: 'Huruf besar', pass: /[A-Z]/.test(password) },
    { label: 'Angka', pass: /\d/.test(password) },
  ];
  if (!password) return null;
  return (
    <div className="flex gap-3 mt-1.5">
      {checks.map((c) => (
        <span key={c.label} className={cn('flex items-center gap-1 text-xs', c.pass ? 'text-green-600 dark:text-green-400' : 'text-[var(--color-muted-foreground)]')}>
          <CheckCircle2 className={cn('h-3 w-3', c.pass ? 'opacity-100' : 'opacity-30')} />
          {c.label}
        </span>
      ))}
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { registerWithEmail, loginWithGoogle } = useAuth();

  const from = (location.state as { from?: string })?.from ?? '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const getErrorMessage = (code: string) => {
    const messages: Record<string, string> = {
      'auth/email-already-in-use': 'Email sudah digunakan. Coba masuk.',
      'auth/invalid-email': 'Format email tidak valid.',
      'auth/weak-password': 'Password terlalu lemah (minimal 6 karakter).',
      'auth/popup-closed-by-user': 'Login dibatalkan.',
    };
    return messages[code] ?? 'Terjadi kesalahan. Silakan coba lagi.';
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Nama tidak boleh kosong.'); return; }
    setError('');
    setLoading(true);
    try {
      await registerWithEmail(name.trim(), email, password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? '';
      setError(getErrorMessage(code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? '';
      setError(getErrorMessage(code));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-56px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--color-primary)]/10 mb-2">
            <Pipette className="h-6 w-6 text-[var(--color-primary)]" strokeWidth={2} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-foreground)]">
            Buat Akun Berwarna-Ind
          </h1>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Simpan riwayat warna dan favorit kamu selamanya
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 sm:p-8 space-y-5 shadow-sm">

          {/* Google */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || loading}
            className="w-full flex items-center justify-center gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-4 py-2.5 text-sm font-medium text-[var(--color-foreground)] hover:bg-[var(--color-secondary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {googleLoading
              ? <div className="h-4 w-4 rounded-full border-2 border-[var(--color-muted-foreground)] border-t-transparent animate-spin" />
              : <GoogleIcon />}
            Daftar dengan Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--color-border)]" />
            <span className="text-xs text-[var(--color-muted-foreground)]">atau</span>
            <div className="flex-1 h-px bg-[var(--color-border)]" />
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 px-3 py-2.5 text-sm text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Nama */}
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium text-[var(--color-foreground)]">
                Nama
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-muted-foreground)]" />
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama kamu"
                  className={cn(
                    'w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]',
                    'pl-10 pr-4 py-2.5 text-sm text-[var(--color-foreground)]',
                    'placeholder:text-[var(--color-muted-foreground)]',
                    'focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] focus:border-transparent transition-colors',
                  )}
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-[var(--color-foreground)]">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-muted-foreground)]" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kamu@email.com"
                  className={cn(
                    'w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]',
                    'pl-10 pr-4 py-2.5 text-sm text-[var(--color-foreground)]',
                    'placeholder:text-[var(--color-muted-foreground)]',
                    'focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] focus:border-transparent transition-colors',
                  )}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-[var(--color-foreground)]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-muted-foreground)]" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={cn(
                    'w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]',
                    'pl-10 pr-10 py-2.5 text-sm text-[var(--color-foreground)]',
                    'placeholder:text-[var(--color-muted-foreground)]',
                    'focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] focus:border-transparent transition-colors',
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordStrength password={password} />
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className={cn(
                'w-full rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white',
                'hover:opacity-90 transition-opacity',
                'focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] focus:ring-offset-2',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'flex items-center justify-center gap-2',
              )}
            >
              {loading && (
                <div className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Buat Akun
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[var(--color-muted-foreground)]">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
