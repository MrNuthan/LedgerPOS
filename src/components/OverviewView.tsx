import React from 'react';
import { Percent, PiggyBank, TrendingUp, Wallet } from 'lucide-react';
import { AppData, ForecastResult, InsightItem, MealName, ViewId } from '../types';
import {
  MEALS,
  aggregateRange,
  computeForecast,
  computeInsights,
  ds,
  formatDate,
  formatINR,
  formatPct,
  getTodayNoon,
  sumAggregates,
} from '../lib/store';
import { ComparisonBarChart } from './Charts';
import {
  Button,
  Callout,
  Card,
  PageHeader,
  SectionHeading,
  StatCard,
  handleSpotlightMove,
} from './ui';

const MEAL_ACCENTS: Record<MealName, string> = {
  Breakfast: 'text-[var(--warning)]',
  Lunch: 'text-[var(--accent-secondary)]',
  Dinner: 'text-[var(--accent-primary)]',
};

export const TomorrowPlanSection: React.FC<{ forecast: ForecastResult }> = ({ forecast }) => {
  const nextDay = forecast.days[0];
  return (
    <div>
      <SectionHeading
        title={`Tomorrow’s plan · ${formatDate(nextDay.d)}`}
        meta={`Forecast · ${forecast.conf} confidence`}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MEALS.map((m) => {
          const p = nextDay.m[m];
          return (
            <Card key={m} spotlight className="flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className={`font-display font-semibold text-[13.5px] ${MEAL_ACCENTS[m]}`}>
                  {m}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  +10% safety buffer
                </span>
              </div>
              <div className="mt-2.5">
                <div className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums leading-none">
                  {Math.round(p.g * 1.1)}
                </div>
                <div className="text-[11.5px] font-medium text-[var(--text-muted)] mt-1">
                  plates to prepare
                </div>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-[var(--border-subtle)] space-y-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                <div className="flex justify-between">
                  <span>Expected guests</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {Math.round(p.g)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Ingredient budget</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {formatINR(p.fc)}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export const InsightsList: React.FC<{ items: InsightItem[]; emptyText?: string }> = ({
  items,
  emptyText = 'Save a few bills and expenses to see advice here.',
}) => {
  if (items.length === 0) {
    return <Card className="text-[13px] text-[var(--text-muted)]">{emptyText}</Card>;
  }
  return (
    <div className="space-y-2.5">
      {items.map((item, idx) => (
        <Callout key={idx} kind={item.kind}>
          {item.text}
        </Callout>
      ))}
    </div>
  );
};

interface OverviewViewProps {
  data: AppData;
  onNavigate: (v: ViewId) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ data, onNavigate }) => {
  const T = getTodayNoon();
  const todayKey = ds(T);
  const t = sumAggregates(aggregateRange(data, todayKey, todayKey));
  const forecast = computeForecast(data);
  const insightItems = computeInsights(data, forecast);

  const monthStart = ds(new Date(T.getFullYear(), T.getMonth(), 1));
  const monthAgg = aggregateRange(data, monthStart, todayKey);
  const monthTot = sumAggregates(monthAgg);
  const monthSal = monthAgg.General.sal || 0;
  const monthFx = monthAgg.General.fx || 0;
  const monthOther = monthTot.e - monthTot.f - monthSal - monthFx;
  const monthProfit = monthTot.s - monthTot.e;

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle={formatDate(T, { weekday: 'long', day: 'numeric', month: 'long' })}
      />

      {data.demo && (
        <Callout
          kind="warn"
          className="mb-4"
          action={
            <Button size="sm" variant="secondary" onClick={() => onNavigate('set')}>
              Open Settings
            </Button>
          }
        >
          You are looking at sample data. Open Settings and choose Start fresh to enter your own.
        </Callout>
      )}

      {/* Today KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Sales today"
          value={formatINR(t.s)}
          numericValue={t.s}
          formatter={formatINR}
          subtext={`${t.g} guests`}
          icon={TrendingUp}
        />
        <StatCard
          label="Expenses today"
          value={formatINR(t.e)}
          numericValue={t.e}
          formatter={formatINR}
          subtext="Includes pro-rated salaries & rent"
          icon={Wallet}
        />
        <StatCard
          label="Profit today"
          value={formatINR(t.s - t.e)}
          numericValue={t.s - t.e}
          formatter={formatINR}
          tone={t.s - t.e < 0 ? 'negative' : 'positive'}
          subtext={t.s ? `${formatPct((t.s - t.e) / t.s)} margin` : 'No sales recorded yet'}
          icon={PiggyBank}
        />
        <StatCard
          label="Food cost"
          value={t.s ? formatPct(t.f / t.s) : '–'}
          numericValue={t.s ? (t.f / t.s) * 100 : undefined}
          formatter={(v) => `${Math.round(v)}%`}
          subtext="Target range is 30–35%"
          tone={t.s && t.f / t.s > 0.36 ? 'warning' : 'default'}
          icon={Percent}
        />
      </div>

      {/* Profit This Month */}
      <SectionHeading title="Profit this month so far" meta="Month-to-date P&L" />
      <Card padding="none" className="overflow-hidden" onMouseMove={handleSpotlightMove}>
        <table className="w-full text-[13px] border-collapse">
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <td className="py-2.5 px-4 text-[var(--text-secondary)]">Sales</td>
              <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                {formatINR(monthTot.s)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[var(--text-secondary)]">Ingredients</td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--text-muted)]">
                −{formatINR(monthTot.f)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                Other expenses (gas, labour, etc.)
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--text-muted)]">
                −{formatINR(monthOther)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[var(--text-secondary)]">Employee salaries</td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--text-muted)]">
                −{formatINR(monthSal)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                Rent and other fixed costs
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--text-muted)]">
                −{formatINR(monthFx)}
              </td>
            </tr>
            <tr className="bg-[var(--bg-secondary)]/70 border-t border-[var(--border-color)]">
              <td className="py-3 px-4 font-display font-bold text-[var(--text-primary)]">
                Profit
              </td>
              <td
                className={`py-3 px-4 text-right font-mono text-base font-bold tabular-nums ${
                  monthProfit < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                }`}
              >
                {formatINR(monthProfit)}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] text-[11.5px] text-[var(--text-muted)] bg-[var(--bg-secondary)]/25">
          Salaries and fixed costs are taken off first, day by day, before profit is shown.
        </div>
      </Card>

      {/* Tomorrow's Plan */}
      {forecast ? (
        <TomorrowPlanSection forecast={forecast} />
      ) : (
        <Card className="mt-5 text-[13px] text-[var(--text-secondary)]">
          Save bills for 14 days to unlock tomorrow’s forecast.
        </Card>
      )}

      {/* 14-day Chart */}
      <SectionHeading title="Last 14 days" meta="Daily sales vs total expenses" />
      <ComparisonBarChart data={data} />

      {/* Insights */}
      <SectionHeading title="What the numbers say" meta="Automated operational insights" />
      <InsightsList items={insightItems} />
    </div>
  );
};
