import type { Language } from '../../../types';

/**
 * V12-only strings for Projects, Recruitment and EngiMatch. All existing labels, statuses and error
 * texts come from the legacy components through the controllers.
 */
type Copy = {
  views: string; owner: string; you: string; created: string; brief: string; access: string;
  titleLabel: string; descriptionLabel: string; disciplineLabel: string; none: string; chars: (n: number, max: number) => string;
  createTitle: string; editTitle: string; filtersLabel: string; searchPlaceholder: string; detailsLabel: string;
  guestTitle: string; ownerBadge: string; archivedNote: string;
  rolesCount: (n: number) => string; positions: (filled: number, total: number) => string; skillsNone: string; applications: string;
  inviteLabel: string; noCandidates: string; roleEditor: string; requirement: string; weight: string; skillUse: (name: string) => string;
  applyHint: string; noteLabel: string; applicationFor: string; invitationFor: string; expiresOn: (date: string) => string;
  noticeMap: Record<string, string>;
  confirm: {
    keep: string; close: string;
    archiveTitle: string; archiveBody: (project: string) => string; archiveAction: string;
    closeRoleTitle: string; closeRoleBody: (role: string) => string; closeRoleAction: string;
    rejectApplicationTitle: string; rejectApplicationBody: (person: string) => string; rejectApplicationAction: string;
    cancelInvitationTitle: string; cancelInvitationBody: (person: string) => string; cancelInvitationAction: string;
    withdrawTitle: string; withdrawBody: (project: string) => string; withdrawAction: string;
    declineTitle: string; declineBody: (project: string) => string; declineAction: string;
  };
  matchModes: string; step1: string; step2: string; step3: string; stepsHint: string; noOpenProjects: string; noOpenRoles: string;
  score: string; matchedRequired: string; matchedOptional: string; missing: string; shared: string; tools: string; interests: string; languages: string; disciplineMatch: string;
  invited: string; applied: string; tutorNote: string; retry: string; resultsCount: (n: number) => string;
};

const ru: Copy = {
  views: 'Разделы проектов', owner: 'Координатор', you: 'Вы', created: 'Создан', brief: 'Задача проекта', access: 'Доступ',
  titleLabel: 'Название', descriptionLabel: 'Описание', disciplineLabel: 'Направление', none: '—', chars: (n, max) => `${n} / ${max}`,
  createTitle: 'Новый проект', editTitle: 'Редактирование проекта', filtersLabel: 'Фильтры поиска', searchPlaceholder: 'Название или задача проекта', detailsLabel: 'Проект',
  guestTitle: 'Проекты доступны после входа', ownerBadge: 'Ваш проект', archivedNote: 'Проект в архиве: изменить статус можно через «Редактировать».',
  rolesCount: n => `Ролей: ${n}`, positions: (f, t) => `${f} из ${t}`, skillsNone: 'Навыки не указаны', applications: 'Заявки на роль',
  inviteLabel: 'Пригласить участника', noCandidates: 'Нет доступных участников для приглашения.', roleEditor: 'Роль', requirement: 'Требование', weight: 'Вес', skillUse: name => `Навык «${name}»`,
  applyHint: 'Заявка увидит координатор проекта.', noteLabel: 'Комментарий', applicationFor: 'Заявка', invitationFor: 'Приглашение', expiresOn: date => `до ${date}`,
  noticeMap: { 'Role created.': 'Роль создана.', 'Role updated.': 'Роль обновлена.', 'Role closed.': 'Набор на роль закрыт.', 'Invitation sent.': 'Приглашение отправлено.', 'Application sent.': 'Заявка отправлена.', 'Application accepted.': 'Заявка принята.', 'Application rejected.': 'Заявка отклонена.', 'Invitation cancelled.': 'Приглашение отменено.', 'Application withdrawn.': 'Заявка отозвана.', 'Invitation accepted.': 'Приглашение принято.', 'Invitation declined.': 'Приглашение отклонено.' },
  confirm: {
    keep: 'Оставить как есть', close: 'Закрыть',
    archiveTitle: 'Архивировать проект?', archiveBody: p => `Проект «${p}» скроется из поиска и перестанет принимать заявки. Статус можно изменить позже через «Редактировать».`, archiveAction: 'Архивировать',
    closeRoleTitle: 'Закрыть набор на роль?', closeRoleBody: r => `Роль «${r}» перестанет принимать новые заявки.`, closeRoleAction: 'Закрыть набор',
    rejectApplicationTitle: 'Отклонить заявку?', rejectApplicationBody: n => `Заявка от ${n} будет отклонена. Отменить это решение в приложении нельзя.`, rejectApplicationAction: 'Отклонить заявку',
    cancelInvitationTitle: 'Отменить приглашение?', cancelInvitationBody: n => `Приглашение для ${n} перестанет действовать.`, cancelInvitationAction: 'Отменить приглашение',
    withdrawTitle: 'Отозвать заявку?', withdrawBody: p => `Координатор проекта «${p}» больше не сможет её рассмотреть. Отменить это действие нельзя.`, withdrawAction: 'Отозвать заявку',
    declineTitle: 'Отклонить приглашение?', declineBody: p => `Вы откажетесь от приглашения в проект «${p}». Отменить это действие нельзя.`, declineAction: 'Отклонить приглашение',
  },
  matchModes: 'Режим подбора', step1: 'Проект', step2: 'Открытая роль', step3: 'Подбор', stepsHint: 'Подбор доступен для ваших проектов со статусом «Открыт» и ролей со свободными местами.', noOpenProjects: 'У вас нет открытых проектов.', noOpenRoles: 'В проекте нет открытых ролей со свободными местами.',
  score: 'Совместимость', matchedRequired: 'Совпали обязательные навыки', matchedOptional: 'Совпали желательные навыки', missing: 'Не хватает', shared: 'Общее', tools: 'Инструменты', interests: 'Интересы', languages: 'Языки', disciplineMatch: 'Направление совпадает',
  invited: 'Приглашение отправлено', applied: 'Заявка отправлена', tutorNote: 'Вопросы о команде и ролях можно задать модулю EngiMatch в ИИ-Тьюторе.', retry: 'Повторить', resultsCount: n => `Найдено: ${n}`,
};

const kk: Copy = {
  views: 'Жоба бөлімдері', owner: 'Үйлестіруші', you: 'Сіз', created: 'Құрылды', brief: 'Жоба міндеті', access: 'Қолжетімділік',
  titleLabel: 'Атауы', descriptionLabel: 'Сипаттама', disciplineLabel: 'Бағыт', none: '—', chars: (n, max) => `${n} / ${max}`,
  createTitle: 'Жаңа жоба', editTitle: 'Жобаны өзгерту', filtersLabel: 'Іздеу сүзгілері', searchPlaceholder: 'Жоба атауы немесе міндеті', detailsLabel: 'Жоба',
  guestTitle: 'Жобалар кіргеннен кейін қолжетімді', ownerBadge: 'Сіздің жобаңыз', archivedNote: 'Жоба мұрағатта: күйін «Өзгерту» арқылы ауыстыруға болады.',
  rolesCount: n => `Рөлдер: ${n}`, positions: (f, t) => `${t} ішінен ${f}`, skillsNone: 'Дағдылар көрсетілмеген', applications: 'Рөлге өтінімдер',
  inviteLabel: 'Қатысушыны шақыру', noCandidates: 'Шақыруға қолжетімді қатысушылар жоқ.', roleEditor: 'Рөл', requirement: 'Талап', weight: 'Салмақ', skillUse: name => `«${name}» дағдысы`,
  applyHint: 'Өтінімді жоба үйлестірушісі көреді.', noteLabel: 'Түсініктеме', applicationFor: 'Өтінім', invitationFor: 'Шақыру', expiresOn: date => `${date} дейін`,
  noticeMap: { 'Role created.': 'Рөл құрылды.', 'Role updated.': 'Рөл жаңартылды.', 'Role closed.': 'Рөлге қабылдау жабылды.', 'Invitation sent.': 'Шақыру жіберілді.', 'Application sent.': 'Өтінім жіберілді.', 'Application accepted.': 'Өтінім қабылданды.', 'Application rejected.': 'Өтінім қабылданбады.', 'Invitation cancelled.': 'Шақырудың күші жойылды.', 'Application withdrawn.': 'Өтінім қайтарылып алынды.', 'Invitation accepted.': 'Шақыру қабылданды.', 'Invitation declined.': 'Шақырудан бас тартылды.' },
  confirm: {
    keep: 'Өзгертпеу', close: 'Жабу',
    archiveTitle: 'Жобаны мұрағаттау керек пе?', archiveBody: p => `«${p}» жобасы іздеуден жасырылады және өтінім қабылдамайды. Күйін кейін «Өзгерту» арқылы ауыстыруға болады.`, archiveAction: 'Мұрағаттау',
    closeRoleTitle: 'Рөлге қабылдауды жабу керек пе?', closeRoleBody: r => `«${r}» рөлі жаңа өтінімдерді қабылдамайды.`, closeRoleAction: 'Қабылдауды жабу',
    rejectApplicationTitle: 'Өтінімді қабылдамау керек пе?', rejectApplicationBody: n => `${n} жіберген өтінім қабылданбайды. Бұл шешімді қолданбада қайтару мүмкін емес.`, rejectApplicationAction: 'Өтінімді қабылдамау',
    cancelInvitationTitle: 'Шақырудың күшін жою керек пе?', cancelInvitationBody: n => `${n} үшін жіберілген шақыру жарамсыз болады.`, cancelInvitationAction: 'Шақырудың күшін жою',
    withdrawTitle: 'Өтінімді қайтарып алу керек пе?', withdrawBody: p => `«${p}» жобасының үйлестірушісі оны енді қарай алмайды. Бұл әрекетті қайтару мүмкін емес.`, withdrawAction: 'Өтінімді қайтарып алу',
    declineTitle: 'Шақырудан бас тарту керек пе?', declineBody: p => `«${p}» жобасына шақырудан бас тартасыз. Бұл әрекетті қайтару мүмкін емес.`, declineAction: 'Шақырудан бас тарту',
  },
  matchModes: 'Іріктеу режимі', step1: 'Жоба', step2: 'Ашық рөл', step3: 'Іріктеу', stepsHint: 'Іріктеу «Ашық» күйдегі жобаларыңыз бен бос орны бар рөлдер үшін қолжетімді.', noOpenProjects: 'Сізде ашық жобалар жоқ.', noOpenRoles: 'Жобада бос орны бар ашық рөлдер жоқ.',
  score: 'Сәйкестік', matchedRequired: 'Міндетті дағдылар сәйкес', matchedOptional: 'Қалаулы дағдылар сәйкес', missing: 'Жетіспейді', shared: 'Ортақ', tools: 'Құралдар', interests: 'Қызығушылықтар', languages: 'Тілдер', disciplineMatch: 'Бағыт сәйкес',
  invited: 'Шақыру жіберілді', applied: 'Өтінім жіберілді', tutorNote: 'Команда мен рөлдер туралы сұрақтарды ЖИ-Тьютордағы EngiMatch модуліне қоюға болады.', retry: 'Қайталау', resultsCount: n => `Табылды: ${n}`,
};

const en: Copy = {
  views: 'Project sections', owner: 'Coordinator', you: 'You', created: 'Created', brief: 'Project brief', access: 'Access',
  titleLabel: 'Title', descriptionLabel: 'Description', disciplineLabel: 'Discipline', none: '—', chars: (n, max) => `${n} / ${max}`,
  createTitle: 'New project', editTitle: 'Edit project', filtersLabel: 'Search filters', searchPlaceholder: 'Project title or brief', detailsLabel: 'Project',
  guestTitle: 'Projects are available after sign-in', ownerBadge: 'Your project', archivedNote: 'This project is archived: its status can be changed with Edit.',
  rolesCount: n => `Roles: ${n}`, positions: (f, t) => `${f} of ${t}`, skillsNone: 'No skills listed', applications: 'Applications for this role',
  inviteLabel: 'Invite a collaborator', noCandidates: 'No collaborators are available to invite.', roleEditor: 'Role', requirement: 'Requirement', weight: 'Weight', skillUse: name => `Skill “${name}”`,
  applyHint: 'The project coordinator will see your application.', noteLabel: 'Note', applicationFor: 'Application', invitationFor: 'Invitation', expiresOn: date => `until ${date}`,
  noticeMap: { 'Role created.': 'Role created.', 'Role updated.': 'Role updated.', 'Role closed.': 'Recruitment for the role is closed.', 'Invitation sent.': 'Invitation sent.', 'Application sent.': 'Application sent.', 'Application accepted.': 'Application accepted.', 'Application rejected.': 'Application rejected.', 'Invitation cancelled.': 'Invitation cancelled.', 'Application withdrawn.': 'Application withdrawn.', 'Invitation accepted.': 'Invitation accepted.', 'Invitation declined.': 'Invitation declined.' },
  confirm: {
    keep: 'Keep as is', close: 'Close',
    archiveTitle: 'Archive this project?', archiveBody: p => `“${p}” will be hidden from discovery and will stop accepting applications. You can change its status later with Edit.`, archiveAction: 'Archive project',
    closeRoleTitle: 'Close recruitment for this role?', closeRoleBody: r => `“${r}” will stop accepting new applications.`, closeRoleAction: 'Close recruitment',
    rejectApplicationTitle: 'Reject this application?', rejectApplicationBody: n => `The application from ${n} will be rejected. This decision cannot be undone in the app.`, rejectApplicationAction: 'Reject application',
    cancelInvitationTitle: 'Cancel this invitation?', cancelInvitationBody: n => `The invitation for ${n} will stop working.`, cancelInvitationAction: 'Cancel invitation',
    withdrawTitle: 'Withdraw your application?', withdrawBody: p => `The coordinator of “${p}” will no longer be able to review it. This cannot be undone.`, withdrawAction: 'Withdraw application',
    declineTitle: 'Decline this invitation?', declineBody: p => `You will decline the invitation to “${p}”. This cannot be undone.`, declineAction: 'Decline invitation',
  },
  matchModes: 'Matching mode', step1: 'Project', step2: 'Open role', step3: 'Match', stepsHint: 'Matching works for your projects with status Open and roles with available positions.', noOpenProjects: 'You have no open projects.', noOpenRoles: 'This project has no open roles with available positions.',
  score: 'Compatibility', matchedRequired: 'Required skills matched', matchedOptional: 'Optional skills matched', missing: 'Missing', shared: 'In common', tools: 'Tools', interests: 'Interests', languages: 'Languages', disciplineMatch: 'Same discipline',
  invited: 'Invitation sent', applied: 'Application sent', tutorNote: 'Questions about teams and roles can also be asked in the AI Tutor EngiMatch module.', retry: 'Retry', resultsCount: n => `Found: ${n}`,
};

export const COLLAB_COPY: Record<Language, Copy> = { ru, kk, en };
export type CollabCopy = Copy;
