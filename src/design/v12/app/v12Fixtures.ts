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
 * Localhost-only Tutor overlay (?tutor=demo). Answers the Tutor's existing endpoints with SYNTHETIC
 * data in the exact shapes the client already consumes. Replies are fixed demo text marked as
 * not AI; nothing leaves the page. Without this overlay those requests return 501 from the base
 * fixture, which exercises the real error + retry path.
 *  - chats: create / rename / delete; the chat list and the beam conversation are paged (cursor)
 *  - POST /api/module: fixed reply, canonical requestId, response_type "completion"
 *  - documents / images: a private-library fixture (ready, processing, failed), image paging,
 *    uploads that become ready (or stay processing when the file name contains "processing")
 *  - options.attachFail: listing and uploads fail with 500 (error-state review)
 */
export function installTutorFixture(language: 'ru' | 'kk' | 'en', options: { attachFail?: boolean } = {}) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const stamp = () => new Date().toISOString();
  let counter = 0;
  const reply = {
    ru: '[Демо-ответ фикстуры, не ИИ] Хороший шаг. Проверьте, что учли **все внешние нагрузки**, и запишите уравнение равновесия сил по оси y. Что получается?',
    kk: '[Фикстураның демо-жауабы, ЖИ емес] Жақсы қадам. **Барлық сыртқы жүктемелерді** ескергеніңізді тексеріп, y осі бойынша күштердің тепе-теңдік теңдеуін жазыңыз. Не шығады?',
    en: '[Fixture demo reply, not AI] Good step. Check that you included **every external load**, then write the force equilibrium equation along y. What do you get?',
  }[language];
  const names = {
    ru: { olderA: 'Момент инерции сечения', olderB: 'Закон Ома для цепи', docs: ['Сопромат — лекция 4.pdf', 'Задание по статике.docx', 'Конспект — фермы.md'], imgs: ['Схема балки.png', 'Эпюра моментов.jpg', 'Узел фермы.webp', 'Чертёж опоры.png', 'Фото стенда.jpg', 'Схема цепи.png'], early: 'Ранее: какие допущения для балки?', earlyReply: '[Демо-ответ фикстуры, не ИИ] Балка считается абсолютно жёсткой, нагрузки статические.' },
    kk: { olderA: 'Қиманың инерция моменті', olderB: 'Тізбекке арналған Ом заңы', docs: ['Материалдар кедергісі — 4-дәріс.pdf', 'Статика тапсырмасы.docx', 'Конспект — фермалар.md'], imgs: ['Арқалық сызбасы.png', 'Момент эпюрасы.jpg', 'Ферма түйіні.webp', 'Тірек сызбасы.png', 'Стенд фотосы.jpg', 'Тізбек сызбасы.png'], early: 'Бұрын: арқалық үшін қандай болжамдар?', earlyReply: '[Фикстураның демо-жауабы, ЖИ емес] Арқалық абсолютті қатаң, жүктемелер статикалық деп саналады.' },
    en: { olderA: 'Second moment of area', olderB: "Ohm's law for a circuit", docs: ['Strength of materials — lecture 4.pdf', 'Statics assignment.docx', 'Notes — trusses.md'], imgs: ['Beam diagram.png', 'Moment diagram.jpg', 'Truss joint.webp', 'Support drawing.png', 'Test rig photo.jpg', 'Circuit diagram.png'], early: 'Earlier: what assumptions for the beam?', earlyReply: '[Fixture demo reply, not AI] Treat the beam as rigid and the loads as static.' },
  }[language];
  const day = (n: number) => new Date(Date.UTC(2026, 11, n, 9)).toISOString();
  const documents = [
    { id: 'demo-doc-1', original_filename: names.docs[0], file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 2_480_000, status: 'ready', page_count: 18, issue: null, created_at: day(9), processed_at: day(9) },
    { id: 'demo-doc-2', original_filename: names.docs[1], file_type: 'docx', mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size_bytes: 86_000, status: 'ready', page_count: 3, issue: null, created_at: day(11), processed_at: day(11) },
    { id: 'demo-doc-3', original_filename: names.docs[2], file_type: 'markdown', mime_type: 'text/markdown', size_bytes: 9_400, status: 'ready', page_count: null, issue: null, created_at: day(12), processed_at: day(12) },
    { id: 'demo-doc-4', original_filename: 'scan.pdf', file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 5_100_000, status: 'processing', page_count: null, issue: null, created_at: day(14), processed_at: null },
    { id: 'demo-doc-5', original_filename: 'broken.pdf', file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 1_000, status: 'failed', page_count: null, issue: 'processing_failed', created_at: day(14), processed_at: null },
  ];
  const image = (i: number, w: number, h: number, mime: string, status = 'ready') => ({ id: `demo-img-${i}`, original_filename: names.imgs[i - 1] ?? `image-${i}.png`, mime_type: mime, size_bytes: 120_000 + i * 41_000, width: w, height: h, status, issue: null, created_at: day(6 + i), processed_at: status === 'ready' ? day(6 + i) : null });
  const imagePages: Record<string, { items: unknown[]; next_cursor: string | null }> = {
    first: { items: [image(1, 1600, 900, 'image/png'), image(2, 1280, 720, 'image/jpeg'), image(3, 1024, 1024, 'image/webp'), image(4, 2048, 1536, 'image/png'), { ...image(7, 800, 600, 'image/png', 'processing'), original_filename: 'upload.png' }], next_cursor: 'demo-images-2' },
    'demo-images-2': { items: [image(5, 4032, 3024, 'image/jpeg'), image(6, 1920, 1080, 'image/png')], next_cursor: null },
  };
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const fail = () => json({ error: { code: 'DEMO_FAILURE', message: 'Synthetic attachment failure' } }, 500);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url.origin !== location.origin) return previous(input, init);
    // Uploads send FormData; only JSON bodies are parsed.
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    const file = init?.body instanceof FormData ? init.body.get('file') : null;

    if (url.pathname === '/api/documents' || url.pathname === '/api/images') {
      await wait(method === 'GET' ? 450 : 1300);
      if (options.attachFail) return fail();
      const isDocs = url.pathname === '/api/documents';
      if (method === 'GET') return isDocs ? json({ documents }) : json(imagePages[url.searchParams.get('cursor') ?? 'first'] ?? { items: [], next_cursor: null });
      if (method === 'POST' && file instanceof File) {
        counter += 1;
        const status = /processing/i.test(file.name) ? 'processing' : 'ready';
        return isDocs
          ? json({ document: { id: `demo-upload-doc-${counter}`, original_filename: file.name, file_type: 'pdf', mime_type: file.type, size_bytes: file.size, status, page_count: null, issue: null, created_at: stamp(), processed_at: null } })
          : json({ image: { id: `demo-upload-img-${counter}`, original_filename: file.name, mime_type: file.type, size_bytes: file.size, width: 0, height: 0, status, issue: null, created_at: stamp(), processed_at: null } });
      }
    }
    if (url.pathname === '/api/chats' && method === 'GET') {
      const cursor = url.searchParams.get('cursor');
      if (cursor === 'demo-chats-2') {
        return json({ items: [
          { id: '00000000-0000-4000-8000-000000000031', title: names.olderA, module: 'tutor', createdAt: day(2), updatedAt: day(2) },
          { id: '00000000-0000-4000-8000-000000000032', title: names.olderB, module: 'tutor', createdAt: day(1), updatedAt: day(1) },
        ], next_cursor: null });
      }
      const base = await (await previous(input, init)).json() as { items: unknown[]; next_cursor: string | null };
      return json({ ...base, next_cursor: base.items.length ? 'demo-chats-2' : null });
    }
    const messages = url.pathname.match(/^\/api\/chats\/([^/]+)\/messages$/);
    if (messages && method === 'GET' && decodeURIComponent(messages[1]) === '00000000-0000-4000-8000-000000000022') {
      if (url.searchParams.get('cursor') === 'demo-messages-2') {
        return json({ items: [
          { id: 'demo-early-u', sender: 'user', text: names.early, module: 'tutor', timestamp: day(12) },
          { id: 'demo-early-a', sender: 'ai', text: names.earlyReply, module: 'tutor', timestamp: new Date(Date.parse(day(12)) + 60_000).toISOString() },
        ], next_cursor: null });
      }
      const base = await (await previous(input, init)).json() as { items: unknown[] };
      return json({ ...base, next_cursor: 'demo-messages-2' });
    }
    if (url.pathname === '/api/chats' && method === 'POST') {
      counter += 1;
      return json({ session: { id: `00000000-0000-4000-8000-0000000001${String(counter).padStart(2, '0')}`, title: body.title ?? 'New conversation', module: body.module ?? 'tutor', createdAt: stamp(), updatedAt: stamp() } });
    }
    const chat = url.pathname.match(/^\/api\/chats\/([^/]+)$/);
    if (chat && method === 'PATCH') return json({ session: { id: decodeURIComponent(chat[1]), title: body.title, module: 'tutor', createdAt: stamp(), updatedAt: stamp() } });
    if (chat && method === 'DELETE') return new Response(null, { status: 204 });
    if (url.pathname === '/api/module' && method === 'POST') {
      await wait(900);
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

/**
 * Localhost-only seed (?saved=demo): writes SYNTHETIC saved solutions for the fixture account
 * through the app's own storage helper, so the Saved view reads them exactly as it reads real ones
 * (same key, payload version and retention). Nothing is sent anywhere.
 */
export async function installSavedNotesFixture(language: 'ru' | 'kk' | 'en') {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const { storeSavedAiNotes } = await import('../../../utils/savedAiNotes');
  const tag = { ru: '[Демо-заметка]', kk: '[Демо-жазба]', en: '[Demo note]' }[language];
  const q = {
    ru: ['Реакции опор балки 6 м с силой 10 кН посередине', 'Сравни сталь 09Г2С и Сталь 45 для севера', 'Как оформить формулу полезной модели?', 'Какие нормы СНиП РК для сейсмики в Алматы?'],
    kk: ['Ортасында 10 кН күші бар 6 м арқалықтың тірек реакциялары', 'Солтүстік үшін 09Г2С және Болат 45 салыстыр', 'Пайдалы модель формуласын қалай ресімдейді?', 'Алматыдағы сейсмикаға арналған ҚР ҚНжЕ нормалары қандай?'],
    en: ['Support reactions of a 6 m beam with 10 kN at midspan', 'Compare 09G2S and Steel 45 for northern climates', 'How is a utility model claim written?', 'Which SNiP KZ codes cover seismic design in Almaty?'],
  }[language];
  const a = {
    ru: ['**Шаг 1.** Составьте расчётную схему.\n\n- ΣFy = 0\n- ΣM_A = 0\n\nПо симметрии R_A = R_B.', 'У 09Г2С выше ударная вязкость при низких температурах; Сталь 45 прочнее, но хрупче на морозе.', 'Формула состоит из ограничительной и отличительной частей, разделённых словами «отличающийся тем, что».', 'Смотрите СП РК 2.03-30 «Строительство в сейсмических зонах».'],
    kk: ['**1-қадам.** Есептік сұлбаны құрыңыз.\n\n- ΣFy = 0\n- ΣM_A = 0\n\nСимметрия бойынша R_A = R_B.', '09Г2С төмен температурада соққы тұтқырлығы жоғары; Болат 45 берік, бірақ аязда сынғыш.', 'Формула шектеуші және айырмашылық бөліктерінен тұрады.', 'ҚР ҚЕ 2.03-30 «Сейсмикалық аймақтарда құрылыс» қараңыз.'],
    en: ['**Step 1.** Draw the free-body diagram.\n\n- ΣFy = 0\n- ΣM_A = 0\n\nBy symmetry R_A = R_B.', '09G2S keeps its impact toughness at low temperature; Steel 45 is stronger but more brittle in frost.', 'A claim has a preamble and a characterising part joined by "characterised in that".', 'See SP RK 2.03-30 "Construction in seismic zones".'],
  }[language];
  const more = {
    ru: '**Шаг 2.** Запишите ΣFy = 0: R_A + R_B − F = 0.\n\n**Шаг 3.** Моменты относительно A: R_B · L − F · L/2 = 0.\n\n**Шаг 4.** Выразите R_B через F и подставьте в шаг 2.\n\n**Шаг 5.** Проверьте размерности: силы в кН, плечи в м.\n\n**Шаг 6.** Сравните результат с условием симметрии.',
    kk: '**2-қадам.** ΣFy = 0 жазыңыз: R_A + R_B − F = 0.\n\n**3-қадам.** A нүктесіне қатысты моменттер: R_B · L − F · L/2 = 0.\n\n**4-қадам.** R_B-ны F арқылы өрнектеп, 2-қадамға қойыңыз.\n\n**5-қадам.** Өлшемдерді тексеріңіз: күштер кН, иіндер м.\n\n**6-қадам.** Нәтижені симметрия шартымен салыстырыңыз.',
    en: '**Step 2.** Write ΣFy = 0: R_A + R_B − F = 0.\n\n**Step 3.** Moments about A: R_B · L − F · L/2 = 0.\n\n**Step 4.** Express R_B in terms of F and substitute into step 2.\n\n**Step 5.** Check units: forces in kN, lever arms in m.\n\n**Step 6.** Compare the result with the symmetry condition.',
  }[language];
  a[0] = `${a[0]}\n\n${more}`;
  const modules = ['tutor', 'material', 'patent', 'engi_legal'];
  storeSavedAiNotes(localStorage, '00000000-0000-4000-8000-000000000011', modules.map((module, i) => ({
    id: `demo-note-${i + 1}`, module, query: `${tag} ${q[i]}`, response: a[i], savedAt: new Date(Date.UTC(2026, 11, 15 - i, 8 + i)).toISOString(),
  })));
}

/**
 * Localhost-only Documents & Images overlay (?library=demo|empty|fail|slow). SYNTHETIC files in the
 * exact API shapes; state lives in memory for the page view so uploads and deletes behave like a real
 * library. Error paths use the server's real error codes:
 *  - upload a file whose name contains "quota"  -> 409 document_quota_exceeded / image_quota_exceeded
 *  - "dims" (image)                                -> 422 image_dimensions_too_large
 *  - "broken"                                      -> 422 processing_failed / invalid_image
 *  - "processing" in the name                      -> uploaded but still processing
 *  - deleting the document "demo-doc-locked"       -> 500 (delete error, file stays)
 *  - mode "fail": lists return 500; "slow": lists take 15 s (loading state); "empty": no files.
 */
export function installLibraryFixture(language: 'ru' | 'kk' | 'en', mode: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const n = {
    ru: { d: ['Сопромат — лекция 4.pdf', 'Задание по статике.docx', 'Конспект — фермы.md', 'Скан чертежа узла.pdf', 'Отчёт по лабораторной 2.pdf', 'Протокол испытаний.pdf', 'Методичка ТММ.txt'], i: ['Схема балки.png', 'Эпюра моментов.jpg', 'Узел фермы.webp', 'Чертёж опоры.png', 'Фото стенда.jpg', 'Схема цепи.png', 'Деталь вала.png', 'Разрез редуктора.jpg'] },
    kk: { d: ['Материалдар кедергісі — 4-дәріс.pdf', 'Статика тапсырмасы.docx', 'Конспект — фермалар.md', 'Түйін сызбасының сканы.pdf', '2-зертханалық есеп.pdf', 'Сынақ хаттамасы.pdf', 'МТМ әдістемесі.txt'], i: ['Арқалық сызбасы.png', 'Момент эпюрасы.jpg', 'Ферма түйіні.webp', 'Тірек сызбасы.png', 'Стенд фотосы.jpg', 'Тізбек сызбасы.png', 'Білік бөлшегі.png', 'Редуктор қимасы.jpg'] },
    en: { d: ['Strength of materials — lecture 4.pdf', 'Statics assignment.docx', 'Notes — trusses.md', 'Joint drawing scan.pdf', 'Lab report 2.pdf', 'Test protocol.pdf', 'Machine theory guide.txt'], i: ['Beam diagram.png', 'Moment diagram.jpg', 'Truss joint.webp', 'Support drawing.png', 'Test rig photo.jpg', 'Circuit diagram.png', 'Shaft detail.png', 'Gearbox section.jpg'] },
  }[language];
  const day = (d: number, h = 9) => new Date(Date.UTC(2026, 11, d, h)).toISOString();
  const doc = (id: string, name: string, type: string, mime: string, size: number, status: string, pages: number | null, d: number, issue: string | null = null) =>
    ({ id, original_filename: name, file_type: type, mime_type: mime, size_bytes: size, status, page_count: pages, issue, created_at: day(d), processed_at: status === 'ready' ? day(d) : null });
  let documents = mode === 'empty' ? [] : [
    doc('demo-doc-1', n.d[0], 'pdf', 'application/pdf', 2_480_000, 'ready', 18, 15),
    doc('demo-doc-2', n.d[1], 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 86_000, 'ready', 3, 14),
    doc('demo-doc-3', n.d[2], 'markdown', 'text/markdown', 9_400, 'ready', null, 13),
    doc('demo-doc-4', n.d[3], 'pdf', 'application/pdf', 5_100_000, 'failed', null, 12, 'ocr_required'),
    doc('demo-doc-5', n.d[4], 'pdf', 'application/pdf', 1_250_000, 'processing', null, 16),
    doc('demo-doc-locked', n.d[5], 'pdf', 'application/pdf', 640_000, 'ready', 7, 10),
    doc('demo-doc-7', n.d[6], 'txt', 'text/plain', 31_000, 'uploaded', null, 16),
  ];
  const img = (i: number, w: number, h: number, mime: string, status = 'ready', d = 6 + i) => ({ id: `demo-lib-img-${i}`, original_filename: n.i[i - 1], mime_type: mime, size_bytes: 140_000 + i * 53_000, width: w, height: h, status, issue: status === 'failed' ? 'processing_failed' : null, created_at: day(d), processed_at: status === 'ready' ? day(d) : null });
  let images = mode === 'empty' ? [] : [
    img(1, 1600, 900, 'image/png'), img(2, 1280, 720, 'image/jpeg'), img(3, 1024, 1024, 'image/webp'), img(4, 900, 1400, 'image/png'),
    img(5, 4032, 3024, 'image/jpeg', 'processing'), img(6, 1920, 1080, 'image/png', 'failed'), img(7, 2400, 800, 'image/png'), img(8, 1600, 1200, 'image/jpeg'),
  ];
  const PAGE = 6;
  let counter = 0;
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const err = (status: number, code: string) => json({ error: { code, message: `Synthetic ${code}` } }, status);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url.origin !== location.origin) return previous(input, init);
    const isDocs = url.pathname === '/api/documents' || url.pathname.startsWith('/api/documents/');
    const isImgs = url.pathname === '/api/images' || url.pathname.startsWith('/api/images/');
    if (!isDocs && !isImgs) return previous(input, init);
    if (method === 'GET') {
      await wait(mode === 'slow' ? 15_000 : 350);
      if (mode === 'fail') return err(500, 'demo_unavailable');
      if (isDocs) return json({ documents });
      const offset = Number(url.searchParams.get('cursor') ?? 0);
      const items = images.slice(offset, offset + PAGE);
      return json({ items, next_cursor: offset + PAGE < images.length ? String(offset + PAGE) : null });
    }
    if (method === 'POST') {
      const file = init?.body instanceof FormData ? init.body.get('file') : null;
      if (!(file instanceof File)) return err(400, 'invalid_upload');
      await wait(1600);
      if (/quota/i.test(file.name)) return err(409, isDocs ? 'document_quota_exceeded' : 'image_quota_exceeded');
      if (isImgs && /dims/i.test(file.name)) return err(422, 'image_dimensions_too_large');
      if (/broken/i.test(file.name)) return err(422, isDocs ? 'processing_failed' : 'invalid_image');
      counter += 1;
      const status = /processing/i.test(file.name) ? 'processing' : 'ready';
      if (isDocs) {
        const extension = file.name.split('.').pop()?.toLowerCase() ?? 'pdf';
        const created = doc(`demo-up-doc-${counter}`, file.name, extension === 'md' ? 'markdown' : extension, file.type || 'application/octet-stream', file.size, status, status === 'ready' ? 1 : null, 17);
        created.created_at = new Date().toISOString();
        documents = [created, ...documents];
        return json({ document: created });
      }
      const created = { id: `demo-up-img-${counter}`, original_filename: file.name, mime_type: file.type, size_bytes: file.size, width: 1200, height: 800, status, issue: null, created_at: new Date().toISOString(), processed_at: null };
      images = [created, ...images];
      return json({ image: created });
    }
    if (method === 'DELETE') {
      await wait(500);
      const id = decodeURIComponent(url.pathname.split('/').pop() ?? '');
      if (id === 'demo-doc-locked') return err(500, 'demo_delete_failed');
      if (isDocs) documents = documents.filter(item => item.id !== id);
      else images = images.filter(item => item.id !== id);
      return new Response(null, { status: 204 });
    }
    return previous(input, init);
  };
}

/**
 * Localhost-only Projects / Recruitment / EngiMatch overlay (?collab=demo|empty|fail|slow).
 * SYNTHETIC data in the exact API shapes the existing clients consume; mutations change the
 * in-memory state so whole flows (create, edit, archive, roles, apply, accept, invite, withdraw,
 * message) behave like a real backend for one page view. Nothing leaves the page.
 *  - applying to the role "demo-role-fail" returns 500 (error state)
 *  - mode "fail": every list read returns 500; "slow": reads take 15 s; "empty": no data.
 */
export function installCollabFixture(language: 'ru' | 'kk' | 'en', mode: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const ME = '00000000-0000-4000-8000-000000000011';
  const L = (ru: string, kk: string, en: string) => ({ ru, kk, en }[language]);
  const tax = (id: string, ru: string, kk: string, en: string) => ({ id, slug: id, label_ru: ru, label_kk: kk, label_en: en });
  const disciplines = [tax('d-mech', 'Машиностроение', 'Машина жасау', 'Mechanical engineering'), tax('d-civil', 'Строительство', 'Құрылыс', 'Civil engineering'), tax('d-elec', 'Электротехника', 'Электротехника', 'Electrical engineering'), tax('d-soft', 'Программная инженерия', 'Бағдарламалық инженерия', 'Software engineering')];
  const skills = [tax('s-fea', 'Расчёт МКЭ', 'АЭӘ есебі', 'FEA'), tax('s-cad', 'CAD-моделирование', 'CAD модельдеу', 'CAD modelling'), tax('s-statics', 'Статика', 'Статика', 'Statics'), tax('s-python', 'Python', 'Python', 'Python'), tax('s-arduino', 'Микроконтроллеры', 'Микроконтроллерлер', 'Microcontrollers')];
  const taxonomies = { disciplines, skills, tools: [tax('t-solid', 'SolidWorks', 'SolidWorks', 'SolidWorks'), tax('t-ansys', 'ANSYS', 'ANSYS', 'ANSYS')], interests: [tax('i-energy', 'Энергетика', 'Энергетика', 'Energy')] };
  const person = (id: string, name: string) => ({ id, username: name.toLowerCase().replace(/\s+/g, '.'), display_name: name, avatar_url: null });
  const me = person(ME, L('Демо-профиль', 'Демо-профиль', 'Demo profile'));
  const aigerim = person('p-aigerim', 'Айгерим Касымова'), arman = person('p-arman', 'Арман Жумабеков'), dana = person('p-dana', 'Дана Сериккызы'), timur = person('p-timur', 'Тимур Ахметов');
  const day = (d: number) => new Date(Date.UTC(2026, 11, d, 9)).toISOString();
  type P = { id: string; title: string; description: string; primary_discipline: ReturnType<typeof tax> | null; primary_discipline_id: string | null; status: string; visibility: string; owner: ReturnType<typeof person>; owner_id: string; created_at: string; updated_at: string };
  const project = (id: string, title: string, description: string, disc: number | null, status: string, owner: ReturnType<typeof person>, d: number, visibility = 'authenticated'): P =>
    ({ id, title, description, primary_discipline: disc === null ? null : disciplines[disc], primary_discipline_id: disc === null ? null : disciplines[disc].id, status, visibility, owner, owner_id: owner.id, created_at: day(d), updated_at: day(d) });
  let projects: P[] = mode === 'empty' ? [] : [
    project('pr-stand', L('Стенд для испытания балок', 'Арқалықтарды сынауға арналған стенд', 'Beam test rig'), L('Собрать стенд для трёхточечного изгиба и сравнить прогибы с расчётом МКЭ.', 'Үш нүктелі иілу стендін жинап, майысуды АЭӘ есебімен салыстыру.', 'Build a three-point bending rig and compare deflections with FEA.'), 0, 'open', me, 10),
    project('pr-solar', L('Солнечная зарядная станция', 'Күн зарядтау станциясы', 'Solar charging station'), L('Концепция зарядной станции для кампуса.', 'Кампусқа арналған зарядтау станциясының тұжырымдамасы.', 'Concept of a campus charging station.'), 2, 'draft', me, 12, 'private'),
    project('pr-course', L('Курсовой проект по ТММ', 'ММТ бойынша курстық жоба', 'Machine theory coursework'), L('Завершённая курсовая работа.', 'Аяқталған курстық жұмыс.', 'Completed coursework.'), 0, 'archived', me, 2),
    project('pr-drone', L('Беспилотник для мониторинга ЛЭП', 'ЭБЖ мониторингіне арналған ұшқышсыз аппарат', 'Power-line inspection drone'), L('Нужна команда для рамы, электроники и ПО распознавания дефектов.', 'Рама, электроника және ақауларды тану БҚ үшін команда керек.', 'A team for the frame, electronics and defect-recognition software.'), 3, 'open', aigerim, 14),
    project('pr-twin', L('Цифровой двойник насосной станции', 'Сорғы станциясының цифрлық егізі', 'Pump station digital twin'), L('Модель в реальном времени по данным датчиков.', 'Датчиктер деректері бойынша нақты уақыт моделі.', 'A real-time model from sensor data.'), 3, 'in_progress', arman, 8),
    project('pr-bridge', L('Модель моста из ДСП', 'ЖСП көпір моделі', 'Particle-board bridge model'), L('Конкурсный мост: расчёт и испытание.', 'Конкурстық көпір: есеп және сынақ.', 'Competition bridge: calculation and testing.'), 1, 'completed', dana, 4),
    project('pr-wind', L('Малый ветрогенератор', 'Шағын жел генераторы', 'Small wind turbine'), L('Лопасти и генератор для учебной лаборатории.', 'Оқу зертханасына арналған қалақтар мен генератор.', 'Blades and generator for a teaching lab.'), 2, 'open', timur, 15),
    project('pr-crane', L('Расчёт козлового крана', 'Қақпалы кранды есептеу', 'Gantry crane analysis'), L('Проверка металлоконструкции на прочность.', 'Металл конструкцияны беріктікке тексеру.', 'Strength check of the steel structure.'), 1, 'open', aigerim, 6),
  ];
  type R = { id: string; project_id: string; title: string; description: string; discipline_id: string | null; discipline: ReturnType<typeof tax> | null; positions_total: number; positions_filled: number; positions_available: number; status: string; skills: Array<{ skill: ReturnType<typeof tax>; requirement: string; weight: number }>; created_at: string; updated_at: string };
  const role = (id: string, projectId: string, title: string, description: string, disc: number, total: number, filled: number, status: string, skillDefs: Array<[number, string, number]>): R =>
    ({ id, project_id: projectId, title, description, discipline_id: disciplines[disc].id, discipline: disciplines[disc], positions_total: total, positions_filled: filled, positions_available: total - filled, status, skills: skillDefs.map(([s, requirement, weight]) => ({ skill: skills[s], requirement, weight })), created_at: day(11), updated_at: day(11) });
  let roles: R[] = mode === 'empty' ? [] : [
    role('r-calc', 'pr-stand', L('Инженер-расчётчик', 'Есептеуші инженер', 'Analysis engineer'), L('Модель МКЭ и сравнение с экспериментом.', 'АЭӘ моделі және экспериментпен салыстыру.', 'FEA model and comparison with tests.'), 0, 2, 1, 'open', [[0, 'required', 60], [2, 'required', 30], [3, 'optional', 10]]),
    role('r-elec', 'pr-stand', L('Инженер по измерениям', 'Өлшеу инженері', 'Instrumentation engineer'), L('Тензодатчики и сбор данных.', 'Тензодатчиктер және деректер жинау.', 'Strain gauges and data acquisition.'), 2, 1, 0, 'open', [[4, 'required', 70], [3, 'optional', 30]]),
    role('r-tech', 'pr-stand', L('Технолог', 'Технолог', 'Manufacturing engineer'), L('Изготовление опор и оснастки.', 'Тіректер мен жабдықты дайындау.', 'Fabricating supports and fixtures.'), 0, 1, 1, 'filled', [[1, 'required', 100]]),
    role('r-soft', 'pr-drone', L('Разработчик ПО распознавания', 'Тану БҚ әзірлеушісі', 'Recognition software developer'), L('Нейросеть для поиска дефектов изоляторов.', 'Оқшаулағыш ақауларын іздеуге арналған нейрожелі.', 'A neural network to find insulator defects.'), 3, 2, 0, 'open', [[3, 'required', 80]]),
    role('demo-role-fail', 'pr-drone', L('Конструктор рамы', 'Рама конструкторы', 'Frame designer'), L('Лёгкая рама из композита.', 'Композиттен жасалған жеңіл рама.', 'A lightweight composite frame.'), 0, 1, 0, 'open', [[1, 'required', 60], [0, 'optional', 40]]),
    role('r-pilot', 'pr-drone', L('Оператор БПЛА', 'ҰҰА операторы', 'Drone pilot'), L('Полевые испытания.', 'Далалық сынақтар.', 'Field tests.'), 2, 1, 0, 'closed', []),
    role('r-twin', 'pr-twin', L('Аналитик данных', 'Деректер талдаушысы', 'Data analyst'), '', 3, 1, 0, 'open', [[3, 'required', 100]]),
    role('r-crane', 'pr-crane', L('Расчётчик металлоконструкций', 'Металл конструкцияларын есептеуші', 'Steel structure analyst'), '', 1, 1, 0, 'open', [[2, 'required', 100]]),
    role('r-bridge', 'pr-bridge', L('Расчётчик фермы', 'Ферма есептеушісі', 'Truss analyst'), '', 1, 1, 1, 'filled', [[2, 'required', 100]]),
  ];
  const roleSummary = (r: R) => { const p = projects.find(x => x.id === r.project_id)!; return { id: r.id, project_id: r.project_id, title: r.title, status: r.status, project: { id: p.id, owner_id: p.owner_id, title: p.title, status: p.status } }; };
  type A = { id: string; project_id: string; role_id: string; applicant_id: string; applicant: ReturnType<typeof person>; note: string; status: string; created_at: string; updated_at: string; decided_at: string | null };
  let applications: A[] = mode === 'empty' ? [] : [
    { id: 'a-dana', project_id: 'pr-stand', role_id: 'r-calc', applicant_id: dana.id, applicant: dana, note: L('Делала МКЭ-расчёт фермы в ANSYS, могу взять модель балки.', 'ANSYS-те ферманың АЭӘ есебін жасадым, арқалық моделін ала аламын.', 'I did an FEA truss model in ANSYS and can take the beam model.'), status: 'pending', created_at: day(15), updated_at: day(15), decided_at: null },
    { id: 'a-arman', project_id: 'pr-stand', role_id: 'r-calc', applicant_id: arman.id, applicant: arman, note: '', status: 'accepted', created_at: day(12), updated_at: day(13), decided_at: day(13) },
    { id: 'a-me-twin', project_id: 'pr-twin', role_id: 'r-twin', applicant_id: ME, applicant: me, note: L('Работаю с Python и pandas.', 'Python және pandas-пен жұмыс істеймін.', 'I work with Python and pandas.'), status: 'pending', created_at: day(14), updated_at: day(14), decided_at: null },
    { id: 'a-me-bridge', project_id: 'pr-bridge', role_id: 'r-bridge', applicant_id: ME, applicant: me, note: '', status: 'accepted', created_at: day(3), updated_at: day(4), decided_at: day(4) },
  ];
  type I = { id: string; project_id: string; role_id: string; invitee_id: string; inviter_id: string; invitee: ReturnType<typeof person>; inviter: ReturnType<typeof person>; note: string; status: string; expires_at: string; created_at: string; updated_at: string; decided_at: string | null };
  const future = new Date(Date.now() + 6 * 86_400_000).toISOString(), past = new Date(Date.now() - 2 * 86_400_000).toISOString();
  let invitations: I[] = mode === 'empty' ? [] : [
    { id: 'i-timur', project_id: 'pr-stand', role_id: 'r-elec', invitee_id: timur.id, inviter_id: ME, invitee: timur, inviter: me, note: '', status: 'pending', expires_at: future, created_at: day(15), updated_at: day(15), decided_at: null },
    { id: 'i-me-drone', project_id: 'pr-drone', role_id: 'r-soft', invitee_id: ME, inviter_id: aigerim.id, invitee: me, inviter: aigerim, note: L('Видела ваш проект по распознаванию — присоединяйтесь!', 'Тану жобаңызды көрдім — қосылыңыз!', 'I saw your recognition project — join us!'), status: 'pending', expires_at: future, created_at: day(15), updated_at: day(15), decided_at: null },
    { id: 'i-me-old', project_id: 'pr-crane', role_id: 'r-crane', invitee_id: ME, inviter_id: aigerim.id, invitee: me, inviter: aigerim, note: '', status: 'pending', expires_at: past, created_at: day(1), updated_at: day(1), decided_at: null },
    { id: 'i-me-twin', project_id: 'pr-twin', role_id: 'r-twin', invitee_id: ME, inviter_id: arman.id, invitee: me, inviter: arman, note: '', status: 'accepted', expires_at: future, created_at: day(5), updated_at: day(6), decided_at: day(6) },
  ];
  const withRole = <T extends { role_id: string }>(row: T) => { const r = roles.find(x => x.id === row.role_id); return { ...row, role: r ? roleSummary(r) : null }; };
  const profile = (p: ReturnType<typeof person>, disc: number, uni: string) => ({ ...p, university_name: uni, primary_discipline: disciplines[disc], bio: null, portfolio_url: null, available_for_projects: true, skills: [], tools: [], interests: [] });
  const candidates = [profile(dana, 0, 'Satbayev University'), profile(timur, 2, 'AUES'), profile(arman, 3, 'KBTU')];
  const score = (s: number, reasons: string[], req: string[], miss: string[], opt: string[] = [], tools: string[] = []) => ({ score: s, scoring_version: 'engi-match-v1', matched_required_skills: req, missing_required_skills: miss, matched_optional_skills: opt, discipline_match: s > 60, shared_tools: tools, shared_interests: [], shared_languages: s > 70 ? ['ru', 'kk'] : [], reasons, explanation: '' });
  const teammates = mode === 'empty' ? [] : [
    { ...score(86, [L('Совпадает направление и оба обязательных навыка', 'Бағыт пен екі міндетті дағды сәйкес', 'Same discipline and both required skills')], [L('Расчёт МКЭ', 'АЭӘ есебі', 'FEA'), L('Статика', 'Статика', 'Statics')], [], ['Python'], ['ANSYS']), profile: candidates[0] },
    { ...score(72, [L('Есть ключевой навык МКЭ', 'АЭӘ негізгі дағдысы бар', 'Has the key FEA skill')], [L('Расчёт МКЭ', 'АЭӘ есебі', 'FEA')], [L('Статика', 'Статика', 'Statics')]), profile: candidates[2] },
    { ...score(41, [L('Доступен для проектов', 'Жобаларға қолжетімді', 'Available for projects')], [], [L('Расчёт МКЭ', 'АЭӘ есебі', 'FEA'), L('Статика', 'Статика', 'Statics')]), profile: candidates[1] },
  ];
  const projectMatches = () => mode === 'empty' ? [] : [
    { ...score(81, [L('Python совпадает с обязательным навыком', 'Python міндетті дағдымен сәйкес', 'Python matches the required skill')], ['Python'], []), project: projects.find(p => p.id === 'pr-drone')!, role: roles.find(r => r.id === 'r-soft')! },
    { ...score(64, [L('Близкое направление', 'Жақын бағыт', 'Related discipline')], [], [L('CAD-моделирование', 'CAD модельдеу', 'CAD modelling')]), project: projects.find(p => p.id === 'pr-drone')!, role: roles.find(r => r.id === 'demo-role-fail')! },
    { ...score(58, [L('Python пригодится для обработки данных', 'Python деректерді өңдеуге пайдалы', 'Python helps with data processing')], ['Python'], []), project: projects.find(p => p.id === 'pr-twin')!, role: roles.find(r => r.id === 'r-twin')! },
  ];
  const summary = (p: P) => ({ id: p.id, title: p.title, description: p.description, primary_discipline: p.primary_discipline, status: p.status, owner: p.owner, created_at: p.created_at, updated_at: p.updated_at });
  let counter = 0;
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const fail = () => json({ error: { code: 'demo_unavailable', message: 'Synthetic failure' } }, 500);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const page = <T,>(rows: T[], url: URL) => { const offset = Number(url.searchParams.get('cursor') ?? 0); const limit = Number(url.searchParams.get('limit') ?? 12); const size = Math.min(limit, 4); return { items: rows.slice(offset, offset + size), next: offset + size < rows.length ? String(offset + size) : null }; };
  const OURS = /^\/api\/(profile-taxonomies|me\/projects|projects|project-roles|project-applications|project-invitations|me\/project-applications|me\/project-invitations|profiles|direct-conversations|engimatch)/;
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url.origin !== location.origin || !OURS.test(url.pathname)) return previous(input, init);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    const path = url.pathname;
    if (method === 'GET') {
      await wait(mode === 'slow' ? 15_000 : 300);
      if (mode === 'fail') return fail();
      if (path === '/api/profile-taxonomies') return json(taxonomies);
      if (path === '/api/me/projects') { const rows = projects.filter(p => p.owner_id === ME); const { items, next } = page(rows, url); return json({ projects: items, next_cursor: next }); }
      if (path === '/api/projects') {
        const q = (url.searchParams.get('query') ?? '').toLowerCase(), d = url.searchParams.get('discipline'), s = url.searchParams.get('status');
        const rows = projects.filter(p => p.owner_id !== ME && ['open', 'in_progress', 'completed'].includes(p.status) && (!q || `${p.title} ${p.description}`.toLowerCase().includes(q)) && (!d || p.primary_discipline_id === d) && (!s || p.status === s)).map(summary);
        const { items, next } = page(rows, url); return json({ projects: items, next_cursor: next });
      }
      let m = path.match(/^\/api\/projects\/([^/]+)$/);
      if (m) { const p = projects.find(x => x.id === m![1]); return p ? json({ project: p.owner_id === ME ? p : summary(p) }) : json({ error: { code: 'project_not_found', message: '' } }, 404); }
      if ((m = path.match(/^\/api\/projects\/([^/]+)\/roles$/))) return json({ roles: roles.filter(r => r.project_id === m![1]) });
      if ((m = path.match(/^\/api\/projects\/([^/]+)\/applications$/))) return json({ applications: applications.filter(a => a.project_id === m![1]).map(withRole) });
      if ((m = path.match(/^\/api\/projects\/([^/]+)\/invitations$/))) return json({ invitations: invitations.filter(i => i.project_id === m![1]).map(withRole) });
      if (path === '/api/me/project-applications') return json({ applications: applications.filter(a => a.applicant_id === ME).map(withRole) });
      if (path === '/api/me/project-invitations') return json({ invitations: invitations.filter(i => i.invitee_id === ME).map(withRole) });
      if (path === '/api/profiles') return json({ profiles: mode === 'empty' ? [] : candidates, next_cursor: null });
      if (path.match(/^\/api\/project-roles\/[^/]+\/matches$/)) { await wait(500); return json({ matches: teammates, scoring_version: 'engi-match-v1', candidate_pool_limited_to: 25 }); }
      if (path === '/api/engimatch/projects') { await wait(500); return json({ matches: projectMatches(), scoring_version: 'engi-match-v1', candidate_pool_limited_to: 25 }); }
      return previous(input, init);
    }
    await wait(450);
    const now = new Date().toISOString();
    let m: RegExpMatchArray | null;
    if (path === '/api/projects' && method === 'POST') {
      counter += 1;
      const disc = disciplines.find(d => d.id === body.primary_discipline_id) ?? null;
      const created: P = { id: `pr-new-${counter}`, title: body.title, description: body.description ?? '', primary_discipline: disc, primary_discipline_id: disc?.id ?? null, status: body.status, visibility: body.visibility, owner: me, owner_id: ME, created_at: now, updated_at: now };
      projects = [created, ...projects]; return json({ project: created });
    }
    if ((m = path.match(/^\/api\/projects\/([^/]+)$/))) {
      const p = projects.find(x => x.id === m![1]); if (!p) return fail();
      if (method === 'PATCH') { const disc = body.primary_discipline_id !== undefined ? disciplines.find(d => d.id === body.primary_discipline_id) ?? null : p.primary_discipline; Object.assign(p, body, { primary_discipline: disc, primary_discipline_id: disc?.id ?? null, updated_at: now }); return json({ project: p }); }
      if (method === 'DELETE') { p.status = 'archived'; p.updated_at = now; return json({ project: p, archived: true }); }
    }
    if ((m = path.match(/^\/api\/projects\/([^/]+)\/roles$/)) && method === 'POST') {
      counter += 1;
      const disc = disciplines.find(d => d.id === body.discipline_id) ?? null;
      const created: R = { id: `r-new-${counter}`, project_id: m[1], title: body.title, description: body.description ?? '', discipline_id: disc?.id ?? null, discipline: disc, positions_total: body.positions_total, positions_filled: 0, positions_available: body.positions_total, status: 'open', skills: (body.skills ?? []).map((s: { skill_id: string; requirement: string; weight: number }) => ({ skill: skills.find(x => x.id === s.skill_id)!, requirement: s.requirement, weight: s.weight })), created_at: now, updated_at: now };
      roles = [...roles, created]; return json({ role: created });
    }
    if ((m = path.match(/^\/api\/project-roles\/([^/]+)$/))) {
      const r = roles.find(x => x.id === m![1]); if (!r) return fail();
      if (method === 'PATCH') { const disc = disciplines.find(d => d.id === body.discipline_id) ?? null; Object.assign(r, { title: body.title, description: body.description, discipline_id: disc?.id ?? null, discipline: disc, positions_total: body.positions_total, positions_available: body.positions_total - r.positions_filled, skills: (body.skills ?? []).map((s: { skill_id: string; requirement: string; weight: number }) => ({ skill: skills.find(x => x.id === s.skill_id)!, requirement: s.requirement, weight: s.weight })) }, body.status ? { status: body.status } : {}); return json({ role: r }); }
      if (method === 'DELETE') { r.status = 'closed'; return json({ role: r, closed: true }); }
    }
    if ((m = path.match(/^\/api\/project-roles\/([^/]+)\/applications$/)) && method === 'POST') {
      if (m[1] === 'demo-role-fail') return fail();
      const r = roles.find(x => x.id === m![1])!; counter += 1;
      const created: A = { id: `a-new-${counter}`, project_id: r.project_id, role_id: r.id, applicant_id: ME, applicant: me, note: body.note ?? '', status: 'pending', created_at: now, updated_at: now, decided_at: null };
      applications = [...applications, created]; return json({ application: withRole(created) });
    }
    if ((m = path.match(/^\/api\/project-applications\/([^/]+)\/(accept|reject|withdraw)$/))) {
      const a = applications.find(x => x.id === m![1]); if (!a) return fail();
      a.status = { accept: 'accepted', reject: 'rejected', withdraw: 'withdrawn' }[m[2]]!; a.decided_at = now;
      if (m[2] === 'accept') { const r = roles.find(x => x.id === a.role_id)!; r.positions_filled += 1; r.positions_available = r.positions_total - r.positions_filled; if (r.positions_available <= 0) r.status = 'filled'; }
      return json({ application: withRole(a) });
    }
    if ((m = path.match(/^\/api\/project-roles\/([^/]+)\/invitations$/)) && method === 'POST') {
      const r = roles.find(x => x.id === m![1])!; const who = candidates.find(c => c.id === body.invitee_id)!; counter += 1;
      const created: I = { id: `i-new-${counter}`, project_id: r.project_id, role_id: r.id, invitee_id: who.id, inviter_id: ME, invitee: person(who.id, who.display_name!), inviter: me, note: body.note ?? '', status: 'pending', expires_at: future, created_at: now, updated_at: now, decided_at: null };
      invitations = [...invitations, created]; return json({ invitation: withRole(created) });
    }
    if ((m = path.match(/^\/api\/project-invitations\/([^/]+)\/(accept|reject|cancel)$/))) {
      const i = invitations.find(x => x.id === m![1]); if (!i) return fail();
      i.status = { accept: 'accepted', reject: 'rejected', cancel: 'cancelled' }[m[2]]!; i.decided_at = now; return json({ invitation: withRole(i) });
    }
    if (path === '/api/direct-conversations' && method === 'POST') return json({ conversation_id: '00000000-0000-4000-8000-0000000000c1' });
    return previous(input, init);
  };
}

/**
 * Localhost-only Messages overlay (?chat=demo|empty|fail|slow). SYNTHETIC conversations and messages
 * in the exact API shapes DirectChatTab consumes; state is in memory for one page view, so sending,
 * reading (unread counts), starting a conversation and the background poll behave like a backend.
 *  - The first message sent in the conversation with Arman gets a scripted reply on the next poll,
 *    which shows polling delivering an incoming message (no real person or AI is involved).
 *  - Sending the text "fail" returns 500 (error state, draft kept).
 *  - mode "fail": reads return 500; "slow": reads take 15 s; "empty": no conversations.
 */
export function installChatFixture(language: 'ru' | 'kk' | 'en', mode: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const ME = '00000000-0000-4000-8000-000000000011';
  const L = (ru: string, kk: string, en: string) => ({ ru, kk, en }[language]);
  const person = (id: string, name: string) => ({ id, username: name.toLowerCase().replace(/\s+/g, '.'), display_name: name, avatar_url: null });
  const aigerim = person('p-aigerim', 'Айгерим Касымова'), arman = person('p-arman', 'Арман Жумабеков'), dana = person('p-dana', 'Дана Сериккызы'), timur = person('p-timur', 'Тимур Ахметов');
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
  type M = { id: string; conversation_id: string; sender_id: string; client_message_id: string; content: string; created_at: string; edited_at: string | null };
  type C = { id: string; other_user: ReturnType<typeof person>; created_from_project_id: string | null; created_at: string; updated_at: string; unread: number };
  let seq = 0;
  const msg = (conversation: string, sender: string, content: string, minutes: number, edited = false): M => ({ id: `m-${++seq}`, conversation_id: conversation, sender_id: sender, client_message_id: `c-${seq}`, content, created_at: ago(minutes), edited_at: edited ? ago(minutes - 1) : null });
  let conversations: C[] = mode === 'empty' ? [] : [
    { id: 'conv-aigerim', other_user: aigerim, created_from_project_id: 'pr-drone', created_at: ago(4000), updated_at: ago(12), unread: 2 },
    { id: 'conv-arman', other_user: arman, created_from_project_id: 'pr-stand', created_at: ago(9000), updated_at: ago(180), unread: 0 },
    { id: 'conv-dana', other_user: dana, created_from_project_id: 'pr-stand', created_at: ago(20000), updated_at: ago(2900), unread: 1 },
    { id: 'conv-timur', other_user: timur, created_from_project_id: 'pr-wind', created_at: ago(40000), updated_at: ago(30000), unread: 0 },
  ];
  let messages: M[] = mode === 'empty' ? [] : [
    msg('conv-aigerim', ME, L('Добрый день! Посмотрел описание беспилотника — какие данные уже есть для обучения модели?', 'Сәлеметсіз бе! Ұшқышсыз аппарат сипаттамасын қарадым — модельді оқытуға қандай деректер бар?', 'Hello! I read the drone brief — what data do you already have for training?'), 1500),
    msg('conv-aigerim', aigerim.id, L('Около 600 фото изоляторов с разметкой дефектов. Ещё 200 снимем на следующей неделе.', 'Ақаулары белгіленген 600-ге жуық оқшаулағыш фотосы бар. Тағы 200-ін келесі аптада түсіреміз.', 'About 600 labelled insulator photos. We will shoot 200 more next week.'), 1490),
    msg('conv-aigerim', ME, L('Отлично. Предлагаю начать с YOLOv8 и проверить точность на отложенной выборке.', 'Тамаша. YOLOv8-ден бастап, кейінге қалдырылған іріктемеде дәлдікті тексеруді ұсынамын.', 'Great. I suggest starting with YOLOv8 and checking accuracy on a held-out set.'), 1480, true),
    msg('conv-aigerim', aigerim.id, L('Договорились. Скинула ссылку на датасет в общий диск проекта.', 'Келістік. Датасет сілтемесін жобаның ортақ дискісіне салдым.', 'Agreed. I put the dataset link in the project drive.'), 14),
    msg('conv-aigerim', aigerim.id, L('Когда будет первый прогон, напишите — обсудим метрики. Ещё: для полевых испытаний нужен допуск, оформлением займусь сама, от вас понадобятся только данные паспорта оборудования и описание алгоритма в одном абзаце.', 'Алғашқы іске қосу болғанда жазыңыз — метрикаларды талқылаймыз. Тағы: далалық сынақтарға рұқсат керек, мен өзім рәсімдеймін, сізден тек жабдық паспортының деректері мен алгоритмнің бір абзацтық сипаттамасы қажет.', 'Write when the first run is done — we will discuss the metrics. Also: field tests need a permit; I will handle the paperwork, I only need the equipment passport data and a one-paragraph description of the algorithm from you.'), 12),
    msg('conv-arman', arman.id, L('Привет! Принял заявку на роль расчётчика, спасибо.', 'Сәлем! Есептеуші рөліне өтінімді қабылдадым, рахмет.', 'Hi! I accepted the analyst application, thanks.'), 200),
    msg('conv-arman', ME, L('Спасибо! Начну с модели балки в ANSYS.', 'Рахмет! ANSYS-те арқалық моделінен бастаймын.', 'Thanks! I will start with the beam model in ANSYS.'), 180),
    msg('conv-dana', dana.id, L('Можно уточнить нагрузку для стенда — 10 кН в середине пролёта?', 'Стенд жүктемесін нақтылауға бола ма — аралық ортасында 10 кН ба?', 'Can you confirm the rig load — 10 kN at midspan?'), 2900),
    msg('conv-timur', ME, L('Тимур, приглашение на роль инженера по измерениям ещё в силе.', 'Тимур, өлшеу инженері рөліне шақыру әлі күшінде.', 'Timur, the instrumentation role invitation still stands.'), 30000),
  ];
  const contacts = mode === 'empty' ? [] : [
    { profile: aigerim, project_id: 'pr-drone', project_title: L('Беспилотник для мониторинга ЛЭП', 'ЭБЖ мониторингіне арналған ұшқышсыз аппарат', 'Power-line inspection drone'), role_title: null, relationship_kind: 'owner' },
    { profile: arman, project_id: 'pr-stand', project_title: L('Стенд для испытания балок', 'Арқалықтарды сынауға арналған стенд', 'Beam test rig'), role_title: L('Инженер-расчётчик', 'Есептеуші инженер', 'Analysis engineer'), relationship_kind: 'member' },
    { profile: person('p-saule', 'Сауле Нурланова'), project_id: 'pr-twin', project_title: L('Цифровой двойник насосной станции', 'Сорғы станциясының цифрлық егізі', 'Pump station digital twin'), role_title: L('Аналитик данных', 'Деректер талдаушысы', 'Data analyst'), relationship_kind: 'member' },
  ];
  let pendingReply: string | null = null;
  const view = (c: C) => {
    const rows = messages.filter(m => m.conversation_id === c.id);
    const last = rows[rows.length - 1];
    return { id: c.id, other_user: c.other_user, created_from_project_id: c.created_from_project_id, created_at: c.created_at, updated_at: c.updated_at, unread_count: c.unread,
      last_message: last ? { id: last.id, conversation_id: last.conversation_id, sender_id: last.sender_id, content: last.content, created_at: last.created_at } : null };
  };
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const fail = () => json({ error: { code: 'demo_unavailable', message: 'Synthetic failure' } }, 500);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const BLOCKS_KEY = 'engineerus.qa.blocks';
  const blockedByMe = new Set<string>((() => { try { const v = JSON.parse(sessionStorage.getItem(BLOCKS_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } })());
  const saveBlocks = () => { try { sessionStorage.setItem(BLOCKS_KEY, JSON.stringify([...blockedByMe])); } catch { /* storage unavailable */ } };
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname;
    if (url.origin !== location.origin || !(path.startsWith('/api/direct-conversations') || path.startsWith('/api/direct-chat'))) return previous(input, init);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    if (method === 'GET') {
      await wait(mode === 'slow' ? 15_000 : 250);
      if (mode === 'fail') return fail();
      if (path === '/api/direct-chat/eligible-contacts') return json({ contacts });
      if (path === '/api/direct-conversations') {
        if (pendingReply) { messages.push(msg(pendingReply, arman.id, L('Получил, спасибо! Посмотрю сегодня вечером.', 'Алдым, рахмет! Бүгін кешке қараймын.', 'Got it, thanks! I will look tonight.'), 0)); const c = conversations.find(x => x.id === pendingReply); if (c) { c.unread += 1; c.updated_at = new Date().toISOString(); } pendingReply = null; }
        const sorted = [...conversations].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        return json({ conversations: sorted.map(view), next_cursor: null });
      }
      const m = path.match(/^\/api\/direct-conversations\/([^/]+)\/messages$/);
      if (m) return json({ messages: messages.filter(x => x.conversation_id === m[1]), next_cursor: null });
      return previous(input, init);
    }
    await wait(350);
    if (path === '/api/direct-conversations' && method === 'POST') {
      const existing = conversations.find(c => c.other_user.id === body.target_profile_id);
      if (existing) return json({ conversation_id: existing.id });
      const contact = contacts.find(c => c.profile.id === body.target_profile_id);
      const created: C = { id: `conv-new-${++seq}`, other_user: contact?.profile ?? person(body.target_profile_id, body.target_profile_id), created_from_project_id: body.project_id ?? null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), unread: 0 };
      conversations = [created, ...conversations];
      return json({ conversation_id: created.id });
    }
    // Blocks mirror the server: idempotent 204s; while either side has blocked the other, sending
    // returns 403 direct_chat_blocked. The message "blocked" simulates the other person's block.
    const blockMatch = path.match(/^\/api\/direct-chat\/blocks\/([^/]+)$/);
    // Like the server, blocks survive a reload (kept in sessionStorage for the synthetic QA user).
    if (path === '/api/direct-chat/blocks' && method === 'GET') {
      return json({ blocks: [...blockedByMe].map(profile_id => ({ profile_id, created_at: '2026-12-21T09:00:00.000Z' })) });
    }
    if (blockMatch && method === 'POST') { blockedByMe.add(decodeURIComponent(blockMatch[1])); saveBlocks(); return new Response(null, { status: 204 }); }
    if (blockMatch && method === 'DELETE') { blockedByMe.delete(decodeURIComponent(blockMatch[1])); saveBlocks(); return new Response(null, { status: 204 }); }
    let m = path.match(/^\/api\/direct-conversations\/([^/]+)\/messages$/);
    if (m && method === 'POST') {
      if (String(body.content).trim().toLowerCase() === 'fail') return fail();
      const target = conversations.find(x => x.id === m![1])?.other_user.id;
      if ((target && blockedByMe.has(target)) || String(body.content).trim().toLowerCase() === 'blocked') {
        return json({ error: { code: 'direct_chat_blocked', message: 'Direct messaging is not allowed for this account relationship.' } }, 403);
      }
      const created: M = { id: `m-${++seq}`, conversation_id: m[1], sender_id: ME, client_message_id: body.client_message_id, content: body.content, created_at: new Date().toISOString(), edited_at: null };
      messages.push(created);
      const c = conversations.find(x => x.id === m![1]); if (c) c.updated_at = created.created_at;
      if (m[1] === 'conv-arman' && !messages.some(x => x.conversation_id === 'conv-arman' && x.sender_id === arman.id && Date.parse(x.created_at) > Date.now() - 60_000)) pendingReply = 'conv-arman';
      return json({ message: created });
    }
    if ((m = path.match(/^\/api\/direct-conversations\/([^/]+)\/read$/)) && method === 'POST') {
      const c = conversations.find(x => x.id === m![1]); if (c) c.unread = 0;
      return json({ read_at: new Date().toISOString() });
    }
    return previous(input, init);
  };
}

/**
 * Localhost-only Profile overlay (?profile=demo|empty|fail|slow|statsfail). SYNTHETIC account data in the
 * exact shapes ProfileTab and the App consume (/api/me, PATCH /api/me/profile, PATCH
 * /api/me/profile-settings, /api/profile-taxonomies, /api/profiles, /api/profiles/:id, /api/gamification).
 * State is in memory for one page view, so saving a profile or a setting really changes what is shown.
 *  - username "taken" → 409 username_taken; profile "Скрытый профиль" → 404 (privacy);
 *  - empty: a fresh account (no bio, skills, achievements); fail: /api/me returns 503 (profile error);
 *  - slow: /api/me takes 15 s (loading); statsfail: /api/gamification returns 503 (statistics error).
 */
export function installProfileFixture(language: 'ru' | 'kk' | 'en', mode: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const L = (ru: string, kk: string, en: string) => ({ ru, kk, en }[language]);
  const tax = (id: string, ru: string, kk: string, en: string) => ({ id, slug: id, label_ru: ru, label_kk: kk, label_en: en });
  const taxonomies = {
    disciplines: [tax('d-mech', 'Машиностроение', 'Машина жасау', 'Mechanical engineering'), tax('d-civil', 'Строительство', 'Құрылыс', 'Civil engineering'), tax('d-elec', 'Электроэнергетика', 'Электр энергетикасы', 'Power engineering')],
    skills: [tax('s-statics', 'Статика', 'Статика', 'Statics'), tax('s-strength', 'Сопротивление материалов', 'Материалдар кедергісі', 'Strength of materials'), tax('s-cad', 'CAD-моделирование', 'CAD-модельдеу', 'CAD modelling'), tax('s-fea', 'Метод конечных элементов', 'Шекті элементтер әдісі', 'Finite element analysis'), tax('s-thermo', 'Термодинамика', 'Термодинамика', 'Thermodynamics')],
    tools: [tax('t-ansys', 'ANSYS', 'ANSYS', 'ANSYS'), tax('t-solid', 'SolidWorks', 'SolidWorks', 'SolidWorks'), tax('t-matlab', 'MATLAB', 'MATLAB', 'MATLAB'), tax('t-python', 'Python', 'Python', 'Python')],
    interests: [tax('i-bridges', 'Мосты', 'Көпірлер', 'Bridges'), tax('i-drones', 'Беспилотники', 'Ұшқышсыз аппараттар', 'Drones'), tax('i-energy', 'Возобновляемая энергия', 'Жаңартылатын энергия', 'Renewable energy')],
  };
  const pick = (list: typeof taxonomies.skills, ids: string[]) => list.filter(item => ids.includes(item.id));
  const stamp = '2026-12-13T00:00:00.000Z';
  const ME = '00000000-0000-4000-8000-000000000011';
  const fresh = mode === 'empty';
  let profile = {
    id: ME, username: fresh ? 'engineer_011' : 'aidana.s', display_name: fresh ? null : 'Айдана Серикова', avatar_url: null,
    university_name: fresh ? null : 'Satbayev University', primary_discipline_id: fresh ? null : 'd-mech', primary_discipline: fresh ? null : taxonomies.disciplines[0],
    bio: fresh ? null : L('Студентка 3 курса. Интересуюсь расчётом конструкций и испытаниями балок; сейчас разбираюсь с МКЭ в ANSYS.', '3-курс студенті. Құрылымдарды есептеу мен арқалықтарды сынауға қызығамын; қазір ANSYS-те ШЭӘ-ні меңгеріп жүрмін.', 'Third-year student interested in structural analysis and beam testing; currently learning FEA in ANSYS.'),
    portfolio_url: fresh ? null : 'https://example.org/portfolio/aidana', available_for_projects: !fresh,
    skills: fresh ? [] : pick(taxonomies.skills, ['s-statics', 's-strength', 's-fea']), tools: fresh ? [] : pick(taxonomies.tools, ['t-ansys', 't-matlab']),
    interests: fresh ? [] : pick(taxonomies.interests, ['i-bridges']), languages: fresh ? [] : [{ language_code: 'ru', proficiency: null }, { language_code: 'kk', proficiency: null }, { language_code: 'en', proficiency: null }],
    profile_visibility: fresh ? 'private' : 'authenticated', portfolio_visibility: fresh ? 'private' : 'authenticated', created_at: stamp, updated_at: stamp,
  } as Record<string, unknown>;
  let settings = { preferred_lang: language, allow_project_invitations: !fresh, allow_direct_messages: !fresh, created_at: stamp, updated_at: stamp };
  const progress = fresh
    ? { total_xp: 0, level: 1, streak_days: 0, longest_streak: 0, requests_count: 0, material_count: 0, patent_count: 0, modules_used: [] as string[] }
    : { total_xp: 340, level: 3, streak_days: 2, longest_streak: 6, requests_count: 14, material_count: 2, patent_count: 1, modules_used: ['tutor', 'material', 'patent'] };
  const completed = fresh ? [] : ['first_contact', 'material_scout'];
  const ach = (slug: string, ru: string, kk: string, en: string, dru: string, dkk: string, den: string, xp: number, earned: string | null) => ({ slug, category: 'learning', name: { ru, kk, en }, description: { ru: dru, kk: dkk, en: den }, xp_reward: xp, earned_at: earned });
  const gamification = {
    progression: fresh ? { total_xp: 0, level: 1, xp_into_level: 0, xp_needed_for_next_level: 100, progress_percent: 0 } : { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
    streak: fresh ? { current: 0, longest: 0, last_active_date: null, timezone: 'Asia/Almaty' } : { current: 2, longest: 6, last_active_date: '2026-12-16', timezone: 'Asia/Almaty' },
    daily_quests: [], weekly_quests: [],
    achievements: [
      ach('first-question', 'Первый вопрос', 'Алғашқы сұрақ', 'First question', 'Задан первый вопрос ИИ-Тьютору.', 'ЖИ-Тьюторға алғашқы сұрақ қойылды.', 'Asked the AI Tutor a first question.', 20, fresh ? null : '2026-12-02T09:00:00.000Z'),
      ach('material-scout', 'Исследователь материалов', 'Материал зерттеушісі', 'Material scout', 'Выполнен первый подбор материала в MaterialSwap.', 'MaterialSwap-та алғашқы материал таңдалды.', 'Completed a first MaterialSwap selection.', 30, fresh ? null : '2026-12-09T15:30:00.000Z'),
      ach('streak-7', 'Неделя подряд', 'Қатарынан бір апта', 'Seven-day streak', 'Активность семь дней подряд.', 'Қатарынан жеті күн белсенділік.', 'Active seven days in a row.', 50, null),
      ach('patent-drafter', 'Патентный черновик', 'Патент жобасы', 'Patent drafter', 'Подготовлен первый черновик описания в PatentCraft.', 'PatentCraft-та алғашқы сипаттама жобасы дайындалды.', 'Prepared a first description draft in PatentCraft.', 40, null),
    ],
    skills: fresh ? [] : [{ skill_id: 'sk1', slug: 'statics', name: { ru: 'Статика', kk: 'Статика', en: 'Statics' }, skill_xp: 120 }, { skill_id: 'sk2', slug: 'strength', name: { ru: 'Сопротивление материалов', kk: 'Материалдар кедергісі', en: 'Strength of materials' }, skill_xp: 85 }, { skill_id: 'sk3', slug: 'materials', name: { ru: 'Материаловедение', kk: 'Материалтану', en: 'Materials science' }, skill_xp: 40 }],
    quest_chains: [],
  };
  const person = (id: string, name: string, username: string, discipline: number, skills: string[], available: boolean, bio: string) => ({
    id, username, display_name: name, avatar_url: null, university_name: null, primary_discipline: taxonomies.disciplines[discipline], primary_discipline_id: taxonomies.disciplines[discipline].id,
    bio, portfolio_url: null, available_for_projects: available, skills: pick(taxonomies.skills, skills), tools: pick(taxonomies.tools, ['t-ansys']), interests: [], languages: [{ language_code: 'ru', proficiency: null }, { language_code: 'kk', proficiency: null }],
  });
  const people = fresh ? [] : [
    person('p-arman', 'Арман Жумабеков', 'arman.zh', 0, ['s-statics', 's-fea'], true, L('Расчёт металлоконструкций, ANSYS.', 'Металл құрылымдарын есептеу, ANSYS.', 'Steel structure analysis, ANSYS.')),
    person('p-dana', 'Дана Сериккызы', 'dana.s', 1, ['s-strength'], false, L('Мосты и железобетон.', 'Көпірлер және темірбетон.', 'Bridges and reinforced concrete.')),
    person('p-timur', 'Тимур Ахметов', 'timur.a', 2, ['s-thermo'], true, L('Измерения и датчики.', 'Өлшеулер және датчиктер.', 'Measurements and sensors.')),
    person('p-hidden', L('Скрытый профиль', 'Жасырын профиль', 'Hidden profile'), 'hidden.user', 0, [], false, ''),
  ];
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const fail = (code: string, status: number) => json({ error: { code, message: 'Synthetic failure' } }, status);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const account = () => ({ profile, private_settings: settings, progress, completed_quests: completed });
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname;
    if (url.origin !== location.origin) return previous(input, init);
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    if (path === '/api/me' && method === 'GET') {
      if (mode === 'slow') await wait(15_000);
      if (mode === 'fail') return fail('demo_unavailable', 503);
      return json(account());
    }
    if (path === '/api/gamification') return mode === 'statsfail' ? fail('demo_unavailable', 503) : json({ gamification });
    if (path === '/api/profile-taxonomies') return json(taxonomies);
    if (path === '/api/me/profile' && method === 'PATCH') {
      await wait(500);
      if (String(body.username).toLowerCase() === 'taken') return fail('username_taken', 409);
      const next = { ...profile, ...body, updated_at: new Date().toISOString() } as Record<string, unknown>;
      next.primary_discipline = taxonomies.disciplines.find(item => item.id === body.primary_discipline_id) ?? null;
      next.skills = pick(taxonomies.skills, (body.skills ?? []).map((s: { id: string }) => s.id));
      next.tools = pick(taxonomies.tools, (body.tools ?? []).map((s: { id: string }) => s.id));
      next.interests = pick(taxonomies.interests, body.interests ?? []);
      next.languages = (body.languages ?? []).map((item: { language_code: string }) => ({ language_code: item.language_code, proficiency: null }));
      profile = next;
      return json({ profile });
    }
    if (path === '/api/me/profile-settings' && method === 'PATCH') {
      await wait(400);
      settings = { ...settings, ...body, updated_at: new Date().toISOString() };
      return json({ private_settings: settings });
    }
    if (path === '/api/profiles' && method === 'GET') {
      await wait(400);
      const q = (url.searchParams.get('query') ?? '').toLowerCase(), d = url.searchParams.get('discipline'), s = url.searchParams.get('skill'), a = url.searchParams.get('available') === 'true';
      const rows = people.filter(p => (!q || `${p.display_name} ${p.username}`.toLowerCase().includes(q)) && (!d || p.primary_discipline_id === d) && (!s || p.skills.some(k => k.id === s)) && (!a || p.available_for_projects));
      const offset = Number(url.searchParams.get('cursor') ?? 0);
      return json({ profiles: rows.slice(offset, offset + 3), next_cursor: offset + 3 < rows.length ? String(offset + 3) : null });
    }
    const one = path.match(/^\/api\/profiles\/([^/]+)$/);
    if (one && method === 'GET') {
      await wait(300);
      const found = people.find(p => p.id === one[1]);
      if (!found || found.id === 'p-hidden') return fail('not_found', 404);
      return json({ profile: found });
    }
    return previous(input, init);
  };
}

/**
 * Localhost-only authentication overlay (?auth=demo). Replaces the local Supabase client's sign-in,
 * sign-up and OAuth methods IN MEMORY with synthetic outcomes, so the real AuthModal handlers and
 * authErrorMessage mapping can be reviewed. No request is sent and nothing typed is stored.
 *  - sign-in: password "wrong" → invalid_credentials; e-mail containing "unconfirmed" → email_not_confirmed;
 *    otherwise a synthetic session is published (SIGNED_IN) and the app loads the synthetic account.
 *  - sign-up: e-mail containing "taken" → user_already_exists; password shorter than 8 → weak_password;
 *    e-mail containing "closed" → signup_disabled (closed registration: generic message);
 *    otherwise no session is returned → "confirm your e-mail" notice.
 *  - Google: resolves without redirecting (the real flow leaves the page), so the button stays busy.
 */
export async function installAuthFixture() {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const { supabase } = await import('../../../lib/supabase');
  if (!supabase) throw new Error('Start the preview with the synthetic localhost Supabase configuration');
  const auth = supabase.auth as unknown as Record<string, unknown>;
  const listeners = new Set<(event: string, session: unknown) => void>();
  const subscribe = auth.onAuthStateChange as (callback: (event: string, session: unknown) => void) => unknown;
  auth.onAuthStateChange = (callback: (event: string, session: unknown) => void) => { listeners.add(callback); return subscribe(callback); };
  const wait = () => new Promise(resolve => setTimeout(resolve, 700));
  const failure = (code: string, status = 400) => Object.assign(new Error(`Synthetic ${code}`), { code, status, name: 'AuthApiError' });
  const stamp = '2026-12-13T00:00:00.000Z';
  auth.signInWithPassword = async ({ email, password }: { email: string; password: string }) => {
    await wait();
    if (password === 'wrong') return { data: { user: null, session: null }, error: failure('invalid_credentials') };
    if (email.includes('unconfirmed')) return { data: { user: null, session: null }, error: failure('email_not_confirmed') };
    const session = { access_token: 'qa-local-not-a-real-token', token_type: 'bearer', refresh_token: 'qa-local-only', expires_in: 86400, user: { id: '00000000-0000-4000-8000-000000000011', email, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: stamp } };
    for (const callback of listeners) void callback('SIGNED_IN', session);
    return { data: { user: session.user, session }, error: null };
  };
  auth.signUp = async ({ email, password }: { email: string; password: string }) => {
    await wait();
    if (email.includes('taken')) return { data: { user: null, session: null }, error: failure('user_already_exists', 422) };
    if (email.includes('closed')) return { data: { user: null, session: null }, error: failure('signup_disabled', 422) };
    if (password.length < 8) return { data: { user: null, session: null }, error: failure('weak_password', 422) };
    return { data: { user: { id: 'qa-new', email }, session: null }, error: null };
  };
  auth.signInWithOAuth = async () => { await wait(); return { data: { provider: 'google', url: null }, error: null }; };
}

/** Localhost-only (?feedback=fail): POST /api/beta/feedback answers 500, to review the feedback error state. */
export function installFeedbackFailure() {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const previous = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    if (url.origin === location.origin && url.pathname === '/api/beta/feedback' && (init?.method ?? 'GET').toUpperCase() === 'POST') {
      await new Promise(resolve => setTimeout(resolve, 500));
      return new Response(JSON.stringify({ error: { code: 'demo_unavailable', message: 'Synthetic failure' } }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    return previous(input, init);
  };
}

/**
 * Localhost-only Admin overlay (?admin=demo|empty|fail|slow|accessfail|accessslow). SYNTHETIC feedback,
 * administrators and users in the exact API shapes AdminTab consumes. Like the real server, every data
 * endpoint answers 403 admin_forbidden unless the fixture role is "admin" (?fixture=admin), and revoking
 * the last administrator answers 409 last_admin_required. No real account is involved.
 *  - empty: no feedback; fail: data endpoints 503; slow: data endpoints wait 15 s;
 *  - accessfail: GET /api/admin/access 503 (App's "could not verify" state); accessslow: it waits 15 s.
 */
export function installAdminFixture(language: 'ru' | 'kk' | 'en', mode: string, role: string) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) throw new Error('V12 fixture requires localhost DEV');
  const L = (ru: string, kk: string, en: string) => ({ ru, kk, en }[language]);
  const ME = '00000000-0000-4000-8000-000000000011';
  const id = (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`;
  const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();
  const person = (n: number, display: string | null, username: string | null) => ({ user_id: id(n), display_name: display, username, avatar_url: null });
  const users = [person(1, 'Арман Жумабеков', 'arman.zh'), person(2, 'Дана Сериккызы', 'dana.s'), person(3, 'Тимур Ахметов', 'timur.a'), person(4, null, 'aigerim.k'), person(5, 'Сауле Нурланова', 'saule.n'), person(6, null, null)];
  const fb = (n: number, user: number, category: string, rating: number, area: string, status: string, message: string, days: number) => {
    const u = users[user - 1];
    return { id: `00000000-0000-4000-8000-0000000002${String(n).padStart(2, '0')}`, category, rating, product_area: area, message, status, created_at: ago(days, n), reviewed_at: status === 'new' ? null : ago(days - 1), reviewed_by: status === 'new' ? null : ME, submitter_id: u.user_id, submitter_username: u.username, submitter_display_name: u.display_name, submitter_avatar_url: null };
  };
  let feedback = mode === 'empty' ? [] : [
    fb(1, 1, 'bug', 2, 'ai_tutor', 'new', L('При вложении PDF больше 10 МБ Тьютор молча сбрасывает файл. Ожидал сообщение об ошибке.', '10 МБ-тан үлкен PDF тіркегенде Тьютор файлды ескертусіз тастайды. Қате туралы хабар күттім.', 'Attaching a PDF over 10 MB makes the Tutor drop it silently. I expected an error message.'), 0),
    fb(2, 2, 'feature_request', 5, 'projects', 'new', L('Хотелось бы прикреплять чертежи к ролям проекта.', 'Жоба рөлдеріне сызбаларды тіркеуге болса екен.', 'I would like to attach drawings to project roles.'), 1),
    fb(3, 3, 'confusing_ux', 3, 'quests', 'reviewed', L('Непонятно, когда засчитывается ежедневный квест — после ответа или после проверки.', 'Күнделікті квест қашан есептелетіні түсініксіз — жауаптан кейін бе, тексерістен кейін бе.', 'It is unclear when a daily quest counts — after answering or after the check.'), 2),
    fb(4, 4, 'ai_answer_quality', 4, 'ai_tutor', 'resolved', L('Решение по сопромату верное, но единицы измерения в двух шагах перепутаны (кН и Н).', 'Материалдар кедергісі бойынша шешім дұрыс, бірақ екі қадамда өлшем бірліктері шатастырылған (кН және Н).', 'The strength-of-materials answer is right but units are mixed in two steps (kN vs N).'), 4),
    fb(5, 5, 'other', 5, 'onboarding', 'resolved', L('Спасибо, знакомство с платформой понятное.', 'Рақмет, платформамен танысу түсінікті.', 'Thanks, the onboarding is clear.'), 6),
    fb(6, 6, 'project_engimatch', 3, 'engimatch', 'new', L('EngiMatch предлагает участников без нужного навыка в первой строке.', 'EngiMatch бірінші жолда қажетті дағдысы жоқ қатысушыларды ұсынады.', 'EngiMatch suggests members without the required skill in the first row.'), 7),
  ];
  let admins = [
    { user_id: ME, role: 'admin', granted_at: ago(90), granted_by: null, username: 'qa.admin', display_name: L('Демо-администратор', 'Демо-әкімші', 'Demo administrator'), avatar_url: null },
    { user_id: id(1), role: 'admin', granted_at: ago(30), granted_by: ME, username: 'arman.zh', display_name: 'Арман Жумабеков', avatar_url: null },
  ];
  const previous = window.fetch.bind(window);
  const json = (payload: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  const error = (code: string, status: number) => json({ error: { code, message: 'Synthetic' } }, status);
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.origin);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/admin/')) return previous(input, init);
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname;
    if (path === '/api/admin/access') {
      if (mode === 'accessslow') await wait(15_000);
      if (mode === 'accessfail') return error('admin_unavailable', 503);
      return json({ is_admin: role === 'admin' });
    }
    if (role !== 'admin') return error('admin_forbidden', 403);   // the server's requireAdmin
    if (mode === 'slow' && method === 'GET') await wait(15_000);
    if (mode === 'fail') return error('admin_unavailable', 503);
    await wait(350);
    if (path === '/api/admin/feedback' && method === 'GET') return json({ feedback, next_cursor: null });
    let m = path.match(/^\/api\/admin\/feedback\/([^/]+)\/status$/);
    if (m && method === 'PATCH') {
      const status = JSON.parse(String(init?.body ?? '{}')).status;
      const row = feedback.find(item => item.id === m![1]);
      if (!row) return error('admin_feedback_not_found', 404);
      const updated = { ...row, status, reviewed_at: new Date().toISOString(), reviewed_by: ME };
      feedback = feedback.map(item => item.id === updated.id ? updated : item);
      return json({ feedback: updated });
    }
    if (path === '/api/admin/admins' && method === 'GET') return json({ admins });
    if (path === '/api/admin/users' && method === 'GET') {
      const q = (url.searchParams.get('query') ?? '').toLowerCase();
      const rows = [...users, { user_id: ME, display_name: admins[0].display_name, username: 'qa.admin', avatar_url: null }]
        .filter(u => `${u.display_name ?? ''} ${u.username ?? ''}`.toLowerCase().includes(q))
        .map(u => ({ ...u, is_admin: admins.some(a => a.user_id === u.user_id) }));
      return json({ users: rows.slice(0, 20) });
    }
    m = path.match(/^\/api\/admin\/users\/([^/]+)\/admin$/);
    if (m && method === 'POST') {
      const u = users.find(item => item.user_id === m![1]);
      if (!u) return error('admin_target_not_found', 404);
      const admin = { ...u, role: 'admin', granted_at: new Date().toISOString(), granted_by: ME };
      if (!admins.some(a => a.user_id === u.user_id)) admins = [...admins, admin];
      return json({ admin }, 201);
    }
    if (m && method === 'DELETE') {
      if (!admins.some(a => a.user_id === m![1])) return error('admin_target_not_found', 404);
      if (admins.length <= 1) return error('last_admin_required', 409);
      admins = admins.filter(a => a.user_id !== m![1]);
      return json(null, 204);
    }
    return previous(input, init);
  };
}
