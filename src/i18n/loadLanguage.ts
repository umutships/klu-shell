import type { Lang } from './types';
import { registerDictionary } from './translate';
import { setEnglishContent } from './localize';

const pendingLoads = new Map<Lang, Promise<void>>();

/** Fetch only the selected language dictionary and its associated content. */
export function loadLanguageResources(lang: Lang): Promise<void> {
  const cached = pendingLoads.get(lang);
  if (cached) return cached;

  const loading = lang === 'tr'
    ? import('./dictionaries/tr').then(({ tr }) => { registerDictionary('tr', tr); })
    : Promise.all([import('./dictionaries/en'), import('./content/en')]).then(([{ en }, content]) => {
        registerDictionary('en', en);
        setEnglishContent(content);
      });

  const retryable = loading.catch((error: unknown) => {
    pendingLoads.delete(lang);
    throw error;
  });
  pendingLoads.set(lang, retryable);
  return retryable;
}
