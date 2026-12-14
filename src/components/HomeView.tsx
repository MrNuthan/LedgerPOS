import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  IndianRupee,
  LayoutDashboard,
  PlusCircle,
  Receipt,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { AppData, Role, ViewId } from '../types';
import {
  CATS,
  MEALS,
  addD,
  aggregateRange,
  computeForecast,
  ds,
  formatDate,
  formatINR,
  formatPayText,
  formatPct,
  getTodayNoon,
  hasOrderItems,
  latestQuotes,
  sumAggregates,
} from '../lib/store';
import { BreakdownDonutChart, RevenueTrendChart } from './Charts';
import {
  AnimatedContent,
  AuroraBackdrop,
  BlurText,
  Magnet,
  TiltedCard,
} from './ReactBits';
import {
  AnimatedBar,
  Button,
  Card,
  SectionHeading,
  SegmentedControl,
  StatCard,
  StatusLabel,
} from './ui';

interface HomeViewProps {
  data: AppData;
  role: Role;
  onNavigate: (v: ViewId) => void;
  onOpenBill: (billId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  data,
  role,
  onNavigate,
  onOpenBill,
}) => {
  const [ownerRange, setOwnerRange] = useState<number>(14);
  const T = getTodayNoon();
  const todayStr = ds(T);
  const todayReal = ds(new Date());

  const todayTot = sumAggregates(aggregateRange(data, todayStr, todayStr));
  const monthStart = ds(new Date(T.getFullYear(), T.getMonth(), 1));
  const monthTot = sumAggregates(aggregateRange(data, monthStart, todayStr));
  const todayBills = data.bills.filter((x) => x.d === todayReal);
  const unpaidBills = data.bills.filter((x) => !x.pay);
  const unpaidTotal = unpaidBills.reduce((a, b) => a + b.tot, 0);
  const forecast = computeForecast(data);
  const todayExp = data.exp
    .filter((x) => x.d === todayReal)
    .reduce((sum, x) => sum + x.a, 0);
  const activeEmpCount = data.emp.filter((e) => !e.x).length;
  const trackedItemsCount = Object.keys(latestQuotes(data)).length;
  const openTablesCount = Object.values(data.open || {}).filter((o) => hasOrderItems(o)).length;

  // =========================================================================
  // PORTAL A: BUSINESS OWNER — EXECUTIVE BI DASHBOARD
  // =========================================================================
  if (role === 'owner') {
    const rangeFrom = ds(addD(T, -(ownerRange - 1)));
    const catTotals = CATS.map(() => 0);
    data.exp.forEach((x) => {
      if (x.d >= rangeFrom && x.d <= todayStr && catTotals[x.c] !== undefined) {
        catTotals[x.c] += x.a;
      }
    });
    const maxCat = Math.max(1, ...catTotals);
    const monthProfit = monthTot.s - monthTot.e;
    const recentBills = data.bills.slice(-6).reverse();

    const quickNav: { id: ViewId; label: string; stat: string; icon: React.FC<{ className?: string }> }[] = [
      { id: 'today', label: 'Overview', stat: `${formatINR(todayTot.s - todayTot.e)} today`, icon: LayoutDashboard },
      { id: 'bill', label: 'Bills', stat: `${todayBills.length} today`, icon: Receipt },
      { id: 'add', label: 'Expenses', stat: `${formatINR(todayExp)} today`, icon: Wallet },
      { id: 'rep', label: 'Reports', stat: 'Full P&L', icon: BarChart3 },
      { id: 'fc', label: 'Forecast', stat: forecast ? forecast.conf : '14d needed', icon: TrendingUp },
      { id: 'staff', label: 'Staff', stat: `${activeEmpCount} active`, icon: Users },
      { id: 'sup', label: 'Suppliers', stat: `${trackedItemsCount} items`, icon: Truck },
    ];

    return (
      <div className="space-y-5">
        {/* Executive Header Banner with Subtle Aurora */}
        <div className="relative rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-5 py-4 overflow-hidden">
          <AuroraBackdrop subtle />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                {formatDate(T, { weekday: 'long', day: 'numeric', month: 'long' })} · Business Owner Portal
              </div>
              <BlurText
                text={`${data.cfg.name || 'LedgerPOS'} Executive Overview`}
                as="h2"
                className="font-display text-[1.4rem] sm:text-[1.6rem] font-bold tracking-tight text-[var(--text-primary)] mt-0.5"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <SegmentedControl
                size="sm"
                value={ownerRange}
                onChange={setOwnerRange}
                options={[
                  { value: 7, label: '7 days' },
                  { value: 14, label: '14 days' },
                  { value: 30, label: '30 days' },
                ]}
              />
              <Magnet>
                <Button variant="primary" size="sm" onClick={() => onNavigate('rep')}>
                  Full Reports
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Magnet>
            </div>
          </div>
        </div>

        {/* 5-Card Executive Financial Performance Strip */}
        <AnimatedContent delay={0.04}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard
              label="Today’s Sales"
              value={formatINR(todayTot.s)}
              numericValue={todayTot.s}
              formatter={formatINR}
              subtext={`${todayTot.g} guests served`}
              icon={IndianRupee}
              onClick={() => onNavigate('today')}
            />
            <StatCard
              label="Monthly Revenue"
              value={formatINR(monthTot.s)}
              numericValue={monthTot.s}
              formatter={formatINR}
              subtext={`MTD · ${monthTot.g} guests`}
              icon={TrendingUp}
              onClick={() => onNavigate('rep')}
            />
            <StatCard
              label="Monthly Expenses"
              value={formatINR(monthTot.e)}
              numericValue={monthTot.e}
              formatter={formatINR}
              subtext="Includes salaries & rent"
              icon={Wallet}
              onClick={() => onNavigate('add')}
            />
            <StatCard
              label="Net Profit (MTD)"
              value={formatINR(monthProfit)}
              numericValue={monthProfit}
              formatter={formatINR}
              tone={monthProfit < 0 ? 'negative' : 'positive'}
              trend={{
                text: monthTot.s ? `${formatPct(monthProfit / monthTot.s)} margin` : '–',
                tone: monthProfit < 0 ? 'negative' : 'positive',
              }}
              subtext="After daily payroll & fixed costs"
              icon={BarChart3}
              onClick={() => onNavigate('today')}
            />
            <StatCard
              label="Outstanding Bills"
              value={formatINR(unpaidTotal)}
              numericValue={unpaidTotal}
              formatter={formatINR}
              tone={unpaidTotal > 0 ? 'negative' : 'positive'}
              subtext={`${unpaidBills.length} unpaid ${unpaidBills.length === 1 ? 'bill' : 'bills'}`}
              icon={AlertCircle}
              onClick={() => onNavigate('bill')}
            />
          </div>
        </AnimatedContent>

        {/* Primary Charts Row: Revenue Trend Area + Sales Breakdown Donut */}
        <AnimatedContent delay={0.08}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7">
              <RevenueTrendChart
                data={data}
                days={ownerRange}
                title={`Revenue & Expense Trend (${ownerRange}d)`}
              />
            </div>
            <div className="lg:col-span-5">
              <BreakdownDonutChart data={data} rangeDays={ownerRange} />
            </div>
          </div>
        </AnimatedContent>

        {/* Secondary Analytics Row: Expense Categories + Tomorrow Forecast + Recent Activity */}
        <AnimatedContent delay={0.12}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Expense Analysis */}
            <Card className="lg:col-span-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
                  Expense Breakdown
                </h4>
                <button
                  type="button"
                  onClick={() => onNavigate('add')}
                  className="text-[12px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Inspect
                </button>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {CATS.map((cName, idx) => (
                  <AnimatedBar
                    key={cName}
                    label={cName}
                    valueText={formatINR(catTotals[idx])}
                    pct={(catTotals[idx] / maxCat) * 100}
                    accent={idx < 3 ? 'primary' : 'secondary'}
                  />
                ))}
              </div>
            </Card>

            {/* Forecast Snapshot */}
            <Card className="lg:col-span-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
                    Tomorrow’s Forecast
                  </h4>
                  <p className="text-[11.5px] text-[var(--text-muted)]">
                    {forecast
                      ? `${formatDate(forecast.days[0].d)} · ${forecast.conf} confidence`
                      : 'Requires 14 days of sales history'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('fc')}
                  className="text-[12px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  7-day view
                </button>
              </div>

              {forecast ? (
                <div className="space-y-2.5">
                  {MEALS.map((m) => {
                    const p = forecast.days[0].m[m];
                    return (
                      <div
                        key={m}
                        className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 px-3 py-2.5"
                      >
                        <div>
                          <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                            {m}
                          </div>
                          <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
                            {Math.round(p.g)} guests · budget {formatINR(p.fc)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-base font-bold text-[var(--text-primary)] tabular-nums">
                            {Math.round(p.g * 1.1)}
                          </div>
                          <div className="text-[10.5px] text-[var(--text-muted)]">plates</div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-1 flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                    <span>Expected revenue</span>
                    <span className="font-mono font-semibold text-[var(--success)] tabular-nums">
                      {formatINR(forecast.days[0].s)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-[12.5px] text-[var(--text-muted)]">
                  Save bills for 14 days to unlock meal prep counts and ingredient budgets.
                </div>
              )}
            </Card>

            {/* Recent Bills Activity */}
            <Card className="lg:col-span-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">
                  Recent Bills
                </h4>
                <button
                  type="button"
                  onClick={() => onNavigate('bill')}
                  className="text-[12px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {recentBills.length === 0 ? (
                <div className="py-8 text-center text-[12.5px] text-[var(--text-muted)]">
                  No bills saved yet. Bills created in the Staff POS portal will appear here.
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {recentBills.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onOpenBill(b.id)}
                      className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-secondary)]/60 px-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          <span className="font-mono font-semibold">#{b.no}</span>{' '}
                          <span className="text-[var(--text-muted)]">·</span>{' '}
                          {b.tb ? `Table ${b.tb}` : 'Counter'}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                          {b.d} {b.t}
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
                        <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--text-primary)]">
                          {formatINR(b.tot)}
                        </span>
                        <StatusLabel tone={b.pay ? 'success' : 'danger'}>
                          {b.pay ? formatPayText(b) : 'Unpaid'}
                        </StatusLabel>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </AnimatedContent>

        {/* Quick Workspace Navigation Bar */}
        <div>
          <SectionHeading title="Quick Workspace Navigation" compactTop />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {quickNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="rb-spotlight group rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-3 text-left hover:border-[var(--accent-primary)]/70 transition-all cursor-pointer"
                >
                  <div className="relative z-10 flex items-center justify-between mb-2">
                    <span className="w-7 h-7 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] group-hover:bg-[var(--accent-primary-soft)] group-hover:text-[var(--accent-primary)] grid place-items-center transition-colors">
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="relative z-10 text-[13px] font-semibold text-[var(--text-primary)]">
                    {item.label}
                  </div>
                  <div className="relative z-10 text-[11px] text-[var(--text-muted)] tabular-nums truncate mt-0.5">
                    {item.stat}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PORTAL B: BILLING STAFF POS — HIGH-SPEED OPERATIONAL LAUNCH HUB
  // =========================================================================
  const unpaidTodayCount = todayBills.filter((x) => !x.pay).length;
  const todayBilledTotal = todayBills.reduce((a, x) => a + x.tot, 0);

  const secondaryStaffTiles: {
    id: ViewId;
    title: string;
    desc: string;
    stat: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'add',
      title: 'Expense entry',
      desc: 'Log purchases & compare quotes',
      stat: `${formatINR(todayExp)} entered today`,
      icon: Wallet,
    },
    {
      id: 'staff',
      title: 'Staff entry',
      desc: 'Mark daily attendance & add staff',
      stat: `${activeEmpCount} employees`,
      icon: Users,
    },
    {
      id: 'sup',
      title: 'Suppliers',
      desc: 'Update daily prices & distributors',
      stat: `${trackedItemsCount} items tracked`,
      icon: Truck,
    },
    {
      id: 'set',
      title: 'Add details',
      desc: 'Menu items, bill details & pricing',
      stat: `${data.menu.length} menu items`,
      icon: PlusCircle,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <BlurText
            text={`${data.cfg.name || 'LedgerPOS'} Counter POS`}
            as="h2"
            className="font-display text-[1.45rem] sm:text-[1.6rem] font-bold tracking-tight text-[var(--text-primary)]"
          />
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            {formatDate(T, { weekday: 'long', day: 'numeric', month: 'long' })} · Billing Staff POS
            Portal
          </p>
        </div>
      </div>

      {/* Primary POS Actions: Billing (Dominant Focal Anchor) + Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <TiltedCard
          maxTilt={3.5}
          onClick={() => onNavigate('bill')}
          className="md:col-span-7 rounded-2xl border border-[var(--accent-primary)] p-5 sm:p-6 text-white min-h-[190px] flex flex-col justify-between"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-0"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-primary) 0%, #1E40AF 65%, #16328A 100%)',
            }}
          />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <span className="w-11 h-11 rounded-xl bg-white/15 text-white grid place-items-center shrink-0">
              <Receipt className="w-5 h-5" />
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100">
              Open POS Terminal
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          <div className="relative z-10 mt-6">
            <div className="font-display text-2xl font-bold tracking-tight">Billing</div>
            <p className="text-[13px] text-blue-100/90 mt-1">
              Create counter &amp; table orders, print KOT slips, and settle GST bills.
            </p>
            <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center gap-4 text-[12.5px] font-mono tabular-nums">
              <span>{todayBills.length} bills today</span>
              <span>·</span>
              <span className="font-semibold">{formatINR(todayBilledTotal)}</span>
              {openTablesCount > 0 && (
                <>
                  <span>·</span>
                  <span>{openTablesCount} active tables</span>
                </>
              )}
            </div>
          </div>
        </TiltedCard>

        <TiltedCard
          maxTilt={3.5}
          onClick={() => onNavigate('dash')}
          className="md:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/70 p-5 sm:p-6 min-h-[190px] flex flex-col justify-between"
        >
          <div className="relative z-10 flex items-start justify-between gap-4">
            <span className="w-11 h-11 rounded-xl bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)] grid place-items-center shrink-0">
              <LayoutDashboard className="w-5 h-5" />
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
          </div>

          <div className="relative z-10 mt-6">
            <div className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Dashboard
            </div>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1">
              Today’s cash, UPI, card, room charges, and unpaid bills to settle.
            </p>
            <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between text-[12.5px] font-semibold tabular-nums">
              <span
                className={
                  unpaidTodayCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                }
              >
                {unpaidTodayCount} unpaid today
              </span>
              <span className="text-[var(--accent-primary)]">Reconcile →</span>
            </div>
          </div>
        </TiltedCard>
      </div>

      {/* Compact Secondary Operations Grid */}
      <div>
        <SectionHeading title="Daily Operations" compactTop />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {secondaryStaffTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onNavigate(tile.id)}
                className="rb-spotlight group text-left rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/70 p-4 flex flex-col justify-between min-h-[136px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="w-9 h-9 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] group-hover:bg-[var(--accent-primary-soft)] group-hover:text-[var(--accent-primary)] grid place-items-center transition-colors">
                      <Icon className="w-4 h-4" />
                    </span>
                    <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="font-display font-semibold text-[14.5px] text-[var(--text-primary)]">
                    {tile.title}
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{tile.desc}</p>
                </div>
                <div className="relative z-10 mt-3 pt-2.5 border-t border-[var(--border-subtle)] text-[12px] font-mono font-semibold text-[var(--accent-primary)] tabular-nums">
                  {tile.stat}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
