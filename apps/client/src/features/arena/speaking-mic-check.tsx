import { Check, Mic, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';
import { cn } from '@/lib/utils';

type MicStatus = 'idle' | 'recording' | 'ok' | 'error';

function micStatusTitle(status: MicStatus): string {
  if (status === 'ok') {
    return 'Micrófono listo';
  }
  if (status === 'recording') {
    return 'Probando micrófono…';
  }
  if (status === 'error') {
    return 'Revisa tu micrófono';
  }
  return 'Prueba tu micrófono antes de jugar';
}

function micStatusTone(status: MicStatus): string {
  if (status === 'ok') {
    return 'bg-emerald-100 text-emerald-700';
  }
  if (status === 'error') {
    return 'bg-destructive/10 text-destructive';
  }
  return 'bg-secondary text-primary';
}

function MicStatusIcon({ status }: { status: MicStatus }) {
  if (status === 'ok') {
    return <Check className="size-4" aria-hidden="true" />;
  }
  if (status === 'error') {
    return <X className="size-4" aria-hidden="true" />;
  }
  return <Mic className="size-4" aria-hidden="true" />;
}

export function MicCheck() {
  const recorder = usePcmRecorder();
  const [status, setStatus] = useState<MicStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const stopRef = useRef(recorder.stop);

  useEffect(() => {
    stopRef.current = recorder.stop;
  }, [recorder.stop]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCheck() {
    if (status === 'recording') {
      return;
    }

    setMessage(null);
    const started = await recorder.start();

    if (!started.started) {
      setStatus('error');
      setMessage(started.error ?? 'No pudimos acceder al micrófono.');
      return;
    }

    setStatus('recording');
    timerRef.current = window.setTimeout(() => {
      void stopRef.current().then((blob) => {
        if (blob && blob.size > 44) {
          setStatus('ok');
          setMessage('Micrófono listo. Cuando quieras, marca “Listo”.');
        } else {
          setStatus('error');
          setMessage('No se escuchó nada. Revisa tu micrófono e inténtalo otra vez.');
        }
      });
    }, 1500);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-full',
            micStatusTone(status),
          )}
        >
          <MicStatusIcon status={status} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold">{micStatusTitle(status)}</p>
          <p className="text-[0.65rem] font-semibold text-muted-foreground">
            {message ?? 'Necesitamos permiso para grabar tu frase en cada ronda.'}
          </p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant={status === 'ok' ? 'secondary' : 'outline'}
        className="rounded-full"
        data-testid="speaking-mic-check"
        onClick={() => void handleCheck()}
        disabled={status === 'recording'}
      >
        {recorder.recording ? (
          <span className="size-3.5 animate-pulse rounded-full bg-destructive" />
        ) : (
          <Mic aria-hidden="true" />
        )}
        {status === 'ok' ? 'Probar de nuevo' : 'Probar micrófono'}
      </Button>
    </div>
  );
}
