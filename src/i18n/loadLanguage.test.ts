import { describe, expect, it } from 'vitest';
import { loadLanguageResources } from './loadLanguage';
import { translate } from './translate';
import { localizeLesson } from './localize';
import { ALL_LESSONS } from '../lessons/content';

describe('selected language resource loading', () => {
  it('loads only the Turkish dictionary when Turkish is selected', async () => {
    await loadLanguageResources('tr');
    expect(translate('tr', 'modes.lessons')).toBe('Dersler');
    expect(translate('en', 'modes.lessons')).toBe('modes.lessons');
  });

  it('loads English dictionary and overlays on demand', async () => {
    await loadLanguageResources('en');
    expect(translate('en', 'modes.lessons')).toBe('Lessons');
    expect(localizeLesson(ALL_LESSONS[0], 'en').title).not.toBe(ALL_LESSONS[0].title);
  });
});
