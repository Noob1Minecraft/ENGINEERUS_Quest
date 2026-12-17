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
