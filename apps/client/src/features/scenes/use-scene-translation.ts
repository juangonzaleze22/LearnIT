import { useCallback, useEffect, useRef, useState } from 'react';

import { translateSceneText } from './scene-call-actions';

export function useSceneCallTranslation(activeText: string) {
  const [showTranslation, setShowTranslation] = useState(false);
  const [translation, setTranslation] = useState<{
    text: string;
    value: string;
  } | null>(null);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const translationCache = useRef(new Map<string, string>());

  const ensureTranslation = useCallback(async (text: string) => {
    if (!text.trim()) {
      return;
    }

    const cached = translationCache.current.get(text);

    if (cached) {
      setTranslation({ text, value: cached });
      setTranslationError(null);
      return;
    }

    setTranslationLoading(true);
    setTranslationError(null);

    try {
      const value = await translateSceneText(text, translationCache.current);
      setTranslation({ text, value });
    } catch {
      setTranslationError('No pudimos traducir este texto.');
    } finally {
      setTranslationLoading(false);
    }
  }, []);

  useEffect(() => {
    if (showTranslation && activeText) {
      void ensureTranslation(activeText);
    }
  }, [activeText, ensureTranslation, showTranslation]);

  const toggleTranslation = useCallback(() => {
    setTranslationError(null);
    setShowTranslation((current) => !current);
  }, []);

  const resetTranslation = useCallback(() => {
    setShowTranslation(false);
    setTranslation(null);
    setTranslationError(null);
  }, []);

  const currentTranslation = translation?.text === activeText ? translation.value : null;

  return {
    showTranslation,
    translationLoading,
    translationError,
    currentTranslation,
    toggleTranslation,
    resetTranslation,
  };
}
