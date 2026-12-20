import type { Language } from '../../../types';
import type { CategoryFilter } from './learningModel';

type Copy = {
  subtitle: string; pathTitle: string; pathNote: string; stage: (n: number) => string; topics: string; stagesCount: (n: number) => string;
  booksCount: (n: number) => string; openTutor: string; toLibrary: string;
  librarySubtitle: string; langFilter: string; categoryFilter: string; langLabels: { all: string; ru: string; en: string; kz: string };
  categories: Record<CategoryFilter, string>; results: (n: number) => string; pages: string; reviewed: string; open: string; newTab: string;
  emptyTitle: string; emptyBody: string; reset: string; author: string; language: string; languageNames: { ru: string; en: string; kz: string };
};

const ru: Copy = {
  subtitle: 'Развивайте инженерные навыки последовательно: от основ к прикладной работе.',
  pathTitle: 'Учебный маршрут', pathNote: 'Маршрут — ориентир по темам. Прохождение этапов не отслеживается и не сохраняется.',
  stage: n => `Этап ${n}`, topics: 'Темы', stagesCount: n => `${n} этапов`, booksCount: n => `${n} материалов`,
  openTutor: 'Разобрать тему с ИИ-Тьютором', toLibrary: 'К библиотеке',
  librarySubtitle: 'Проверенные учебные материалы по базовым инженерным дисциплинам. Ссылки открываются во внешних источниках.',
  langFilter: 'Язык материалов', categoryFilter: 'Дисциплина', langLabels: { all: 'Все языки', ru: 'RU', en: 'EN', kz: 'KZ' },
  categories: { all: 'Все дисциплины', mechanical: 'Механика и сопромат', electrical: 'Электротехника и ТОЭ', robotics: 'Робототехника и ИИ' },
  results: n => `Найдено материалов: ${n}`, pages: 'стр.', reviewed: 'Проверенная ссылка', open: 'Открыть', newTab: 'откроется в новой вкладке',
  emptyTitle: 'Материалы не найдены', emptyBody: 'Выберите другой язык или дисциплину.', reset: 'Сбросить фильтры',
  author: 'Автор', language: 'Язык', languageNames: { ru: 'Русский', en: 'Английский', kz: 'Казахский' },
};

const kk: Copy = {
  subtitle: 'Инженерлік дағдыларды негізден қолданбалы жұмысқа дейін ретімен дамытыңыз.',
  pathTitle: 'Оқу бағыты', pathNote: 'Бағыт тақырыптар бойынша бағдар ғана. Кезеңдердің өтілуі бақыланбайды және сақталмайды.',
  stage: n => `${n}-кезең`, topics: 'Тақырыптар', stagesCount: n => `${n} кезең`, booksCount: n => `${n} материал`,
  openTutor: 'Тақырыпты ЖИ-Тьютормен талдау', toLibrary: 'Кітапханаға өту',
  librarySubtitle: 'Негізгі инженерлік пәндерге арналған тексерілген оқу материалдары. Сілтемелер сыртқы көздерде ашылады.',
  langFilter: 'Материал тілі', categoryFilter: 'Пән', langLabels: { all: 'Барлық тілдер', ru: 'RU', en: 'EN', kz: 'KZ' },
  categories: { all: 'Барлық пәндер', mechanical: 'Механика және материалдар кедергісі', electrical: 'Электртехника және тізбектер', robotics: 'Робототехника және ЖИ' },
  results: n => `Табылған материалдар: ${n}`, pages: 'бет', reviewed: 'Тексерілген сілтеме', open: 'Ашу', newTab: 'жаңа қойындыда ашылады',
  emptyTitle: 'Материалдар табылмады', emptyBody: 'Басқа тіл немесе пән сүзгісін таңдаңыз.', reset: 'Сүзгілерді тазалау',
  author: 'Автор', language: 'Тіл', languageNames: { ru: 'Орыс тілі', en: 'Ағылшын тілі', kz: 'Қазақ тілі' },
};

const en: Copy = {
  subtitle: 'Build engineering skills in sequence, from foundations to applied work.',
  pathTitle: 'Learning path', pathNote: 'The path is a topic guide. Stage completion is not tracked or saved.',
  stage: n => `Stage ${n}`, topics: 'Topics', stagesCount: n => `${n} stages`, booksCount: n => `${n} resources`,
  openTutor: 'Work through a topic with the AI Tutor', toLibrary: 'Go to the library',
  librarySubtitle: 'Reviewed learning resources for core engineering disciplines. Links open external sources.',
  langFilter: 'Resource language', categoryFilter: 'Discipline', langLabels: { all: 'All languages', ru: 'RU', en: 'EN', kz: 'KZ' },
  categories: { all: 'All disciplines', mechanical: 'Mechanics & strength of materials', electrical: 'Electrical engineering & circuits', robotics: 'Robotics & AI' },
  results: n => `${n} resources found`, pages: 'pages', reviewed: 'Reviewed link', open: 'Open', newTab: 'opens in a new tab',
  emptyTitle: 'No resources found', emptyBody: 'Try another language or discipline filter.', reset: 'Reset filters',
  author: 'Author', language: 'Language', languageNames: { ru: 'Russian', en: 'English', kz: 'Kazakh' },
};

export const LEARNING_COPY: Record<Language, Copy> = { ru, kk, en };
