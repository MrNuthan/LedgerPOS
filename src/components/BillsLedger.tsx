import React, { useMemo, useState } from 'react';
import {
  Banknote,
  BedDouble,
  Clock,
  CreditCard,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { AppData, BillRecord, Role } from '../types';
import {
  METHODS,
  addD,
  ds,
  formatDate,
  formatINR,
  formatMoney,
  formatPayText,
  getTodayNoon,
} from '../lib/store';
import { DataTable, DataTableColumn } from './DataTable';
import {
  Button,
  Card,
  SectionHeading,
  SegmentedControl,
  StatCard,
  StatusLabel,
  inputClassName,
} from './ui';

interface BillsLedgerProps {
  data: AppData;
  role: Role;
  query: string;
  onQueryChange: (q: string) => void;
  onOpenBill: (id: string) => void;
  allowDelete?: boolean;
  onDeleteBill?: (id: string) => void;
}

export const BillsLedger: React.FC<BillsLedgerProps> = ({
  data,
  role,
  query,
  onQueryChange,
  onOpenBill,
  allowDelete = false,
  onDeleteBill,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const q = query.trim().toLowerCase();
  const todayStr = ds(new Date());

  const matched = useMemo(() => {
    const base = data.bills
      .filter((x) =>
        q
          ? [x.no, x.tb, x.pay, x.d, x.items.map((i) => i.n).join(' ')]
              .join(' ')
              .toLowerCase()
              .includes(q)
          : x.d === todayStr
      )
      .slice()
      .reverse();

    if (statusFilter === 'paid') return base.filter((b) => !!b.pay);
    if (statusFilter === 'unpaid') return base.filter((b) => !b.pay);
    return base;
  }, [data.bills, q, todayStr, statusFilter]);

  const byPay = useMemo(() => {
    const map: Record<string, number> = {};
    matched.forEach((x) => {
      const parts = x.parts && x.parts.length ? x.parts : [{ m: x.pay || 'Unpaid', a: x.tot }];
      parts.forEach((p) => {
        map[p.m] = (map[p.m] || 0) + p.a;
      });
    });
    return map;
  }, [matched]);

  const totalAmt = useMemo(() => matched.reduce((acc, x) => acc + x.tot, 0), [matched]);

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
        key: 'time',
        header: 'Time',
        sortValue: (b) => `${b.d} ${b.t}`,
        render: (b) => (
          <span className="text-[var(--text-muted)] font-mono text-[12px] tabular-nums whitespace-nowrap">
            {b.d === todayStr ? b.t : `${b.d} ${b.t}`}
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
          <div className="inline-flex items-center gap-1.5 justify-end">
            <Button
              size="sm"
              variant={!b.pay && role === 'staff' ? 'primary' : 'secondary'}
              onClick={() => onOpenBill(b.id)}
            >
              {!b.pay && role === 'staff' ? 'Settle' : 'View'}
            </Button>
            {allowDelete && onDeleteBill && (
              <Button
                size="sm"
                variant="danger"
                aria-label={`Delete bill ${b.no}`}
                onClick={() => onDeleteBill(b.id)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            )}
          </div>
        ),
      },
    ],
    [todayStr, role, allowDelete, onDeleteBill, onOpenBill]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search by bill no., table, item or payment"
            aria-label="Search bills"
            className={`${inputClassName} pl-8`}
          />
        </div>

        <SegmentedControl
          size="sm"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'paid', label: 'Paid' },
            { value: 'unpaid', label: 'Unpaid' },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[var(--text-muted)]">
        <span>
          {q ? 'Matches from all days' : 'Today’s bills · type to search all days'}
        </span>
        <span aria-hidden="true" className="hidden sm:inline text-[var(--border-color)]">
          ·
        </span>
        <span className="tabular-nums text-[var(--text-secondary)] font-medium">
          {matched.length} {matched.length === 1 ? 'bill' : 'bills'},{' '}
          <strong className="font-mono text-[var(--text-primary)]">{formatINR(totalAmt)}</strong>
        </span>
        {Object.entries(byPay).map(([method, amt]) => (
          <span key={method} className="tabular-nums">
            {method}:{' '}
            <strong
              className={`font-mono ${
                method === 'Unpaid'
                  ? 'text-[var(--danger)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {formatINR(amt)}
            </strong>
          </span>
        ))}
      </div>

      <DataTable
        rows={matched}
        rowKey={(b) => b.id}
        columns={columns}
        pageSize={10}
        emptyTitle={q ? 'No bills match your search' : 'No bills yet today'}
        emptyDescription={
          q
            ? 'Try searching by bill number, table, dish name, or payment method.'
            : 'Saved bills will appear here as orders are billed.'
        }
      />
    </div>
  );
};

interface CollectionsTableProps {
  data: AppData;
  days: number;
  showBoxes?: boolean;
}

const METHOD_ICONS: Record<string, React.FC<{ className?: string }>> = {
  Cash: Banknote,
  UPI: Smartphone,
  Card: CreditCard,
  'Room charge': BedDouble,
  Unpaid: Clock,
};

export const CollectionsTable: React.FC<CollectionsTableProps> = ({
  data,
  days,
  showBoxes = true,
}) => {
  const T = getTodayNoon();
  const cols = [...METHODS, 'Unpaid'] as const;
  const zero = () => Object.fromEntries(cols.map((c) => [c, 0])) as Record<string, number>;
  const all = zero();
  let totalCount = 0;

  const rows: { label: string; map: Record<string, number>; count: number; total: number }[] = [];

  for (let i = 0; i < days; i++) {
    const d = addD(T, -i);
    const k = ds(d);
    const dayBills = data.bills.filter((x) => x.d === k);
    const map = zero();
    dayBills.forEach((x) => {
      const parts = x.parts && x.parts.length ? x.parts : [{ m: x.pay || 'Unpaid', a: x.tot }];
      parts.forEach((q) => {
        if (map[q.m] !== undefined) {
          map[q.m] += q.a;
          all[q.m] += q.a;
        }
      });
    });
    totalCount += dayBills.length;
    const rowTotal = cols.reduce((acc, c) => acc + map[c], 0);
    rows.push({ label: formatDate(d), map, count: dayBills.length, total: rowTotal });
  }

  const grandTotal = cols.reduce((acc, c) => acc + all[c], 0);
  const fmtCell = (n: number) => (n ? formatMoney(Math.round(n * 100) / 100) : '–');

  return (
    <div>
      <SectionHeading
        title="Collections day by day"
        meta={`Last ${days} ${days === 1 ? 'day' : 'days'}`}
      />

      {showBoxes && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
          {cols.map((c) => {
            const val = Math.round(all[c] * 100) / 100;
            return (
              <StatCard
                key={c}
                label={c}
                value={formatMoney(val)}
                numericValue={val}
                formatter={(v) => formatMoney(Math.round(v * 100) / 100)}
                icon={METHOD_ICONS[c]}
                tone={c === 'Unpaid' && val > 0 ? 'negative' : 'default'}
              />
            );
          })}
        </div>
      )}

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5 text-left font-semibold">Day</th>
                {cols.map((c) => (
                  <th key={c} className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                    {c}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right font-semibold">Bills</th>
                <th className="py-2.5 px-3.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((r) => (
                <tr
                  key={r.label}
                  className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                >
                  <td className="py-2.5 px-3.5 text-[var(--text-secondary)] whitespace-nowrap">
                    {r.label}
                  </td>
                  {cols.map((c) => (
                    <td
                      key={c}
                      className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                        c === 'Unpaid' && r.map[c] > 0
                          ? 'text-[var(--danger)] font-semibold'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {fmtCell(r.map[c])}
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-muted)]">
                    {r.count}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                    {fmtCell(r.total)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[var(--bg-secondary)]/70 font-semibold border-t border-[var(--border-color)]">
                <td className="py-2.5 px-3.5 text-[var(--text-primary)]">Total</td>
                {cols.map((c) => (
                  <td
                    key={c}
                    className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                      c === 'Unpaid' && all[c] > 0
                        ? 'text-[var(--danger)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {fmtCell(all[c])}
                  </td>
                ))}
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                  {totalCount}
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                  {fmtCell(grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] text-[11.5px] text-[var(--text-muted)] bg-[var(--bg-secondary)]/25">
          Taken from saved bills, including GST. A bill settled later counts on the day it was made.
        </div>
      </Card>
    </div>
  );
};
