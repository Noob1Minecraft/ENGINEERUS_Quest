import React from 'react';
import { cx } from './utils';

/*
 * Engineering diagram primitives (SVG). All coordinates are in diagram units
 * of the parent <EngDiagram viewBox>. Strokes do not scale with the drawing
 * (vector-effect), colours come from theme tokens via CSS classes, and text
 * uses tabular numerals. These draw; they do not compute mechanics.
 *
 * Labels keep a readable size however small the drawing gets: EngDiagram
 * measures its rendered scale (rendered width / viewBox width) and exposes it
 * as --v12-diagram-scale; learning.css sizes text as max(15 units, 12.5 px / scale).
 */

export type EngDiagramProps = {
  width: number;
  height: number;
  /** Accessible description of the whole drawing. */
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
};

export function EngDiagram({ width, height, title, description, children, className }: EngDiagramProps) {
  const id = React.useId();
  const ref = React.useRef<SVGSVGElement>(null);
  React.useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const update = () => {
      const rendered = svg.getBoundingClientRect().width;
      if (rendered > 0) svg.style.setProperty('--v12-diagram-scale', (rendered / width).toFixed(4));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [width]);
  return (
    <svg
      ref={ref}
      className={cx('v12-diagram', className)}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={`${id}-title${description ? ` ${id}-desc` : ''}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <title id={`${id}-title`}>{title}</title>
      {description && <desc id={`${id}-desc`}>{description}</desc>}
      <defs>
        {(['neutral', 'accent', 'reaction'] as const).map(kind => (
          <marker key={kind} id={`${id}-arrow-${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" className={`v12-diagram__arrowhead v12-diagram__arrowhead--${kind}`} />
          </marker>
        ))}
      </defs>
      <DiagramContext.Provider value={id}>{children}</DiagramContext.Provider>
    </svg>
  );
}

const DiagramContext = React.createContext('');
type ArrowKind = 'neutral' | 'accent' | 'reaction';
const useArrow = (kind: ArrowKind = 'neutral') => `url(#${React.useContext(DiagramContext)}-arrow-${kind})`;

/** Straight member drawn between two points. */
export function Beam({ x1, y1, x2, y2, thickness = 6 }: { x1: number; y1: number; x2: number; y2: number; thickness?: number }) {
  return <line className="v12-diagram__beam" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={thickness} strokeLinecap="round" />;
}

function Ground({ x, y, width }: { x: number; y: number; width: number }) {
  const ticks = Math.max(3, Math.round(width / 7));
  const step = width / ticks;
  return (
    <g className="v12-diagram__ground">
      <line x1={x - width / 2} y1={y} x2={x + width / 2} y2={y} vectorEffect="non-scaling-stroke" />
      {Array.from({ length: ticks }, (_, index) => {
        const start = x - width / 2 + index * step + step;
        return <line key={index} x1={start} y1={y} x2={start - step} y2={y + step} vectorEffect="non-scaling-stroke" />;
      })}
    </g>
  );
}

/** Pin (hinge) support: triangle under the point, hatched ground. Two reaction components. */
export function PinnedSupport({ x, y, size = 18, label }: { x: number; y: number; size?: number; label?: string }) {
  return (
    <g className="v12-diagram__support">
      <path d={`M${x} ${y} L${x - size * 0.7} ${y + size} L${x + size * 0.7} ${y + size} Z`} vectorEffect="non-scaling-stroke" />
      <circle cx={x} cy={y} r={size * 0.14} className="v12-diagram__pin" vectorEffect="non-scaling-stroke" />
      <Ground x={x} y={y + size + 3} width={size * 2} />
      {label && <text className="v12-diagram__label" x={x} y={y - size * 0.55} textAnchor="middle">{label}</text>}
    </g>
  );
}

/** Roller support: triangle on two rollers. One reaction, normal to the surface. */
export function RollerSupport({ x, y, size = 18, label }: { x: number; y: number; size?: number; label?: string }) {
  const r = size * 0.18;
  const base = y + size * 0.78;
  return (
    <g className="v12-diagram__support">
      <path d={`M${x} ${y} L${x - size * 0.7} ${base} L${x + size * 0.7} ${base} Z`} vectorEffect="non-scaling-stroke" />
      <circle cx={x - size * 0.36} cy={base + r} r={r} vectorEffect="non-scaling-stroke" />
      <circle cx={x + size * 0.36} cy={base + r} r={r} vectorEffect="non-scaling-stroke" />
      <Ground x={x} y={base + 2 * r + 2} width={size * 2} />
      {label && <text className="v12-diagram__label" x={x} y={y - size * 0.55} textAnchor="middle">{label}</text>}
    </g>
  );
}

/** Concentrated force pointing at (x, y). Angle in degrees from +x; default straight down. */
export function PointLoad({ x, y, length = 48, angle = -90, label, tone = 'accent' }: { x: number; y: number; length?: number; angle?: number; label?: React.ReactNode; tone?: 'accent' | 'reaction' }) {
  const arrow = useArrow(tone);
  const radians = (angle * Math.PI) / 180;
  const startX = x - Math.cos(radians) * length;
  const startY = y + Math.sin(radians) * length;
  return (
    <g className={cx('v12-diagram__force', `v12-diagram__force--${tone}`)}>
      <line x1={startX} y1={startY} x2={x} y2={y - 2} markerEnd={arrow} vectorEffect="non-scaling-stroke" />
      {label && <text className="v12-diagram__force-label" x={startX + 8} y={startY + 12}>{label}</text>}
    </g>
  );
}

/** Dimension line with extension lines, arrowheads and a centred value. */
export function DimensionLine({ x1, x2, y, from, label, offset = 10 }: { x1: number; x2: number; y: number; from?: number; label: React.ReactNode; offset?: number }) {
  const arrow = useArrow();
  const extensionStart = from ?? y - offset;
  return (
    <g className="v12-diagram__dimension">
      <line x1={x1} y1={extensionStart} x2={x1} y2={y + 5} vectorEffect="non-scaling-stroke" />
      <line x1={x2} y1={extensionStart} x2={x2} y2={y + 5} vectorEffect="non-scaling-stroke" />
      <line x1={x1 + 1} y1={y} x2={x2 - 1} y2={y} markerStart={arrow} markerEnd={arrow} vectorEffect="non-scaling-stroke" />
      <text className="v12-diagram__dimension-label" x={(x1 + x2) / 2} y={y - 5} textAnchor="middle">{label}</text>
    </g>
  );
}

/** Coordinate axes from an origin. */
export function Axes({ x, y, length = 40, xLabel = 'x', yLabel = 'y' }: { x: number; y: number; length?: number; xLabel?: React.ReactNode; yLabel?: React.ReactNode }) {
  const arrow = useArrow();
  return (
    <g className="v12-diagram__axes">
      <line x1={x} y1={y} x2={x + length} y2={y} markerEnd={arrow} vectorEffect="non-scaling-stroke" />
      <line x1={x} y1={y} x2={x} y2={y - length} markerEnd={arrow} vectorEffect="non-scaling-stroke" />
      <circle cx={x} cy={y} r={2} className="v12-diagram__origin" />
      <text className="v12-diagram__axis-label" x={x + length + 4} y={y + 4}>{xLabel}</text>
      <text className="v12-diagram__axis-label" x={x - 4} y={y - length - 6} textAnchor="middle">{yLabel}</text>
    </g>
  );
}

/** Small free label placed in diagram coordinates. */
export function DiagramLabel({ x, y, children, anchor = 'middle', muted = false }: { x: number; y: number; children: React.ReactNode; anchor?: 'start' | 'middle' | 'end'; muted?: boolean }) {
  return <text className={cx('v12-diagram__label', muted && 'v12-diagram__label--muted')} x={x} y={y} textAnchor={anchor}>{children}</text>;
}
