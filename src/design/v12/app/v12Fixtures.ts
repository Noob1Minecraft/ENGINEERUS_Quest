// Localhost-only review overlay: replaces the QA fixture's empty gamification
// state with a SYNTHETIC in-progress one, so the Dashboard can be reviewed with
// real-shaped data. Only installed after installQaFixtures (?fixture=…&progress=1),
// and the header keeps showing the "Demo" disclosure.
import type { GamificationState } from '../../../gamification/gamificationApi';
import { QUESTS } from '../../../data';

export function installProgressFixture() {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const stamp = '2026-12-13T00:00:00.000Z';
  const gamification: GamificationState = {
    progression: { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
    streak: { current: 2, longest: 6, last_active_date: '2026-12-15', timezone: 'Asia/Almaty' },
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

/**
 * Localhost-only quest overlay (?quests=progress|done|empty|claimfail). SYNTHETIC data with the same
 * response shapes the app already consumes (/api/me, /api/quests, POST /api/quests/complete).
 * progress: first_contact completed, xp_hunter claimable (340 XP), streak 2/3, 3 of 5 modes used.
 */
export function installQuestFixture(mode: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const all = Object.values(QUESTS);
  let completed: string[] = mode === 'done' ? all.map(quest => quest.id) : mode === 'empty' ? [] : ['first_contact'];
  let xp = 340;
  const definitions = mode === 'empty' ? [] : all.map(quest => ({
    id: quest.id,
    name: { ru: quest.name, kk: quest.name_kk, en: quest.name_en },
    description: { ru: quest.desc, kk: quest.desc_kk, en: quest.desc_en },
    reward_label: { ru: quest.reward, kk: quest.reward_kk, en: quest.reward_en },
    xp_reward: quest.xp,
  }));
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    if (url.origin !== location.origin) return previous(input, init);
    if (url.pathname === '/api/quests') return json({ quests: definitions, completed_quests: completed });
    if (url.pathname === '/api/me') {
      const response = await previous(input, init);
      if (!response.ok) return response;
      const account = await response.json();
      account.progress = { ...account.progress, total_xp: xp, level: 3, streak_days: 2, longest_streak: 6, requests_count: 14, material_count: 2, modules_used: ['tutor', 'material', 'patent'] };
      account.completed_quests = completed;
      return json(account);
    }
    if (url.pathname === '/api/quests/complete' && (init?.method ?? 'GET') === 'POST') {
      const id = String(JSON.parse(String(init?.body ?? '{}')).quest_id ?? '');
      await new Promise(resolve => setTimeout(resolve, 600));
      if (mode === 'claimfail') return json({ error: { code: 'QA_REJECTED', message: 'Synthetic rejection' } }, 409);
      const quest = QUESTS[id];
      if (!quest || completed.includes(id)) return json({ status: 'already_completed' });
      completed = [...completed, id];
      xp += quest.xp;
      return json({ status: 'ok', total_xp: xp, level: 3, completed_quests: completed });
    }
    return previous(input, init);
  };
}

/**
 * Localhost-only Tutor overlay (?tutor=demo). Makes chat create/rename/delete and POST /api/module
 * answer with SYNTHETIC data in the exact shapes AIAssistantTab already consumes. Replies are
 * fixed demo text (marked "[Демо]"), never an AI call. Without this overlay those requests
 * return 501 from the base fixture, which exercises the real error + retry path.
 */
export function installTutorFixture(language: 'ru' | 'kk' | 'en') {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const stamp = () => new Date().toISOString();
  let counter = 0;
  const reply = {
    ru: '[Демо-ответ фикстуры, не ИИ] Хороший шаг. Проверьте, что учли **все внешние нагрузки**, и запишите уравнение равновесия сил по оси y. Что получается?',
    kk: '[Фикстураның демо-жауабы, ЖИ емес] Жақсы қадам. **Барлық сыртқы жүктемелерді** ескергеніңізді тексеріп, y осі бойынша күштердің тепе-теңдік теңдеуін жазыңыз. Не шығады?',
    en: '[Fixture demo reply, not AI] Good step. Check that you included **every external load**, then write the force equilibrium equation along y. What do you get?',
  }[language];
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url.origin !== location.origin) return previous(input, init);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url.pathname === '/api/chats' && method === 'POST') {
      counter += 1;
      return json({ session: { id: `00000000-0000-4000-8000-0000000001${String(counter).padStart(2, '0')}`, title: body.title ?? 'New conversation', module: body.module ?? 'tutor', createdAt: stamp(), updatedAt: stamp() } });
    }
    const chat = url.pathname.match(/^\/api\/chats\/([^/]+)$/);
    if (chat && method === 'PATCH') return json({ session: { id: decodeURIComponent(chat[1]), title: body.title, module: 'tutor', createdAt: stamp(), updatedAt: stamp() } });
    if (chat && method === 'DELETE') return new Response(null, { status: 204 });
    if (url.pathname === '/api/module' && method === 'POST') {
      await new Promise(resolve => setTimeout(resolve, 900));
      const requestId = new Headers(init?.headers).get('Idempotency-Key') ?? String(Date.now());
      const now = Date.now();
      return json({
        status: 'ok', response: reply, response_type: 'completion',
        user_message: { id: `u-${requestId}`, sender: 'user', text: body.text, module: body.module, timestamp: new Date(now).toISOString(), requestId: `ai:${body.module}:${requestId}` },
        assistant_message: { id: `a-${requestId}`, sender: 'ai', text: reply, module: body.module, timestamp: new Date(now + 1).toISOString() },
        xp: 120, level: 2, streak: 1, requests_count: 3, material_count: 0, patent_count: 0, modules_used: [body.module],
      });
    }
    return previous(input, init);
  };
}
