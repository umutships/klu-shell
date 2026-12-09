import type { Lang, LessonTranslation, LevelTranslation, CommandDocTranslation } from './types';
import type { Lesson, Level } from '../lessons/types';
import type { CheatCategory } from '../cheatsheet/data';
import type { ExploreTool } from '../explore/data';
import type { GitIntroData } from '../git/intro';
import type { CommandDefinition } from '../core/shell/types';
import { localizeFixtureText, localizeTaskCheck } from './fixtureLocale';

type EnglishContent = {
  EN_LESSONS: typeof import('./content/en/lessons').EN_LESSONS;
  EN_LEVELS: typeof import('./content/en/lessons').EN_LEVELS;
  EN_LESSON_EXTENSIONS: typeof import('./content/en/lessons').EN_LESSON_EXTENSIONS;
  EN_LESSON_EXAMPLES: typeof import('./content/en/lessons').EN_LESSON_EXAMPLES;
  EN_GIT_LESSONS: typeof import('./content/en/gitLessons').EN_GIT_LESSONS;
  EN_GIT_LEVELS: typeof import('./content/en/gitLessons').EN_GIT_LEVELS;
  EN_CHEAT_SHEET: typeof import('./content/en/cheatsheet').EN_CHEAT_SHEET;
  EN_EXPLORE_TOOLS: typeof import('./content/en/explore').EN_EXPLORE_TOOLS;
  EN_GIT_INTRO: typeof import('./content/en/gitIntro').EN_GIT_INTRO;
  EN_COMMAND_DOCS: typeof import('./content/en/commandDocs').EN_COMMAND_DOCS;
};

let english: EnglishContent | undefined;

export function setEnglishContent(content: EnglishContent): void {
  english = content;
}

const emptyEnglish = {
  EN_LESSONS: {}, EN_LEVELS: {}, EN_LESSON_EXTENSIONS: {}, EN_LESSON_EXAMPLES: {},
  EN_GIT_LESSONS: {}, EN_GIT_LEVELS: {}, EN_CHEAT_SHEET: [], EN_EXPLORE_TOOLS: {},
  EN_GIT_INTRO: {}, EN_COMMAND_DOCS: {},
} as unknown as EnglishContent;

function en(): EnglishContent {
  return english ?? emptyEnglish;
}

export function localizeLesson(lesson: Lesson, lang: Lang, isGit = false): Lesson {
  if (lang === 'tr') return lesson;

  const content = en();
  const overlayMap = isGit ? content.EN_GIT_LESSONS : content.EN_LESSONS;
  const overlay: LessonTranslation | undefined = overlayMap[lesson.id];

  const localizedTasks = lesson.tasks.map((task) => {
    const taskOverlay = overlay?.tasks?.[task.id];
    if (!taskOverlay) {
      const solution = localizeFixtureText(task.solution.trim(), lang);
      return {
        ...task,
        description: solution
          ? `Run \`${solution}\` to complete this task.`
          : 'Complete the task using the commands covered in this lesson.',
        hints: solution ? [`Try running \`${solution}\`.`] : ['Review the lesson examples and try the relevant command.'],
        solution,
        check: localizeTaskCheck(task.check, lang),
      };
    }
    return {
      ...task,
      description: localizeFixtureText(taskOverlay.description ?? task.description, lang),
      hints: (taskOverlay.hints ?? task.hints).map((hint) => localizeFixtureText(hint, lang)),
      solution: localizeFixtureText(taskOverlay.solution ?? task.solution, lang),
      check: localizeTaskCheck(task.check, lang),
    };
  });

  return {
    ...lesson,
    title: localizeFixtureText(overlay?.title ?? lesson.title, lang),
    summary: localizeFixtureText(overlay?.summary ?? lesson.summary, lang),
    content: localizeFixtureText([overlay?.content, content.EN_LESSON_EXTENSIONS[lesson.id]].filter(Boolean).join('\n\n') || lesson.content, lang),
    examples: (overlay?.examples ?? content.EN_LESSON_EXAMPLES[lesson.id] ?? lesson.examples).map((example) => localizeFixtureText(example, lang)),
    tasks: localizedTasks,
  };
}

export function localizeLevel(level: Level, lang: Lang, isGit = false): Level {
  if (lang === 'tr') return level;

  const content = en();
  const levelOverlayMap = isGit ? content.EN_GIT_LEVELS : content.EN_LEVELS;
  const overlay: LevelTranslation | undefined = levelOverlayMap[level.id];

  return {
    ...level,
    title: overlay?.title ?? level.title,
    description: overlay?.description ?? level.description,
    lessons: level.lessons.map((lesson) => localizeLesson(lesson, lang, isGit)),
  };
}

export function localizeLevels(levels: Level[], lang: Lang, isGit = false): Level[] {
  if (lang === 'tr') return levels;
  return levels.map((lvl) => localizeLevel(lvl, lang, isGit));
}

export function localizeCheatSheet(categories: CheatCategory[], lang: Lang): CheatCategory[] {
  if (lang === 'tr') return categories;

  return categories.map((cat) => {
    const catOverlay = en().EN_CHEAT_SHEET.find((c) => c.titleTr === cat.title);
    if (!catOverlay) return cat;

    return {
      title: catOverlay.title ?? cat.title,
      items: cat.items.map((item) => {
        const itemOverlay = catOverlay.items?.[item.command];
        return {
          ...item,
          description: itemOverlay?.description ?? item.description,
          example: itemOverlay?.example ?? localizeFixtureText(item.example, lang),
        };
      }),
    };
  });
}

export function localizeExplore(tools: ExploreTool[], lang: Lang): ExploreTool[] {
  if (lang === 'tr') return tools;

  return tools.map((tool) => {
    const overlay = en().EN_EXPLORE_TOOLS[tool.id];
    if (!overlay) return tool;

    return {
      ...tool,
      exampleCommand: localizeFixtureText(tool.exampleCommand, lang),
      exampleOutput: localizeFixtureText(tool.exampleOutput, lang),
      description: overlay.description ?? tool.description,
      warning: overlay.warning ?? tool.warning,
      tips: overlay.tips ?? tool.tips,
      summary: overlay.summary ?? tool.summary,
      install: {
        ...tool.install,
        note: overlay.installNote ?? tool.install.note,
      },
    };
  });
}

export function localizeGitIntro(data: GitIntroData, lang: Lang): GitIntroData {
  if (lang === 'tr') return data;
  const overlay = en().EN_GIT_INTRO;

  return {
    header: {
      badge: overlay.header?.badge ?? data.header.badge,
      title: overlay.header?.title ?? data.header.title,
      subtitle: overlay.header?.subtitle ?? data.header.subtitle,
    },
    whatIsGit: {
      title: overlay.whatIsGit?.title ?? data.whatIsGit.title,
      summary: overlay.whatIsGit?.summary ?? data.whatIsGit.summary,
      exampleFilename: overlay.whatIsGit?.exampleFilename ?? data.whatIsGit.exampleFilename,
      description: overlay.whatIsGit?.description ?? data.whatIsGit.description,
    },
    origin: {
      title: overlay.origin?.title ?? data.origin.title,
      year: overlay.origin?.year ?? data.origin.year,
      creator: overlay.origin?.creator ?? data.origin.creator,
      body: overlay.origin?.body ?? data.origin.body,
    },
    gitVsGithub: {
      title: overlay.gitVsGithub?.title ?? data.gitVsGithub.title,
      git: {
        name: overlay.gitVsGithub?.git?.name ?? data.gitVsGithub.git.name,
        desc: overlay.gitVsGithub?.git?.desc ?? data.gitVsGithub.git.desc,
      },
      github: {
        name: overlay.gitVsGithub?.github?.name ?? data.gitVsGithub.github.name,
        desc: overlay.gitVsGithub?.github?.desc ?? data.gitVsGithub.github.desc,
      },
    },
    threeAreas: {
      title: overlay.threeAreas?.title ?? data.threeAreas.title,
      subtitle: overlay.threeAreas?.subtitle ?? data.threeAreas.subtitle,
      areas: data.threeAreas.areas.map((area) => {
        const areaOverlays = overlay.threeAreas?.areas as Record<string, { name?: string; badge?: string; desc?: string }> | undefined;
        const aOverlay = areaOverlays?.[area.id];
        return {
          ...area,
          name: aOverlay?.name ?? area.name,
          badge: aOverlay?.badge ?? area.badge,
          desc: aOverlay?.desc ?? area.desc,
        };
      }),
    },
    prerequisites: {
      title: overlay.prerequisites?.title ?? data.prerequisites.title,
      body: overlay.prerequisites?.body ?? data.prerequisites.body,
      tip: overlay.prerequisites?.tip ?? data.prerequisites.tip,
    },
    curriculum: {
      title: overlay.curriculum?.title ?? data.curriculum.title,
      subtitle: overlay.curriculum?.subtitle ?? data.curriculum.subtitle,
      topics: data.curriculum.topics.map((t) => {
        const topicOverlays = overlay.curriculum?.topics as Record<string, {
          level?: string;
          title?: string;
          description?: string;
          status?: GitIntroData['curriculum']['topics'][number]['status'];
        }> | undefined;
        const tOverlay = topicOverlays?.[t.id];
        return {
          ...t,
          level: tOverlay?.level ?? t.level,
          title: tOverlay?.title ?? t.title,
          description: tOverlay?.description ?? t.description,
          status: tOverlay?.status ?? t.status,
        };
      }),
    },
  };
}

export function getCommandDoc(cmd: CommandDefinition, lang: Lang): { summary: string; usage: string; manPage?: string } {
  if (lang === 'tr') {
    return { summary: cmd.summary, usage: cmd.usage, manPage: cmd.manPage };
  }
  const overlay: CommandDocTranslation | undefined = en().EN_COMMAND_DOCS[cmd.name];
  return {
    summary: overlay?.summary ?? cmd.summary,
    usage: overlay?.usage ?? cmd.usage,
    manPage: overlay?.manPage ?? cmd.manPage,
  };
}
