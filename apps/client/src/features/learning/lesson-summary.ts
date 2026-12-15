import {
  isChoiceContent,
  isMatchPairsContent,
  isWordBankContent,
} from './types';
import type {
  CompleteLessonResult,
  LessonActivityView,
  MatchPairAnswer,
} from './types';

export interface MissedAnswer {
  item: LessonActivityView;
  feedback: CompleteLessonResult['feedback'][number];
  selected: string | null;
  correct: string | null;
}

function describeMatch(
  content: { pairs: Array<{ id: string; left: string; right: string }> },
  match: MatchPairAnswer,
): string {
  const left = content.pairs.find((pair) => pair.id === match.leftId)?.left;
  const right = content.pairs.find((pair) => pair.id === match.rightId)?.right;
  return `${left ?? match.leftId} → ${right ?? match.rightId}`;
}

function resolveWordBank(
  content: { words: Array<{ id: string; text: string }> },
  ids: string[] | null | undefined,
): string | null {
  return (
    ids
      ?.map((id) => content.words.find((word) => word.id === id)?.text ?? id)
      .join(' ') || null
  );
}

function wordBankResult(
  content: { words: Array<{ id: string; text: string }> },
  feedback: CompleteLessonResult['feedback'][number],
) {
  return {
    selected: resolveWordBank(content, feedback.firstSelectedWords),
    correct: resolveWordBank(content, feedback.correctWords),
  };
}

function matchPairsResult(
  content: { pairs: Array<{ id: string; left: string; right: string }> },
  feedback: CompleteLessonResult['feedback'][number],
) {
  return {
    selected:
      feedback.firstSelectedMatches
        ?.map((match) => describeMatch(content, match))
        .join(' · ') || null,
    correct:
      feedback.correctMatches?.map((match) => describeMatch(content, match)).join(' · ') ||
      null,
  };
}

function choiceResult(
  content: { options: Array<{ id: string; text: string }> },
  feedback: CompleteLessonResult['feedback'][number],
) {
  const optionText = (id: string | null | undefined) =>
    id ? (content.options.find((option) => option.id === id)?.text ?? id) : null;

  return {
    selected: optionText(feedback.firstSelectedOptionId),
    correct: optionText(feedback.correctOptionId),
  };
}

function resolveSelectedAndCorrect(
  content: LessonActivityView['content'],
  feedback: CompleteLessonResult['feedback'][number],
): { selected: string | null; correct: string | null } {
  if (isWordBankContent(content)) {
    return wordBankResult(content, feedback);
  }

  if (isMatchPairsContent(content)) {
    return matchPairsResult(content, feedback);
  }

  if (isChoiceContent(content)) {
    return choiceResult(content, feedback);
  }

  return { selected: null, correct: null };
}

export function findMissedAnswers(
  result: CompleteLessonResult,
  activities: LessonActivityView[],
): MissedAnswer[] {
  const feedbackByActivity = new Map(
    result.feedback.map((item) => [item.activityId, item]),
  );

  return activities.flatMap((item) => {
    const feedback = feedbackByActivity.get(item.id);

    if (!feedback || feedback.firstIsCorrect !== false) {
      return [];
    }

    return [{ item, feedback, ...resolveSelectedAndCorrect(item.content, feedback) }];
  });
}
