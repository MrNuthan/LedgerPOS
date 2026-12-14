import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AppData } from '../types';
import {
  MEALS,
  METHODS,
  addD,
  aggregateRange,
  ds,
  formatDate,
  formatINR,
  formatPct,
  getTodayNoon,
  sumAggregates,
} from '../lib/store';
import { Card, SegmentedControl } from './ui';

/**
 * Smooth SVG cubic path helper for financial area/line curves.
 */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const RevenueTrendChart: React.FC<{
  data: AppData;
  days?: number;
  title?: string;
}> = ({ data, days = 14, title = 'Revenue & Expense Trend' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const T = getTodayNoon();
    const out: { d: Date; k: string; s: number; e: number; p: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = addD(T, -i);
      const k = ds(d);
      const t = sumAggregates(aggregateRange(data, k, k));
      out.push({ d, k, s: t.s, e: t.e, p: t.s - t.e });
    }
    return out;
  }, [data, days]);

  const W = 580;
  const H = 176;
  const padL = 8;
  const padR = 8;
  const padT = 12;
  const padB = 24;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const maxVal = Math.max(1000, ...series.map((x) => Math.max(x.s, x.e))) * 1.08;
  const xStep = series.length > 1 ? chartW / (series.length - 1) : chartW;

  const salesPts = series.map((pt, i) => ({
    x: padL + i * xStep,
    y: padT + chartH - (pt.s / maxVal) * chartH,
  }));
  const expPts = series.map((pt, i) => ({
    x: padL + i * xStep,
    y: padT + chartH - (pt.e / maxVal) * chartH,
  }));

  const salesPath = buildSmoothPath(salesPts);
  const expPath = buildSmoothPath(expPts);
  const salesArea =
    salesPts.length > 0
      ? `${salesPath} L ${salesPts[salesPts.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${salesPts[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : '';

  const active = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1];
  const labelInterval = days > 15 ? 5 : 2;

  return (
    <Card className="h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h4 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
            {title}
          </h4>
          <div className="flex items-center gap-3.5 mt-1 text-[11.5px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-1 rounded-full bg-[var(--accent-primary)]" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-1 rounded-full bg-[var(--danger)]" />
              Expenses
            </span>
          </div>
        </div>

        {active && (
          <div className="text-right font-mono text-[11.5px] tabular-nums">
            <div className="font-sans text-[11px] font-medium text-[var(--text-muted)]">
              {formatDate(active.d)}
              {hoverIdx === null ? ' · Latest' : ''}
            </div>
            <div className="flex items-center justify-end gap-2.5 mt-0.5 flex-wrap">
              <span className="text-[var(--accent-primary)] font-semibold">
                {formatINR(active.s)}
              </span>
              <span className="text-[var(--danger)]">{formatINR(active.e)}</span>
              <span
                className={
                  active.p >= 0
                    ? 'text-[var(--success)] font-semibold'
                    : 'text-[var(--danger)] font-semibold'
                }
              >
                Net {formatINR(active.p)}
              </span>
            </div>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Revenue and expenses over the last ${days} days`}
        className="w-full h-auto overflow-visible select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + chartH - chartH * g;
          return (
            <line
              key={g}
              x1={padL}
              x2={W - padR}
              y1={y}
              y2={y}
              stroke="var(--border-color)"
              strokeDasharray="3 3"
              strokeWidth={1}
              opacity={0.7}
            />
          );
        })}

        <path d={salesArea} fill="url(#revAreaFill)" />
        <motion.path
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          d={salesPath}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <motion.path
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          d={expPath}
          fill="none"
          stroke="var(--danger)"
          strokeWidth={1.8}
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {hoverIdx !== null && salesPts[hoverIdx] && (
          <g>
            <line
              x1={salesPts[hoverIdx].x}
              x2={salesPts[hoverIdx].x}
              y1={padT}
              y2={padT + chartH}
              stroke="var(--border-color)"
              strokeWidth={1.2}
            />
            <circle
              cx={salesPts[hoverIdx].x}
              cy={salesPts[hoverIdx].y}
              r={4}
              fill="var(--bg-card)"
              stroke="var(--accent-primary)"
              strokeWidth={2.2}
            />
            <circle
              cx={expPts[hoverIdx].x}
              cy={expPts[hoverIdx].y}
              r={3.5}
              fill="var(--bg-card)"
              stroke="var(--danger)"
              strokeWidth={2}
            />
          </g>
        )}

        {series.map((pt, i) => {
          const x = salesPts[i].x;
          const showLabel = i === 0 || i === series.length - 1 || i % labelInterval === 0;
          return (
            <g key={pt.k}>
              <rect
                x={x - xStep / 2}
                y={0}
                width={xStep}
                height={H}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
              />
              {showLabel && (
                <text
                  x={x}
                  y={H - 4}
                  textAnchor="middle"
                  className="text-[10px] font-mono"
                  fill={hoverIdx === i ? 'var(--text-primary)' : 'var(--text-muted)'}
                >
                  {pt.d.getDate()} {pt.d.toLocaleDateString('en-IN', { month: 'short' })}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </Card>
  );
};

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const BreakdownDonutChart: React.FC<{
  data: AppData;
  rangeDays: number;
}> = ({ data, rangeDays }) => {
  const [mode, setMode] = useState<'meal' | 'payment'>('meal');
  const [hovered, setHovered] = useState<number | null>(null);

  const slices: DonutSlice[] = useMemo(() => {
    const T = getTodayNoon();
    const from = ds(addD(T, -(rangeDays - 1)));
    const to = ds(T);

    if (mode === 'meal') {
      const agg = aggregateRange(data, from, to);
      const palette = ['var(--warning)', 'var(--accent-secondary)', 'var(--accent-primary)'];
      return MEALS.map((m, idx) => ({
        label: m,
        value: agg[m].s,
        color: palette[idx],
      })).filter((s) => s.value > 0);
    }

    const cols = [...METHODS, 'Unpaid'] as const;
    const map: Record<string, number> = Object.fromEntries(cols.map((c) => [c, 0]));
    data.bills
      .filter((b) => b.d >= from && b.d <= to)
      .forEach((b) => {
        const parts = b.parts && b.parts.length ? b.parts : [{ m: b.pay || 'Unpaid', a: b.tot }];
        parts.forEach((p) => {
          if (map[p.m] !== undefined) map[p.m] += p.a;
        });
      });

    const palette = [
      'var(--accent-secondary)',
      'var(--accent-primary)',
      'var(--info)',
      'var(--warning)',
      'var(--danger)',
    ];
    return cols
      .map((c, idx) => ({ label: c, value: map[c], color: palette[idx] }))
      .filter((s) => s.value > 0);
  }, [data, rangeDays, mode]);

  const total = slices.reduce((a, s) => a + s.value, 0);
  const radius = 56;
  const stroke = 16;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = slices.map((s) => {
    const pct = total > 0 ? s.value / total : 0;
    const dash = pct * circumference;
    const offset = -cumulative * circumference;
    cumulative += pct;
    return { ...s, pct, dash, offset };
  });

  const activeSlice = hovered !== null && segments[hovered] ? segments[hovered] : null;

  return (
    <Card className="h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <h4 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
          Sales Breakdown
        </h4>
        <SegmentedControl
          size="sm"
          value={mode}
          onChange={(v) => {
            setMode(v);
            setHovered(null);
          }}
          options={[
            { value: 'meal', label: 'By meal' },
            { value: 'payment', label: 'By payment' },
          ]}
        />
      </div>

      {total <= 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-center text-[12.5px] text-[var(--text-muted)]">
          {mode === 'payment'
            ? 'No billed invoices in this period yet.'
            : 'No meal sales recorded in this period.'}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
          <div className="relative w-[144px] h-[144px] shrink-0">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke="var(--bg-secondary)"
                strokeWidth={stroke}
              />
              {segments.map((seg, i) => {
                const isHover = hovered === i;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isHover ? stroke + 3 : stroke}
                    strokeDasharray={`${Math.max(0, seg.dash - 2)} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    opacity={hovered === null || isHover ? 1 : 0.45}
                    className="transition-all duration-150 cursor-pointer"
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
              <span className="text-[10.5px] text-[var(--text-muted)] truncate max-w-[92px]">
                {activeSlice ? activeSlice.label : 'Total'}
              </span>
              <span className="font-mono text-[14px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatINR(activeSlice ? activeSlice.value : total)}
              </span>
              {activeSlice && (
                <span className="font-mono text-[10.5px] text-[var(--text-secondary)]">
                  {formatPct(activeSlice.pct)}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {segments.map((seg, i) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                  hovered === i ? 'bg-[var(--bg-secondary)]' : ''
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-[var(--text-primary)] font-medium truncate">
                    {seg.label}
                  </span>
                </span>
                <span className="font-mono text-[12px] tabular-nums text-[var(--text-primary)] shrink-0">
                  {formatINR(seg.value)}{' '}
                  <span className="text-[var(--text-muted)]">{formatPct(seg.pct)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

export const ComparisonBarChart: React.FC<{ data: AppData }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const T = getTodayNoon();
  const n = 14;
  const W = 640;
  const H = 165;
  const bw = W / n;

  const days = useMemo(() => {
    const out: { d: Date; k: string; s: number; e: number }[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = addD(T, -i);
      const k = ds(d);
      const t = sumAggregates(aggregateRange(data, k, k));
      out.push({ d, k, s: t.s, e: t.e });
    }
    return out;
  }, [data]);

  const mx = Math.max(1, ...days.map((v) => Math.max(v.s, v.e)));
  const active = hoveredIdx !== null ? days[hoveredIdx] : null;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-h-[22px]">
        <div className="flex items-center gap-4 text-[12px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--success)]" />
            Sales
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--danger)]" />
            Expenses
          </span>
        </div>

        {active ? (
          <div className="text-[12px] font-mono tabular-nums flex flex-wrap items-center gap-3 text-[var(--text-primary)]">
            <span className="font-sans font-semibold">{formatDate(active.d)}</span>
            <span className="text-[var(--success)]">Sales {formatINR(active.s)}</span>
            <span className="text-[var(--danger)]">Exp {formatINR(active.e)}</span>
            <span
              className={
                active.s - active.e >= 0
                  ? 'text-[var(--success)] font-semibold'
                  : 'text-[var(--danger)] font-semibold'
              }
            >
              Net {formatINR(active.s - active.e)}
            </span>
          </div>
        ) : (
          <span className="text-[11.5px] text-[var(--text-muted)]">
            Hover or tap a day to inspect values
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H + 24}`}
        role="img"
        aria-label="Sales and expenses, last 14 days"
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0.25, 0.5, 0.75, 1].map((line) => (
          <line
            key={line}
            x1={0}
            x2={W}
            y1={H - H * line}
            y2={H - H * line}
            stroke="var(--border-color)"
            strokeDasharray="3 3"
            strokeWidth={1}
            opacity={0.7}
          />
        ))}
        {days.map((v, i) => {
          const x = i * bw + 6;
          const barW = Math.max(6, bw / 2 - 7);
          const h1 = Math.max(2, (v.s / mx) * H);
          const h2 = Math.max(2, (v.e / mx) * H);
          const isHover = hoveredIdx === i;

          return (
            <g
              key={v.k}
              onMouseEnter={() => setHoveredIdx(i)}
              onClick={() => setHoveredIdx(i)}
              className="cursor-pointer"
            >
              <rect
                x={i * bw}
                y={0}
                width={bw}
                height={H + 22}
                rx={6}
                fill={isHover ? 'var(--bg-secondary)' : 'transparent'}
              />
              <motion.rect
                initial={{ height: 0, y: H }}
                animate={{ height: h1, y: H - h1 }}
                transition={{ duration: 0.38, delay: i * 0.015, ease: [0.16, 1, 0.3, 1] }}
                x={x}
                width={barW}
                rx={3}
                fill="var(--success)"
              />
              <motion.rect
                initial={{ height: 0, y: H }}
                animate={{ height: h2, y: H - h2 }}
                transition={{ duration: 0.38, delay: i * 0.015 + 0.03, ease: [0.16, 1, 0.3, 1] }}
                x={x + barW + 3}
                width={barW}
                rx={3}
                fill="var(--danger)"
                opacity={0.85}
              />
              <text
                x={i * bw + bw / 2}
                y={H + 16}
                textAnchor="middle"
                className="text-[10.5px] font-mono"
                fill={isHover ? 'var(--text-primary)' : 'var(--text-muted)'}
                fontWeight={isHover ? 700 : 500}
              >
                {'SMTWTFS'[v.d.getDay()]}
              </text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
};
