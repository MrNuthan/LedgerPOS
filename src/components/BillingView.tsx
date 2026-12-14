import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  FileText,
  Minus,
  Plus,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { AppData, DraftOrder, MealName, Role } from '../types';
import {
  MEALS,
  calcOrderTotals,
  formatINR,
  formatINR2,
  getPendingKotItems,
  hasOrderItems,
} from '../lib/store';
import { BillsLedger } from './BillsLedger';
import { Magnet } from './ReactBits';
import {
  Button,
  Card,
  PageHeader,
  SectionHeading,
  StatusLabel,
  inputClassName,
  labelClassName,
} from './ui';

interface BillingViewProps {
  data: AppData;
  role: Role;
  draft: DraftOrder;
  sidebarCollapsed: boolean;
  billSearch: string;
  onBillSearchChange: (q: string) => void;
  onSelectTable: (table: string) => void;
  onUpdateDraft: (patch: Partial<DraftOrder>) => void;
  onAddMenuItem: (itemId: string) => void;
  onAdjustQty: (itemId: string, delta: number) => void;
  onSendKot: () => void;
  onViewLastKot: () => void;
  onSaveBill: () => void;
  onOpenBill: (billId: string) => void;
  onToast: (msg: string) => void;
}

export const BillingView: React.FC<BillingViewProps> = ({
  data,
  role,
  draft,
  sidebarCollapsed,
  billSearch,
  onBillSearchChange,
  onSelectTable,
  onUpdateDraft,
  onAddMenuItem,
  onAdjustQty,
  onSendKot,
  onViewLastKot,
  onSaveBill,
  onOpenBill,
  onToast,
}) => {
  const [cat, setCat] = useState<string>('All');
  const [menuQuery, setMenuQuery] = useState<string>('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.menu.map((x) => x.c)))],
    [data.menu]
  );

  const filteredMenu = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return data.menu.filter((x) =>
      q ? `${x.n} ${x.c}`.toLowerCase().includes(q) : cat === 'All' || x.c === cat
    );
  }, [data.menu, menuQuery, cat]);

  if (role === 'owner') {
    return (
      <div>
        <PageHeader
          title="Bills"
          subtitle="Search saved bills across all days and inspect payment summaries"
        />
        <BillsLedger
          data={data}
          role={role}
          query={billSearch}
          onQueryChange={onBillSearchChange}
          onOpenBill={onOpenBill}
        />
      </div>
    );
  }

  const tableCount = Math.min(100, Math.max(0, Math.floor(+data.cfg.tables) || 0));
  const tableNames = Array.from({ length: tableCount }, (_, i) => String(i + 1));
  [...Object.keys(data.open || {}), draft.table].forEach((k) => {
    if (k && !tableNames.includes(k)) tableNames.push(k);
  });

  const pending = getPendingKotItems(data, draft);
  const totals = calcOrderTotals(data, draft);
  const halfGst = (data.cfg.gst || 0) / 2;
  const activeCartIds = Object.keys(draft.cart).filter(
    (id) => draft.cart[id] > 0 && data.menu.some((x) => x.id === id)
  );
  const cancelledOnly = pending.filter((x) => x.q < 0 && !activeCartIds.includes(x.id));
  const itemCount = activeCartIds.reduce((acc, id) => acc + (draft.cart[id] || 0), 0);
  const pendingCount = pending.reduce((acc, x) => acc + Math.abs(x.q), 0);
  const readyToBill = pending.length === 0 && totals.sub > 0;

  const handleMenuSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = filteredMenu[0];
      if (!first) {
        onToast('No item matches');
        return;
      }
      onAddMenuItem(first.id);
      setMenuQuery('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Billing"
        subtitle="Select a table, tap dishes to add, send KOT to kitchen, then save bill"
      />

      {/* Compact Table Selector Grid */}
      {tableNames.length > 0 && (
        <div className="mb-4">
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2">
            {tableNames.map((k) => {
              const isCurrent = draft.table === k;
              const orderObj = isCurrent ? draft : data.open[k];
              const busy = hasOrderItems(orderObj);
              const due = orderObj ? getPendingKotItems(data, orderObj).length > 0 : false;
              const orderTotal = orderObj ? calcOrderTotals(data, orderObj).tot : 0;

              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => onSelectTable(k)}
                  aria-pressed={isCurrent}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                    isCurrent
                      ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)]'
                      : busy
                        ? 'border-[var(--warning)]/50 bg-[var(--warning-soft)] hover:border-[var(--warning)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/60'
                  }`}
                >
                  <span className="font-display font-semibold text-[12px] text-[var(--text-primary)] truncate max-w-full">
                    {/^\d+$/.test(k) ? `Table ${k}` : k}
                  </span>
                  <span
                    className={`font-mono text-[11.5px] tabular-nums mt-0.5 ${
                      busy
                        ? 'font-semibold text-[var(--warning)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {busy ? formatINR(orderTotal) : 'Free'}
                  </span>
                  {due && (
                    <span className="text-[10px] font-semibold text-[var(--warning)] mt-0.5">
                      KOT due
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Split: Menu Picker + Current Bill */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Menu Picker */}
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {categories.map((c) => {
              const count =
                c === 'All'
                  ? data.menu.length
                  : data.menu.filter((m) => m.c === c).length;
              const active = cat === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCat(c);
                    setMenuQuery('');
                  }}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {c} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              onKeyDown={handleMenuSearchKeyDown}
              placeholder="Search menu, press Enter to add the first match"
              aria-label="Search menu items"
              className={`${inputClassName} pl-8`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3.5">
            {filteredMenu.length === 0 ? (
              <div className="col-span-full py-10 text-center text-[13px] text-[var(--text-muted)]">
                {menuQuery.trim()
                  ? 'No item matches your search.'
                  : 'No items yet. Add some under Add details.'}
              </div>
            ) : (
              filteredMenu.map((item) => {
                const inCartQty = draft.cart[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onAddMenuItem(item.id)}
                    className={`group text-left rounded-xl border p-2.5 flex flex-col justify-between min-h-[70px] transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                      inCartQty > 0
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-secondary)]/55 hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-card)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                        {item.n}
                      </span>
                      {inCartQty > 0 && (
                        <span className="font-mono text-[11px] font-bold text-[var(--accent-primary)] bg-[var(--bg-card)] border border-[var(--accent-primary)]/30 rounded px-1.5 py-0.5 tabular-nums shrink-0 leading-none">
                          ×{inCartQty}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="font-mono text-[12px] font-semibold text-[var(--accent-primary)] tabular-nums">
                        {formatINR(item.p)}
                      </span>
                      <span className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {item.c}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Current Bill Cart */}
        <Card className="lg:col-span-5 lg:sticky lg:top-[72px]">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)] flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-[var(--accent-primary)]" />
              Current bill
            </h3>
            {draft.kots.length > 0 && (
              <Button size="sm" variant="secondary" onClick={onViewLastKot}>
                <ChefHat className="w-3.5 h-3.5" />
                Last KOT #{draft.kots[draft.kots.length - 1].no}
              </Button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="bill-table" className={labelClassName}>
                Table / room
              </label>
              <input
                id="bill-table"
                type="text"
                value={draft.table}
                onChange={(e) => onUpdateDraft({ table: e.target.value })}
                placeholder="e.g. 4"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="bill-guests" className={labelClassName}>
                Guests
              </label>
              <input
                id="bill-guests"
                type="number"
                min={1}
                value={draft.guests}
                onChange={(e) =>
                  onUpdateDraft({ guests: Math.max(1, Number(e.target.value) || 1) })
                }
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="bill-meal" className={labelClassName}>
                Meal
              </label>
              <select
                id="bill-meal"
                value={draft.m}
                onChange={(e) => onUpdateDraft({ m: e.target.value as MealName })}
                className={inputClassName}
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Line Items */}
          <div className="mt-3.5 border-t border-b border-[var(--border-color)] divide-y divide-[var(--border-subtle)] max-h-[340px] overflow-y-auto">
            {activeCartIds.length === 0 && cancelledOnly.length === 0 ? (
              <div className="py-7 text-center text-[13px] text-[var(--text-muted)]">
                Tap items from the menu to add them
              </div>
            ) : (
              <>
                {activeCartIds.map((id) => {
                  const item = data.menu.find((m) => m.id === id);
                  if (!item) return null;
                  const qty = draft.cart[id];
                  const pendItem = pending.find((p) => p.id === id);
                  return (
                    <div key={id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                          {item.n}
                        </div>
                        <div className="text-[11px] mt-0.5">
                          {!pendItem ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[var(--success)]">
                              <Check className="w-3 h-3" /> In kitchen
                            </span>
                          ) : pendItem.q > 0 ? (
                            <span className="font-medium text-[var(--warning)]">
                              {pendItem.q} new · KOT due
                            </span>
                          ) : (
                            <span className="font-medium text-[var(--warning)]">
                              Cancel {-pendItem.q} · send KOT
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAdjustQty(id, -1)}
                          aria-label={`Decrease ${item.n}`}
                          className="w-7 h-7 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 hover:bg-[var(--bg-secondary)] grid place-items-center text-[var(--text-primary)] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-[13px] font-semibold tabular-nums text-[var(--text-primary)]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustQty(id, 1)}
                          aria-label={`Increase ${item.n}`}
                          className="w-7 h-7 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 hover:bg-[var(--bg-secondary)] grid place-items-center text-[var(--text-primary)] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="w-16 text-right font-mono text-[13px] font-semibold tabular-nums text-[var(--text-primary)] shrink-0">
                        {formatINR(item.p * qty)}
                      </div>
                    </div>
                  );
                })}

                {cancelledOnly.map((x) => (
                  <div key={x.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-medium text-[var(--text-muted)] line-through">
                        {x.n}
                      </div>
                      <StatusLabel tone="warning">Cancel {-x.q} · send KOT</StatusLabel>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {/* Discount */}
          <div className="grid grid-cols-2 gap-2.5 mt-3.5">
            <div>
              <label htmlFor="bill-disc" className={labelClassName}>
                Discount
              </label>
              <input
                id="bill-disc"
                type="number"
                min={0}
                value={draft.disc || ''}
                onChange={(e) => onUpdateDraft({ disc: Number(e.target.value) || 0 })}
                placeholder="0"
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="bill-dt" className={labelClassName}>
                Discount type
              </label>
              <select
                id="bill-dt"
                value={draft.dt}
                onChange={(e) => onUpdateDraft({ dt: e.target.value as '₹' | '%' })}
                className={inputClassName}
              >
                <option value="₹">₹ (Flat)</option>
                <option value="%">% (Percent)</option>
              </select>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="mt-3.5 pt-3 border-t border-[var(--border-color)] space-y-1 text-[13px]">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(totals.sub)}</span>
            </div>
            {totals.d > 0 && (
              <div className="flex justify-between text-[var(--success)]">
                <span>Discount</span>
                <span className="font-mono tabular-nums">−{formatINR2(totals.d)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>CGST {halfGst}%</span>
              <span className="font-mono tabular-nums">{formatINR2(totals.gst / 2)}</span>
            </div>
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>SGST {halfGst}%</span>
              <span className="font-mono tabular-nums">{formatINR2(totals.gst / 2)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-[var(--border-color)]">
              <span className="font-display font-bold text-[var(--text-primary)]">Total</span>
              <span className="font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {formatINR(totals.tot)}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Bills Search Section */}
      <SectionHeading title="Bills" meta="Today’s bills & full history search" />
      <BillsLedger
        data={data}
        role={role}
        query={billSearch}
        onQueryChange={onBillSearchChange}
        onOpenBill={onOpenBill}
      />

      {/* Sticky POS Bottom Action Bar */}
      <div
        className={`no-print fixed bottom-0 left-0 right-0 z-20 border-t border-[var(--border-color)] bg-[var(--bg-sidebar)]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-2.5 shadow-[0_-6px_24px_rgba(3,7,18,0.12)] transition-[left] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:left-[68px]' : 'lg:left-[228px]'
        }`}
      >
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[13px] text-[var(--text-primary)] font-semibold tabular-nums truncate">
              {draft.table
                ? /^\d+$/.test(draft.table)
                  ? `Table ${draft.table}`
                  : draft.table
                : 'No table'}{' '}
              <span className="text-[var(--text-muted)] font-normal">·</span> {itemCount}{' '}
              {itemCount === 1 ? 'item' : 'items'}{' '}
              <span className="text-[var(--text-muted)] font-normal">·</span>{' '}
              <span className="font-mono text-[var(--accent-primary)]">
                {formatINR(totals.tot)}
              </span>
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)]">
              {pending.length > 0
                ? 'Send the KOT to the kitchen, then bill'
                : itemCount > 0
                  ? 'KOT sent · Ready to save bill'
                  : 'Tap items to start an order'}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="amber"
              size="lg"
              disabled={pending.length === 0}
              onClick={onSendKot}
              className="flex-1 sm:flex-none"
            >
              <ChefHat className="w-4 h-4" />
              1. Send KOT{pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Button>
            {readyToBill ? (
              <Magnet className="flex-1 sm:flex-none">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={onSaveBill}
                  className="w-full"
                >
                  <FileText className="w-4 h-4" />
                  2. Save bill
                </Button>
              </Magnet>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                onClick={onSaveBill}
                className="flex-1 sm:flex-none"
              >
                <FileText className="w-4 h-4" />
                2. Save bill
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
