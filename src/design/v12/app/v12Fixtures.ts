// Localhost-only review overlay: replaces the QA fixture's empty gamification
// state with a SYNTHETIC in-progress one, so the Dashboard can be reviewed with
// real-shaped data. Only installed after installQaFixtures (?fixture=…&progress=1),
// and the header keeps showing the "Demo" disclosure.
import type { GamificationState } from '../../../gamification/gamificationApi';

export function installProgressFixture() {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const stamp = '2026-12-13T00:00:00.000Z';
  const gamification: GamificationState = {
    progression: { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
    streak: { current: 4, longest: 6, last_active_date: '2026-12-15', timezone: 'Asia/Almaty' },
    daily_quests: [
      { id: 'qa-daily-1', name: { ru: 'Три вопроса Тьютору', kk: 'Тьюторға үш сұрақ', en: 'Three Tutor questions' }, description: { ru: 'Задайте три инженерных вопроса за день.', kk: 'Бір күнде үш инженерлік сұрақ қойыңыз.', en: 'Ask three engineering questions today.' }, xp_reward: 30, cycle_key: '2026-12-16', status: 'in_progress', progress: { current: 2, target: 3 }, completed_at: null },
    ],
    weekly_quests: [
      { id: 'qa-weekly-1', name: { ru: 'Неделя материаловедения', kk: 'Материалтану аптасы', en: 'Materials week' }, description: { ru: 'Сравните пять материалов в MaterialSwap.', kk: 'MaterialSwap-та бес материалды салыстырыңыз.', en: 'Compare five materials in MaterialSwap.' }, xp_reward: 120, cycle_key: '2026-W51', status: 'in_progress', progress: { current: 1, target: 5 }, completed_at: null },
    ],
    achievements: [
      { slug: 'qa-first', category: 'learning', name: { ru: 'Первый вопрос', kk: 'Алғашқы сұрақ', en: 'First question' }, description: { ru: 'Задан первый вопрос Тьютору.', kk: 'Тьюторға алғашқы сұрақ қойылды.', en: 'Asked the Tutor a first question.' }, xp_reward: 20, earned_at: stamp },
    ],
    skills: [{ skill_id: 'qa-statics', slug: 'statics', name: { ru: 'Статика', kk: 'Статика', en: 'Statics' }, skill_xp: 120 }],
    quest_chains: [{
      slug: 'qa-start',
      name: { ru: 'Первые шаги', kk: 'Алғашқы қадамдар', en: 'First steps' },
      description: { ru: 'Заполните профиль, задайте вопросы и выполните учебные квесты.', kk: 'Профильді толтырып, сұрақтар қойып, оқу квесттерін орындаңыз.', en: 'Complete your profile, ask questions and finish learning quests.' },
      steps: [
        { id: 's1', fact: 'profile_complete', name: { ru: 'Заполнить профиль', kk: 'Профильді толтыру', en: 'Complete your profile' } },
        { id: 's2', fact: 'ai_questions', name: { ru: 'Задать 5 вопросов', kk: '5 сұрақ қою', en: 'Ask 5 questions' } },
        { id: 's3', fact: 'learning_quests', name: { ru: 'Выполнить учебный квест', kk: 'Оқу квестін орындау', en: 'Finish a learning quest' } },
      ],
      xp_reward: 100,
      completed_steps: 1,
      completed_at: null,
      next_step: { id: 's2', fact: 'ai_questions', name: { ru: 'Задать 5 вопросов', kk: '5 сұрақ қою', en: 'Ask 5 questions' } },
    }],
  };
  const previous = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    if (url.origin === location.origin && url.pathname === '/api/gamification') {
      return new Response(JSON.stringify({ gamification }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return previous(input, init);
  };
}
