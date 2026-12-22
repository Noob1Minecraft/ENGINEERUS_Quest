/*
 * Engineering glossary for V12 copy (RU / KK / EN).
 *
 * One term per concept, used by every V12 string that mentions it, so the
 * diagram, the text and later the Tutor UI never disagree. Kazakh support
 * terms follow the approved Linear × Brilliant v1.1 prototype: pin = "топсалы
 * тірек" (топса), roller = "жылжымалы тірек". Russian uses the textbook terms
 * "шарнирно-неподвижная / шарнирно-подвижная опора" (the prototype said "шарнир / каток").
 *
 * Point and support labels (A, B) are always LATIN capitals in every
 * language — the same glyphs the diagrams draw. Never type Cyrillic А/В.
 */
import type { Language } from '../../types';

/** Latin point labels shared by diagrams and text. */
export const POINT = { A: 'A', B: 'B' } as const;

export type GlossaryTerms = {
  beam: string;
  /** Pin (hinge, fixed) support: two reaction components. */
  pinSupport: string;
  /** Roller (movable hinge) support: one reaction normal to the surface. */
  rollerSupport: string;
  supportReaction: string;
  pointLoad: string;
  span: string;
  freeBodyDiagram: string;
  equilibriumEquations: string;
  moment: string;
  signConvention: string;
  units: { force: string; length: string; moment: string; stress: string; decimal: ',' | '.' };
};

export const GLOSSARY: Record<Language, GlossaryTerms> = {
  ru: {
    beam: 'балка',
    pinSupport: 'шарнирно-неподвижная опора',
    rollerSupport: 'шарнирно-подвижная опора',
    supportReaction: 'реакция опоры',
    pointLoad: 'сосредоточенная сила',
    span: 'пролёт',
    freeBodyDiagram: 'расчётная схема',
    equilibriumEquations: 'уравнения равновесия',
    moment: 'момент',
    signConvention: 'правило знаков',
    units: { force: 'кН', length: 'м', moment: 'кН·м', stress: 'МПа', decimal: ',' },
  },
  kk: {
    beam: 'арқалық',
    pinSupport: 'топсалы тірек',
    rollerSupport: 'жылжымалы тірек',
    supportReaction: 'тірек реакциясы',
    pointLoad: 'шоғырланған күш',
    span: 'аралық',
    freeBodyDiagram: 'есептік сұлба',
    equilibriumEquations: 'тепе-теңдік теңдеулері',
    moment: 'момент',
    signConvention: 'таңбалар ережесі',
    units: { force: 'кН', length: 'м', moment: 'кН·м', stress: 'МПа', decimal: ',' },
  },
  en: {
    beam: 'beam',
    pinSupport: 'pin support',
    rollerSupport: 'roller support',
    supportReaction: 'support reaction',
    pointLoad: 'point load',
    span: 'span',
    freeBodyDiagram: 'free-body diagram',
    equilibriumEquations: 'equilibrium equations',
    moment: 'moment',
    signConvention: 'sign convention',
    units: { force: 'kN', length: 'm', moment: 'kN·m', stress: 'MPa', decimal: '.' },
  },
};

/** Capitalises the first letter (for terms that start a sentence or a label). */
export const cap = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** Formats a decimal with the language's separator: num(1.5, 'ru') → "1,5". */
export const num = (value: number, lang: Language) => String(value).replace('.', GLOSSARY[lang].units.decimal);
