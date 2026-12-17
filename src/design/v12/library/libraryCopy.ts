import type { Language } from '../../../types';

/**
 * V12-only strings for Documents & Images. All existing messages (errors, statuses, limits, delete
 * texts) come from the legacy components through the controllers, so wording stays consistent.
 */
type Copy = {
  privateBadge: string; sections: string; documentsTab: string; imagesTab: string;
  dropHint: string; dropActive: string; uploadingFile: (name: string) => string;
  libraryMeter: (used: number, max: number) => string; meterLabel: string;
  summary: (ready: number, processing: number, failed: number) => string;
  processingNote: string; refresh: string; notReady: string; issueOcr: string;
  emptyAction: string; loadingList: string;
  viewLabel: string; grid: string; list: string; previewNote: string;
  select: (name: string) => string; deselect: (name: string) => string; selectedOf: (n: number) => string; selectHint: string;
  deleteNamed: (name: string) => string; attachNamed: (name: string) => string; close: string; formatLabel: string;
  guestTitle: string;
};

const ru: Copy = {
  privateBadge: 'Приватно', sections: 'Разделы библиотеки', documentsTab: 'Документы', imagesTab: 'Изображения',
  dropHint: 'или перетащите файл сюда', dropActive: 'Отпустите, чтобы загрузить', uploadingFile: name => `Загрузка «${name}»…`,
  libraryMeter: (used, max) => `${used} из ${max}`, meterLabel: 'Заполнено',
  summary: (r, p, f) => [`готово: ${r}`, p ? `обрабатывается: ${p}` : '', f ? `с ошибкой: ${f}` : ''].filter(Boolean).join(' · '),
  processingNote: 'Статус обработки обновится при следующей загрузке списка.', refresh: 'Обновить список', notReady: 'Доступно после обработки', issueOcr: 'В файле нет текстового слоя — загрузите PDF с текстом.',
  emptyAction: 'Выбрать файл', loadingList: 'Загрузка списка…',
  viewLabel: 'Вид списка', grid: 'Плитка', list: 'Список', previewNote: 'Превью не загружается: плитка показывает пропорции и размеры изображения.',
  select: name => `Выбрать «${name}» для AI Tutor`, deselect: name => `Снять выбор: «${name}»`, selectedOf: n => `Выбрано ${n} из 3`, selectHint: 'Выберите до трёх готовых изображений для одного запроса.',
  deleteNamed: name => `Удалить «${name}»`, attachNamed: name => `Добавить «${name}» в AI Tutor`, close: 'Закрыть', formatLabel: 'Формат',
  guestTitle: 'Частная библиотека доступна после входа',
};

const kk: Copy = {
  privateBadge: 'Құпия', sections: 'Кітапхана бөлімдері', documentsTab: 'Құжаттар', imagesTab: 'Суреттер',
  dropHint: 'немесе файлды осында сүйреңіз', dropActive: 'Жүктеу үшін жіберіңіз', uploadingFile: name => `«${name}» жүктелуде…`,
  libraryMeter: (used, max) => `${max} ішінен ${used}`, meterLabel: 'Толтырылды',
  summary: (r, p, f) => [`дайын: ${r}`, p ? `өңделуде: ${p}` : '', f ? `қатемен: ${f}` : ''].filter(Boolean).join(' · '),
  processingNote: 'Өңдеу күйі тізім келесі жүктелгенде жаңарады.', refresh: 'Тізімді жаңарту', notReady: 'Өңделгеннен кейін қолжетімді', issueOcr: 'Файлда мәтіндік қабат жоқ — мәтіні бар PDF жүктеңіз.',
  emptyAction: 'Файл таңдау', loadingList: 'Тізім жүктелуде…',
  viewLabel: 'Тізім түрі', grid: 'Тақта', list: 'Тізім', previewNote: 'Алдын ала көрініс жүктелмейді: тақта суреттің пропорциясы мен өлшемін көрсетеді.',
  select: name => `«${name}» суретін AI Tutor үшін таңдау`, deselect: name => `Таңдауды алу: «${name}»`, selectedOf: n => `3 ішінен ${n} таңдалды`, selectHint: 'Бір сұрауға үш дайын суретке дейін таңдаңыз.',
  deleteNamed: name => `«${name}» жою`, attachNamed: name => `«${name}» AI Tutor-ға қосу`, close: 'Жабу', formatLabel: 'Формат',
  guestTitle: 'Жеке кітапхана кіргеннен кейін қолжетімді',
};

const en: Copy = {
  privateBadge: 'Private', sections: 'Library sections', documentsTab: 'Documents', imagesTab: 'Images',
  dropHint: 'or drop a file here', dropActive: 'Release to upload', uploadingFile: name => `Uploading “${name}”…`,
  libraryMeter: (used, max) => `${used} of ${max}`, meterLabel: 'Used',
  summary: (r, p, f) => [`ready: ${r}`, p ? `processing: ${p}` : '', f ? `failed: ${f}` : ''].filter(Boolean).join(' · '),
  processingNote: 'Processing status updates the next time the list loads.', refresh: 'Refresh list', notReady: 'Available after processing', issueOcr: 'The file has no text layer — upload a text-based PDF.',
  emptyAction: 'Choose a file', loadingList: 'Loading list…',
  viewLabel: 'List view', grid: 'Grid', list: 'List', previewNote: 'No preview is loaded: each tile shows the image proportions and size.',
  select: name => `Select “${name}” for AI Tutor`, deselect: name => `Deselect “${name}”`, selectedOf: n => `${n} of 3 selected`, selectHint: 'Select up to three ready images for one request.',
  deleteNamed: name => `Delete “${name}”`, attachNamed: name => `Add “${name}” to AI Tutor`, close: 'Close', formatLabel: 'Format',
  guestTitle: 'The private library is available after sign-in',
};

export const LIBRARY_COPY: Record<Language, Copy> = { ru, kk, en };
export type LibraryCopy = Copy;
