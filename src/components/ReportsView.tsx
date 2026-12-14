import React, { useMemo } from 'react';
import { PiggyBank, TrendingUp, Users, Wallet } from 'lucide-react';
import { AppData, MealAggregate } from '../types';
import {
  CATS,
  MEALS,
  addD,
  aggregateRange,
  ds,
  formatDate,
  formatINR,
  formatPct,
  getTodayNoon,
  sumAggregates,
} from '../lib/store';
import { CollectionsTable } from './BillsLedger';
import { BreakdownDonutChart, RevenueTrendChart } from './Charts';
import { DataTable, DataTableColumn } from './DataTable';
import {
  AnimatedBar,
  Card,
  PageHeader,
  SectionHeading,
  SegmentedControl,
  StatCard,
} from './ui';

interface ReportsViewProps {
  data: AppData;
  range: number;
  onRangeChange: (n: number) => void;
}

interface DailyReportRow {
  key: string;
  label: string;
  g: number;
  s: number;
  e: number;
  p: number;
  margin: number;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ data, range, onRangeChange }) => {
  const T = getTodayNoon();
  const from = ds(addD(T, -(range - 1)));
  const to = ds(T);
  const agg = useMemo(() => aggregateRange(data, from, to), [data, from, to]);
  const tot = useMemo(() => sumAggregates(agg), [agg]);

  const catTotals = useMemo(() => {
    const arr = CATS.map(() => 0);
    data.exp.forEach((x) => {
      if (x.d >= from && x.d <= to && arr[x.c] !== undefined) {
        arr[x.c] += x.a;
      }
    });
    return arr;
  }, [data.exp, from, to]);

  const breakdownLabels = [...CATS, 'Employee salaries', 'Rent and fixed costs'];
  const breakdownValues = [...catTotals, agg.General.sal || 0, agg.General.fx || 0];
  const maxBreakdown = Math.max(1, ...breakdownValues);

  const dailyRows: DailyReportRow[] = useMemo(() => {
    const out: DailyReportRow[] = [];
    for (let i = 0; i < range; i++) {
      const d = addD(T, -i);
      const k = ds(d);
      const m = sumAggregates(aggregateRange(data, k, k));
      const p = m.s - m.e;
      out.push({
        key: k,
        label: formatDate(d),
        g: m.g,
        s: m.s,
        e: m.e,
        p,
        margin: m.s ? p / m.s : 0,
      });
    }
    return out;
  }, [data, range, T]);

  const dailyColumns: DataTableColumn<DailyReportRow>[] = useMemo(
    () => [
      {
        key: 'key',
        header: 'Day',
        sortValue: (r) => r.key,
        render: (r) => (
          <span className="font-medium text-[var(--text-primary)] whitespace-nowrap">
            {r.label}
          </span>
        ),
      },
      {
        key: 'g',
        header: 'Guests',
        align: 'right',
        sortValue: (r) => r.g,
        render: (r) => (
          <span className="font-mono tabular-nums text-[var(--text-muted)]">{r.g || ''}</span>
        ),
      },
      {
        key: 's',
        header: 'Sales',
        align: 'right',
        sortValue: (r) => r.s,
        render: (r) => (
          <span className="font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
            {formatINR(r.s)}
          </span>
        ),
      },
      {
        key: 'e',
        header: 'Expenses',
        align: 'right',
        sortValue: (r) => r.e,
        render: (r) => (
          <span className="font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
            {formatINR(r.e)}
          </span>
        ),
      },
      {
        key: 'p',
        header: 'Profit',
        align: 'right',
        sortValue: (r) => r.p,
        render: (r) => (
          <span
            className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
              r.p < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
            }`}
          >
            {formatINR(r.p)}
          </span>
        ),
      },
      {
        key: 'margin',
        header: 'Margin',
        align: 'right',
        sortValue: (r) => r.margin,
        render: (r) => (
          <span className="font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
            {r.s ? formatPct(r.margin) : ''}
          </span>
        ),
      },
    ],
    []
  );

  const renderPnlRow = (label: string, m: MealAggregate, isTotal = false) => {
    const profit = m.s - m.e;
    return (
      <tr
        key={label}
        className={
          isTotal
            ? 'bg-[var(--bg-secondary)]/70 font-semibold border-t border-[var(--border-color)]'
            : 'hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100'
        }
      >
        <td className="py-2.5 px-3.5 text-[var(--text-primary)] whitespace-nowrap">{label}</td>
        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-muted)]">
          {m.g || ''}
        </td>
        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
          {formatINR(m.s)}
        </td>
        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
          {formatINR(m.e)}
        </td>
        <td
          className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
            profit < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
          }`}
        >
          {formatINR(profit)}
        </td>
        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
          {m.s ? formatPct(profit / m.s) : ''}
        </td>
      </tr>
    );
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Comprehensive sales, collections, meal margins, and cost breakdown"
        actions={
          <SegmentedControl
            value={range}
            onChange={onRangeChange}
            options={[
              { value: 1, label: 'Today' },
              { value: 7, label: 'Last 7 days' },
              { value: 30, label: 'Last 30 days' },
            ]}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Sales"
          value={formatINR(tot.s)}
          numericValue={tot.s}
          formatter={formatINR}
          icon={TrendingUp}
        />
        <StatCard
          label="Expenses"
          value={formatINR(tot.e)}
          numericValue={tot.e}
          formatter={formatINR}
          icon={Wallet}
        />
        <StatCard
          label="Profit"
          value={formatINR(tot.s - tot.e)}
          numericValue={tot.s - tot.e}
          formatter={formatINR}
          tone={tot.s - tot.e < 0 ? 'negative' : 'positive'}
          subtext={`${tot.s ? formatPct((tot.s - tot.e) / tot.s) : '–'} margin`}
          icon={PiggyBank}
        />
        <StatCard
          label="Average per guest"
          value={tot.g ? formatINR(tot.s / tot.g) : '–'}
          numericValue={tot.g ? tot.s / tot.g : undefined}
          formatter={formatINR}
          subtext={`${tot.g} guests`}
          icon={Users}
        />
      </div>

      {/* Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
        <div className="lg:col-span-7">
          <RevenueTrendChart
            data={data}
            days={range === 1 ? 7 : range}
            title={`Revenue & Expense Trend (${range === 1 ? 'Last 7 days' : `Last ${range} days`})`}
          />
        </div>
        <div className="lg:col-span-5">
          <BreakdownDonutChart data={data} rangeDays={range} />
        </div>
      </div>

      {/* Collections Day by Day */}
      <CollectionsTable data={data} days={range} showBoxes={true} />

      {/* By Meal */}
      <SectionHeading title="By meal" meta="Revenue, costs & margins" />
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5 text-left font-semibold">Meal</th>
                <th className="py-2.5 px-3 text-right font-semibold">Guests</th>
                <th className="py-2.5 px-3 text-right font-semibold">Sales</th>
                <th className="py-2.5 px-3 text-right font-semibold">Expenses</th>
                <th className="py-2.5 px-3 text-right font-semibold">Profit</th>
                <th className="py-2.5 px-3.5 text-right font-semibold">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {MEALS.map((m) => renderPnlRow(m, agg[m]))}
              {renderPnlRow('General costs', agg.General)}
              {renderPnlRow('Total', tot, true)}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Where the Money Went */}
      <SectionHeading
        title="Where the money went"
        meta="All expenses including payroll & fixed costs"
      />
      <Card>
        <div className="divide-y divide-[var(--border-subtle)]">
          {breakdownLabels.map((lbl, idx) => (
            <AnimatedBar
              key={lbl}
              label={lbl}
              valueText={formatINR(breakdownValues[idx])}
              pct={(breakdownValues[idx] / maxBreakdown) * 100}
              accent={idx >= CATS.length ? 'secondary' : 'primary'}
            />
          ))}
        </div>
      </Card>

      {/* Day by Day */}
      <SectionHeading title="Day by day" meta={`${dailyRows.length} days`} />
      <DataTable
        rows={dailyRows}
        rowKey={(r) => r.key}
        columns={dailyColumns}
        defaultSortKey="key"
        defaultSortDir="desc"
        pageSize={10}
      />
    </div>
  );
};
