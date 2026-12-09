/** Load the curriculum only when the lesson UI needs its data. */
export function loadLessonData() {
  return import('./index');
}
