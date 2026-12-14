import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

interface ProductLoopProps {
  slug: string;
  label: string;
  priority?: boolean;
  className?: string;
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ProductLoop({ slug, label, priority = false, className }: ProductLoopProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [userPaused, setUserPaused] = useState(prefersReducedMotion);
  const [inView, setInView] = useState(priority);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
      setUserPaused(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { threshold: 0.2 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const active = inView && !userPaused;

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (active) {
      const playback = video.play();
      if (playback) {
        void playback.catch(() => setUserPaused(true));
      }
    } else {
      video.pause();
    }
  }, [active]);

  const playing = active;

  return (
    <div
      ref={containerRef}
      className={cn('group/loop relative cursor-pointer overflow-hidden', className)}
      onClick={() => setUserPaused((paused) => !paused)}
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        muted
        loop
        playsInline
        preload={priority ? 'metadata' : 'none'}
        poster={`/landing/${slug}.webp`}
        aria-label={`${label}${reducedMotion && userPaused ? ' (detenido)' : ''}`}
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        <source src={`/landing/${slug}.webm`} type="video/webm" />
        <source src={`/landing/${slug}.mp4`} type="video/mp4" />
      </video>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setUserPaused((paused) => !paused);
        }}
        aria-label={playing ? `Pausar video: ${label}` : `Reproducir video: ${label}`}
        className={cn(
          'absolute right-3 bottom-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/30 bg-[#241e4e]/75 text-white shadow-lg backdrop-blur-md transition hover:bg-[#241e4e] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#241e4e] focus-visible:outline-none',
          playing
            ? 'opacity-0 group-hover/loop:opacity-100 focus-visible:opacity-100'
            : 'opacity-100',
        )}
      >
        {playing ? (
          <Pause className="size-3.5" fill="currentColor" aria-hidden="true" />
        ) : (
          <Play className="size-3.5 translate-x-px" fill="currentColor" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
