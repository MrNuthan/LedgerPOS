import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppConfig,
  AppData,
  BillPaymentPart,
  BillRecord,
  DraftOrder,
  ExpenseMeal,
  KotRecord,
  OpenOrder,
  PaymentMethod,
  Role,
  ViewId,
} from './types';
import {
  ROLE_ACCESS,
  calcOrderTotals,
  catOf,
  currentMeal,
  ds,
  formatINR,
  getPendingKotItems,
  hasOrderItems,
  loadAppData,
  nk,
  saveAppData,
  uid,
} from './lib/store';
import { Layout, ThemePreference } from './components/Layout';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { BillingView } from './components/BillingView';
import { DashboardView } from './components/DashboardView';
import { OverviewView } from './components/OverviewView';
import { ExpensesView } from './components/ExpensesView';
import { StaffView } from './components/StaffView';
import { SuppliersView } from './components/SuppliersView';
import { ReportsView } from './components/ReportsView';
import { ForecastView } from './components/ForecastView';
import { SettingsView } from './components/SettingsView';
import { KotModal } from './components/KotModal';
import { InvoicePanel } from './components/InvoicePanel';
import { Modal, Toast } from './components/ui';

function createBlankDraft(meal = currentMeal()): DraftOrder {
  return {
    table: '',
    cart: {},
    sent: {},
    kots: [],
    guests: 2,
    disc: 0,
    dt: '₹',
    pay: 'Cash',
    m: meal,
  };
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [role, setRole] = useState<Role | null>(() => {
    try {
      const saved = sessionStorage.getItem('hmmrole') as Role | null;
      const loaded = loadAppData();
      if (saved && ROLE_ACCESS[saved] && loaded.cfg.opin) return saved;
    } catch {
      // Ignore storage access errors
    }
    return null;
  });

  const [view, setView] = useState<ViewId>('home');
  const [range, setRange] = useState<number>(7);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    try {
      const stored = localStorage.getItem('hmm_theme');
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        return stored;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'system';
  });

  const [draft, setDraft] = useState<DraftOrder>(() => {
    const initial = loadAppData();
    return initial.draft ? { ...createBlankDraft(), ...initial.draft } : createBlankDraft();
  });

  const [billSearch, setBillSearch] = useState('');
  const [dashDate, setDashDate] = useState(() => ds(new Date()));
  const [dashFilter, setDashFilter] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(() => ds(new Date()));

  const [activeKot, setActiveKot] = useState<KotRecord | null>(null);
  const [activeBillId, setActiveBillId] = useState<string | null>(null);
  const [payModalOpen, setPayModalOpen] = useState<boolean>(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Sync tri-state theme preference (system | light | dark) to document root & localStorage
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const isDark =
        themePreference === 'dark' || (themePreference === 'system' && mql.matches);
      document.documentElement.classList.toggle('dark', isDark);
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    };
    apply();
    try {
      localStorage.setItem('hmm_theme', themePreference);
    } catch {
      // Ignore storage errors
    }
    const onChange = () => {
      if (themePreference === 'system') apply();
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [themePreference]);

  // Persist data to localStorage on every update
  const commitData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next = updater(prev);
      saveAppData(next);
      return next;
    });
  }, []);

  // Keep draft synced to S.draft
  const persistDraft = useCallback(
    (nextDraft: DraftOrder) => {
      setDraft(nextDraft);
      commitData((prev) => ({ ...prev, draft: nextDraft }));
    },
    [commitData]
  );

  const handleNavigate = (target: ViewId) => {
    setView(target);
    setPayModalOpen(false);
    setActiveKot(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Auth Handlers
  const handleSetupPins = (ownerPin: string, staffPin: string) => {
    const ok = /^\d{4,6}$/;
    if (!ok.test(ownerPin) || !ok.test(staffPin)) {
      showToast('Use 4 to 6 digits for both PINs');
      return;
    }
    if (ownerPin === staffPin) {
      showToast('Use different PINs for owner and staff');
      return;
    }
    commitData((prev) => ({
      ...prev,
      cfg: { ...prev.cfg, opin: ownerPin, spin: staffPin },
    }));
    showToast('PINs saved. Choose your portal to log in.');
  };

  const handleLogin = (selectedRole: Role, pin: string): boolean => {
    const expected = selectedRole === 'owner' ? data.cfg.opin : data.cfg.spin;
    if (!pin || pin !== expected) {
      showToast('Wrong PIN, try again');
      return false;
    }
    setRole(selectedRole);
    try {
      sessionStorage.setItem('hmmrole', selectedRole);
    } catch {
      // Ignore
    }
    setView('home');
    return true;
  };

  const handleSwitchToStaff = () => {
    setRole('staff');
    try {
      sessionStorage.setItem('hmmrole', 'staff');
    } catch {
      // Ignore
    }
    setView('home');
    setPayModalOpen(false);
    showToast('Switched to Billing Staff POS');
  };

  const handleVerifyOwnerSwitch = (pin: string): boolean => {
    if (pin !== data.cfg.opin) {
      showToast('Wrong PIN, try again');
      return false;
    }
    setRole('owner');
    try {
      sessionStorage.setItem('hmmrole', 'owner');
    } catch {
      // Ignore
    }
    setView('home');
    setPayModalOpen(false);
    showToast('Switched to Business Owner');
    return true;
  };

  const handleLogout = () => {
    setRole(null);
    setPayModalOpen(false);
    setActiveKot(null);
    try {
      sessionStorage.removeItem('hmmrole');
    } catch {
      // Ignore
    }
  };

  // POS Table & Cart Handlers
  const handleSelectTable = (targetTable: string) => {
    if (draft.table === targetTable) return;

    const currentOrder: OpenOrder = {
      cart: draft.cart,
      sent: draft.sent,
      kots: draft.kots,
      guests: draft.guests,
      disc: draft.disc,
      dt: draft.dt,
      pay: draft.pay,
      m: draft.m,
    };

    if (!draft.table && hasOrderItems(currentOrder) && !data.open[targetTable]) {
      persistDraft({ ...draft, table: targetTable });
      return;
    }

    const nextOpen = { ...data.open };
    if (hasOrderItems(currentOrder)) {
      const key = draft.table || 'No table';
      const old = nextOpen[key];
      const mergedCart = { ...currentOrder.cart };
      const mergedSent = { ...currentOrder.sent };
      let mergedKots = [...currentOrder.kots];

      if (old) {
        Object.entries(old.cart || {}).forEach(([id, q]) => {
          mergedCart[id] = (mergedCart[id] || 0) + q;
        });
        Object.entries(old.sent || {}).forEach(([id, s]) => {
          mergedSent[id] = {
            n: s.n,
            q: (mergedSent[id]?.q || 0) + s.q,
          };
        });
        mergedKots = [...(old.kots || []), ...mergedKots];
      }

      nextOpen[key] = {
        ...currentOrder,
        cart: mergedCart,
        sent: mergedSent,
        kots: mergedKots,
      };
    }

    const targetSaved = nextOpen[targetTable];
    delete nextOpen[targetTable];

    const restoredDraft: DraftOrder = {
      ...createBlankDraft(draft.m),
      ...(targetSaved || {}),
      table: targetTable === 'No table' ? '' : targetTable,
    };

    setDraft(restoredDraft);
    commitData((prev) => ({
      ...prev,
      open: nextOpen,
      draft: restoredDraft,
    }));
  };

  const handleUpdateDraft = (patch: Partial<DraftOrder>) => {
    persistDraft({ ...draft, ...patch });
  };

  const handleAddMenuItemToCart = (itemId: string) => {
    const nextCart = { ...draft.cart, [itemId]: (draft.cart[itemId] || 0) + 1 };
    persistDraft({ ...draft, cart: nextCart });
  };

  const handleAdjustQty = (itemId: string, delta: number) => {
    const nextQty = Math.max(0, (draft.cart[itemId] || 0) + delta);
    const nextCart = { ...draft.cart, [itemId]: nextQty };
    persistDraft({ ...draft, cart: nextCart });
  };

  const handleSendKot = () => {
    const pending = getPendingKotItems(data, draft);
    if (pending.length === 0) {
      showToast('Nothing new to send');
      return;
    }
    const now = new Date();
    const todayStr = ds(now);
    const nextKotNo = data.kotDay === todayStr ? (data.kotNo || 0) + 1 : 1;

    const newKot: KotRecord = {
      no: nextKotNo,
      t: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      tb: draft.table,
      m: draft.m,
      items: pending.map((i) => ({ n: i.n, q: i.q })),
    };

    const nextSent = { ...draft.sent };
    pending.forEach((i) => {
      const q = (nextSent[i.id]?.q || 0) + i.q;
      if (q > 0) nextSent[i.id] = { n: i.n, q };
      else delete nextSent[i.id];
    });

    const nextDraft: DraftOrder = {
      ...draft,
      sent: nextSent,
      kots: [...draft.kots, newKot],
    };

    setDraft(nextDraft);
    commitData((prev) => ({
      ...prev,
      kotDay: todayStr,
      kotNo: nextKotNo,
      draft: nextDraft,
    }));
    setActiveKot(newKot);
  };

  const handleViewLastKot = () => {
    const last = draft.kots[draft.kots.length - 1];
    if (last) setActiveKot(last);
  };

  const handleSaveBill = () => {
    const pending = getPendingKotItems(data, draft);
    if (pending.length > 0) {
      showToast('Send the KOT first, then bill');
      return;
    }
    const c = calcOrderTotals(data, draft);
    if (!c.sub) {
      showToast('Tap at least one item first');
      return;
    }

    const items = Object.keys(draft.cart)
      .map((id) => {
        const it = data.menu.find((x) => x.id === id);
        return draft.cart[id] > 0 && it ? { n: it.n, q: draft.cart[id], p: it.p } : null;
      })
      .filter((x): x is { n: string; q: number; p: number } => x !== null);

    const now = new Date();
    const sid = uid();
    const billNo = data.cfg.next;
    const newBill: BillRecord = {
      id: uid(),
      no: billNo,
      d: ds(now),
      t: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      m: draft.m,
      tb: draft.table,
      pay: '',
      items,
      sub: c.sub,
      disc: c.d,
      gst: c.gst,
      gr: data.cfg.gst,
      ro: c.ro,
      tot: c.tot,
      sid,
      kots: draft.kots.map((k) => k.no),
    };

    const freshDraft = createBlankDraft(draft.m);
    setDraft(freshDraft);

    commitData((prev) => ({
      ...prev,
      cfg: { ...prev.cfg, next: prev.cfg.next + 1 },
      bills: [...prev.bills, newBill],
      sales: [
        ...prev.sales,
        {
          id: sid,
          d: newBill.d,
          m: newBill.m,
          g: Math.max(1, +draft.guests || 1),
          a: Math.round(c.tx),
        },
      ],
      draft: freshDraft,
    }));

    setActiveBillId(newBill.id);
    setPayModalOpen(true);
    showToast(`Bill ${billNo} saved`);
  };

  const handleOpenBill = (billId: string) => {
    setActiveBillId(billId);
    if (role === 'staff' && (view === 'bill' || view === 'dash')) {
      setPayModalOpen(true);
    } else {
      setView('inv');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handleSettleSingle = (billId: string, method: PaymentMethod): boolean => {
    const target = data.bills.find((b) => b.id === billId);
    if (!target) return false;
    commitData((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, pay: method, parts: undefined } : b)),
    }));
    showToast(`Bill ${target.no} settled`);
    return true;
  };

  const handleSettleSplit = (billId: string, parts: BillPaymentPart[]): boolean => {
    const target = data.bills.find((b) => b.id === billId);
    if (!target) return false;
    commitData((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, pay: 'Split', parts } : b)),
    }));
    showToast(`Bill ${target.no} settled`);
    return true;
  };

  // Printing helpers
  const triggerPrint = (mode: 'print-kot' | 'print-bill' | 'normal') => {
    try {
      if (mode !== 'normal') {
        document.body.classList.add(mode);
      }
      const cleanup = () => {
        document.body.classList.remove('print-kot', 'print-bill');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
      setTimeout(cleanup, 600);
    } catch {
      showToast('Printing is not available here');
    }
  };

  const handleCopyText = (text: string) => {
    try {
      navigator.clipboard.writeText(text).then(
        () => showToast('Bill copied'),
        () => showToast('Copy is not available here')
      );
    } catch {
      showToast('Copy is not available here');
    }
  };

  // Expenses
  const handleSavePurchases = ({
    date,
    supplierName,
    meal,
    rows,
  }: {
    date: string;
    supplierName: string;
    meal: ExpenseMeal;
    rows: { item: string; qty: number; unitPrice: number; cat: number }[];
  }) => {
    let totalSaved = 0;
    commitData((prev) => {
      let nextSup = prev.sup;
      let spId = '';
      if (supplierName) {
        const existing = prev.sup.find((y) => nk(y.n) === nk(supplierName));
        if (existing) {
          spId = existing.id;
        } else {
          const created = { id: uid(), n: supplierName, ph: '' };
          nextSup = [...prev.sup, created];
          spId = created.id;
        }
      }
      const added = rows.map((r) => {
        const amt = Math.round(r.qty * r.unitPrice);
        totalSaved += amt;
        return {
          id: uid(),
          d: date,
          m: meal,
          c: r.cat,
          i: r.item,
          a: amt,
          q: r.qty,
          u: r.unitPrice,
          sp: spId || undefined,
        };
      });
      return {
        ...prev,
        sup: nextSup,
        exp: [...prev.exp, ...added],
      };
    });
    showToast(`${rows.length} ${rows.length === 1 ? 'item' : 'items'} saved, ${formatINR(totalSaved)}`);
  };

  // Staff
  const handleSetAttendance = (date: string, empId: string, factor: number) => {
    commitData((prev) => ({
      ...prev,
      att: {
        ...prev.att,
        [date]: { ...(prev.att[date] || {}), [empId]: factor },
      },
    }));
  };

  const handleAddEmployee = (name: string, job: string, monthlySalary: number) => {
    commitData((prev) => ({
      ...prev,
      emp: [
        ...prev.emp,
        { id: uid(), n: name, r: job, sal: monthlySalary, s: ds(new Date()) },
      ],
    }));
    showToast('Employee added');
  };

  // Suppliers
  const handleAddQuote = ({
    item,
    unit,
    price,
    date,
    supplierName,
    phone,
  }: {
    item: string;
    unit: string;
    price: number;
    date: string;
    supplierName: string;
    phone: string;
  }) => {
    commitData((prev) => {
      let nextSup = [...prev.sup];
      let sup = nextSup.find((x) => nk(x.n) === nk(supplierName));
      if (!sup) {
        sup = { id: uid(), n: supplierName, ph: phone };
        nextSup.push(sup);
      } else if (phone) {
        nextSup = nextSup.map((x) => (x.id === sup!.id ? { ...x, ph: phone } : x));
      }
      const existingQuote = prev.quotes.find((x) => nk(x.i) === nk(item));
      return {
        ...prev,
        sup: nextSup,
        quotes: [
          ...prev.quotes,
          {
            id: uid(),
            i: existingQuote ? existingQuote.i : item,
            u: existingQuote ? existingQuote.u : unit,
            sid: sup.id,
            p: price,
            d: date,
          },
        ],
      };
    });
    showToast('Quote saved');
  };

  const handleBulkSaveQuotes = ({
    supplierName,
    date,
    updates,
  }: {
    supplierName: string;
    date: string;
    updates: { item: string; unit: string; price: number }[];
  }) => {
    commitData((prev) => {
      let nextSup = [...prev.sup];
      let sup = nextSup.find((x) => nk(x.n) === nk(supplierName));
      if (!sup) {
        sup = { id: uid(), n: supplierName, ph: '' };
        nextSup.push(sup);
      }
      const newQuotes = updates.map((u) => ({
        id: uid(),
        i: u.item,
        u: u.unit,
        sid: sup!.id,
        p: u.price,
        d: date,
      }));
      return {
        ...prev,
        sup: nextSup,
        quotes: [...prev.quotes, ...newQuotes],
      };
    });
    showToast(`${updates.length} prices saved for ${supplierName}`);
  };

  const handleRecordSupplierOrder = ({
    supplierName,
    date,
    lines,
    gstPct,
    delivery,
  }: {
    supplierName: string;
    date: string;
    lines: { item: string; unit: string; qty: number; price: number; isNewItem: boolean }[];
    gstPct: number;
    delivery: number;
  }) => {
    let grandTotal = 0;
    commitData((prev) => {
      let nextSup = [...prev.sup];
      let sup = nextSup.find((x) => nk(x.n) === nk(supplierName));
      if (!sup) {
        sup = { id: uid(), n: supplierName, ph: '' };
        nextSup.push(sup);
      }
      const extraQuotes = lines
        .filter((l) => l.isNewItem)
        .map((l) => ({
          id: uid(),
          i: l.item,
          u: l.unit,
          sid: sup!.id,
          p: l.price,
          d: date,
        }));

      let sub = 0;
      const newExpenses = lines.map((l) => {
        const amt = Math.round(l.qty * l.price);
        sub += amt;
        return {
          id: uid(),
          d: date,
          m: 'General' as ExpenseMeal,
          c: catOf(l.item),
          i: l.item,
          a: amt,
          q: l.qty,
          u: l.price,
          sp: sup!.id,
        };
      });

      const gstAmt = Math.round((sub * gstPct) / 100);
      const delAmt = Math.round(delivery);
      if (gstAmt > 0) {
        newExpenses.push({
          id: uid(),
          d: date,
          m: 'General',
          c: 5,
          i: `GST on ${supplierName} order`,
          a: gstAmt,
          q: 1,
          u: gstAmt,
          sp: sup!.id,
        });
      }
      if (delAmt > 0) {
        newExpenses.push({
          id: uid(),
          d: date,
          m: 'General',
          c: 5,
          i: `Delivery from ${supplierName}`,
          a: delAmt,
          q: 1,
          u: delAmt,
          sp: sup!.id,
        });
      }
      grandTotal = sub + gstAmt + delAmt;

      return {
        ...prev,
        sup: nextSup,
        quotes: [...prev.quotes, ...extraQuotes],
        exp: [...prev.exp, ...newExpenses],
      };
    });
    showToast(`Order recorded: ${formatINR(grandTotal)} added to expenses`);
  };

  // Settings Handlers
  const handleUpdateConfig = (patch: Partial<AppConfig>) => {
    commitData((prev) => ({ ...prev, cfg: { ...prev.cfg, ...patch } }));
  };

  const handleChangePins = (newOwner: string, newStaff: string): boolean => {
    const ok = /^\d{4,6}$/;
    if ((newOwner && !ok.test(newOwner)) || (newStaff && !ok.test(newStaff))) {
      showToast('PINs must be 4 to 6 digits');
      return false;
    }
    const o = newOwner || data.cfg.opin || '';
    const s = newStaff || data.cfg.spin || '';
    if (o === s) {
      showToast('Owner and staff PINs must differ');
      return false;
    }
    commitData((prev) => ({ ...prev, cfg: { ...prev.cfg, opin: o, spin: s } }));
    showToast('PINs updated');
    return true;
  };

  const handleAddMenu = (name: string, price: number, category: string) => {
    commitData((prev) => ({
      ...prev,
      menu: [...prev.menu, { id: uid(), n: name, p: price, c: category }],
    }));
    showToast('Item added');
  };

  const handleDeleteMenu = (id: string) => {
    const nextCart = { ...draft.cart };
    delete nextCart[id];
    const nextDraft = { ...draft, cart: nextCart };
    setDraft(nextDraft);
    commitData((prev) => ({
      ...prev,
      menu: prev.menu.filter((x) => x.id !== id),
      draft: nextDraft,
    }));
  };

  const handleUpdateSalary = (empId: string, salary: number) => {
    commitData((prev) => ({
      ...prev,
      emp: prev.emp.map((e) => (e.id === empId ? { ...e, sal: salary } : e)),
    }));
  };

  const handleRemoveEmployee = (empId: string) => {
    commitData((prev) => ({
      ...prev,
      emp: prev.emp.map((e) => (e.id === empId ? { ...e, x: ds(new Date()) } : e)),
    }));
  };

  const handleDeleteBill = (billId: string) => {
    const target = data.bills.find((b) => b.id === billId);
    if (!target) return;
    commitData((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== billId),
      sales: prev.sales.filter((s) => s.id !== target.sid),
    }));
    showToast('Bill deleted');
  };

  const handleDeleteExpense = (expId: string) => {
    commitData((prev) => ({ ...prev, exp: prev.exp.filter((e) => e.id !== expId) }));
    showToast('Deleted');
  };

  const handleDeleteSupplier = (supId: string) => {
    commitData((prev) => ({
      ...prev,
      sup: prev.sup.filter((s) => s.id !== supId),
      quotes: prev.quotes.filter((q) => q.sid !== supId),
    }));
  };

  const handleDeleteQuote = (quoteId: string) => {
    commitData((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== quoteId),
    }));
  };

  const handleWipeAll = () => {
    const freshDraft = createBlankDraft();
    setDraft(freshDraft);
    commitData((prev) => ({
      sales: [],
      exp: [],
      bills: [],
      menu: prev.menu,
      cfg: prev.cfg,
      emp: [],
      att: {},
      sup: [],
      quotes: [],
      open: {},
      draft: freshDraft,
      demo: false,
    }));
    setView('bill');
    showToast('All data cleared');
  };

  // Unauthenticated view
  if (!role) {
    return (
      <>
        <LoginView
          hotelName={data.cfg.name || 'Billing Software'}
          needsSetup={!data.cfg.opin}
          themePreference={themePreference}
          onThemePreferenceChange={setThemePreference}
          onSetupPins={handleSetupPins}
          onLogin={handleLogin}
          onToast={showToast}
        />
        <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
      </>
    );
  }

  const effectiveView: ViewId = ROLE_ACCESS[role].includes(view) ? view : 'home';
  const activeBill = activeBillId ? data.bills.find((b) => b.id === activeBillId) || null : null;
  const hasBottomBar = role === 'staff' && effectiveView === 'bill';

  return (
    <>
      <Layout
        role={role}
        view={effectiveView}
        hotelName={data.cfg.name || 'Billing Software'}
        themePreference={themePreference}
        hasBottomBar={hasBottomBar}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        onThemePreferenceChange={setThemePreference}
        onNavigate={handleNavigate}
        onSwitchToStaff={handleSwitchToStaff}
        onVerifyOwnerSwitch={handleVerifyOwnerSwitch}
        onLogout={handleLogout}
      >
        {effectiveView === 'home' && (
          <HomeView
            data={data}
            role={role}
            onNavigate={handleNavigate}
            onOpenBill={handleOpenBill}
          />
        )}

        {effectiveView === 'bill' && (
          <BillingView
            data={data}
            role={role}
            draft={draft}
            sidebarCollapsed={sidebarCollapsed}
            billSearch={billSearch}
            onBillSearchChange={setBillSearch}
            onSelectTable={handleSelectTable}
            onUpdateDraft={handleUpdateDraft}
            onAddMenuItem={handleAddMenuItemToCart}
            onAdjustQty={handleAdjustQty}
            onSendKot={handleSendKot}
            onViewLastKot={handleViewLastKot}
            onSaveBill={handleSaveBill}
            onOpenBill={handleOpenBill}
            onToast={showToast}
          />
        )}

        {effectiveView === 'dash' && (
          <DashboardView
            data={data}
            selectedDate={dashDate}
            methodFilter={dashFilter}
            onDateChange={setDashDate}
            onMethodFilterChange={setDashFilter}
            onOpenBill={handleOpenBill}
          />
        )}

        {effectiveView === 'inv' && activeBill && (
          <InvoicePanel
            data={data}
            bill={activeBill}
            role={role}
            view={effectiveView}
            onSettleSingle={handleSettleSingle}
            onSettleSplit={handleSettleSplit}
            onClose={() => handleNavigate('bill')}
            onCopyText={handleCopyText}
            onPrint={() => triggerPrint('normal')}
            onToast={showToast}
          />
        )}

        {effectiveView === 'today' && (
          <OverviewView data={data} onNavigate={handleNavigate} />
        )}

        {effectiveView === 'add' && (
          <ExpensesView
            data={data}
            role={role}
            range={range}
            onRangeChange={setRange}
            onSavePurchases={handleSavePurchases}
            onToast={showToast}
          />
        )}

        {effectiveView === 'staff' && (
          <StaffView
            data={data}
            role={role}
            attendanceDate={attendanceDate}
            onDateChange={setAttendanceDate}
            onSetAttendance={handleSetAttendance}
            onAddEmployee={handleAddEmployee}
            onToast={showToast}
          />
        )}

        {effectiveView === 'sup' && (
          <SuppliersView
            data={data}
            role={role}
            onAddQuote={handleAddQuote}
            onBulkSaveQuotes={handleBulkSaveQuotes}
            onRecordSupplierOrder={handleRecordSupplierOrder}
            onToast={showToast}
          />
        )}

        {effectiveView === 'rep' && (
          <ReportsView data={data} range={range} onRangeChange={setRange} />
        )}

        {effectiveView === 'fc' && <ForecastView data={data} />}

        {effectiveView === 'set' && (
          <SettingsView
            data={data}
            role={role}
            billSearch={billSearch}
            onBillSearchChange={setBillSearch}
            onUpdateConfig={handleUpdateConfig}
            onChangePins={handleChangePins}
            onAddMenuItem={handleAddMenu}
            onDeleteMenuItem={handleDeleteMenu}
            onUpdateSalary={handleUpdateSalary}
            onRemoveEmployee={handleRemoveEmployee}
            onOpenBill={handleOpenBill}
            onDeleteBill={handleDeleteBill}
            onDeleteExpense={handleDeleteExpense}
            onDeleteSupplier={handleDeleteSupplier}
            onDeleteQuote={handleDeleteQuote}
            onWipeAll={handleWipeAll}
            onToast={showToast}
          />
        )}
      </Layout>

      {/* Kitchen Order Ticket Modal */}
      <KotModal
        kot={activeKot}
        hotelName={data.cfg.name || 'Billing Software'}
        onClose={() => setActiveKot(null)}
        onPrint={() => triggerPrint('print-kot')}
      />

      {/* Staff Bill & Settlement Modal */}
      <Modal
        open={payModalOpen && !!activeBill}
        onClose={() => setPayModalOpen(false)}
        label="Bill and settlement"
        maxWidth="max-w-4xl"
        rootClassName="invoice-modal-root"
      >
        {activeBill && (
          <InvoicePanel
            data={data}
            bill={activeBill}
            role={role}
            view={effectiveView}
            inModal={true}
            onSettleSingle={handleSettleSingle}
            onSettleSplit={handleSettleSplit}
            onClose={() => setPayModalOpen(false)}
            onCopyText={handleCopyText}
            onPrint={() => triggerPrint('print-bill')}
            onToast={showToast}
          />
        )}
      </Modal>

      {/* Toast Notification */}
      <Toast
        message={toastMsg}
        lifted={hasBottomBar}
        onDismiss={() => setToastMsg(null)}
      />
    </>
  );
}
