import { Check, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState, type ReactNode } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ApiError } from '@/features/auth/auth-api';
import { ChoiceExercise } from '@/features/learning/exercises/choice-exercise';
import { MatchPairsExercise } from '@/features/learning/exercises/match-pairs-exercise';
import { WordBankExercise } from '@/features/learning/exercises/word-bank-exercise';
import { ExerciseFeedbackSheet } from '@/features/learning/exercise-feedback';
import { questionVariants, spring } from '@/features/learning/motion';
import { seededShuffle } from '@/features/learning/shuffle';
import {
  isChoiceContent,
  isMatchPairsContent,
  isWordBankContent,
} from '@/features/learning/types';
import type { ExerciseContent, MatchPairAnswer } from '@/features/learning/types';
import { playCelebrate, playCorrect, playIncorrect } from '@/lib/audio/sfx';
import { cn } from '@/lib/utils';

import type {
  LibraryAnswerPayload,
  LibraryCheckResult,
  LibraryFeedback,
  LibraryQuestionView,
  LibraryQuizResult,
} from './types';

function questionLabel(question: LibraryQuestionView, content: ExerciseContent) {
  if (isWordBankContent(content)) {
    return 'Ordenar frase';
  }

  if (isMatchPairsContent(content)) {
    return 'Emparejar';
  }

  return question.format === 'LISTEN_SELECT' ? 'Listening' : 'Opción múltiple';
}

function describeMissed(
  question: LibraryQuestionView,
  feedback: LibraryFeedback,
): { selected: string | null; correct: string | null } {
  const content = question.content;

  if (isWordBankContent(content)) {
    const textOf = (ids: string[] | null | undefined) =>
      ids && ids.length > 0
        ? ids.map((id) => content.words.find((word) => word.id === id)?.text ?? id).join(' ')
        : null;

    return {
      selected: textOf(feedback.firstSelectedWords),
      correct: textOf(feedback.correctWords),
    };
  }

  if (isMatchPairsContent(content)) {
    const describe = (match: MatchPairAnswer) => {
      const left = content.pairs.find((pair) => pair.id === match.leftId)?.left;
      const right = content.pairs.find((pair) => pair.id === match.rightId)?.right;
      return `${left ?? match.leftId} → ${right ?? match.rightId}`;
    };

    return {
      selected: feedback.firstSelectedMatches?.map(describe).join(' · ') ?? null,
      correct: feedback.correctMatches?.map(describe).join(' · ') ?? null,
    };
  }

  if (isChoiceContent(content)) {
    return {
      selected: feedback.firstSelectedOptionId
        ? (content.options.find((option) => option.id === feedback.firstSelectedOptionId)
            ?.text ?? feedback.firstSelectedOptionId)
        : null,
      correct: feedback.correctOptionId
        ? (content.options.find((option) => option.id === feedback.correctOptionId)?.text ??
          feedback.correctOptionId)
        : null,
    };
  }

  return { selected: null, correct: null };
}

export function LibraryQuizRunner({
  questions,
  checkAnswer,
  checkPending,
  complete,
  completePending,
  heading,
  allowRetry = true,
  renderSummaryActions,
}: {
  questions: LibraryQuestionView[];
  checkAnswer: (answer: LibraryAnswerPayload) => Promise<LibraryCheckResult>;
  checkPending: boolean;
  complete: (payload: {
    answers: LibraryAnswerPayload[];
    firstAnswers: LibraryAnswerPayload[];
  }) => Promise<LibraryQuizResult>;
  completePending: boolean;
  heading: string;
  allowRetry?: boolean;
  renderSummaryActions?: (result: LibraryQuizResult) => ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const [attempt, setAttempt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, LibraryAnswerPayload>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [selectedMatches, setSelectedMatches] = useState<MatchPairAnswer[]>([]);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; explanation: string | null } | null>(
    null,
  );
  const [phase, setPhase] = useState<'question' | 'summary'>('question');
  const [result, setResult] = useState<LibraryQuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const safeIndex = Math.min(currentIndex, Math.max(questions.length - 1, 0));
  const question = questions[safeIndex];

  const displayOptions = useMemo(() => {
    if (!question || !isChoiceContent(question.content)) {
      return [];
    }

    return seededShuffle(question.content.options, `${question.id}:${attempt}`);
  }, [attempt, question]);

  const bankWords = useMemo(() => {
    if (!question || !isWordBankContent(question.content)) {
      return [];
    }

    return seededShuffle(question.content.words, `${question.id}:${attempt}`);
  }, [attempt, question]);

  const rightPairs = useMemo(() => {
    if (!question || !isMatchPairsContent(question.content)) {
      return [];
    }

    return seededShuffle(question.content.pairs, `${question.id}:${attempt}`);
  }, [attempt, question]);

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetInputs() {
    setFeedback(null);
    setSelectedOption(null);
    setSelectedWords([]);
    setSelectedMatches([]);
    setError(null);
  }

  function resetQuiz() {
    setAttempt((value) => value + 1);
    setAnswers({});
    setCurrentIndex(0);
    resetInputs();
    setResult(null);
    setPhase('question');
    scrollTop();
  }

  async function submitAnswer(answer: {
    optionId?: string;
    words?: string[];
    matches?: MatchPairAnswer[];
  }) {
    if (!question || feedback || checkPending || completePending) {
      return;
    }

    setError(null);

    try {
      const response = await checkAnswer({ questionId: question.id, ...answer });
      const payload: LibraryAnswerPayload = { questionId: question.id, ...answer };

      setAnswers((current) => ({ ...current, [question.id]: payload }));
      setFeedback({ isCorrect: response.isCorrect, explanation: response.explanation });

      if (response.isCorrect) {
        playCorrect();
      } else {
        playIncorrect();
      }
    } catch (answerError) {
      resetInputs();
      setError(
        answerError instanceof ApiError
          ? answerError.message
          : 'No pudimos comprobar la respuesta.',
      );
    }
  }

  function handleToggleWord(wordId: string) {
    if (feedback || checkPending) {
      return;
    }

    setSelectedWords((current) =>
      current.includes(wordId)
        ? current.filter((id) => id !== wordId)
        : [...current, wordId],
    );
  }

  function handleMatch(leftId: string, rightId: string) {
    setSelectedMatches((current) => [
      ...current.filter((match) => match.leftId !== leftId && match.rightId !== rightId),
      { leftId, rightId },
    ]);
  }

  function handleUnmatch(leftId: string) {
    setSelectedMatches((current) => current.filter((match) => match.leftId !== leftId));
  }

  async function advance() {
    if (!feedback || completePending) {
      return;
    }

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((index) => index + 1);
      resetInputs();
      scrollTop();
      return;
    }

    setError(null);

    try {
      const submitted = Object.values(answers);
      const response = await complete({
        answers: submitted,
        firstAnswers: submitted,
      });

      setResult(response);
      setPhase('summary');
      playCelebrate();
      scrollTop();
    } catch (completeError) {
      setError(
        completeError instanceof ApiError
          ? completeError.message
          : 'No pudimos guardar el cuestionario.',
      );
    }
  }

  if (questions.length === 0) {
    return (
      <Alert>
        <AlertTitle>Este tema todavía no tiene preguntas</AlertTitle>
        <AlertDescription>
          Vuelve a la biblioteca y elige otro tema mientras preparamos el cuestionario.
        </AlertDescription>
      </Alert>
    );
  }

  if (phase === 'summary' && result) {
    const feedbackByQuestion = new Map(
      result.feedback.map((item) => [item.questionId, item]),
    );
    const missed = questions.flatMap((item) => {
      const itemFeedback = feedbackByQuestion.get(item.id);

      if (!itemFeedback || itemFeedback.firstIsCorrect !== false) {
        return [];
      }

      return [{ question: item, feedback: itemFeedback, ...describeMissed(item, itemFeedback) }];
    });

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Card
          className={cn(
            'overflow-hidden py-0',
            result.passed ? 'border-primary/20' : 'border-destructive/15',
          )}
        >
          <CardContent className="p-6 text-center sm:p-9">
            <span
              className={cn(
                'animate-pop mx-auto flex size-16 items-center justify-center rounded-full',
                result.passed
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-destructive/10 text-destructive',
              )}
            >
              {result.passed ? (
                <Check className="size-7" aria-hidden="true" />
              ) : (
                <RotateCcw className="size-7" aria-hidden="true" />
              )}
            </span>
            <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-2)] uppercase">
              {result.passed ? '¡Tema dominado!' : 'Sigue practicando'}
            </p>
            <h1 className="mt-2 font-display text-5xl font-bold tracking-[-0.04em]">
              {result.score}%
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              {result.passed
                ? `Acertaste ${result.correctCount} de ${result.totalCount}. Las preguntas falladas quedaron guardadas en Repaso.`
                : `Acertaste ${result.correctCount} de ${result.totalCount}. Necesitas un 80% para dominar el tema. Vuelve a leer o repite el cuestionario; tus errores ya están en Repaso.`}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
              {renderSummaryActions?.(result)}
              {allowRetry ? (
                <Button
                  type="button"
                  size="lg"
                  variant={result.passed ? 'outline' : 'default'}
                  onClick={resetQuiz}
                >
                  <RotateCcw aria-hidden="true" />
                  Repetir cuestionario
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
              Repasa lo que falló
            </h2>
            <Badge variant="outline">
              {missed.length} {missed.length === 1 ? 'pregunta' : 'preguntas'}
            </Badge>
          </div>

          {missed.length === 0 ? (
            <Card className="py-0">
              <CardContent className="p-5 text-sm leading-relaxed text-muted-foreground">
                Sin errores. Sigue con el siguiente tema o pide práctica extra al tutor.
              </CardContent>
            </Card>
          ) : (
            missed.map(({ question: item, feedback: itemFeedback, selected, correct }) => (
              <Card key={item.id} className="py-0">
                <CardContent className="p-5">
                  <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                    {questionLabel(item, item.content)}
                  </p>
                  <p className="mt-1 font-bold">
                    {'question' in item.content
                      ? item.content.question
                      : item.content.prompt}
                  </p>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-xl bg-destructive/8 p-3">
                      <p className="text-[0.62rem] font-bold tracking-wide text-destructive/70 uppercase">
                        Tu respuesta
                      </p>
                      <p className="mt-1 font-semibold">{selected ?? 'Sin responder'}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-600/8 p-3">
                      <p className="text-[0.62rem] font-bold tracking-wide text-emerald-700/80 uppercase">
                        Correcta
                      </p>
                      <p className="mt-1 font-semibold">
                        {correct ?? itemFeedback.correctOptionId ?? '—'}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {itemFeedback.explanation}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    );
  }

  if (!question) {
    return null;
  }

  const total = questions.length;
  const answeredCount = safeIndex + (feedback ? 1 : 0);
  const progressPercent = Math.round((answeredCount / total) * 100);
  const isLast = safeIndex === total - 1;
  const content = question.content;
  const errorMessage = error;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{heading}</Badge>
        <span className="text-xs font-semibold text-muted-foreground">
          {safeIndex + 1} de {total}
        </span>
      </div>

      <div className="mt-4">
        <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={reducedMotion ? { duration: 0 } : spring}
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs font-bold text-muted-foreground">
          <span>
            Pregunta {safeIndex + 1} de {total}
          </span>
          <span>{progressPercent}%</span>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${attempt}-${safeIndex}-${question.id}`}
          variants={questionVariants}
          initial={reducedMotion ? false : 'enter'}
          animate="center"
          exit={reducedMotion ? undefined : 'exit'}
          className="mt-5"
        >
          <Card className="py-0">
            <CardContent className="p-5 sm:p-7">
              <div className="rounded-2xl border border-border bg-background/60 p-5 text-center sm:p-7">
                <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">
                  {questionLabel(question, content)}
                </span>
                {!isMatchPairsContent(content) ? (
                  <p className="mt-4 text-sm font-semibold text-muted-foreground">
                    {content.prompt}
                  </p>
                ) : null}
                {'question' in content && content.question ? (
                  <h1 className="mt-2 font-display text-2xl leading-snug font-bold tracking-[-0.02em] text-balance sm:text-3xl">
                    {content.question}
                  </h1>
                ) : null}
              </div>

              <div className="mt-5">
                {isChoiceContent(content) ? (
                  <ChoiceExercise
                    content={content}
                    format={question.format}
                    options={displayOptions}
                    selectedOption={selectedOption}
                    feedback={feedback}
                    checking={checkPending}
                    audioSource="tts"
                    onSelect={(optionId) => {
                      setSelectedOption(optionId);
                      void submitAnswer({ optionId });
                    }}
                  />
                ) : null}

                {isWordBankContent(content) ? (
                  <WordBankExercise
                    words={bankWords}
                    selectedWords={selectedWords}
                    disabled={Boolean(feedback) || checkPending}
                    checking={checkPending}
                    onToggle={handleToggleWord}
                    onCheck={() => void submitAnswer({ words: selectedWords })}
                  />
                ) : null}

                {isMatchPairsContent(content) ? (
                  <MatchPairsExercise
                    content={content}
                    rightPairs={rightPairs}
                    selectedMatches={selectedMatches}
                    disabled={Boolean(feedback) || checkPending}
                    checking={checkPending}
                    feedback={feedback}
                    onMatch={handleMatch}
                    onUnmatch={handleUnmatch}
                    onCheck={() => void submitAnswer({ matches: selectedMatches })}
                  />
                ) : null}
              </div>

              {errorMessage ? (
                <Alert variant="destructive" className="mt-4">
                  <AlertTitle>No pudimos comprobar la respuesta</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {feedback ? (
          <ExerciseFeedbackSheet
            variant={feedback.isCorrect ? 'correct' : 'incorrect'}
            title={feedback.isCorrect ? '¡Bien!' : 'Casi'}
            description={
              feedback.isCorrect
                ? (feedback.explanation ?? 'Correcto. Sigue con la siguiente.')
                : 'No te mostramos la respuesta todavía. Al final del cuestionario la repasamos.'
            }
            continueLabel={isLast ? 'Ver resultados' : 'Continuar'}
            onContinue={() => void advance()}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
