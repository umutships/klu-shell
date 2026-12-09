import { describe, expect, it } from 'vitest';
import { loadLessonData } from './load';

describe('lazy curriculum loading', () => {
  it('loads the full ordered curriculum and resolves saved lesson IDs', async () => {
    const content = await loadLessonData();
    expect(content.ALL_LESSONS.length).toBeGreaterThan(0);
    expect(content.LEVELS.map((level) => level.id)).toEqual(['level-0', 'level-1', 'level-2', 'level-3']);
    const savedLessonId = content.ALL_LESSONS.at(-1)!.id;
    expect(content.findLesson(savedLessonId)?.lesson.id).toBe(savedLessonId);
  });
});
