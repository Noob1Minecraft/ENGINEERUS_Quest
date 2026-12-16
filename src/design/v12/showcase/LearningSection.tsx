import React, { useEffect, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import {
  AnswerFeedback, AnswerInput, Axes, Beam, Button, Card, DimensionLine, Dialog, EngDiagram, Formula, PinnedSupport, PointLoad,
  QuestCard, RollerSupport, SegmentedControl, SolutionStep, SolutionSteps, TutorHintPanel, type FeedbackKind,
} from '../ui';
import type { ShowcaseCopy } from './showcaseCopy';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

/** The demo problem drawn entirely from diagram primitives. */
export function BeamProblemDiagram({ copy, compact = false }: { copy: ShowcaseCopy; compact?: boolean }) {
  const { force, length } = copy.units;
  return (
    <EngDiagram width={360} height={compact ? 150 : 170} title={copy.learning.diagramTitle} description={copy.learning.diagramDescription}>
      <Beam x1={40} y1={76} x2={320} y2={76} />
      <PinnedSupport x={40} y={79} label="A" />
      <RollerSupport x={320} y={79} label="B" />
      <PointLoad x={145} y={72} length={50} label={`F = 12 ${force}`} />
      <DimensionLine x1={40} x2={145} y={compact ? 128 : 126} from={110} label={length === 'm' ? '1.5 m' : `1,5 ${length}`} />
      <DimensionLine x1={40} x2={320} y={compact ? 146 : 154} from={110} label={`L = 4 ${length}`} />
    </EngDiagram>
  );
}

export function LearningSection({ copy, sectionIndex, Section }: {
  copy: ShowcaseCopy;
  sectionIndex: number;
  Section: React.ComponentType<{ id: 'learning'; index: number; title: string; hint?: string; children: React.ReactNode }>;
}) {
  const l = copy.learning;
  const [answer, setAnswer] = useState('7,5');
  const [state, setState] = useState<'idle' | FeedbackKind>('correct');
  const [stepTwo, setStepTwo] = useState<'current' | 'error'>('current');
  const [revealed, setRevealed] = useState(1);
  const [sheet, setSheet] = useState(false);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const decimal = copy.units.length === 'm' ? '.' : ',';
  const hints = l.hints.slice(0, revealed).map((text, index) => ({ id: String(index), text }));

  const hintPanel = (embedded: boolean) => (
    <TutorHintPanel
      embedded={embedded}
      title={l.tutorTitle}
      hints={hints}
      total={l.hints.length}
      hintLabel={(n, t) => l.hintOf.replace('{n}', String(n)).replace('{t}', String(t ?? n))}
      emptyText={l.hintEmpty}
      onRequestHint={() => setRevealed(value => Math.min(l.hints.length, value + 1))}
      requestLabel={l.hintRequest}
      requestDisabled={revealed >= l.hints.length}
      note={l.hintNote}
      headingLevel={3}
    />
  );

  const stateLabels = l.stepStates;
  return (
    <Section id="learning" index={sectionIndex} title={copy.sections.learning} hint={l.hint}>
      <div className="sc-learning">
        <Card padding="lg" className="sc-problem">
          <p className="v12-overline">{l.problemEyebrow}</p>
          <h3 className="v12-title-2">{l.problemTitle}</h3>
          <p className="v12-body-lg v12-text-secondary">{l.problemBody}</p>
          <div className="sc-problem__diagram v12-blueprint"><BeamProblemDiagram copy={copy} /></div>
          <div className="sc-problem__answer">
            <AnswerInput
              label={<>{l.answerLabel}, <Formula>R<sub>A</sub></Formula></>}
              value={answer}
              onValueChange={setAnswer}
              unit={copy.units.force}
              state={state}
              formatError={l.formatError}
              hint={l.answerHint}
            />
            <Button variant="primary" size="lg" trailingIcon={<ArrowRight />} className="sc-problem__check">{l.check}</Button>
          </div>
          {state !== 'idle' && (
            <AnswerFeedback kind={state} title={l.feedback[state].title}>
              {state === 'correct'
                ? <Formula>ΣF<sub>y</sub> = 0: 7{decimal}5 + 4{decimal}5 − 12 = 0</Formula>
                : l.feedback[state].body}
            </AnswerFeedback>
          )}
          <div className="sc-demo-control">
            <span className="v12-caption">{l.stateLabel}</span>
            <SegmentedControl
              size="sm"
              label={l.stateLabel}
              value={state}
              onValueChange={value => setState(value as typeof state)}
              options={(['idle', 'correct', 'incorrect', 'hint', 'pending'] as const).map(value => ({ value, label: l.stateNames[value] }))}
            />
          </div>
          {!desktop && (
            <Button variant="secondary" leadingIcon={<Lightbulb />} onClick={() => setSheet(true)} className="sc-hints-trigger">
              {l.openHints} · {revealed}/{l.hints.length}
            </Button>
          )}
        </Card>

        {desktop && <aside className="sc-hint-aside" aria-label={l.tutorTitle}>{hintPanel(false)}</aside>}
      </div>

      {!desktop && (
        <Dialog variant="sheet" open={sheet} onClose={() => setSheet(false)} title={l.tutorTitle} closeLabel={copy.overlays.close}>
          {hintPanel(true)}
        </Dialog>
      )}

      <div className="sc-two-col sc-two-col--wide">
        <Card padding="lg">
          <div className="sc-steps-head">
            <h3 className="v12-title-3">{l.stepsLabel}</h3>
            <SegmentedControl
              size="sm"
              label={l.stepsLabel}
              value={stepTwo}
              onValueChange={value => setStepTwo(value as typeof stepTwo)}
              options={[{ value: 'current', label: stateLabels.current }, { value: 'error', label: stateLabels.error }]}
            />
          </div>
          <SolutionSteps label={l.stepsLabel}>
            <SolutionStep index={1} title={l.steps[0].title} state="done" stateLabels={stateLabels} summary={l.steps[0].summary} />
            <SolutionStep index={2} title={stepTwo === 'error' ? l.errorStep : l.steps[1].title} state={stepTwo} stateLabels={stateLabels}>
              {stepTwo === 'error'
                ? <p className="v12-text-secondary">{l.errorBody}</p>
                : (
                  <div className="sc-equations">
                    <Formula>ΣF<sub>y</sub> = R<sub>A</sub> + R<sub>B</sub> − F = 0</Formula>
                    <Formula>ΣM<sub>A</sub> = R<sub>B</sub> · L − F · a = 0</Formula>
                  </div>
                )}
            </SolutionStep>
            <SolutionStep index={3} title={l.steps[2].title} state="locked" stateLabels={stateLabels} summary={l.steps[2].summary} />
            <SolutionStep index={4} title={l.steps[3].title} state="locked" stateLabels={stateLabels} summary={l.steps[3].summary} />
          </SolutionSteps>
        </Card>

        <div className="sc-sub">
          <div className="sc-sub__header"><h3 className="v12-title-3">{l.questsTitle}</h3></div>
          <div className="sc-quests">
            <QuestCard
              category={l.quests[0].category}
              title={l.quests[0].title}
              description={l.quests[0].description}
              rewardXp={150}
              rewardLabel={`${l.questReward}: 150 XP`}
              progress={{ value: 2, max: 3, label: l.questProgress, valueText: l.quests[0].progress }}
              status="active"
              statusLabel={l.questStatus.active}
              action={<Button size="sm" variant="primary" trailingIcon={<ArrowRight />}>{l.continueQuest}</Button>}
            />
            <QuestCard
              category={l.quests[1].category}
              title={l.quests[1].title}
              description={l.quests[1].description}
              rewardXp={50}
              rewardLabel={`${l.questReward}: 50 XP`}
              status="completed"
              statusLabel={l.questStatus.completed}
            />
            <QuestCard
              category={l.quests[2].category}
              title={l.quests[2].title}
              description={l.quests[2].description}
              rewardXp={75}
              rewardLabel={`${l.questReward}: 75 XP`}
              status="locked"
              statusLabel={l.questStatus.locked}
            />
          </div>
        </div>
      </div>

      <div className="sc-sub">
        <div className="sc-sub__header">
          <h3 className="v12-title-3">{l.primitivesTitle}</h3>
          <p className="sc-sub__hint">{l.primitivesHint}</p>
        </div>
        <div className="sc-primitives">
          <Card className="sc-primitive">
            <EngDiagram width={120} height={80} title={l.primitives.pinned}><PinnedSupport x={60} y={24} size={22} label="A" /></EngDiagram>
            <span className="v12-label">{l.primitives.pinned}</span>
          </Card>
          <Card className="sc-primitive">
            <EngDiagram width={120} height={80} title={l.primitives.roller}><RollerSupport x={60} y={24} size={22} label="B" /></EngDiagram>
            <span className="v12-label">{l.primitives.roller}</span>
          </Card>
          <Card className="sc-primitive">
            <EngDiagram width={120} height={80} title={l.primitives.load}>
              <Beam x1={20} y1={66} x2={100} y2={66} thickness={4} />
              <PointLoad x={60} y={62} length={44} label={`12 ${copy.units.force}`} />
            </EngDiagram>
            <span className="v12-label">{l.primitives.load}</span>
          </Card>
          <Card className="sc-primitive">
            <EngDiagram width={120} height={80} title={l.primitives.dimension}>
              <DimensionLine x1={14} x2={106} y={52} from={30} label={`4 ${copy.units.length}`} />
            </EngDiagram>
            <span className="v12-label">{l.primitives.dimension}</span>
          </Card>
          <Card className="sc-primitive">
            <EngDiagram width={120} height={80} title={l.primitives.axes}><Axes x={42} y={66} length={46} /></EngDiagram>
            <span className="v12-label">{l.primitives.axes}</span>
          </Card>
        </div>
      </div>
    </Section>
  );
}
