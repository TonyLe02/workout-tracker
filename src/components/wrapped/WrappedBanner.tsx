'use client';

// Icons
import { Play } from 'lucide-react';

interface WrappedBannerProps {
  year: number;
  onOpen: () => void;
}

/** Seasonal entry point to the Wrapped story, one row above the dashboard. */
export function WrappedBanner({ year, onOpen }: WrappedBannerProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative w-full mb-6 overflow-hidden rounded-2xl px-5 py-4 text-left flex items-center gap-4 active:scale-[0.99] transition-transform"
      style={{
        background:
          'linear-gradient(110deg, #16a34a 0%, #22c55e 30%, #f97316 65%, #6366f1 100%)',
      }}
    >
      <div
        className="absolute -right-6 -top-10 w-40 h-40 rounded-full bg-white/20 blur-2xl animate-wrapped-drift pointer-events-none"
        aria-hidden
      />
      <div className="relative min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-black/70">
          {year} Wrapped
        </div>
        <div className="font-display text-lg sm:text-xl font-bold text-black leading-tight">
          Your year of reps is ready
        </div>
      </div>
      <span className="relative flex-shrink-0 h-11 px-4 rounded-full bg-black text-white font-semibold text-sm flex items-center gap-1.5 group-hover:bg-black/85 transition-colors">
        <Play className="w-4 h-4" fill="currentColor" />
        Play
      </span>
    </button>
  );
}
