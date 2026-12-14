import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { AppConfig, AppData, Role } from '../types';
import { formatINR, formatINR2, getSupplierName } from '../lib/store';
import { BillsLedger } from './BillsLedger';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionHeading,
  StatusLabel,
  inputClassName,
  labelClassName,
} from './ui';

interface SettingsViewProps {
  data: AppData;
  role: Role;
  billSearch: string;
  onBillSearchChange: (q: string) => void;
  onUpdateConfig: (patch: Partial<AppConfig>) => void;
  onChangePins: (newOwnerPin: string, newStaffPin: string) => boolean;
  onAddMenuItem: (name: string, price: number, category: string) => void;
  onDeleteMenuItem: (id: string) => void;
  onUpdateSalary: (empId: string, salary: number) => void;
  onRemoveEmployee: (empId: string) => void;
  onOpenBill: (billId: string) => void;
  onDeleteBill: (billId: string) => void;
  onDeleteExpense: (expId: string) => void;
  onDeleteSupplier: (supId: string) => void;
  onDeleteQuote: (quoteId: string) => void;
  onWipeAll: () => void;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  role,
  billSearch,
  onBillSearchChange,
  onUpdateConfig,
  onChangePins,
  onAddMenuItem,
  onDeleteMenuItem,
  onUpdateSalary,
  onRemoveEmployee,
  onOpenBill,
  onDeleteBill,
  onDeleteExpense,
  onDeleteSupplier,
  onDeleteQuote,
  onWipeAll,
  onToast,
}) => {
  const isOwner = role === 'owner';
  const cfg = data.cfg;

  // PIN change state
  const [newOwnerPin, setNewOwnerPin] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');

  // Menu item add & drawer state
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCat, setItemCat] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  // Menu price helper calculator
  const [plateCost, setPlateCost] = useState('');
  const [targetPct, setTargetPct] = useState('33');

  // Start fresh two-tap confirmation
  const [wipeArmed, setWipeArmed] = useState(false);
  const wipeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    };
  }, []);

  const costNum = Number(plateCost) || 0;
  const pctNum = Number(targetPct) || 0;
  const suggestedSell = costNum > 0 && pctNum > 0 ? costNum / (pctNum / 100) : 0;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onChangePins(newOwnerPin, newStaffPin);
    if (ok) {
      setNewOwnerPin('');
      setNewStaffPin('');
    }
  };

  const handleAddMenu = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(itemPrice);
    if (!itemName.trim() || !(p > 0)) {
      onToast('Enter item name and price');
      return;
    }
    onAddMenuItem(itemName.trim(), p, itemCat.trim() || 'Mains');
    setItemName('');
    setItemPrice('');
    setItemCat('');
  };

  const handleWipeClick = () => {
    if (!wipeArmed) {
      setWipeArmed(true);
      wipeTimerRef.current = window.setTimeout(() => setWipeArmed(false), 4000);
      return;
    }
    if (wipeTimerRef.current) window.clearTimeout(wipeTimerRef.current);
    setWipeArmed(false);
    onWipeAll();
  };

  const activeEmployees = data.emp.filter((e) => !e.x);
  const latestExpenses = data.exp.slice(-15).reverse();
  const latestQuotes = data.quotes.slice(-8).reverse();

  return (
    <div>
      <PageHeader
        title={isOwner ? 'Settings' : 'Add details'}
        subtitle={
          isOwner
            ? 'Configure hotel billing details, fixed costs, PINs, menu items, and manage data'
            : 'Configure bill details, monthly fixed costs, menu items, and employee salaries'
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bill Details */}
        <Card>
          <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)] mb-3.5">
            Bill details
          </h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="cfg-name" className={labelClassName}>
                Hotel name
              </label>
              <input
                id="cfg-name"
                type="text"
                value={cfg.name}
                onChange={(e) => onUpdateConfig({ name: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="cfg-gstin" className={labelClassName}>
                GSTIN (optional)
              </label>
              <input
                id="cfg-gstin"
                type="text"
                value={cfg.gstin}
                onChange={(e) => onUpdateConfig({ gstin: e.target.value })}
                placeholder="29ABCDE1234F1Z5"
                className={`${inputClassName} font-mono`}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-gst" className={labelClassName}>
                  GST rate on food (%)
                </label>
                <input
                  id="cfg-gst"
                  type="number"
                  min={0}
                  max={28}
                  step={0.5}
                  value={cfg.gst}
                  onChange={(e) => onUpdateConfig({ gst: Number(e.target.value) || 0 })}
                  className={`${inputClassName} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="cfg-tables" className={labelClassName}>
                  Number of tables
                </label>
                <input
                  id="cfg-tables"
                  type="number"
                  min={0}
                  max={100}
                  value={cfg.tables}
                  onChange={(e) =>
                    onUpdateConfig({
                      tables: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    })
                  }
                  className={`${inputClassName} font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Costs & Logins */}
        <Card>
          <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)] mb-3.5">
            {isOwner ? 'Costs and logins' : 'Monthly fixed costs'}
          </h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="cfg-fixed" className={labelClassName}>
                Rent, power and other fixed costs per month (₹)
              </label>
              <input
                id="cfg-fixed"
                type="number"
                min={0}
                value={cfg.fixed || 0}
                onChange={(e) => onUpdateConfig({ fixed: Number(e.target.value) || 0 })}
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>

            {isOwner && (
              <form
                onSubmit={handlePinSubmit}
                className="pt-3 border-t border-[var(--border-subtle)] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pin-owner" className={labelClassName}>
                      New owner PIN (leave empty to keep)
                    </label>
                    <input
                      id="pin-owner"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={newOwnerPin}
                      onChange={(e) => setNewOwnerPin(e.target.value)}
                      className={`${inputClassName} font-mono`}
                    />
                  </div>
                  <div>
                    <label htmlFor="pin-staff" className={labelClassName}>
                      New staff PIN (leave empty to keep)
                    </label>
                    <input
                      id="pin-staff"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={newStaffPin}
                      onChange={(e) => setNewStaffPin(e.target.value)}
                      className={`${inputClassName} font-mono`}
                    />
                  </div>
                </div>
                <Button type="submit" variant="primary">
                  Change PINs
                </Button>
              </form>
            )}
          </div>
        </Card>

        {/* Add Menu Item */}
        <Card>
          <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)] mb-3.5">
            Add menu item
          </h3>
          <form onSubmit={handleAddMenu} className="space-y-3">
            <div>
              <label htmlFor="menu-name" className={labelClassName}>
                Item name
              </label>
              <input
                id="menu-name"
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Ghee Roast Dosa"
                className={inputClassName}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="menu-price" className={labelClassName}>
                  Price (₹)
                </label>
                <input
                  id="menu-price"
                  type="number"
                  min={0}
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="120"
                  className={`${inputClassName} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="menu-cat" className={labelClassName}>
                  Category
                </label>
                <input
                  id="menu-cat"
                  type="text"
                  value={itemCat}
                  onChange={(e) => setItemCat(e.target.value)}
                  placeholder="Mains, Drinks"
                  className={inputClassName}
                />
              </div>
            </div>
            <Button type="submit" variant="primary">
              <Plus className="w-4 h-4" />
              Add item
            </Button>
          </form>

          <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer transition-colors"
            >
              {menuOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              Edit or remove items ({data.menu.length})
            </button>

            {menuOpen && (
              <div className="mt-2.5 max-h-60 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {data.menu.map((item) => (
                  <div
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-2 text-[13px]"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--text-primary)]">{item.n}</span>
                      <span className="text-[11.5px] text-[var(--text-muted)] ml-2">{item.c}</span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--text-secondary)]">
                        {formatINR(item.p)}
                      </span>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => onDeleteMenuItem(item.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Menu Price Helper */}
        <Card>
          <h3 className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
            Menu price helper
          </h3>
          <p className="text-[12px] text-[var(--text-muted)] mt-0.5 mb-3.5">
            Find the selling price that gives the food cost you want.
          </p>

          <div className="space-y-3">
            <div>
              <label htmlFor="calc-cost" className={labelClassName}>
                Cost to make one plate (₹)
              </label>
              <input
                id="calc-cost"
                type="number"
                min={0}
                inputMode="decimal"
                value={plateCost}
                onChange={(e) => setPlateCost(e.target.value)}
                placeholder="e.g. 75"
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="calc-pct" className={labelClassName}>
                Food cost you aim for (%)
              </label>
              <input
                id="calc-pct"
                type="number"
                min={5}
                max={90}
                value={targetPct}
                onChange={(e) => setTargetPct(e.target.value)}
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
            <div className="text-[11.5px] text-[var(--text-muted)]">Sell this plate at</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
              {suggestedSell > 0 ? formatINR(suggestedSell) : '–'}
            </div>
            {suggestedSell > 0 && (
              <div className="text-[12px] text-[var(--success)] font-medium mt-0.5 tabular-nums">
                You keep {formatINR(suggestedSell - costNum)} per plate
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Employee Salaries */}
      <SectionHeading title="Employee salaries" meta={`${activeEmployees.length} active`} />
      <Card padding="none" className="overflow-hidden">
        {activeEmployees.length === 0 ? (
          <EmptyState title="No employees yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3.5 text-left font-semibold">Employee</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Monthly salary (₹)</th>
                  {isOwner && <th className="py-2.5 px-3.5 text-right font-semibold">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                  >
                    <td className="py-2.5 px-3.5">
                      <div className="font-medium text-[var(--text-primary)]">{emp.n}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">{emp.r}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Monthly salary for ${emp.n}`}
                        value={emp.sal}
                        onChange={(e) => onUpdateSalary(emp.id, Number(e.target.value) || 0)}
                        className={`${inputClassName} w-32 text-right font-mono tabular-nums inline-block`}
                      />
                    </td>
                    {isOwner && (
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => onRemoveEmployee(emp.id)}
                        >
                          Remove
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Owner-only Data Correction & Reset */}
      {isOwner && (
        <>
          <SectionHeading
            title="Correct mistakes"
            meta="Delete bills, expenses, suppliers or quotes"
          />
          <BillsLedger
            data={data}
            role={role}
            query={billSearch}
            onQueryChange={onBillSearchChange}
            onOpenBill={onOpenBill}
            allowDelete={true}
            onDeleteBill={onDeleteBill}
          />

          <SectionHeading title="Latest expenses" meta="Last 15 entries" />
          <Card padding="none" className="overflow-hidden">
            {latestExpenses.length === 0 ? (
              <EmptyState title="No expenses yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] border-collapse">
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {latestExpenses.map((x) => (
                      <tr
                        key={x.id}
                        className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                      >
                        <td className="py-2.5 px-3.5 font-mono text-[12px] text-[var(--text-muted)] whitespace-nowrap">
                          {x.d}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-primary)]">{x.i}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {formatINR(x.a)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => onDeleteExpense(x.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {(data.sup.length > 0 || latestQuotes.length > 0) && (
            <>
              <SectionHeading title="Suppliers and quotes" />
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px] border-collapse">
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {data.sup.map((s) => (
                        <tr
                          key={s.id}
                          className="hover:bg-[var(--bg-secondary)]/55 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 font-medium text-[var(--text-primary)]">
                            {s.n}
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusLabel tone="muted">Supplier</StatusLabel>
                          </td>
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => onDeleteSupplier(s.id)}
                            >
                              Remove supplier
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {latestQuotes.map((q) => (
                        <tr
                          key={q.id}
                          className="hover:bg-[var(--bg-secondary)]/55 transition-colors"
                        >
                          <td className="py-2.5 px-3.5 text-[var(--text-secondary)]">
                            {q.i}, {getSupplierName(data, q.sid)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                            {formatINR2(q.p)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => onDeleteQuote(q.id)}
                            >
                              Delete quote
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {/* Reset Data */}
          <div className="mt-7 pt-5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Start fresh
              </div>
              <p className="text-[12px] text-[var(--text-muted)]">
                Clears all bills, sales, expenses, staff, and supplier quotes while keeping your
                menu and bill configuration.
              </p>
            </div>
            <Button
              variant={wipeArmed ? 'amber' : 'secondary'}
              onClick={handleWipeClick}
              className={wipeArmed ? '' : '!text-[var(--danger)]'}
            >
              <RotateCcw className="w-4 h-4" />
              {wipeArmed ? 'Tap again to delete everything' : 'Start fresh (delete all data)'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
