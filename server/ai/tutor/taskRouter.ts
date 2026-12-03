import type { PersistedChatMessage } from '../../persistence/chats';

export const TUTOR_MODES = ['hint', 'step_by_step', 'full_explanation', 'check_my_solution', 'quiz_me'] as const;
export type TutorMode = typeof TUTOR_MODES[number];
export type TaskCategory = 'theory' | 'calculation' | 'formula' | 'troubleshooting' | 'mechanics'
  | 'electronics' | 'programming' | 'cad_design' | 'laboratory' | 'other_engineering';
export type LearningContext = {
  category: TaskCategory;
  difficulty: 'unknown';
  hintLevel: 0 | 1 | 2 | 3;
  neededFullExplanation: boolean;
  submittedSolution: boolean;
  candidateAnswer: boolean;
};
export type TutorPlan = LearningContext & { mode: TutorMode; followUp: boolean; anchorTask?: string };

const MORE = /(?:i\s+(?:still\s+)?(?:don['’]?t|do not)\s+understand|explain\s+(?:more|simpler)|не\s+понимаю|объясни\s+(?:подробнее|проще)|түсінбедім|түсінбеймін|толығырақ\s+түсіндір)/iu;
const FULL = /(?:show\s+(?:the\s+)?full\s+(?:solution|explanation)|give\s+(?:the\s+)?(?:full\s+)?answer|полное\s+решение|реши\s+полностью|покажи\s+(?:решение|ответ)|толық\s+(?:шешім|шешу|түсіндір)|жауабын\s+көрсет)/iu;
const CHECK = /(?:check\s+my\s+(?:answer|solution|work)|проверь\s+(?:мо[йёею]\s+)?(?:решение|ответ)|(?:шешімімді|жауабымды)\s+тексер)/iu;
const QUIZ = /(?:quiz\s+me|test\s+my\s+knowledge|проверь\s+мои\s+знания|задай\s+(?:мне\s+)?вопрос|мені\s+сына|білімімді\s+тексер)/iu;
const HINT = /(?:give\s+(?:me\s+)?(?:a\s+)?hint|подсказ|кеңес\s+бер|ишара)/iu;
const STEPS = /(?:step[ -]by[ -]step|пошагов|қадамдап)/iu;
// A bounded, standalone request for one more step; never a request for the full answer.
const INTERMEDIATE_STEP = /^(?:please\s+)?(?:покажи\s+(?:следующий\s+шаг(?:\s+с\s+подстановкой\s+чисел)?|подстановку(?:\s+чисел)?)|подставь\s+(?:числа|значения)|show\s+(?:me\s+)?(?:the\s+)?(?:next\s+step|(?:numeric(?:al)?\s+)?substitution)|substitute\s+(?:the\s+)?(?:numbers|values)|келесі\s+қадамды\s+көрсет|(?:сандарды|мәндерді)\s+(?:формулаға\s+)?қой)(?:\s*,?\s*(?:но\s+не\s+(?:вычисляй|считай|выполняй\s+деление)|(?:but\s+)?do\s+not\s+(?:calculate|divide)|without\s+calculating(?:\s+the\s+final\s+answer)?|бірақ\s+есептеме))?\s*[.!?]*$/iu;

// A composite control may acknowledge a known Ohm formula, but cannot introduce
// source values or another task. The entire remainder must still be a bounded
// intermediate command with an explicit prohibition on the final calculation.
const KNOWN_OHM_FORMULA = String.raw`(?:I\s*=\s*U\s*/\s*R|U\s*=\s*I\s*[*×]\s*R|R\s*=\s*U\s*/\s*I)`;
const COMPOSITE_STEP = new RegExp(
  String.raw`^(?:(?:я\s+знаю\s+формулу|i\s+know\s+the\s+formula)\s+${KNOWN_OHM_FORMULA}|мен\s+${KNOWN_OHM_FORMULA}\s+формуласын\s+білемін)\s*[.;]\s*([\s\S]+)$`, 'iu');
const NO_FINAL_CALCULATION = /(?:но\s+не\s+(?:вычисляй|считай|выполняй\s+деление)|(?:but\s+)?do\s+not\s+(?:calculate|divide)|without\s+calculating(?:\s+the\s+final\s+answer)?|бірақ\s+есептеме)\s*[.!?]*$/iu;

export function isIntermediateStepRequest(text: string): boolean {
  const trimmed = text.trim();
  if (INTERMEDIATE_STEP.test(trimmed)) return true;
  if (trimmed.length > 512) return false;
  const request = trimmed.match(COMPOSITE_STEP)?.[1];
  return Boolean(request && INTERMEDIATE_STEP.test(request) && NO_FINAL_CALCULATION.test(request));
}

const CANDIDATE_ANSWER = /(?:\b(?:answer|result)\s+(?:(?:is|will\s+be|would\s+be)\s+)?|(?:ответ|результат)\s+(?:(?:будет|получится|равен|это)\s+)?|(?:жауап|нәтиже)(?:ы)?\s+(?:(?:болады|шығады|тең)\s+)?)[^\d+−-]{0,20}[-+−]?\d+(?:[.,]\d+)?/iu;
const SYMBOLIC_CANDIDATE = /^\s*[UIR]\s*=\s*[-+−]?\d+(?:[.,]\d+)?(?:\s*(?:mA|A|А|mV|kV|V|В|kΩ|Ω|кОм|Ом|kOhm|Ohm))?\s*[.!?？]*\s*$/u;
const SYMBOLIC_FORMULA = /^\s*[UIR]\s*=\s*[UIR](?:\s*[*/+−-]\s*[UIR])+\s*[.!?？]*\s*$/u;
const BARE_RESULT = /^\s*[-+−]?\d+(?:[.,]\d+)?(?:\s*(?:mA|A|А|mV|kV|V|В|kΩ|Ω|кОм|Ом|kOhm|Ohm))?\s*[.!?？]*\s*$/u;
const ARITHMETIC_STEP = /^\s*[-+−]?\d+(?:[.,]\d+)?\s*[+\-−*/×]\s*[-+−]?\d+(?:[.,]\d+)?\s*=\s*[-+−]?\d+(?:[.,]\d+)?\s*[.!?？]*\s*$/u;

export function hasCandidateAnswer(text: string): boolean {
  return CANDIDATE_ANSWER.test(text.normalize('NFKC')) || SYMBOLIC_CANDIDATE.test(text.normalize('NFKC'));
}

export function isShortTutorResult(text: string): boolean {
  const normalized = text.normalize('NFKC');
  return BARE_RESULT.test(normalized) || SYMBOLIC_CANDIDATE.test(normalized);
}

export function isFormulaOnlyTutorStep(text: string): boolean {
  return SYMBOLIC_FORMULA.test(text.trim().normalize('NFKC'));
}

export function isArithmeticOnlyTutorStep(text: string): boolean {
  return ARITHMETIC_STEP.test(text.normalize('NFKC'));
}

export function isSymbolicEngineeringFollowUp(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > 120) return false;
  if (SYMBOLIC_FORMULA.test(trimmed.normalize('NFKC'))) return true;
  if (!/\d/u.test(trimmed) || !/[=?:]/u.test(trimmed)) return false;
  const words = trimmed.match(/\p{L}+/gu) ?? [];
  if (words.length === 0) return false;
  return words.every((word) => word.length <= 4);
}

export function isTutorControlFollowUp(text: string): boolean {
  return MORE.test(text) || FULL.test(text) || CHECK.test(text) || QUIZ.test(text) || HINT.test(text) || STEPS.test(text) || isIntermediateStepRequest(text);
}

export function isTutorFollowUp(text: string): boolean {
  return isTutorControlFollowUp(text) || isSymbolicEngineeringFollowUp(text)
    || isArithmeticOnlyTutorStep(text) || hasCandidateAnswer(text);
}

function isStandaloneControl(text: string): boolean {
  return /^(?:please\s+)?(?:i\s+(?:still\s+)?(?:don['’]?t|do not)\s+understand|explain\s+(?:more|simpler)|show\s+(?:the\s+)?full\s+(?:solution|explanation)|give\s+(?:me\s+)?(?:a\s+)?hint|check\s+my\s+(?:answer|solution|work)|quiz\s+me|step[ -]by[ -]step|не\s+понимаю|объясни\s+(?:подробнее|проще)|покажи\s+(?:полное\s+)?(?:решение|ответ)|реши\s+полностью|дай\s+подсказку|проверь\s+(?:мо[йёею]\s+)?(?:решение|ответ)|түсінбедім|түсінбеймін|толығырақ\s+түсіндір|толық\s+шешім|ишара|қадамдап|мені\s+сына)\s*[.!?]*$/iu.test(text.trim())
    || isIntermediateStepRequest(text) || isFormulaOnlyTutorStep(text) || isArithmeticOnlyTutorStep(text) || hasCandidateAnswer(text);
}

function isNonAnchorTutorStep(text: string): boolean {
  return isStandaloneControl(text) || isShortTutorResult(text);
}

export function findTutorAnchor(history: readonly PersistedChatMessage[]): PersistedChatMessage | undefined {
  return [...history].reverse().find((message) => message.sender === 'user'
    && message.module === 'tutor' && !isNonAnchorTutorStep(message.text));
}

export function routeTutorTask(text: string): TaskCategory {
  if (/(?:calculate|compute|solve|find\s+the|рассчитай|вычисли|найди|реши|есепте|\d+\s*(?:V|A|Ω|Ohm|kg|N|В|Ом|Н)\b)/iu.test(text)) return 'calculation';
  if (/(?:formula|формул|теңдеу)/iu.test(text)) return 'formula';
  if (/(?:diagnos|troubleshoot|not working|debug|не работает|диагност|ақау)/iu.test(text)) return 'troubleshooting';
  if (/(?:laborator|lab\s+prep|лаборатор|зертхана)/iu.test(text)) return 'laboratory';
  if (/(?:cad|design|черт[её]ж|проектир|сызба|жобалау)/iu.test(text)) return 'cad_design';
  if (/(?:program|code|embedded|arduino|python|код|бағдарлам)/iu.test(text)) return 'programming';
  if (/(?:circuit|electr|ohm|kirchhoff|электр|закон ома|кирхгоф|тізбек|кернеу)/iu.test(text)) return 'electronics';
  if (/(?:mechanic|beam|force|механик|балк|сил|арқалық|күш)/iu.test(text)) return 'mechanics';
  if (/(?:what|why|explain|theory|что|почему|объясни|теори|не деген|неге|түсіндір)/iu.test(text)) return 'theory';
  return 'other_engineering';
}

/** Reconstructed per request from owner-scoped history; no user profile or global cache. */
export function planTutoring(
  text: string,
  history: readonly PersistedChatMessage[],
  explicit?: TutorMode,
  options: { contextualCandidate?: boolean } = {},
): TutorPlan {
  const users = history.filter((message) => message.sender === 'user' && message.module === 'tutor').slice(-4);
  // Only a short, stand-alone tutoring control inherits the prior task, not a new question.
  const contextualCandidate = Boolean(options.contextualCandidate && isShortTutorResult(text));
  const standalone = isStandaloneControl(text) || contextualCandidate;
  let anchorIndex = -1;
  users.forEach((message, index) => { if (!isNonAnchorTutorStep(message.text)) anchorIndex = index; });
  if (isIntermediateStepRequest(text)) {
    // Skip only recognized learner work, never a newer substantive task.
    const conversion = /^(?:(?:я\s+думаю,?\s+что|i\s+think(?:\s+that)?|меніңше)\s+)?[-+−]?\d+(?:[.,]\d+)?\s*(?:kΩ|Ω|кОм|Ом|kOhm|Ohm)\s*=\s*[-+−]?\d+(?:[.,]\d+)?\s*(?:kΩ|Ω|кОм|Ом|kOhm|Ohm)\s*[.!?]*$/iu;
    anchorIndex = -1;
    for (let index = users.length - 1; index >= 0; index--) {
      const prior = users[index].text;
      // A candidate embedded in a new problem is substantive context, not a bare learner answer.
      const standaloneStep = isNonAnchorTutorStep(prior)
        && (!hasCandidateAnswer(prior) || isShortTutorResult(prior));
      if (standaloneStep || conversion.test(prior.trim())) continue;
      anchorIndex = index;
      break;
    }
  }

  const category = standalone && anchorIndex >= 0 ? routeTutorTask(users[anchorIndex].text) : routeTutorTask(text);
  const completedFollowUps = standalone ? anchorIndex >= 0 ? users.length - anchorIndex - 1 : users.length : 0;
  const contextFreeCandidate = hasCandidateAnswer(text) && !isShortTutorResult(text);
  const candidateAnswer = contextFreeCandidate || contextualCandidate;
  let mode: TutorMode = explicit ?? (candidateAnswer ? 'check_my_solution' : FULL.test(text) ? 'full_explanation'
    : CHECK.test(text) ? 'check_my_solution' : QUIZ.test(text) ? 'quiz_me'
      : STEPS.test(text) || isIntermediateStepRequest(text) ? 'step_by_step' : 'hint');
  let hintLevel: 0 | 1 | 2 | 3 = mode === 'hint' ? (MORE.test(text) || HINT.test(text)) && users.length > 0
    ? Math.min(3, completedFollowUps + 2) as 2 | 3 : 1 : mode === 'step_by_step' ? 3 : 0;
  if (!explicit && mode === 'hint' && MORE.test(text) && completedFollowUps >= 2) {
    mode = 'full_explanation'; hintLevel = 0;
  }
  return { category, mode, hintLevel, followUp: standalone, ...(anchorIndex >= 0 ? { anchorTask: users[anchorIndex].text } : {}), difficulty: 'unknown',
    neededFullExplanation: mode === 'full_explanation', submittedSolution: mode === 'check_my_solution', candidateAnswer };
}
