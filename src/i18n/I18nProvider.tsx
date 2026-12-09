import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import type { Lang } from './types';
import { loadLang, saveLang, applyDocumentLanguage } from './storage';
import { translate } from './translate';
import { loadLanguageResources } from './loadLanguage';

export interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  isLoadingLanguage: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => loadLang());
  const [ready, setReady] = useState(false);
  const [isLoadingLanguage, setIsLoadingLanguage] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [failedLang, setFailedLang] = useState<Lang>(() => loadLang());
  const requestId = useRef(0);

  const loadAndApply = useCallback((nextLang: Lang) => {
    const id = ++requestId.current;
    setIsLoadingLanguage(true);
    setLoadError(false);
    void loadLanguageResources(nextLang).then(() => {
      if (id !== requestId.current) return;
      saveLang(nextLang);
      setLangState(nextLang);
      setReady(true);
      setIsLoadingLanguage(false);
    }).catch(() => {
      if (id !== requestId.current) return;
      setFailedLang(nextLang);
      setLoadError(true);
      setIsLoadingLanguage(false);
    });
  }, []);

  useEffect(() => {
    loadAndApply(lang);
    return () => { requestId.current++; };
    // Initial language is read once from storage. Later changes go through setLang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) applyDocumentLanguage(lang);
  }, [lang, ready]);

  const setLang = useCallback((nextLang: Lang) => {
    if (nextLang !== lang) loadAndApply(nextLang);
  }, [lang, loadAndApply]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      return translate(lang, key, params);
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t, isLoadingLanguage }), [lang, setLang, t, isLoadingLanguage]);

  if (!ready) {
    return <div className="view-loading" role={loadError ? 'alert' : 'status'}>
      {loadError ? <>Language resources could not be loaded. <button onClick={() => loadAndApply(failedLang)}>Retry</button></> : 'Loading language…'}
    </div>;
  }

  return <I18nContext.Provider value={value}>
    {loadError && <div className="view-loading" role="alert">Language change failed. <button onClick={() => loadAndApply(failedLang)}>Retry</button></div>}
    {children}
  </I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within a LanguageProvider');
  }
  return ctx;
}
