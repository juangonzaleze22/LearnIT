import type { CefrLevel, ScenarioCategory } from '@prisma/client';

export interface ScenarioTermSeed {
  term: string;
  translationEs: string;
  ipa: string;
  noteEs: string;
}

export interface ScenarioSeed {
  slug: string;
  title: string;
  category: ScenarioCategory;
  cefrMin: CefrLevel;
  cefrMax: CefrLevel;
  contextEs: string;
  agentRole: string;
  openingLine: string;
  learningGoals: string[];
  terms: ScenarioTermSeed[];
}
