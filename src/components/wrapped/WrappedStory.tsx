'use client';

// React/Next.js
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Components
import { SlideBlobs, WrappedSlide, getSlideIds, slideTheme } from './WrappedSlides';

// Utils/Helpers
import { haptic } from '@/lib/haptics';
import type { WrappedData } from '@/lib/wrapped';

// Icons
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface WrappedStoryProps {
  data: WrappedData;
  name: string;
  onClose: () => void;
}

const SLIDE_MS = 6000;
/** A press shorter than this is a tap (navigate); longer is a hold (pause). */
const TAP_MS = 280;

export function WrappedStory({ data, name, onClose }: WrappedStoryProps) {
  const slides = useMemo(() => getSlideIds(data), [data]);
  const lastIndex = slides.length - 1;
  const [index, setIndex] = useState(0);
  // Bumped by "watch again" so the first card remounts and replays.
  const [round, setRound] = useState(0);

  const frameRef = useRef<HTMLDivElement>(null);
  const activeBarRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const pressStartRef = useRef(0);

  const next = useCallback(() => {
    setIndex((current) => Math.min(current + 1, lastIndex));
  }, [lastIndex]);

  const prev = useCallback(() => {
    setIndex((current) => Math.max(current - 1, 0));
  }, []);

  const replay = useCallback(() => {
    haptic('tap');
    setIndex(0);
    setRound((value) => value + 1);
  }, []);

  // Progress of the current card. The bar is written straight to the DOM so
  // the card itself does not re-render sixty times a second.
  useEffect(() => {
    const bar = activeBarRef.current;
    if (index === lastIndex) {
      if (bar) bar.style.width = '100%';
      return;
    }

    let elapsed = 0;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      if (!pausedRef.current) elapsed += now - last;
      last = now;
      const progress = Math.min(1, elapsed / SLIDE_MS);
      if (bar) bar.style.width = `${progress * 100}%`;
      if (progress >= 1) {
        next();
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index, lastIndex, next, round]);

  // Keys go to the story only: in the capture phase, so the dashboard's own
  // shortcuts (Enter adds reps, digits type into the counter) stay quiet.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        next();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [next, prev, onClose]);

  // The page behind does not scroll (or show its scrollbar) while the story is open.
  useEffect(() => {
    const html = document.documentElement;
    const previousHtml = html.style.overflow;
    const previousBody = document.body.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previousHtml;
      document.body.style.overflow = previousBody;
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent) => {
    pressStartRef.current = performance.now();
    pausedRef.current = true;
    try {
      // Keep the release on the frame even if the finger slides off it.
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // Not every pointer can be captured; the hold still works without it.
    }
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    pausedRef.current = false;
    if (performance.now() - pressStartRef.current > TAP_MS) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    haptic('tap');
    if (event.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };

  const releasePause = () => {
    pausedRef.current = false;
  };

  const id = slides[index];
  const theme = slideTheme(id, data);
  const stopPress = {
    onPointerDown: (event: React.PointerEvent) => event.stopPropagation(),
    onPointerUp: (event: React.PointerEvent) => event.stopPropagation(),
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center sm:gap-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${data.year} Wrapped`}
    >
      <button
        type="button"
        onClick={prev}
        disabled={index === 0}
        aria-label="Previous card"
        className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-0 items-center justify-center text-white transition-all"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <div
        ref={frameRef}
        className="relative w-full h-full sm:h-[min(92vh,880px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] overflow-hidden select-none touch-none transition-[background] duration-500"
        style={{ background: theme.background, color: theme.text }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={releasePause}
        onPointerLeave={releasePause}
      >
        <SlideBlobs key={`blobs-${id}`} colors={theme.blobs} />

        {/* Progress bars and close */}
        <div className="absolute top-0 inset-x-0 z-10 px-4 pt-[max(12px,env(safe-area-inset-top))]">
          <div className="flex gap-1">
            {slides.map((slideId, i) => (
              <div
                key={slideId}
                className="h-[3px] flex-1 rounded-full overflow-hidden"
                style={{ background: `${theme.text}4d` }}
              >
                <div
                  // Remount when a bar changes role, so a width the timer wrote
                  // into the DOM never lingers on a bar going back to empty.
                  key={i < index ? 'done' : i === index ? `active-${round}` : 'todo'}
                  ref={i === index ? activeBarRef : undefined}
                  className="h-full"
                  style={{ width: i < index ? '100%' : '0%', background: theme.text }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
              {data.year} Wrapped
            </span>
            <button
              type="button"
              onClick={onClose}
              {...stopPress}
              aria-label="Close"
              className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* The card. Keyed so its animations replay each time it is shown. */}
        <div
          key={`${round}-${id}`}
          className={`relative h-full px-7 pb-[max(24px,env(safe-area-inset-bottom))] flex flex-col ${
            // The board is the fullest card; it starts higher so it fits a small phone.
            id === 'board' ? 'pt-[84px]' : 'pt-24 justify-center'
          }`}
        >
          <WrappedSlide id={id} data={data} name={name} onReplay={replay} />
        </div>

        {index === 0 && (
          <div className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] inset-x-0 text-center text-xs opacity-50 pointer-events-none sm:hidden">
            Tap to continue · hold to pause
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={next}
        disabled={index === lastIndex}
        aria-label="Next card"
        className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-0 items-center justify-center text-white transition-all"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
