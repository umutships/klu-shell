import { createElement, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, useI18n } from './I18nProvider';
import { LANG_STORAGE_KEY } from './storage';

const mocked = vi.hoisted(() => ({ loadLanguageResources: vi.fn<(lang: 'tr' | 'en') => Promise<void>>() }));
vi.mock('./loadLanguage', () => ({ loadLanguageResources: mocked.loadLanguageResources }));

function Probe() {
  const { lang, setLang, isLoadingLanguage } = useI18n();
  return createElement('div', null,
    createElement('span', { 'data-testid': 'lang' }, lang),
    createElement('span', { 'data-testid': 'loading' }, String(isLoadingLanguage)),
    createElement('button', { onClick: () => setLang(lang === 'tr' ? 'en' : 'tr') }, 'switch'),
  );
}

describe('LanguageProvider resource loading', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    mocked.loadLanguageResources.mockReset();
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it('keeps the current language and UI visible until a switch finishes loading', async () => {
    let finishEnglish!: () => void;
    mocked.loadLanguageResources.mockImplementation((lang) => lang === 'tr'
      ? Promise.resolve()
      : new Promise<void>((resolve) => { finishEnglish = resolve; }));
    localStorage.setItem(LANG_STORAGE_KEY, 'tr');

    await act(async () => root.render(createElement(LanguageProvider, { children: createElement(Probe) })));
    await act(async () => {
      host.querySelector('button')!.click();
      await Promise.resolve();
    });
    expect(host.querySelector('[data-testid="lang"]')?.textContent).toBe('tr');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('tr');
    expect(host.querySelector('[data-testid="loading"]')?.textContent).toBe('true');

    await act(async () => finishEnglish());
    expect(host.querySelector('[data-testid="lang"]')?.textContent).toBe('en');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('en');
  });

  it('loads the saved language on startup after a page refresh', async () => {
    mocked.loadLanguageResources.mockResolvedValue(undefined);
    localStorage.setItem(LANG_STORAGE_KEY, 'en');
    await act(async () => root.render(createElement(LanguageProvider, { children: createElement(Probe) })));
    expect(mocked.loadLanguageResources).toHaveBeenCalledWith('en');
    expect(host.querySelector('[data-testid="lang"]')?.textContent).toBe('en');
  });

  it('keeps the old language and persisted preference after a dynamic import failure', async () => {
    mocked.loadLanguageResources.mockImplementation((lang) => lang === 'tr'
      ? Promise.resolve()
      : Promise.reject(new Error('chunk failed')));
    localStorage.setItem(LANG_STORAGE_KEY, 'tr');

    await act(async () => root.render(createElement(LanguageProvider, { children: createElement(Probe) })));
    await act(async () => {
      host.querySelector('button')!.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(host.querySelector('[data-testid="lang"]')?.textContent).toBe('tr');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('tr');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Language change failed');
    expect(host.querySelector('[data-testid="loading"]')?.textContent).toBe('false');
  });
});
