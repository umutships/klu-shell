import type { Lang } from './types';

type Dictionary = Record<string, unknown>;
const dictionaries: Partial<Record<Lang, Dictionary>> = {};

export function registerDictionary(lang: Lang, dictionary: Dictionary): void {
  dictionaries[lang] = dictionary;
}

function getNestedValue(obj: unknown, path: string): string | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const parts = path.split('.');
  let current: any = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(
  lang: Lang,
  key: string,
  params?: Record<string, string | number>,
): string {
  // 1. Try selected language
  const text = getNestedValue(dictionaries[lang], key);

  // 3. Fallback to key itself
  if (text === undefined) {
    return key;
  }

  // 4. Interpolate {param}
  if (params) {
    return text.replace(/\{(\w+)\}/g, (_, match) => {
      return match in params ? String(params[match]) : `{${match}}`;
    });
  }

  return text;
}
