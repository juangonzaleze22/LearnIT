import { useEffect, useId, useRef, useState } from 'react';
import { Play } from 'lucide-react';

import { Alert, AlertDescription } from '@/components/ui/alert';

interface YTPlayer {
  destroy: () => void;
  getCurrentTime: () => number;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      playerVars: Record<string, number | string>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise((resolve, reject) => {
    const existingHandler = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      existingHandler?.();

      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API unavailable'));
      }
    };

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => reject(new Error('YouTube API failed to load'));
    document.head.appendChild(script);

    window.setTimeout(() => {
      if (!window.YT?.Player) {
        reject(new Error('YouTube API timeout'));
      }
    }, 12_000);
  });

  return youtubeApiPromise;
}

export function YouTubeScenePlayer({
  videoId,
  startSeconds,
  endSeconds,
  onPauseOrEnd,
  onProgress,
}: {
  videoId: string;
  startSeconds: number;
  endSeconds: number;
  onPauseOrEnd?: () => void;
  onProgress?: (seconds: number) => void;
}) {
  const containerId = `scene-${useId().replaceAll(':', '')}`;
  const playerRef = useRef<YTPlayer | null>(null);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const callbackRef = useRef(onPauseOrEnd);
  const progressRef = useRef(onProgress);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    callbackRef.current = onPauseOrEnd;
    progressRef.current = onProgress;
  }, [onPauseOrEnd, onProgress]);

  useEffect(() => {
    let cancelled = false;

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) {
          return;
        }

        playerRef.current = new YT.Player(document.getElementById(containerId)!, {
          videoId,
          playerVars: {
            start: startSeconds,
            end: endSeconds,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            cc_load_policy: 1,
          },
          events: {
            onReady: () => setReady(true),
            onStateChange: (event) => {
              if (event.data === 0 || event.data === 2) {
                callbackRef.current?.();
              }
            },
            onError: () => setError('Este vídeo no está disponible para reproducción aquí.'),
          },
        });
        progressTimer.current = setInterval(() => {
          const time = playerRef.current?.getCurrentTime?.();

          if (typeof time === 'number') {
            progressRef.current?.(time);
          }
        }, 350);
      })
      .catch(() => {
        if (!cancelled) {
          setError('No pudimos cargar el reproductor de YouTube.');
        }
      });

    return () => {
      cancelled = true;

      if (progressTimer.current) {
        clearInterval(progressTimer.current);
        progressTimer.current = null;
      }

      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [containerId, endSeconds, startSeconds, videoId]);

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-2xl border bg-primary/10">
        <div id={containerId} className="h-full w-full" />
        {!ready && !error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-primary/95 text-primary-foreground">
            <Play className="size-7" aria-hidden="true" />
            <p className="text-sm font-semibold">Preparando la escena</p>
          </div>
        ) : null}
      </div>
      {error ? (
        <Alert className="mt-3">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
