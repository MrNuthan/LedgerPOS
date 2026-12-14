import React, { useMemo, useRef, useState } from 'react';
import { Plus, ReceiptText, Trash2, Wallet } from 'lucide-react';
import { AppData, ExpenseDraftRow, ExpenseEntry, ExpenseMeal, Role } from '../types';
import {
  CATS,
  MEALS,
  addD,
  bestQuote,
  catOf,
  ds,
  formatINR,
  formatINR2,
  getSupplierName,
  getTodayNoon,
  latestQuotes,
  nk,
  uid,
} from '../lib/store';
import { DataTable, DataTableColumn } from './DataTable';
import {
  AnimatedBar,
  Button,
  Callout,
  Card,
  EmptyState,
  PageHeader,
  SectionHeading,
  SegmentedControl,
  StatCard,
  StatusLabel,
  inputClassName,
  labelClassName,
} from './ui';

interface ExpensesViewProps {
  data: AppData;
  role: Role;
  range: number;
  onRangeChange: (n: number) => void;
  onSavePurchases: (payload: {
    date: string;
    supplierName: string;
    meal: ExpenseMeal;
    rows: { item: string; qty: number; unitPrice: number; cat: number }[];
  }) => void;
  onToast: (msg: string) => void;
}

const makeBlankRow = (): ExpenseDraftRow => ({
  id: uid(),
  i: '',
  q: 1,
  p: '',
  c: 0,
  set: false,
});

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  data,
  role,
  range,
  onRangeChange,
  onSavePurchases,
  onToast,
}) => {
  const T = getTodayNoon();
  const todayStr = ds(T);

  const [date, setDate] = useState<string>(todayStr);
  const [supplierName, setSupplierName] = useState<string>('');
  const [meal, setMeal] = useState<ExpenseMeal>('General');
  const [rows, setRows] = useState<ExpenseDraftRow[]>([makeBlankRow()]);
  const [ownerCatFilter, setOwnerCatFilter] = useState<number>(-1);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const ownerColumns: DataTableColumn<ExpenseEntry>[] = useMemo(
    () => [
      {
        key: 'd',
        header: 'Date',
        sortValue: (x) => x.d,
        render: (x) => (
          <span className="font-mono text-[12px] text-[var(--text-muted)] whitespace-nowrap">
            {x.d}
          </span>
        ),
      },
      {
        key: 'i',
        header: 'Item',
        sortValue: (x) => x.i,
        render: (x) => (
          <div>
            <div className="font-medium text-[var(--text-primary)]">{x.i}</div>
            <div className="text-[11px] text-[var(--text-muted)]">{CATS[x.c] || 'Other'}</div>
          </div>
        ),
      },
      {
        key: 'm',
        header: 'Meal',
        sortValue: (x) => x.m,
        render: (x) => <StatusLabel tone="muted">{x.m}</StatusLabel>,
      },
      {
        key: 'sp',
        header: 'Supplier',
        sortValue: (x) => (x.sp ? getSupplierName(data, x.sp) : ''),
        render: (x) => (
          <span className="text-[var(--text-secondary)] whitespace-nowrap">
            {x.sp ? getSupplierName(data, x.sp) : '–'}
          </span>
        ),
      },
      {
        key: 'a',
        header: 'Amount',
        align: 'right',
        sortValue: (x) => x.a,
        render: (x) => (
          <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
            {formatINR(x.a)}
          </span>
        ),
      },
    ],
    [data]
  );

  if (role === 'owner') {
    const from = ds(addD(T, -(range - 1)));
    const to = todayStr;
    const filtered = data.exp
      .filter((x) => x.d >= from && x.d <= to)
      .slice()
      .sort((a, b) => (a.d < b.d ? 1 : -1));
    const catTotals = CATS.map(() => 0);
    filtered.forEach((x) => {
      if (catTotals[x.c] !== undefined) catTotals[x.c] += x.a;
    });
    const totalSpent = catTotals.reduce((a, b) => a + b, 0);
    const maxCat = Math.max(1, ...catTotals);
    const tableRows =
      ownerCatFilter === -1 ? filtered : filtered.filter((x) => x.c === ownerCatFilter);

    return (
      <div>
        <PageHeader
          title="Expenses"
          subtitle="Spending report by type, meal, and supplier"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <StatCard
            label="Total spent"
            value={formatINR(totalSpent)}
            numericValue={totalSpent}
            formatter={formatINR}
            subtext="Purchases entered · Salaries & fixed costs are in Reports"
            icon={Wallet}
          />
          <StatCard
            label="Entries"
            value={String(filtered.length)}
            numericValue={filtered.length}
            formatter={(v) => String(Math.round(v))}
            subtext="Recorded in selected period"
            icon={ReceiptText}
          />
        </div>

        <SectionHeading title="By type" />
        <Card>
          <div className="divide-y divide-[var(--border-subtle)]">
            {CATS.map((catName, idx) => (
              <AnimatedBar
                key={catName}
                label={catName}
                valueText={formatINR(catTotals[idx])}
                pct={(catTotals[idx] / maxCat) * 100}
              />
            ))}
          </div>
        </Card>

        <SectionHeading title="All entries" meta={`${tableRows.length} records`} />
        <DataTable
          rows={tableRows}
          rowKey={(x) => x.id}
          columns={ownerColumns}
          defaultSortKey="d"
          defaultSortDir="desc"
          pageSize={10}
          searchable
          searchPlaceholder="Search item, meal, or supplier..."
          searchFilter={(x, q) =>
            [x.d, x.i, x.m, CATS[x.c] || '', x.sp ? getSupplierName(data, x.sp) : '']
              .join(' ')
              .toLowerCase()
              .includes(q)
          }
          toolbarExtra={
            <select
              aria-label="Filter by expense category"
              value={ownerCatFilter}
              onChange={(e) => setOwnerCatFilter(Number(e.target.value))}
              className={`${inputClassName} w-auto min-h-[34px] py-1 text-[12.5px]`}
            >
              <option value={-1}>All types</option>
              {CATS.map((cName, idx) => (
                <option key={cName} value={idx}>
                  {cName}
                </option>
              ))}
            </select>
          }
          emptyTitle="No expenses in this period"
        />
      </div>
    );
  }

  // Staff Purchase Entry Calculator
  const quoteGroups = latestQuotes(data);
  const trackedItems = Object.values(quoteGroups);

  const focusField = (rowId: string, field: 'i' | 'q' | 'p') => {
    setTimeout(() => {
      const el = inputRefs.current[`${rowId}-${field}`];
      if (el) {
        el.focus();
        el.select();
      }
    }, 20);
  };

  const updateRow = (index: number, field: keyof ExpenseDraftRow, value: string | number) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, [field]: value };
        if (field === 'c') next.set = true;
        if (field === 'i' && !row.set) {
          next.c = catOf(String(value));
        }
        return next;
      })
    );
  };

  const addRow = (autoFocus = true) => {
    const fresh = makeBlankRow();
    setRows((prev) => [...prev, fresh]);
    if (autoFocus) focusField(fresh.id, 'i');
  };

  const removeRow = (index: number) => {
    setRows((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      return next.length > 0 ? next : [makeBlankRow()];
    });
  };

  const handleQuickPick = (itemName: string) => {
    const existingIdx = rows.findIndex((r) => nk(r.i) === nk(itemName));
    if (existingIdx >= 0) {
      focusField(rows[existingIdx].id, 'q');
      return;
    }
    const emptyIdx = rows.findIndex((r) => !r.i.trim() && !(Number(r.p) > 0));
    if (emptyIdx >= 0) {
      const targetId = rows[emptyIdx].id;
      setRows((prev) =>
        prev.map((r, idx) =>
          idx === emptyIdx ? { ...r, i: itemName, c: catOf(itemName) } : r
        )
      );
      focusField(targetId, 'q');
      return;
    }
    const fresh: ExpenseDraftRow = {
      id: uid(),
      i: itemName,
      q: 1,
      p: '',
      c: catOf(itemName),
      set: false,
    };
    setRows((prev) => [...prev, fresh]);
    focusField(fresh.id, 'q');
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number,
    field: 'i' | 'q' | 'p'
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (field === 'i') {
      focusField(rows[idx].id, 'q');
    } else if (field === 'q') {
      focusField(rows[idx].id, 'p');
    } else if (field === 'p') {
      if (idx === rows.length - 1) {
        addRow(true);
      } else {
        focusField(rows[idx + 1].id, 'i');
      }
    }
  };

  const usedRows = rows.filter((r) => r.i.trim() || Number(r.p) > 0);
  const validItemCount = usedRows.filter((r) => Number(r.q) * Number(r.p) > 0).length;
  const grandTotal = usedRows.reduce(
    (sum, r) => sum + Math.max(0, Math.round(Number(r.q) * Number(r.p)) || 0),
    0
  );

  const handleSaveAll = () => {
    if (usedRows.length === 0) {
      onToast('Enter at least one item');
      return;
    }
    const invalid = usedRows.find(
      (r) => !(Number(r.q) > 0 && Number(r.p) > 0 && Math.round(Number(r.q) * Number(r.p)) > 0)
    );
    if (invalid) {
      onToast(`Enter quantity and price for ${invalid.i.trim() || CATS[invalid.c]}`);
      return;
    }
    onSavePurchases({
      date: date || ds(new Date()),
      supplierName: supplierName.trim(),
      meal,
      rows: usedRows.map((r) => ({
        item: r.i.trim() || CATS[r.c],
        qty: Number(r.q),
        unitPrice: Number(r.p),
        cat: r.c,
      })),
    });
    setRows([makeBlankRow()]);
    setSupplierName('');
    setDate(todayStr);
  };

  const latestExp = data.exp.slice(-10).reverse();

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle="Enter the whole shopping list, check supplier rate hints, then save once"
      />

      <Card>
        <div className="mb-3.5">
          <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
            Purchase entry
          </h3>
          <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
            Press Enter in the price box to start the next item automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="exp-date" className={labelClassName}>
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputClassName} font-mono`}
            />
          </div>
          <div>
            <label htmlFor="exp-sup" className={labelClassName}>
              Bought from (optional)
            </label>
            <input
              id="exp-sup"
              list="exp-sup-list"
              autoComplete="off"
              placeholder="Supplier name"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <label htmlFor="exp-meal" className={labelClassName}>
              For which meal?
            </label>
            <select
              id="exp-meal"
              value={meal}
              onChange={(e) => setMeal(e.target.value as ExpenseMeal)}
              className={inputClassName}
            >
              {[...MEALS, 'General'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <datalist id="exp-item-list">
          {trackedItems.map((g) => (
            <option key={g.i} value={g.i} />
          ))}
        </datalist>
        <datalist id="exp-sup-list">
          {data.sup.map((s) => (
            <option key={s.id} value={s.n} />
          ))}
        </datalist>

        {trackedItems.length > 0 && (
          <div className="mt-3.5">
            <span className={labelClassName}>Tap to add an item</span>
            <div className="flex flex-wrap gap-1.5">
              {trackedItems.map((g) => (
                <Button
                  key={g.i}
                  size="sm"
                  variant="secondary"
                  onClick={() => handleQuickPick(g.i)}
                >
                  <Plus className="w-3 h-3" />
                  {g.i}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Multi-Row Purchase Calculator */}
        <div className="mt-4">
          <div className="hidden md:grid grid-cols-12 gap-2 pb-2 border-b border-[var(--border-color)] text-[11.5px] font-semibold text-[var(--text-secondary)]">
            <span className="col-span-4">Item</span>
            <span className="col-span-2">Quantity</span>
            <span className="col-span-2">Price / unit (₹)</span>
            <span className="col-span-2">Type</span>
            <span className="col-span-1 text-right">Amount</span>
            <span className="col-span-1" />
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row, idx) => {
              const quoteInfo = row.i.trim() ? bestQuote(data, row.i) : null;
              const unit = quoteInfo?.g.u || '';
              const qtyNum = Number(row.q) || 0;
              const priceNum = Number(row.p) || 0;
              const lineAmount = qtyNum * priceNum;
              const gap = quoteInfo && priceNum > 0 ? priceNum - quoteInfo.b.p : 0;

              return (
                <div key={row.id} className="py-2.5 space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-10 md:col-span-4">
                      <input
                        ref={(el) => {
                          inputRefs.current[`${row.id}-i`] = el;
                        }}
                        list="exp-item-list"
                        autoComplete="off"
                        aria-label="Item name"
                        placeholder="Item name"
                        value={row.i}
                        onChange={(e) => updateRow(idx, 'i', e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, idx, 'i')}
                        className={inputClassName}
                      />
                    </div>
                    <div className="col-span-2 md:hidden flex justify-end">
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label="Remove item"
                        onClick={() => removeRow(idx)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="col-span-6 md:col-span-2">
                      <input
                        ref={(el) => {
                          inputRefs.current[`${row.id}-q`] = el;
                        }}
                        type="number"
                        min={0}
                        inputMode="decimal"
                        aria-label="Quantity"
                        placeholder={unit || 'Qty'}
                        value={row.q}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => updateRow(idx, 'q', e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, idx, 'q')}
                        className={`${inputClassName} font-mono tabular-nums`}
                      />
                    </div>
                    <div className="col-span-6 md:col-span-2">
                      <input
                        ref={(el) => {
                          inputRefs.current[`${row.id}-p`] = el;
                        }}
                        type="number"
                        min={0}
                        inputMode="decimal"
                        aria-label="Price per unit"
                        placeholder={unit ? `Price / ${unit}` : 'Price (₹)'}
                        value={row.p}
                        onChange={(e) => updateRow(idx, 'p', e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, idx, 'p')}
                        className={`${inputClassName} font-mono tabular-nums`}
                      />
                    </div>
                    <div className="col-span-7 md:col-span-2">
                      <select
                        aria-label="Category"
                        value={row.c}
                        onChange={(e) => updateRow(idx, 'c', Number(e.target.value))}
                        className={inputClassName}
                      >
                        {CATS.map((cName, cIdx) => (
                          <option key={cName} value={cIdx}>
                            {cName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-5 md:col-span-1 text-right font-mono font-semibold text-[13px] tabular-nums text-[var(--text-primary)]">
                      {formatINR(lineAmount || 0)}
                    </div>
                    <div className="hidden md:flex col-span-1 justify-end">
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label="Remove item"
                        onClick={() => removeRow(idx)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {quoteInfo && (
                    <Callout kind={gap > 0.005 ? 'warn' : 'info'}>
                      Best quote for {quoteInfo.g.i}:{' '}
                      <strong className="font-mono">{formatINR2(quoteInfo.b.p)}</strong> per{' '}
                      {quoteInfo.g.u} at {getSupplierName(data, quoteInfo.b.sid)}.
                      {gap > 0.005
                        ? ` You entered ${formatINR2(priceNum)}, which is ${formatINR2(gap)} more per ${
                            quoteInfo.g.u
                          }${
                            qtyNum > 0
                              ? ` (${formatINR(gap * qtyNum)} extra on this purchase)`
                              : ''
                          }. Ask for the best price or change supplier.`
                        : priceNum > 0
                          ? ' Your price matches or beats it.'
                          : ''}
                    </Callout>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3">
          <Button variant="secondary" size="sm" onClick={() => addRow(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add another item
          </Button>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11.5px] text-[var(--text-muted)]">
              Total, {validItemCount} {validItemCount === 1 ? 'item' : 'items'}
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {formatINR(grandTotal)}
            </div>
          </div>
          <Button variant="primary" size="lg" onClick={handleSaveAll}>
            Save all items
          </Button>
        </div>
      </Card>

      <SectionHeading title="Latest expenses" meta="Last 10 entries" />
      <Card padding="none" className="overflow-hidden">
        {latestExp.length === 0 ? (
          <EmptyState title="No expenses yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3.5 text-left font-semibold">Date</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Item</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Meal</th>
                  <th className="py-2.5 px-3.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {latestExp.map((x) => (
                  <tr
                    key={x.id}
                    className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                  >
                    <td className="py-2.5 px-3.5 font-mono text-[12px] text-[var(--text-muted)] whitespace-nowrap">
                      {x.d}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[var(--text-primary)]">{x.i}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusLabel tone="muted">{x.m}</StatusLabel>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                      {formatINR(x.a)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-3.5 text-[11.5px] text-[var(--text-muted)]">
        Your data is saved in this browser on this device only.
      </p>
    </div>
  );
};
