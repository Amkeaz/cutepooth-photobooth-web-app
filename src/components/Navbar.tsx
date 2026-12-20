import { Camera, Users } from 'lucide-react';
import { isCloudStorageEnabled } from '../services/sessionStore';

export type NavRoute = 'home' | 'templates' | 'capture' | 'customize' | 'couple';

interface NavbarProps {
  activeRoute: NavRoute;
  canOpenCustomize: boolean;
  onNavigate: (route: NavRoute) => void;
}

export function Navbar({ activeRoute, canOpenCustomize, onNavigate }: NavbarProps) {
  const cloudEnabled = isCloudStorageEnabled();

  const linkClass = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
      active
        ? 'text-[#ec1977] bg-pink-50'
        : 'text-neutral-700 hover:text-[#ec1977] hover:bg-neutral-50'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-neutral-200/90 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ec1977] text-white">
            <Camera className="h-4 w-4" />
          </span>
          <span className="text-sm font-extrabold tracking-[0.14em] text-[#9d174d] uppercase">
            CUTEPOOTH
          </span>
        </button>

        <nav className="flex items-center gap-1 overflow-x-auto sm:gap-2">
          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className={linkClass(activeRoute === 'templates')}
          >
            Templat
          </button>
          <button
            type="button"
            onClick={() => onNavigate('capture')}
            className={linkClass(activeRoute === 'capture')}
          >
            Ambil Foto
          </button>
          <button
            type="button"
            onClick={() => onNavigate(canOpenCustomize ? 'customize' : 'capture')}
            className={linkClass(activeRoute === 'customize')}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('couple')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              activeRoute === 'couple'
                ? 'bg-pink-50 text-[#ec1977]'
                : 'text-neutral-700 hover:bg-neutral-50 hover:text-[#ec1977]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Foto Bareng</span>
            <span className="rounded-full bg-[#ec1977] px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
              NEW
            </span>
          </button>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <span
            title={
              cloudEnabled
                ? 'Terhubung ke Supabase Cloud (E2EE)'
                : 'Berjalan lokal di browser ini (IndexedDB E2EE)'
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-600"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                cloudEnabled ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {cloudEnabled ? 'Cloud E2EE' : 'Uji Lokal'}
          </span>
        </div>
      </div>
    </header>
  );
}
