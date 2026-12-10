import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkPlus, Check, LoaderCircle, Square, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { lookupWord, saveWord, synthesizeSpeech } from './scene-api';
import { useSpeechPlayer } from './use-speech-player';

export function WordDialog({
  open,
  onOpenChange,
  term,
  sentence,
  sceneId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  term: string;
  sentence?: string;
  sceneId?: string;
}) {
  const lookup = useQuery({
    queryKey: ['vocabulary', 'lookup', term, sentence, sceneId],
    queryFn: () => lookupWord({ term, sentence, sceneId }),
    enabled: open && Boolean(term),
    staleTime: 5 * 60 * 1000,
  });
  const player = useSpeechPlayer();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const autoPlayed = useRef(false);

  async function handleSave() {
    if (!lookup.data || saving) {
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      await saveWord({
        term: lookup.data.lemma || lookup.data.term,
        translationEs: lookup.data.translationEs,
        ipa: lookup.data.ipa ?? undefined,
        sceneId,
      });
      setSaved(true);
    } catch {
      setSaveError('No pudimos guardar esta palabra.');
    } finally {
      setSaving(false);
    }
  }

  async function handleListen() {
    if (player.isSpeaking) {
      player.stop();
      return;
    }

    setListenError(null);
    setListening(true);

    try {
      const speech = await queryClient.fetchQuery({
        queryKey: ['voice', 'synthesize', term],
        queryFn: () => synthesizeSpeech(term),
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: 30 * 60 * 1000,
      });
      const started = await player.play(speech);

      if (!started) {
        setListenError('El navegador no pudo reproducir el audio.');
      }
    } catch {
      setListenError('No pudimos generar el audio de esta palabra.');
    } finally {
      setListening(false);
    }
  }

  useEffect(() => {
    if (autoPlayed.current) {
      return;
    }

    autoPlayed.current = true;
    void handleListen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{term}</DialogTitle>
          <DialogDescription>Palabra en el contexto de la escena</DialogDescription>
        </DialogHeader>

        {lookup.isPending ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Consultando significado…
          </div>
        ) : lookup.isError ? (
          <Alert variant="destructive">
            <AlertDescription>No pudimos consultar esta palabra.</AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-2xl">{lookup.data.lemma}</p>
                {lookup.data.ipa ? (
                  <span className="rounded-full bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                    {lookup.data.ipa}
                  </span>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleListen()}
                  disabled={listening}
                >
                  {listening ? (
                    <Spinner />
                  ) : player.isSpeaking ? (
                    <Square className="fill-current" aria-hidden="true" />
                  ) : (
                    <Volume2 aria-hidden="true" />
                  )}
                  {player.isSpeaking ? 'Detener' : 'Escuchar'}
                </Button>
              </div>
              <p className="mt-2 text-base font-semibold">{lookup.data.translationEs}</p>
              {sentence ? (
                <p className="mt-2 text-sm italic leading-relaxed text-muted-foreground">
                  “{sentence}”
                </p>
              ) : null}
              {lookup.data.meaningEs ? (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {lookup.data.meaningEs}
                </p>
              ) : null}
            </div>

            {lookup.data.exampleEn ? (
              <div className="rounded-xl bg-muted/70 p-3.5 text-sm leading-relaxed">
                <span className="text-[0.65rem] font-bold tracking-wider text-muted-foreground uppercase">
                  Ejemplo
                </span>
                <p className="mt-1.5">{lookup.data.exampleEn}</p>
              </div>
            ) : null}

            {listenError ? (
              <Alert variant="destructive">
                <AlertDescription>{listenError}</AlertDescription>
              </Alert>
            ) : null}

            {saveError ? (
              <Alert variant="destructive">
                <AlertDescription>{saveError}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              type="button"
              className="w-full"
              onClick={() => void handleSave()}
              disabled={saving || saved}
            >
              {saving ? (
                <Spinner />
              ) : saved ? (
                <Check aria-hidden="true" />
              ) : (
                <BookmarkPlus aria-hidden="true" />
              )}
              {saved ? 'Guardada' : 'Guardar palabra'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
