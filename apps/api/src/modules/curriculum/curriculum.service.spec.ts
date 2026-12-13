import { ActivityFormat, ActivityType, LessonStatus } from '@prisma/client';

import { CurriculumService, nextLessonsToUnlock } from './curriculum.service';

function buildService() {
  return new CurriculumService({} as never, {} as never);
}

function matchActivity(): any {
  return {
    id: 'activity-1',
    lessonId: 'lesson-1',
    code: 'a1-home-l1-a3',
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.MATCH_PAIRS,
    position: 3,
    content: {
      prompt: 'Une cada palabra con su significado.',
      pairs: [
        { id: 'p1', left: 'house', right: 'casa' },
        { id: 'p2', left: 'bed', right: 'cama' },
      ],
    },
    correctAnswer: {},
    explanation: 'Relaciona cada palabra con su significado.',
    createdAt: new Date(),
  };
}

function grade(activity: unknown, answer: unknown) {
  return (buildService() as any).gradeActivity(activity, answer) as {
    isCorrect: boolean;
  };
}

describe('CurriculumService · MATCH_PAIRS', () => {
  it('acepta un mapeo completo y correcto', () => {
    const result = grade(matchActivity(), {
      matches: [
        { leftId: 'p1', rightId: 'p1' },
        { leftId: 'p2', rightId: 'p2' },
      ],
    });

    expect(result.isCorrect).toBe(true);
  });

  it('rechaza un mapeo cruzado', () => {
    const result = grade(matchActivity(), {
      matches: [
        { leftId: 'p1', rightId: 'p2' },
        { leftId: 'p2', rightId: 'p1' },
      ],
    });

    expect(result.isCorrect).toBe(false);
  });

  it('rechaza un mapeo incompleto', () => {
    const result = grade(matchActivity(), {
      matches: [{ leftId: 'p1', rightId: 'p1' }],
    });

    expect(result.isCorrect).toBe(false);
  });
});

describe('nextLessonsToUnlock', () => {
  const lessons = [{ id: 'l1' }, { id: 'l2' }, { id: 'l3' }, { id: 'l4' }];

  it('desbloquea la lección siguiente a la última completada', () => {
    const status = new Map([
      ['l1', LessonStatus.COMPLETED],
      ['l2', LessonStatus.COMPLETED],
      ['l3', LessonStatus.COMPLETED],
      ['l4', LessonStatus.LOCKED],
    ]);

    expect(nextLessonsToUnlock(lessons, status)).toEqual(['l4']);
  });

  it('no cambia una lección que ya está desbloqueada', () => {
    const status = new Map([
      ['l1', LessonStatus.COMPLETED],
      ['l2', LessonStatus.UNLOCKED],
      ['l3', LessonStatus.LOCKED],
      ['l4', LessonStatus.LOCKED],
    ]);

    expect(nextLessonsToUnlock(lessons, status)).toEqual([]);
  });

  it('repara huecos en varios niveles', () => {
    const manyLessons = [
      { id: 'a1-l1' },
      { id: 'a1-l2' },
      { id: 'a1-l3' },
      { id: 'a1-l4' },
      { id: 'a2-l1' },
      { id: 'a2-l2' },
      { id: 'a2-l3' },
      { id: 'a2-l4' },
    ];
    const status = new Map([
      ['a1-l1', LessonStatus.COMPLETED],
      ['a1-l2', LessonStatus.COMPLETED],
      ['a1-l3', LessonStatus.COMPLETED],
      ['a1-l4', LessonStatus.LOCKED],
      ['a2-l1', LessonStatus.COMPLETED],
      ['a2-l2', LessonStatus.COMPLETED],
      ['a2-l3', LessonStatus.COMPLETED],
      ['a2-l4', LessonStatus.LOCKED],
    ]);

    expect(nextLessonsToUnlock(manyLessons, status)).toEqual(['a1-l4', 'a2-l4']);
  });

  it('no desbloquea nada después de la última lección', () => {
    const status = new Map([
      ['l1', LessonStatus.COMPLETED],
      ['l2', LessonStatus.COMPLETED],
      ['l3', LessonStatus.COMPLETED],
      ['l4', LessonStatus.COMPLETED],
    ]);

    expect(nextLessonsToUnlock(lessons, status)).toEqual([]);
  });
});
