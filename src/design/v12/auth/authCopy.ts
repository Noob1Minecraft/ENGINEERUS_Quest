import type { Language } from '../../../types';

/**
 * V12 copy for the authentication and feedback dialogs. Texts that the legacy dialogs write inline are
 * repeated here verbatim (same meaning, same languages); Supabase error texts, the confirmation notice
 * and feedback labels still come from the legacy components through their controllers.
 */
type Copy = {
  signInTitle: string; signUpTitle: string; signInIntro: string; signUpIntro: string; modeLabel: string;
  closeAuth: string; closeAccount: string; nameLabel: string; namePlaceholder: string; email: string; emailPlaceholder: string; password: string;
  or: string; google: string; notConfigured: string; accountTitle: string; accountIntro: string; signOut: string; working: string;
  fbCategory: string; fbRating: string; fbRatingValue: (n: number) => string; fbArea: string; fbMessage: string; fbCounter: (n: number) => string;
  fbSuccess: string; fbError: string; fbSending: string; fbNote: string; fbClose: string;
  errEyebrow: string;
};

const ru: Copy = {
  signInTitle: 'Вход в Engineerus Quest', signUpTitle: 'Регистрация в Engineerus Quest', signInIntro: 'Войди в свой профиль', signUpIntro: 'Создай аккаунт инженера', modeLabel: 'Вход или регистрация',
  closeAuth: 'Закрыть окно входа', closeAccount: 'Закрыть окно аккаунта', nameLabel: 'Имя / Никнейм', namePlaceholder: 'Инженер_Алматы', email: 'Email', emailPlaceholder: 'student@satbayev.kz', password: 'Пароль',
  or: 'или', google: 'Продолжить с Google', notConfigured: 'Supabase Auth не настроен в этом окружении.', accountTitle: 'Engineerus Quest', accountIntro: 'Вы вошли как', signOut: 'Выйти', working: 'Подождите…',
  fbCategory: 'Категория', fbRating: 'Оценка', fbRatingValue: n => `${n} / 5`, fbArea: 'Раздел', fbMessage: 'Короткое сообщение', fbCounter: n => `${n}/2000`,
  fbSuccess: 'Спасибо! Отзыв отправлен бета-команде.', fbError: 'Не удалось отправить отзыв.', fbSending: 'Отправляем…',
  fbNote: 'Проблемы доступа и нарушения в чате отправляйте бета-координатору через эту форму. Сначала заблокируйте пользователя в чате.', fbClose: 'Закрыть',
  errEyebrow: 'Ошибка отображения',
};
const kk: Copy = {
  signInTitle: 'Engineerus Quest-ке кіру', signUpTitle: 'Engineerus Quest-те тіркелу', signInIntro: 'Профильіңізге кіріңіз', signUpIntro: 'Инженер аккаунтын жасаңыз', modeLabel: 'Кіру немесе тіркелу',
  closeAuth: 'Кіру терезесін жабу', closeAccount: 'Аккаунт терезесін жабу', nameLabel: 'Аты / Никнейм', namePlaceholder: 'Инженер_Алматы', email: 'Email', emailPlaceholder: 'student@satbayev.kz', password: 'Құпия сөз',
  or: 'немесе', google: 'Google арқылы кіру', notConfigured: 'Supabase Auth жергілікті ортада бапталмаған.', accountTitle: 'Engineerus Quest', accountIntro: 'Сіз кірдіңіз:', signOut: 'Шығу', working: 'Күте тұрыңыз…',
  fbCategory: 'Санат', fbRating: 'Баға', fbRatingValue: n => `${n} / 5`, fbArea: 'Бөлім', fbMessage: 'Қысқа хабарлама', fbCounter: n => `${n}/2000`,
  fbSuccess: 'Рақмет! Пікір бета-командаға жіберілді.', fbError: 'Жіберу мүмкін болмады.', fbSending: 'Жіберілуде…',
  fbNote: 'Қолжетімділік мәселелері мен чаттағы теріс қылықтарды осы форма арқылы бета-үйлестірушіге жіберіңіз. Чатта алдымен бұғаттауды пайдаланыңыз.', fbClose: 'Жабу',
  errEyebrow: 'Көрсету қатесі',
};
const en: Copy = {
  signInTitle: 'Sign in to Engineerus Quest', signUpTitle: 'Join Engineerus Quest', signInIntro: 'Log in to your profile', signUpIntro: 'Create engineer account', modeLabel: 'Sign in or register',
  closeAuth: 'Close authentication', closeAccount: 'Close account', nameLabel: 'Name / Username', namePlaceholder: 'Инженер_Алматы', email: 'Email', emailPlaceholder: 'student@satbayev.kz', password: 'Password',
  or: 'or', google: 'Continue with Google', notConfigured: 'Supabase Auth is not configured in this environment.', accountTitle: 'Engineerus Quest', accountIntro: 'Signed in as', signOut: 'Sign out', working: 'Please wait…',
  fbCategory: 'Category', fbRating: 'Rating', fbRatingValue: n => `${n} / 5`, fbArea: 'Product area', fbMessage: 'Short message', fbCounter: n => `${n}/2000`,
  fbSuccess: 'Thank you. Your feedback was sent to the beta team.', fbError: 'Feedback could not be sent.', fbSending: 'Sending…',
  fbNote: 'Use this form to escalate access issues or abusive chat behavior to the beta coordinator. Block the user in chat first.', fbClose: 'Close',
  errEyebrow: 'Display error',
};

export const AUTH_COPY: Record<Language, Copy> = { ru, kk, en };
export type AuthCopy = Copy;
