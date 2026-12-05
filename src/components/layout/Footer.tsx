import { NavLink } from 'react-router-dom';

const FOOTER_LINKS = [
  { label: 'Color Picker', to: '/' },
  { label: 'Camera', to: '/camera' },
  { label: 'Extract Palette', to: '/palette' },
  { label: 'Privacy', to: '/about' },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-background)] py-6 mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: copyright + tagline */}
        <div className="flex flex-col items-center sm:items-start gap-0.5 text-center sm:text-left">
          <p className="text-xs text-[var(--color-muted-foreground)]">
            &copy; 2025 Berwarna-Ind. All images processed locally.
          </p>
          <p className="text-xs font-medium text-[var(--color-foreground)] tracking-wide">
            Pick Every Pixel.
          </p>
        </div>

        {/* Right: nav links */}
        <nav className="flex items-center gap-4 flex-wrap justify-center">
          {FOOTER_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className="text-xs text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] transition-colors"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </footer>
  );
}
