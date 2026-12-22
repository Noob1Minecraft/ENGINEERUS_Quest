import assert from 'node:assert/strict';
import test from 'node:test';
import { createTutorPipeline, tutoringPolicy } from '../server/ai/tutor/pipeline';
import { existingTutorKnowledge } from '../server/ai/tutor/knowledge';
import { planTutoring } from '../server/ai/tutor/taskRouter';

const task = 'Consider a straight beam in a two-dimensional static model. Support A is an ideal pin, and support B is a frictionless roller on a horizontal surface. The supports are a distance L apart. How should I identify the support reactions and start the equilibrium analysis? Do not invent any loads.';
const json = (response: string) => JSON.stringify({
  response, calculations: [], revealsFinalAnswer: false, uncertain: false,
});

// Synthetic providers exercise policy delivery and the real two-pass pipeline.
// They do not predict or guarantee compliance by a live model.
test('fresh C4.2 request preserves all known data and reviews redundant clarification', async () => {
  const plan = planTutoring(task, []);
  assert.equal(plan.category, 'mechanics');
  assert.equal(plan.mode, 'hint');
  assert.equal(plan.hintLevel, 1);
  const calls: { prompt: string; policy: string }[] = [];
  const redundant = 'What types of supports are A and B, and what is the span?';
  const hint = 'The pin at A permits Ax and Ay; the roller on the horizontal surface permits By. Which of sum Fx = 0, sum Fy = 0, or sum M = 0 would you start with on a free-body diagram using span L?';
  const pipeline = createTutorPipeline(async (prompt, module, language, policy = '') => {
    calls.push({ prompt, policy });
    assert.equal(module, 'tutor');
    assert.equal(language, 'en');
    assert.ok(prompt.includes(task));
    assert.match(policy, /explicitly provided facts, symbolic parameters, and genuinely missing information/i);
    assert.match(policy, /Do not ask again for supplied support types or span L/);
    assert.match(policy, /pin.*Ax.*Ay.*roller.*By/s);
    if (calls.length === 1) return json(redundant);
    assert.match(policy, /\[VERIFIER PASS\]/);
    assert.ok(prompt.includes(redundant));
    assert.match(policy, /Remove requests for information already supplied/);
    assert.match(policy, /Missing numerical loads alone do not prevent/);
    return json(hint);
  });
  const result = await pipeline({ plan, language: 'en', originalTask: task,
    knowledge: existingTutorKnowledge({ prompt: task, policy: '', sources: [] }) });
  assert.equal(calls.length, 2);
  assert.equal(result, hint);
  assert.doesNotMatch(result, /what types|what is the span|\b\d+\s*(?:N|kN)\b|uniform.*load|point load/i);
});

test('mechanics policy distinguishes symbolic setup from numerical solving without overriding hint-first mode', () => {
  const policy = tutoringPolicy(planTutoring(task, []));
  assert.match(policy, /symbolic.*not missing.*numeric/i);
  assert.match(policy, /symbolic equilibrium.*without numerical loads/i);
  assert.match(policy, /Do not assume absent loads are zero/);
  assert.match(policy, /one short clue followed by one guiding question/);
  assert.match(policy, /Do not invent.*loads/);
});

for (const scenario of [
  { name: 'incomplete beam', task: 'A beam has supports A and B. How do I identify its support reactions?',
    instruction: /Ask only for genuinely missing information needed for the requested next step/,
    response: 'Which constraints do supports A and B impose on the beam?' },
  { name: 'inclined roller', task: 'A beam has a pin at A and a frictionless roller on an inclined surface at B. How do I start?',
    instruction: /inclined.*normal to the support surface/i,
    response: 'Draw the reaction at B normal to the inclined support surface. Which components will it have in your chosen axes?' },
  { name: 'fixed-fixed beam', task: 'A beam is fixed at both ends in a two-dimensional static model. How should I start?',
    instruction: /fixed-fixed.*potentially statically indeterminate/i,
    response: 'Both fixed ends can resist force components and a moment. How many reaction unknowns would you compare with the independent equilibrium equations before deciding whether compatibility is needed?' },
]) {
  test(`${scenario.name} keeps appropriate reviewed first-step guidance`, async () => {
    let calls = 0;
    const plan = planTutoring(scenario.task, []);
    assert.equal(plan.mode, 'hint');
    const pipeline = createTutorPipeline(async (prompt, _module, _language, policy = '') => {
      calls++;
      assert.ok(prompt.includes(scenario.task));
      assert.match(policy, scenario.instruction);
      return json(scenario.response);
    });
    assert.equal(await pipeline({ plan, language: 'en', originalTask: scenario.task,
      knowledge: existingTutorKnowledge({ prompt: scenario.task, policy: '', sources: [] }) }), scenario.response);
    assert.equal(calls, 2);
  });
}
