import assert from 'node:assert/strict';
import test from 'node:test';
import express, { type RequestHandler } from 'express';
import { createAiRouter } from '../server/routes/ai';
import { createTutorPipeline, formatVerifiedTutor } from '../server/ai/tutor/pipeline';
import type { ChatRepository, PersistedChatMessage } from '../server/persistence/chats';
import { withServer } from './helpers';
import { isIntermediateStepRequest, isTutorFollowUp, planTutoring } from '../server/ai/tutor/taskRouter';
import { resolveDeterministicTutorFollowUp } from '../server/ai/tutor/deterministicFollowUp';

const session = '123e4567-e89b-42d3-a456-426614174000';
const otherSession = '123e4567-e89b-42d3-a456-426614174001';
const task = 'U = 12 V, R = 4 kΩ. Find I.';
const user = (text: string, id = text): PersistedChatMessage => ({
  id, text, sender: 'user', module: 'tutor', timestamp: '2026-12-03T00:00:00Z',
});
const ai = (text: string): PersistedChatMessage => ({ ...user(text), sender: 'ai' });
const expected = {
  ru: '4 kΩ = 4000 Ω. Подставляем в закон Ома: I = 12 / 4000 A. Какой результат получится после деления?',
  en: '4 kΩ = 4000 Ω. Substitute into Ohm’s law: I = 12 / 4000 A. What result do you get after dividing?',
  kk: '4 kΩ = 4000 Ω. Ом заңына қоямыз: I = 12 / 4000 A. Бөлгеннен кейін қандай нәтиже шығады?',
};

async function withRoute(
  history: PersistedChatMessage[], providerText: string,
  run: (submit: (text: string, extra?: object, owner?: string, chat?: string, key?: string) => Promise<any>,
    state: { calls: number; writes: number; reads: number; users: number; modes: string[] }) => Promise<void>,
  options: { persistHistory?: boolean } = {},
) {
  const state = { calls: 0, writes: 0, reads: 0, users: 0, modes: [] as string[] };
  history = [...history];
  const exchanges = new Map<string, any>();
  const repository = {
    async beginExchange(owner: string, _token: string, chat: string, key: string, text: string) {
      const id = `${owner}:${chat}:${key}`;
      if (!exchanges.has(id)) {
        const entry = { userMessage: user(text, id), assistantMessage: null };
        exchanges.set(id, entry); state.users++;
        if (options.persistHistory && owner === 'owner' && chat === session) history.push(entry.userMessage);
      }
      return { ...exchanges.get(id), progress: {} };
    },
    async messages(owner: string, token: string, chat: string) {
      state.reads++;
      assert.equal(token, 'synthetic');
      return { items: owner === 'owner' && chat === session ? history : [], nextCursor: null };
    },
    async completeExchange(owner: string, _token: string, chat: string, key: string, text: string) {
      const entry = exchanges.get(`${owner}:${chat}:${key}`);
      const awarded = !entry.assistantMessage;
      if (awarded) {
        entry.assistantMessage = ai(text); state.writes++;
        if (options.persistHistory && owner === 'owner' && chat === session) history.push(entry.assistantMessage);
      }
      return { ...entry, progress: {}, awarded };
    },
  } as unknown as ChatRepository;
  const generate = async () => {
    state.calls++;
    return JSON.stringify({ response: providerText, calculations: [], revealsFinalAnswer: false, uncertain: false });
  };
  const authenticate: RequestHandler = (req, res, next) => {
    res.locals.auth = { userId: req.header('x-owner') ?? 'owner', accessToken: 'synthetic', claims: {} }; next();
  };
  const app = express(); app.use(express.json());
  app.use(createAiRouter(authenticate, (_req, _res, next) => next(), {
    repository, detectLanguage: (_text, requested) => requested,
    generateResponse: generate, tutorPipeline: async input => {
      state.modes.push(input.plan.mode);
      return createTutorPipeline(generate)(input);
    },
  }));
  await withServer(app, async url => {
    let sequence = 0;
    const submit = async (text: string, extra = {}, owner = 'owner', chat = session, key = `guided-${sequence++}`) => {
      const response = await fetch(`${url}/api/module`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, 'x-owner': owner },
        body: JSON.stringify({ session_id: chat, module: 'tutor', text, lang: 'ru', ...extra }) });
      assert.equal(response.status, 200);
      return response.json();
    };
    await run(submit, state);
  });
}

test('actual module route renders localized C2 steps with zero provider calls and idempotent persistence', async () => {
  for (const [lang, text] of [['ru', 'Покажи подстановку чисел, но не выполняй деление.'],
    ['en', 'Substitute the numbers, but do not divide.'], ['kk', 'Сандарды формулаға қой, бірақ есептеме.']] as const) {
    await withRoute([user(task), ai('U = 99 V, R = 1 Ω. The answer is three milliamperes.')],
      'I = 12 / 4000 A\n0.003 A', async (submit, state) => {
        const first = await submit(text, { lang }, 'owner', session, 'guided-same-request');
        assert.equal(first.response, expected[lang]);
        assert.equal(first.assistant_message.text, expected[lang]);
        assert.equal(state.calls, 0);
        assert.equal(state.writes, 1);
        const replay = await submit(text, { lang }, 'owner', session, 'guided-same-request');
        assert.equal(replay.response, expected[lang]);
        assert.equal(replay.idempotent_replay, true);
        assert.equal(state.calls, 0);
        assert.equal(state.writes, 1);
      });
  }
});

test('untrusted draft suffixes cannot reach the rendered response', async () => {
  for (const suffix of ['0.003', 'The current is three milliamperes.', 'Ток күші үш миллиампер.',
    '3 mA', 'I\n=\n0.003\nA', 'I = 0.003 / 1 A', 'I = 0.003 × 1 A', 'I = 3 / 1 mA']) {
    await withRoute([user(task), ai('Try the formula.')], `I = 12 / 4000 A\n${suffix}`,
      async (submit, state) => {
        const body = await submit('Покажи подстановку');
        assert.equal(body.response, expected.ru);
        assert.equal(state.calls, 0);
      });
  }
});

test('renderer uses the original task after conversion mistakes, never assistant values', async () => {
  await withRoute([user('U = 12 V, R = 4 kΩ. Найди силу тока I.'), ai('Recall Ohm’s law.'),
    user('Я думаю, что 4 kΩ = 400 Ω.'), ai('No: 999 Ω.')], 'not used', async (submit, state) => {
      assert.equal((await submit('Покажи следующий шаг')).response, expected.ru);
      assert.equal(state.calls, 0);
    });
});

test('unsupported or conflicting tasks fall through without borrowing old values', async () => {
  const fallback = 'Please clarify the original task and units.';
  for (const bad of ['', 'U = 12 V. Find I.', 'U = 12 V, R = 4 kΩ, R = 2 kΩ. Find I.',
    'U = 12 V, R = 4 MW. Find I.', 'U = 12 V, R = 4 KOhm. Find I.', 'U = 12 V, R = 4 KΩ. Find I.', 'U = 12 V, R = 0 Ω. Find I.',
    'U = 12 V, R = 4 kΩ. Find I using I = U * R.', 'A beam has two supports. Find its reactions.',
    'U = 24 V, R = 6 kΩ. Find I. The answer is 4 mA.',
    'A beam has two supports. The answer is 4 N.']) {
    const history = bad ? [user(task), ai('Recall the law.'), user(bad)] : [];
    await withRoute(history, fallback, async (submit, state) => {
      assert.equal((await submit('Покажи подстановку')).response, fallback);
      assert.equal(state.calls, 2);
    });
  }
});

test('another user or session cannot activate the renderer', async () => {
  await withRoute([user(task), ai('Recall Ohm’s law.')], 'Please provide the task.', async (submit, state) => {
    assert.equal((await submit('Покажи подстановку', {}, 'outsider')).response, 'Please provide the task.');
    assert.equal((await submit('Покажи подстановку', {}, 'owner', otherSession)).response, 'Please provide the task.');
    assert.equal(state.calls, 4);
  });
});

test('new supported task replaces old values and initial questions keep the reviewed path', async () => {
  await withRoute([user(task), ai('Recall the law.'), user('U = 24 V, R = 6 kΩ. Find I.')],
    'Which relationship connects voltage and resistance?', async (submit, state) => {
      assert.equal((await submit('Покажи подстановку')).response,
        '6 kΩ = 6000 Ω. Подставляем в закон Ома: I = 24 / 6000 A. Какой результат получится после деления?');
      assert.equal(state.calls, 0);
      assert.equal((await submit(task)).response, 'Which relationship connects voltage and resistance?');
      assert.equal(state.calls, 2);
    });
});

test('ordinary conceptual and correction responses are not rejected by a numeric whitelist', async () => {
  for (const response of ['Шаг 1: вспомни закон Ома.', 'Кило означает 1000.', 'Kilo means 1000.',
    'Кило 1000 дегенді білдіреді.', '4 kΩ = 4 * 1000 Ω = 4000 Ω.']) {
    await withRoute([user(task), ai('Recall the law.')], response, async (submit, state) => {
      assert.equal((await submit('Объясни перевод единиц подробнее.', { tutor_mode: 'step_by_step' })).response, response);
      assert.equal(state.calls, 2);
    });
  }
});

test('full explanation stays reviewed and explicitly authorized', async () => {
  await withRoute([user(task), ai('Recall the law.')], 'I = 0.003 A', async (submit, state) => {
    assert.equal((await submit('Покажи подстановку', { tutor_mode: 'full_explanation' })).response, 'I = 0.003 A');
    assert.equal(state.calls, 2);
  });
});


test('ordinary model output has no intermediate-expression exemption', () => {
  const plan = planTutoring(task, [], 'step_by_step');
  for (const response of ['I = 12 / 4000 A', 'I = 12 / 4000 A\nThe current is three milliamperes.',
    'I = 12 / 4000 A\n0.003', 'I = 0.003 / 1 A', 'I = 3 / 1 mA']) {
    assert.match(formatVerifiedTutor({ response, calculations: [], revealsFinalAnswer: false, uncertain: false },
      plan, 'en', task), /^I could not/u);
  }
});


test('renderer supports explicit source units and conversion rounding without solving current', async () => {
  for (const [source, response] of [
    ['R = 4000 Ω, U = 12 V. Find I.', 'Подставляем в закон Ома: I = 12 / 4000 A. Какой результат получится после деления?'],
    ['Given U = 12 V and R = 1.001 kΩ. Find I.', '1.001 kΩ = 1001 Ω. Подставляем в закон Ома: I = 12 / 1001 A. Какой результат получится после деления?'],
    ['U = 12 V, R = 4 kΩ. I мәнін тап.', expected.ru],
  ]) await withRoute([user(source), ai('Try the next step.')], 'not used', async (submit, state) => {
    assert.equal((await submit('Покажи подстановку')).response, response);
    assert.equal(state.calls, 0);
  });
});

test('missing bounded task and external contexts never enable deterministic current rendering', async () => {
  await withRoute([user(task), ...Array.from({ length: 4 }, (_, i) => user('Не понимаю', `follow-${i}`))],
    'Please provide the original task.', async (submit, state) => {
      assert.equal((await submit('Покажи подстановку')).response, 'Please provide the original task.');
      assert.equal(state.calls, 2);
    });
  const input = { text: 'Покажи подстановку', history: [user(task), ai('Try the law.')],
    language: 'ru' as const, hasDocument: false, hasImages: false };
  for (const external of [{ hasDocument: true }, { hasImages: true }, { hasStandards: true }]) {
    assert.equal(resolveDeterministicTutorFollowUp({ ...input, ...external }), undefined);
  }
});


const compositeRequests = [
  ['ru', 'Я знаю формулу I = U/R. Покажи подстановку чисел, но не выполняй деление.'],
  ['en', 'I know the formula I = U/R. Show the numerical substitution without calculating the final answer.'],
  ['kk', 'Мен I = U/R формуласын білемін. Сандарды формулаға қой, бірақ есептеме.'],
] as const;

test('exact live two-turn C2 sequence loads persisted history and renders without another provider call', async () => {
  const original = 'U = 12 V, R = 4 kΩ. Найди силу тока I.';
  const hint = 'Для решения задачи примени закон Ома для участка цепи. Обрати внимание на единицы измерения сопротивления: как их нужно преобразовать, чтобы они были совместимы с вольтами и амперами в формуле I = U / R?';
  await withRoute([], hint, async (submit, state) => {
    const first = await submit(original, {}, 'owner', session, 'live-c2-first');
    assert.equal(first.response, hint);
    assert.deepEqual(state.modes, ['hint']);
    assert.equal(state.calls, 2);
    assert.equal(state.reads, 0);
    const followUp = compositeRequests[0][1];
    const second = await submit(followUp, {}, 'owner', session, 'live-c2-second');
    assert.equal(second.response, expected.ru);
    assert.equal(second.assistant_message.text, expected.ru);
    assert.equal(state.reads, 1);
    assert.equal(state.calls, 2);
    assert.equal(state.users, 2);
    assert.equal(state.writes, 2);
    assert.doesNotMatch(second.response, /0[.,]003|3\s*mA/u);
    const replay = await submit(followUp, {}, 'owner', session, 'live-c2-second');
    assert.equal(replay.response, expected.ru);
    assert.equal(replay.idempotent_replay, true);
    assert.equal(state.reads, 1);
    assert.equal(state.calls, 2);
    assert.equal(state.users, 2);
    assert.equal(state.writes, 2);
    // A later standalone control must skip the persisted composite control,
    // retaining the original source task rather than treating it as new givens.
    assert.equal((await submit('Покажи следующий шаг')).response, expected.ru);
    assert.equal(state.calls, 2);
  }, { persistHistory: true });
});

test('bounded RU EN KK composite requests share follow-up classification, routing and renderer activation', async () => {
  for (const [lang, text] of [...compositeRequests,
    ['ru', 'Я знаю формулу U = I × R. Подставь числа, но не вычисляй.'],
    ['en', 'I know the formula R = U / I. Substitute the numbers, but do not calculate.'],
    ['kk', 'Мен I = U / R формуласын білемін. Келесі қадамды көрсет, бірақ есептеме.'],
    ['ru', 'Я знаю формулу I = U/R.\nПокажи подстановку чисел, но не выполняй деление.'],
  ] as const) {
    assert.equal(isIntermediateStepRequest(text), true, text);
    assert.equal(isTutorFollowUp(text), true, text);
    const plan = planTutoring(text, [user(task)]);
    assert.equal(plan.mode, 'step_by_step');
    assert.equal(plan.followUp, true);
    assert.equal(plan.anchorTask, task);
    await withRoute([user(task), ai('Try the law.')], 'I = 0.003 A', async (submit, state) => {
      assert.equal((await submit(text, { lang })).response, expected[lang]);
      assert.equal(state.reads, 1);
      assert.equal(state.calls, 0);
    });
  }
});

test('composite recognition rejects new values, unsupported formulas, arbitrary text and complete-solution suffixes', async () => {
  for (const text of [
    'U = 24 V, R = 6 kΩ. Покажи подстановку чисел, но не выполняй деление.',
    'Я знаю формулу I = U/R, U = 24 V. Покажи подстановку чисел, но не выполняй деление.',
    'Я знаю формулу I = U*R. Покажи подстановку чисел, но не выполняй деление.',
    'I know the formula F = ma. Substitute the numbers, but do not divide.',
    'Мен I = U/R формуласын білемін, U = 24 V. Сандарды формулаға қой, бірақ есептеме.',
    'Новая задача про балку. Покажи подстановку чисел, но не выполняй деление.',
    compositeRequests[0][1] + ' Покажи полное решение.',
    compositeRequests[1][1] + ' Show the full solution.',
    compositeRequests[2][1] + ' Толық шешім.',
    compositeRequests[0][1] + '\nI = 0.003 A',
    compositeRequests[0][1] + ' R = 400 Ω.',
    'Покажи подстановку чисел, но не выполняй деление. Я знаю формулу I = U/R.',
    'Я знаю формулу I = U/R. Новая задача. Покажи подстановку чисел, но не выполняй деление.',
    'Я знаю формулу I = U/R. Покажи подстановку чисел.',
  ]) {
    assert.equal(isIntermediateStepRequest(text), false, text);
    await withRoute([user(task), ai('Try the law.')], 'Please clarify the task.', async (submit, state) => {
      assert.equal((await submit(text)).response, 'Please clarify the task.');
      assert.equal(state.calls, 2);
    });
  }
});

test('composite requests fail closed on missing conflicting unsupported or newer unrelated task context', async () => {
  for (const source of ['', 'U = 12 V. Find I.', 'U = 12 V, R = 4 kΩ, R = 2 kΩ. Find I.',
    'U = 12 V, R = 4 MW. Find I.', 'A beam has two supports. Find the reactions.']) {
    const history = source ? [user(task), ai('Try the law.'), user(source)] : [];
    await withRoute(history, 'Please clarify the task.', async (submit, state) => {
      assert.equal((await submit(compositeRequests[0][1])).response, 'Please clarify the task.');
      assert.equal(state.reads, 1);
      assert.equal(state.calls, 2);
    });
  }
});

test('composite requests preserve owner boundaries and explicit full-explanation authorization', async () => {
  await withRoute([user(task), ai('Try the law.')], 'Please provide the task.', async (submit, state) => {
    for (const [owner, chat] of [['outsider', session], ['owner', otherSession]]) {
      assert.equal((await submit(compositeRequests[0][1], {}, owner, chat)).response, 'Please provide the task.');
    }
    assert.equal(state.calls, 4);
  });
  await withRoute([user(task), ai('Try the law.')], 'I = 0.003 A', async (submit, state) => {
    assert.equal((await submit(compositeRequests[0][1], { tutor_mode: 'full_explanation' })).response, 'I = 0.003 A');
    assert.deepEqual(state.modes, ['full_explanation']);
    assert.equal(state.calls, 2);
  });
});


test('a new task persisted between turns prevents composite controls from inheriting old electrical values', async () => {
  await withRoute([], 'Please clarify the task.', async (submit, state) => {
    await submit(task);
    await submit('A beam has two supports. Find its reactions.');
    const before = state.calls;
    const readsBefore = state.reads;
    assert.equal((await submit(compositeRequests[0][1])).response, 'Please clarify the task.');
    assert.equal(state.calls, before + 2);
    assert.equal(state.reads, readsBefore + 1);
  }, { persistHistory: true });
});

test('explicit complete-solution wording in a composite stays on the reviewed full-explanation path', async () => {
  for (const [lang, text] of [
    ['ru', compositeRequests[0][1] + ' Покажи полное решение.'],
    ['en', compositeRequests[1][1] + ' Show the full solution.'],
    ['kk', compositeRequests[2][1] + ' Толық шешім.'],
  ] as const) {
    await withRoute([user(task), ai('Try the law.')], 'I = 0.003 A', async (submit, state) => {
      assert.equal((await submit(text, { lang })).response, 'I = 0.003 A');
      assert.deepEqual(state.modes, ['full_explanation']);
      assert.equal(state.calls, 2);
    });
  }
});
