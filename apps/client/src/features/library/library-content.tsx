import { AlertTriangle, Lightbulb, Volume2, X } from 'lucide-react';

import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import type { LibraryBlock, LibraryContent, LibraryExample } from './types';
import { useExampleSpeech } from './use-example-speech';

export function SpokenExample({ example }: { example: LibraryExample }) {
  const speech = useExampleSpeech();
  const loading = speech.loadingText === example.en;
  const active = speech.activeText === example.en && speech.isSpeaking;

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-background/60 p-3.5">
      <button
        type="button"
        onClick={() => void speech.speak(example.en)}
        disabled={Boolean(speech.loadingText) && !loading}
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50',
          active
            ? 'bg-accent text-accent-foreground'
            : 'bg-primary text-primary-foreground hover:bg-primary/90',
        )}
        aria-label={active ? `Detener audio: ${example.en}` : `Escuchar: ${example.en}`}
      >
        {loading ? <Spinner /> : <Volume2 className="size-4" aria-hidden="true" />}
      </button>
      <div className="min-w-0">
        <p className="font-bold text-foreground">{example.en}</p>
        <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
          {example.es}
        </p>
        <p className="mt-1.5 font-mono text-xs font-semibold text-primary">
          {example.ipa}
        </p>
        {example.note ? (
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {example.note}
          </p>
        ) : null}
        {speech.error ? (
          <p className="mt-1.5 text-xs font-semibold text-destructive">{speech.error}</p>
        ) : null}
      </div>
    </div>
  );
}

function BlockTitle({ title }: { title?: string }) {
  if (!title) {
    return null;
  }

  return (
    <h2 className="font-display text-2xl leading-tight font-semibold tracking-[-0.02em]">
      {title}
    </h2>
  );
}

export function LibraryBlockView({ block }: { block: LibraryBlock }) {
  switch (block.kind) {
    case 'concept':
      return (
        <section className="space-y-2">
          <BlockTitle title={block.title} />
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {block.text}
          </p>
        </section>
      );
    case 'rule':
      return (
        <section className="space-y-2">
          <BlockTitle title={block.title} />
          <div className="rounded-2xl border border-primary/20 bg-secondary/70 p-4">
            <p className="font-display text-xl leading-snug font-semibold text-secondary-foreground">
              {block.formula}
            </p>
            {block.detail ? (
              <p className="mt-2 text-sm leading-relaxed text-secondary-foreground/80">
                {block.detail}
              </p>
            ) : null}
          </div>
        </section>
      );
    case 'table':
      return (
        <section className="space-y-3">
          <BlockTitle title={block.title} />
          <div className="hidden overflow-x-auto rounded-2xl border border-border sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-secondary/70 text-secondary-foreground">
                <tr>
                  {block.headers.map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="px-4 py-3 text-[0.68rem] font-extrabold tracking-wide uppercase"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, rowIndex) => (
                  <tr
                    key={`${rowIndex}-${row.join('|')}`}
                    className="border-t border-border/70"
                  >
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`${cellIndex}-${cell}`}
                        className={cn(
                          'px-4 py-3 align-top font-semibold',
                          cellIndex === 0 ? 'text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2.5 sm:hidden">
            {block.rows.map((row, rowIndex) => (
              <div
                key={`${rowIndex}-${row.join('|')}`}
                className="rounded-2xl border border-border bg-card p-4"
              >
                <p className="font-display text-base leading-snug font-semibold text-foreground">
                  {row[0]}
                </p>
                {row.length > 1 ? (
                  <dl className="mt-3 space-y-2">
                    {row.slice(1).map((cell, cellIndex) => {
                      const header = block.headers[cellIndex + 1];
                      return (
                        <div
                          key={`${cellIndex}-${cell}`}
                          className="border-t border-border/70 pt-2"
                        >
                          {header ? (
                            <dt className="text-[0.6rem] font-extrabold tracking-wide text-secondary-foreground uppercase">
                              {header}
                            </dt>
                          ) : null}
                          <dd className="mt-0.5 text-sm leading-snug font-semibold text-muted-foreground">
                            {cell}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      );
    case 'examples':
      return (
        <section className="space-y-3">
          <BlockTitle title={block.title} />
          <div className="grid gap-2.5">
            {block.items.map((example) => (
              <SpokenExample key={example.en} example={example} />
            ))}
          </div>
        </section>
      );
    case 'list':
      return (
        <section className="space-y-2">
          <BlockTitle title={block.title} />
          <ul className="space-y-2">
            {block.items.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
              >
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      );
    case 'tip':
      return (
        <aside className="flex items-start gap-3 rounded-2xl border border-chart-4/40 bg-[#fff7d6] p-4 text-[#5c4a12]">
          <Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm leading-relaxed font-semibold">{block.text}</p>
        </aside>
      );
    case 'mistake':
      return (
        <section className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 font-bold text-destructive">
                  <X className="size-3.5" aria-hidden="true" />
                  {block.wrong}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-2.5 py-1 font-bold text-emerald-700">
                  {block.right}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {block.note}
              </p>
            </div>
          </div>
        </section>
      );
  }
}

export function LibraryContentSections({ content }: { content: LibraryContent }) {
  return (
    <div className="space-y-7">
      <p className="text-sm leading-relaxed font-semibold text-muted-foreground sm:text-base">
        {content.intro}
      </p>
      {content.blocks.map((block, index) => (
        <LibraryBlockView key={`${block.kind}-${index}`} block={block} />
      ))}
    </div>
  );
}
