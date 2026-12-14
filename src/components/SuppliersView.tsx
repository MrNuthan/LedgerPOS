import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Package,
  Save,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { AppData, Role } from '../types';
import {
  PREDEFINED_PLATFORMS,
  UNITS,
  addD,
  bestQuote,
  ds,
  formatINR,
  formatINR2,
  getSupplierName,
  getTodayNoon,
  latestQuotes,
  nk,
  parsePackPrice,
} from '../lib/store';
import { DataTable, DataTableColumn } from './DataTable';
import {
  Button,
  Callout,
  Card,
  EmptyState,
  PageHeader,
  SectionHeading,
  StatCard,
  StatusLabel,
  inputClassName,
  labelClassName,
} from './ui';

interface SuppliersViewProps {
  data: AppData;
  role: Role;
  onAddQuote: (payload: {
    item: string;
    unit: string;
    price: number;
    date: string;
    supplierName: string;
    phone: string;
  }) => void;
  onBulkSaveQuotes: (payload: {
    supplierName: string;
    date: string;
    updates: { item: string; unit: string; price: number }[];
  }) => void;
  onRecordSupplierOrder: (payload: {
    supplierName: string;
    date: string;
    lines: { item: string; unit: string; qty: number; price: number; isNewItem: boolean }[];
    gstPct: number;
    delivery: number;
  }) => void;
  onToast: (msg: string) => void;
}

interface ComparisonRow {
  key: string;
  item: string;
  unit: string;
  bestPrice: number;
  bestSupplier: string;
  others: { id: string; sup: string; p: number }[];
  lastPaid: number | null;
  gapPct: number;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  data,
  role,
  onAddQuote,
  onBulkSaveQuotes,
  onRecordSupplierOrder,
  onToast,
}) => {
  const T = getTodayNoon();
  const todayStr = ds(T);
  const k0 = ds(addD(T, -29));

  const quoteGroups = useMemo(() => latestQuotes(data), [data]);
  const keys = Object.keys(quoteGroups);
  const trackedNames = keys.map((k) => quoteGroups[k].i);

  const overpaid = useMemo(() => {
    let sum = 0;
    data.exp.forEach((x) => {
      if (x.u && x.u > 0 && x.q && x.q > 0 && x.d >= k0 && x.d <= todayStr) {
        const b = bestQuote(data, x.i);
        if (b && x.u > b.b.p) {
          sum += (x.u - b.b.p) * x.q;
        }
      }
    });
    return sum;
  }, [data, k0, todayStr]);

  const comparisonRows: ComparisonRow[] = useMemo(() => {
    const list: ComparisonRow[] = [];
    keys.forEach((key) => {
      const group = quoteGroups[key];
      const best = bestQuote(data, group.i);
      if (!best) return;
      const lastPurchase = data.exp
        .filter((x) => nk(x.i) === key && (x.u || 0) > 0)
        .sort((a, b) => (a.d < b.d ? 1 : -1))[0];
      const gapPct =
        lastPurchase && (lastPurchase.u || 0) > best.b.p
          ? (lastPurchase.u! / best.b.p - 1) * 100
          : 0;
      list.push({
        key,
        item: group.i,
        unit: group.u,
        bestPrice: best.b.p,
        bestSupplier: getSupplierName(data, best.b.sid),
        others: best.ls.slice(1).map((q) => ({
          id: q.id,
          sup: getSupplierName(data, q.sid),
          p: q.p,
        })),
        lastPaid: lastPurchase && lastPurchase.u ? lastPurchase.u : null,
        gapPct,
      });
    });
    return list;
  }, [keys, quoteGroups, data]);

  const comparisonColumns: DataTableColumn<ComparisonRow>[] = useMemo(
    () => [
      {
        key: 'item',
        header: 'Item',
        sortValue: (r) => r.item,
        render: (r) => (
          <div>
            <div className="font-medium text-[var(--text-primary)]">{r.item}</div>
            <div className="text-[11px] text-[var(--text-muted)]">per {r.unit}</div>
          </div>
        ),
      },
      {
        key: 'bestPrice',
        header: 'Cheapest',
        align: 'right',
        sortValue: (r) => r.bestPrice,
        render: (r) => (
          <div className="whitespace-nowrap">
            <div className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              {formatINR2(r.bestPrice)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{r.bestSupplier}</div>
          </div>
        ),
      },
      {
        key: 'others',
        header: 'Other quotes',
        render: (r) =>
          r.others.length > 0 ? (
            <div className="space-y-0.5 text-[11.5px] text-[var(--text-secondary)]">
              {r.others.map((q) => (
                <div key={q.id} className="tabular-nums">
                  {q.sup}: <span className="font-mono">{formatINR2(q.p)}</span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-[11.5px] text-[var(--text-muted)]">Only one quote</span>
          ),
      },
      {
        key: 'lastPaid',
        header: 'Last paid',
        align: 'right',
        sortValue: (r) => r.lastPaid ?? -1,
        render: (r) => (
          <span className="font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
            {r.lastPaid !== null ? formatINR2(r.lastPaid) : '–'}
          </span>
        ),
      },
      {
        key: 'gapPct',
        header: 'Verdict',
        align: 'right',
        sortValue: (r) => (r.lastPaid === null ? -1 : r.gapPct),
        render: (r) =>
          r.lastPaid === null ? (
            <StatusLabel tone="muted">No purchase yet</StatusLabel>
          ) : r.gapPct > 3 ? (
            <StatusLabel tone="danger">Paid {r.gapPct.toFixed(0)}% more</StatusLabel>
          ) : (
            <StatusLabel tone="success">Good price</StatusLabel>
          ),
      },
    ],
    []
  );

  // Quick Price Update state
  const [selectedPlatform, setSelectedPlatform] = useState<string>('');
  const [qQty, setQQty] = useState<Record<string, string>>({});
  const [qPrice, setQPrice] = useState<Record<string, string>>({});
  const [newItemName, setNewItemName] = useState('');
  const [newItemUnit, setNewItemUnit] = useState(UNITS[0]);
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [orderGst, setOrderGst] = useState('0');
  const [orderDelivery, setOrderDelivery] = useState('0');
  const [quickDate, setQuickDate] = useState(todayStr);

  // Add Single Quote state
  const [qItem, setQItem] = useState('');
  const [qUnit, setQUnit] = useState(UNITS[0]);
  const [qRate, setQRate] = useState('');
  const [qDate, setQDate] = useState(todayStr);
  const [qSup, setQSup] = useState('');
  const [qPhone, setQPhone] = useState('');

  useEffect(() => {
    if (!selectedPlatform) return;
    const s = data.sup.find((x) => nk(x.n) === nk(selectedPlatform));
    const initPrices: Record<string, string> = {};
    keys.forEach((k) => {
      const existing = s && quoteGroups[k].s[s.id];
      initPrices[k] = existing ? String(existing.p) : '';
    });
    setQPrice(initPrices);
    setQQty({});
    setNewItemName('');
    setNewItemQty('');
    setNewItemPrice('');
  }, [selectedPlatform, data.sup, data.quotes]);

  const platformNames = [
    ...PREDEFINED_PLATFORMS.map((x) => x[0]),
    ...data.sup
      .map((s) => s.n)
      .filter((n) => !PREDEFINED_PLATFORMS.some((x) => nk(x[0]) === nk(n))),
  ];
  const matchedPlatform = PREDEFINED_PLATFORMS.find(
    (x) => nk(x[0]) === nk(selectedPlatform)
  );

  // Compute Quick Order Totals & Cheapest Mix Comparison
  let orderSubtotal = 0;
  let cheapestMix = 0;
  keys.forEach((k) => {
    const qty = Number(qQty[k]) || 0;
    const price = parsePackPrice(qPrice[k] || '');
    const amt = qty * price;
    if (amt > 0) {
      const b = bestQuote(data, quoteGroups[k].i);
      orderSubtotal += amt;
      cheapestMix += qty * (b ? Math.min(b.b.p, price) : price);
    }
  });
  const newAmt = (Number(newItemQty) || 0) * parsePackPrice(newItemPrice);
  if (newAmt > 0) {
    orderSubtotal += newAmt;
    cheapestMix += newAmt;
  }
  const gstAmt = (orderSubtotal * (Number(orderGst) || 0)) / 100;
  const delAmt = Number(orderDelivery) || 0;
  const orderGrandTotal = orderSubtotal + gstAmt + delAmt;

  const handleBulkSave = () => {
    if (!selectedPlatform.trim()) {
      onToast('Choose a supplier first');
      return;
    }
    const existingSup = data.sup.find((x) => nk(x.n) === nk(selectedPlatform));
    const updates: { item: string; unit: string; price: number }[] = [];

    keys.forEach((k) => {
      const p = parsePackPrice(qPrice[k] || '');
      const cur = existingSup && quoteGroups[k].s[existingSup.id];
      if (p > 0 && (!cur || Math.abs(cur.p - p) > 0.004)) {
        updates.push({ item: quoteGroups[k].i, unit: quoteGroups[k].u, price: p });
      }
    });
    const np = parsePackPrice(newItemPrice);
    if (newItemName.trim() && np > 0) {
      const ex = quoteGroups[nk(newItemName)];
      updates.push({
        item: ex ? ex.i : newItemName.trim(),
        unit: ex ? ex.u : newItemUnit,
        price: np,
      });
    }
    if (updates.length === 0) {
      onToast('No new or changed prices to save');
      return;
    }
    onBulkSaveQuotes({
      supplierName: selectedPlatform.trim(),
      date: quickDate || todayStr,
      updates,
    });
    setNewItemName('');
    setNewItemPrice('');
  };

  const handleRecordPurchase = () => {
    if (!selectedPlatform.trim()) {
      onToast('Choose a supplier first');
      return;
    }
    const lines: { item: string; unit: string; qty: number; price: number; isNewItem: boolean }[] =
      [];
    keys.forEach((k) => {
      const q = Number(qQty[k]) || 0;
      const p = parsePackPrice(qPrice[k] || '');
      if (q > 0 && p > 0) {
        lines.push({
          item: quoteGroups[k].i,
          unit: quoteGroups[k].u,
          qty: q,
          price: p,
          isNewItem: false,
        });
      }
    });
    const nq = Number(newItemQty) || 0;
    const np = parsePackPrice(newItemPrice);
    if (newItemName.trim() && nq > 0 && np > 0) {
      const ex = quoteGroups[nk(newItemName)];
      lines.push({
        item: ex ? ex.i : newItemName.trim(),
        unit: ex ? ex.u : newItemUnit,
        qty: nq,
        price: np,
        isNewItem: !ex,
      });
    }
    if (lines.length === 0) {
      onToast('Enter quantity and price for at least one item');
      return;
    }
    onRecordSupplierOrder({
      supplierName: selectedPlatform.trim(),
      date: quickDate || todayStr,
      lines,
      gstPct: Number(orderGst) || 0,
      delivery: Number(orderDelivery) || 0,
    });
    setQQty({});
    setNewItemName('');
    setNewItemQty('');
    setNewItemPrice('');
  };

  const handleSingleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(qRate);
    if (!qItem.trim() || !(p > 0) || !qSup.trim()) {
      onToast('Enter item, price and supplier');
      return;
    }
    onAddQuote({
      item: qItem.trim(),
      unit: qUnit,
      price: p,
      date: qDate || todayStr,
      supplierName: qSup.trim(),
      phone: qPhone.trim(),
    });
    setQItem('');
    setQRate('');
    setQPhone('');
  };

  const latestQuotesList = data.quotes.slice(-8).reverse();

  return (
    <div>
      <PageHeader
        title="Suppliers and prices"
        subtitle="Compare distributor rates, spot overpayment, and update daily wholesale prices"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StatCard
          label="Items tracked"
          value={String(keys.length)}
          numericValue={keys.length}
          formatter={(v) => String(Math.round(v))}
          icon={Package}
        />
        <StatCard
          label="Suppliers"
          value={String(data.sup.length)}
          numericValue={data.sup.length}
          formatter={(v) => String(Math.round(v))}
          icon={Truck}
        />
        <StatCard
          label="Extra paid, last 30 days"
          value={formatINR(overpaid)}
          numericValue={overpaid}
          formatter={formatINR}
          tone={overpaid > 0 ? 'negative' : 'positive'}
          subtext="vs cheapest quote on file"
          icon={AlertCircle}
        />
      </div>

      {/* Comparison Matrix */}
      <SectionHeading title="Cheapest supplier for each item" />
      <DataTable
        rows={comparisonRows}
        rowKey={(r) => r.key}
        columns={comparisonColumns}
        pageSize={10}
        searchable
        searchPlaceholder="Search ingredient or supplier..."
        searchFilter={(r, q) =>
          [r.item, r.bestSupplier, ...r.others.map((o) => o.sup)]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }
        emptyTitle="No quotes yet"
        emptyDescription="Add a supplier quote below to begin comparing prices."
      />

      {/* Staff Supplier Tools */}
      {role !== 'owner' && (
        <>
          <SectionHeading
            title="Quick price update"
            meta="Supports pack math like 460/5 (5 kg pack)"
          />
          <Card>
            <p className="text-[12px] text-[var(--text-secondary)] mb-3">
              Pick a platform or supplier, copy today’s prices from their app, and save them all at
              once.
            </p>
            <div className="flex flex-wrap gap-1.5 mb-3.5">
              {platformNames.map((name) => {
                const active = nk(name) === nk(selectedPlatform);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedPlatform(name)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-secondary)]/60 border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/60 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {!selectedPlatform ? (
              <div className="text-[13px] text-[var(--text-muted)] py-1.5">
                Choose where you are checking prices above.
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[var(--border-color)]">
                  <span className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
                    {selectedPlatform}
                  </span>
                  {matchedPlatform && (
                    <a
                      href={matchedPlatform[1]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border-color)] text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
                    >
                      Open {matchedPlatform[0]} website
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="overflow-x-auto -mx-4 px-4">
                  <table className="w-full text-[13px] border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-color)] text-[11.5px] text-[var(--text-secondary)]">
                        <th className="py-2 pr-3 text-left font-semibold">Item</th>
                        <th className="py-2 px-2 text-left font-semibold">Unit</th>
                        <th className="py-2 px-2 text-right font-semibold">Qty</th>
                        <th className="py-2 px-2 text-right font-semibold">Price / unit (₹)</th>
                        <th className="py-2 pl-2 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {keys.map((k) => {
                        const qtyNum = Number(qQty[k]) || 0;
                        const priceNum = parsePackPrice(qPrice[k] || '');
                        const amt = qtyNum * priceNum;
                        return (
                          <tr key={k}>
                            <td className="py-2 pr-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                              {quoteGroups[k].i}
                            </td>
                            <td className="py-2 px-2 text-[12px] text-[var(--text-muted)] whitespace-nowrap">
                              {quoteGroups[k].u}
                            </td>
                            <td className="py-2 px-2 text-right">
                              <input
                                type="number"
                                min={0}
                                inputMode="decimal"
                                placeholder="0"
                                value={qQty[k] || ''}
                                onChange={(e) =>
                                  setQQty((prev) => ({ ...prev, [k]: e.target.value }))
                                }
                                className={`${inputClassName} w-20 text-right font-mono tabular-nums inline-block`}
                              />
                            </td>
                            <td className="py-2 px-2 text-right">
                              <input
                                type="text"
                                inputMode="decimal"
                                placeholder="92 or 460/5"
                                value={qPrice[k] || ''}
                                onChange={(e) =>
                                  setQPrice((prev) => ({ ...prev, [k]: e.target.value }))
                                }
                                className={`${inputClassName} w-32 text-right font-mono tabular-nums inline-block`}
                              />
                            </td>
                            <td className="py-2 pl-2 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                              {amt > 0 ? formatINR(amt) : ''}
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="py-2 pr-3">
                          <input
                            type="text"
                            placeholder="New item"
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            className={`${inputClassName} min-w-[130px]`}
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={newItemUnit}
                            onChange={(e) => setNewItemUnit(e.target.value)}
                            className={`${inputClassName} w-24`}
                          >
                            {UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            inputMode="decimal"
                            placeholder="0"
                            value={newItemQty}
                            onChange={(e) => setNewItemQty(e.target.value)}
                            className={`${inputClassName} w-20 text-right font-mono tabular-nums inline-block`}
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="Price"
                            value={newItemPrice}
                            onChange={(e) => setNewItemPrice(e.target.value)}
                            className={`${inputClassName} w-32 text-right font-mono tabular-nums inline-block`}
                          />
                        </td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {newAmt > 0 ? formatINR(newAmt) : ''}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3.5">
                  <div>
                    <label htmlFor="q-gst" className={labelClassName}>
                      GST on this order (%)
                    </label>
                    <input
                      id="q-gst"
                      type="number"
                      min={0}
                      step={0.5}
                      value={orderGst}
                      onChange={(e) => setOrderGst(e.target.value)}
                      className={`${inputClassName} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="q-del" className={labelClassName}>
                      Delivery charge (₹)
                    </label>
                    <input
                      id="q-del"
                      type="number"
                      min={0}
                      value={orderDelivery}
                      onChange={(e) => setOrderDelivery(e.target.value)}
                      className={`${inputClassName} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="q-date" className={labelClassName}>
                      Date of these prices
                    </label>
                    <input
                      id="q-date"
                      type="date"
                      value={quickDate}
                      onChange={(e) => setQuickDate(e.target.value)}
                      className={`${inputClassName} font-mono`}
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="primary" onClick={handleBulkSave}>
                      <Save className="w-3.5 h-3.5" />
                      Save all prices
                    </Button>
                    <Button variant="secondary" onClick={handleRecordPurchase}>
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Record this order as a purchase
                    </Button>
                  </div>
                  <div className="text-right ml-auto">
                    <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
                      Subtotal {formatINR(orderSubtotal)} · GST {formatINR(gstAmt)} · Delivery{' '}
                      {formatINR(delAmt)}
                    </div>
                    <div className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
                      {formatINR(orderGrandTotal)}
                    </div>
                  </div>
                </div>

                {orderSubtotal > 0 && (
                  <div className="mt-3">
                    {orderSubtotal > cheapestMix + 0.5 ? (
                      <Callout kind="warn">
                        Buying each item from its cheapest supplier would cost{' '}
                        <strong className="font-mono">{formatINR(cheapestMix)}</strong>, which saves{' '}
                        <strong className="font-mono">
                          {formatINR(orderSubtotal - cheapestMix)}
                        </strong>{' '}
                        on this order.
                      </Callout>
                    ) : (
                      <Callout kind="info">
                        These are the lowest prices on file for this order.
                      </Callout>
                    )}
                  </div>
                )}

                <p className="text-[11.5px] text-[var(--text-muted)] mt-3">
                  Enter the quantity you need to see the total. Before comparing, check pack size,
                  GST, delivery charges and minimum order.
                </p>
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
            {/* Add a Price Quote */}
            <div>
              <SectionHeading title="Add a price quote" compactTop />
              <Card>
                <datalist id="sup-item-list">
                  {trackedNames.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
                <datalist id="sup-name-list">
                  {data.sup.map((s) => (
                    <option key={s.id} value={s.n} />
                  ))}
                </datalist>
                <form onSubmit={handleSingleQuoteSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="sq-item" className={labelClassName}>
                        Item
                      </label>
                      <input
                        id="sq-item"
                        list="sup-item-list"
                        autoComplete="off"
                        value={qItem}
                        onChange={(e) => setQItem(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div>
                      <label htmlFor="sq-unit" className={labelClassName}>
                        Unit
                      </label>
                      <select
                        id="sq-unit"
                        value={qUnit}
                        onChange={(e) => setQUnit(e.target.value)}
                        className={inputClassName}
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="sq-price" className={labelClassName}>
                        Price per unit (₹)
                      </label>
                      <input
                        id="sq-price"
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        value={qRate}
                        onChange={(e) => setQRate(e.target.value)}
                        className={`${inputClassName} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="sq-date" className={labelClassName}>
                        Date
                      </label>
                      <input
                        id="sq-date"
                        type="date"
                        value={qDate}
                        onChange={(e) => setQDate(e.target.value)}
                        className={`${inputClassName} font-mono`}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="sq-sup" className={labelClassName}>
                      Supplier
                    </label>
                    <input
                      id="sq-sup"
                      list="sup-name-list"
                      autoComplete="off"
                      placeholder="Distributor name"
                      value={qSup}
                      onChange={(e) => setQSup(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <label htmlFor="sq-phone" className={labelClassName}>
                      Supplier phone (optional, for WhatsApp)
                    </label>
                    <input
                      id="sq-phone"
                      type="tel"
                      inputMode="tel"
                      value={qPhone}
                      onChange={(e) => setQPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className={`${inputClassName} font-mono`}
                    />
                  </div>
                  <Button type="submit" variant="primary">
                    Save quote
                  </Button>
                </form>
              </Card>
            </div>

            {/* Ask Suppliers on WhatsApp */}
            <div>
              <SectionHeading title="Ask suppliers for today’s price" compactTop />
              <Card padding="none" className="overflow-hidden">
                {data.sup.length === 0 ? (
                  <EmptyState title="No suppliers yet" />
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {data.sup.map((s) => {
                      const mine = keys
                        .filter((k) => quoteGroups[k].s[s.id])
                        .map((k) => quoteGroups[k].i);
                      const list = mine.length ? mine : trackedNames;
                      const digits = (s.ph || '').replace(/\D/g, '');
                      const num = digits.length === 10 ? '91' + digits : digits;
                      const msg = `Hello ${s.n}, please share today’s best price, including GST and delivery, for: ${list.join(
                        ', '
                      )}. Thank you, ${data.cfg.name}.`;

                      return (
                        <div
                          key={s.id}
                          className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-secondary)]/55 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[13.5px] text-[var(--text-primary)] truncate">
                              {s.n}
                            </div>
                            <div className="text-[11.5px] text-[var(--text-muted)] font-mono">
                              {s.ph || 'No phone saved'}
                            </div>
                          </div>
                          {num && (
                            <a
                              href={`https://wa.me/${num}?text=${encodeURIComponent(msg)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[12px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] whitespace-nowrap shrink-0 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[var(--success)]" />
                              Ask on WhatsApp
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </>
      )}

      {/* Latest Quotes */}
      <SectionHeading title="Latest quotes" meta="Most recent 8 entries" />
      <Card padding="none" className="overflow-hidden">
        {latestQuotesList.length === 0 ? (
          <EmptyState title="No quotes yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3.5 text-left font-semibold">Date</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Item</th>
                  <th className="py-2.5 px-3 text-left font-semibold">Supplier</th>
                  <th className="py-2.5 px-3.5 text-right font-semibold">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {latestQuotesList.map((q) => (
                  <tr
                    key={q.id}
                    className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                  >
                    <td className="py-2.5 px-3.5 font-mono text-[12px] text-[var(--text-muted)] whitespace-nowrap">
                      {q.d}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[var(--text-primary)]">{q.i}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                      {getSupplierName(data, q.sid)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                      {formatINR2(q.p)}/{q.u}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-3.5 text-[11.5px] text-[var(--text-muted)]">
        These are prices suppliers quoted you. Confirm GST and delivery before you order.
      </p>
    </div>
  );
};
