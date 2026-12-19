import { Prisma, type PrismaClient } from '@prisma/client';

import { dailyLifeScenarios } from './daily-life';
import { foodScenarios } from './food';
import { greetingsScenarios } from './greetings';
import { schoolScenarios } from './school';
import { technologyScenarios } from './technology';
import type { ScenarioSeed, ScenarioTermSeed } from './types';
import { workScenarios } from './work';

export type { ScenarioSeed, ScenarioTermSeed };

export const scenarioSeeds: ScenarioSeed[] = [
  ...greetingsScenarios,
  ...dailyLifeScenarios,
  ...schoolScenarios,
  ...foodScenarios,
  ...workScenarios,
  ...technologyScenarios,
];

export async function seedScenarios(prisma: PrismaClient): Promise<number> {
  const slugs = scenarioSeeds.map((seed) => seed.slug);

  await prisma.seriesScene.deleteMany({
    where: { slug: { notIn: slugs } },
  });

  for (const seed of scenarioSeeds) {
    const data = {
      title: seed.title,
      category: seed.category,
      cefrMin: seed.cefrMin,
      cefrMax: seed.cefrMax,
      contextEs: seed.contextEs,
      agentName: 'Maya',
      agentRole: seed.agentRole,
      openingLine: seed.openingLine,
      learningGoals: seed.learningGoals satisfies Prisma.InputJsonValue,
      isPublished: true,
    };

    const scene = await prisma.seriesScene.upsert({
      where: { slug: seed.slug },
      update: data,
      create: { slug: seed.slug, ...data },
    });

    await prisma.sceneTerm.deleteMany({
      where: {
        sceneId: scene.id,
        term: { notIn: seed.terms.map((term) => term.term) },
      },
    });

    for (const [index, term] of seed.terms.entries()) {
      await prisma.sceneTerm.upsert({
        where: { sceneId_term: { sceneId: scene.id, term: term.term } },
        update: {
          translationEs: term.translationEs,
          ipa: term.ipa,
          noteEs: term.noteEs,
          position: index + 1,
        },
        create: {
          sceneId: scene.id,
          term: term.term,
          translationEs: term.translationEs,
          ipa: term.ipa,
          noteEs: term.noteEs,
          position: index + 1,
        },
      });
    }
  }

  return prisma.seriesScene.count();
}
