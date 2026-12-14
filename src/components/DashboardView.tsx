import React, { useMemo, useRef } from 'react';
import {
  Banknote,
  BedDouble,
  Calendar,
  Clock,
  CreditCard,
  Receipt,
  Smartphone,
} from 'lucide-react';
import { AppData, BillRecord } from '../types';
import {
  METHODS,
  ds,
  formatDate,
  formatINR,
  formatMoney,
  formatPayText,
  parseDate,
} from '../lib/store';
import { CollectionsTable } from './BillsLedger';
import { DataTable, DataTableColumn } from './DataTable';
import {
  Button,
  PageHeader,
  SectionHeading,
  StatCard,
  StatusLabel,
  inputClassName,
} from './ui';

interface DashboardViewProps {
  data: AppData;
  selectedDate: string;
  methodFilter: string;
  onDateChange: (date: string) => void;
  onMethodFilterChange: (m: string) => void;
  onOpenBill: (billId: string) => void;
}

const METHOD_ICONS: Record<string, React.FC<{ className?: string }>> = {
  Cash: Banknote,
  UPI: Smartphone,
  Card: CreditCard,
  'Room charge': BedDouble,
  Unpaid: Clock,
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  selectedDate,
  methodFilter,
  onDateChange,
  onMethodFilterChange,
  onOpenBill,
}) => {
  const billsSectionRef = useRef<HTMLDivElement>(null);
  const todayStr = ds(new Date());
  const activeDate = selectedDate || todayStr;
  const dayBills = useMemo(
    () => data.bills.filter((x) => x.d === activeDate).slice().reverse(),
    [data.bills, activeDate]
  );

  const buckets = useMemo(() => {
    const map: Record<string, { a: number; n: number }> = Object.fromEntries(
      [...METHODS, 'Unpaid'].map((m) => [m, { a: 0, n: 0 }])
    );
    dayBills.forEach((x) => {
      const parts = x.parts && x.parts.length ? x.parts : [{ m: x.pay || 'Unpaid', a: x.tot }];
      parts.forEach((p) => {
        if (map[p.m]) {
          map[p.m].a += p.a;
          map[p.m].n += 1;
        }
      });
    });
    return map;
  }, [dayBills]);

  const totalBilled = useMemo(
    () => dayBills.reduce((acc, x) => acc + x.tot, 0),
    [dayBills]
  );

  const filteredBills = useMemo(
    () =>
      methodFilter
        ? dayBills.filter((x) => {
            const parts =
              x.parts && x.parts.length ? x.parts : [{ m: x.pay || 'Unpaid', a: x.tot }];
            return parts.some((p) => p.m === methodFilter);
          })
        : dayBills,
    [dayBills, methodFilter]
  );

  const billLabel = (n: number) => `${n} ${n === 1 ? 'bill' : 'bills'}`;

  const handleFilterClick = (m: string) => {
    onMethodFilterChange(m);
    setTimeout(() => {
      billsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const columns: DataTableColumn<BillRecord>[] = useMemo(
    () => [
      {
        key: 'no',
        header: 'No.',
        sortValue: (b) => b.no,
        render: (b) => (
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
            #{b.no}
          </span>
        ),
      },
      {
        key: 'tb',
        header: 'Table',
        sortValue: (b) => b.tb || '',
        render: (b) => (
          <span className="text-[var(--text-secondary)] whitespace-nowrap">
            {b.tb || '–'}
          </span>
        ),
      },
      {
        key: 't',
        header: 'Time',
        sortValue: (b) => b.t,
        render: (b) => (
          <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
            {b.t}
          </span>
        ),
      },
      {
        key: 'tot',
        header: 'Total',
        align: 'right',
        sortValue: (b) => b.tot,
        render: (b) => (
          <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
            {formatINR(b.tot)}
          </span>
        ),
      },
      {
        key: 'pay',
        header: 'Paid by',
        sortValue: (b) => (b.pay ? formatPayText(b) : 'Unpaid'),
        render: (b) =>
          b.pay ? (
            <StatusLabel tone={b.parts && b.parts.length > 1 ? 'info' : 'success'}>
              {formatPayText(b)}
            </StatusLabel>
          ) : (
            <StatusLabel tone="danger">Unpaid</StatusLabel>
          ),
      },
      {
        key: 'action',
        header: 'Action',
        align: 'right',
        render: (b) => (
          <Button
            size="sm"
            variant={b.pay ? 'secondary' : 'primary'}
            onClick={() => onOpenBill(b.id)}
          >
            {b.pay ? 'View' : 'Settle'}
          </Button>
        ),
      },
    ],
    [onOpenBill]
  );

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`${formatDate(parseDate(activeDate), {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}${activeDate === todayStr ? ' · Today' : ''}`}
        actions={
          <div className="relative flex items-center">
            <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
            <input
              type="date"
              aria-label="Dashboard date"
              value={activeDate}
              max={todayStr}
              onChange={(e) => onDateChange(e.target.value || todayStr)}
              className={`${inputClassName} pl-8 w-auto font-mono text-[12.5px]`}
            />
          </div>
        }
      />

      {/* Filterable KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatCard
          label="Total billed"
          value={formatMoney(Math.round(totalBilled * 100) / 100)}
          numericValue={totalBilled}
          formatter={(v) => formatMoney(Math.round(v * 100) / 100)}
          subtext={billLabel(dayBills.length)}
          icon={Receipt}
          active={methodFilter === ''}
          onClick={() => handleFilterClick('')}
        />
        {Object.entries(buckets).map(([method, stat]) => {
          const val = Math.round(stat.a * 100) / 100;
          return (
            <StatCard
              key={method}
              label={method}
              value={formatMoney(val)}
              numericValue={val}
              formatter={(v) => formatMoney(Math.round(v * 100) / 100)}
              subtext={billLabel(stat.n)}
              icon={METHOD_ICONS[method]}
              tone={method === 'Unpaid' && val > 0 ? 'negative' : 'default'}
              active={methodFilter === method}
              onClick={() => handleFilterClick(method)}
            />
          );
        })}
      </div>

      {/* Filtered Bills */}
      <div ref={billsSectionRef}>
        <SectionHeading
          id="dbills"
          title={methodFilter ? `${methodFilter} bills` : 'Bills'}
          meta={`${filteredBills.length} shown`}
          action={
            methodFilter ? (
              <Button size="sm" variant="secondary" onClick={() => onMethodFilterChange('')}>
                Show all
              </Button>
            ) : undefined
          }
        />
      </div>

      <DataTable
        rows={filteredBills}
        rowKey={(b) => b.id}
        columns={columns}
        pageSize={10}
        searchable
        searchPlaceholder="Filter bills by no., table, or item..."
        searchFilter={(b, q) =>
          [b.no, b.tb, b.pay, b.items.map((i) => i.n).join(' ')].join(' ').toLowerCase().includes(q)
        }
        emptyTitle={`No ${methodFilter ? `${methodFilter} ` : ''}bills on this day`}
        emptyDescription="Tap any other payment card above or choose another date."
      />

      <CollectionsTable data={data} days={7} showBoxes={false} />
    </div>
  );
};
