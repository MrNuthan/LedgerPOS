import {
  AppData,
  BillRecord,
  Employee,
  ForecastDay,
  ForecastResult,
  InsightItem,
  MealAggregate,
  MealName,
  OpenOrder,
  PaymentMethod,
  PendingKotItem,
  Quote,
  Role,
  ViewId,
} from '../types';

export const MEALS: MealName[] = ['Breakfast', 'Lunch', 'Dinner'];
export const CATS = [
  'Groceries',
  'Meat & fish',
  'Dairy & eggs',
  'Gas & power',
  'Daily labour',
  'Other',
];
export const DAYS = [
  'Sundays',
  'Mondays',
  'Tuesdays',
  'Wednesdays',
  'Thursdays',
  'Fridays',
  'Saturdays',
];
export const METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'Room charge'];
export const UNITS = ['kg', 'litre', 'piece', 'dozen', 'packet', 'box'];
export const PREDEFINED_PLATFORMS: [string, string][] = [
  ['Hyperpure', 'https://www.hyperpure.com'],
  ['Jumbotail', 'https://www.jumbotail.com'],
  ['Udaan', 'https://www.udaan.com'],
];

export const ROLE_ACCESS: Record<Role, ViewId[]> = {
  owner: ['home', 'bill', 'inv', 'today', 'add', 'staff', 'sup', 'rep', 'fc', 'set'],
  staff: ['home', 'bill', 'dash', 'inv', 'add', 'staff', 'sup', 'set'],
};

export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36).slice(-3);

export function getTodayNoon(): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}

export function ds(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export function addD(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function parseDate(s: string): Date {
  const p = s.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

export function formatINR(n: number): string {
  const rounded = Math.round(n);
  return (rounded < 0 ? '−₹' : '₹') + Math.abs(rounded).toLocaleString('en-IN');
}

export function formatINR2(n: number): string {
  const abs = Math.abs(n).toFixed(2);
  return (n < -0.004 ? '−₹' : '₹') + abs;
}

export function formatMoney(n: number): string {
  return Math.abs(n % 1) > 0.001 ? formatINR2(n) : formatINR(n);
}

export function formatPct(n: number): string {
  return (n * 100).toFixed(0) + '%';
}

export function formatDate(d: Date, options?: Intl.DateTimeFormatOptions): string {
  return d.toLocaleDateString('en-IN', options || { weekday: 'short', day: 'numeric', month: 'short' });
}

export function currentMeal(): MealName {
  const h = new Date().getHours();
  return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : 'Dinner';
}

export function nk(s: string | undefined | null): string {
  return String(s || '').trim().toLowerCase();
}

export function parsePackPrice(s: string | number): number {
  const str = String(s || '').trim();
  if (str.includes('/')) {
    const p = str.split('/').map(Number);
    return p[1] > 0 && !Number.isNaN(p[0]) ? p[0] / p[1] : 0;
  }
  const num = Number(str);
  return Number.isFinite(num) ? num : 0;
}

export function catOf(name: string): number {
  if (/chicken|mutton|fish|prawn|meat|beef|pork/i.test(name)) return 1;
  if (/milk|paneer|curd|butter|cheese|ghee|cream|egg/i.test(name)) return 2;
  return 0;
}

export function createSeedData(): AppData {
  const T = getTodayNoon();
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const data: Partial<AppData> = { sales: [], exp: [], demo: true };
  const base: Record<MealName, [number, number, number]> = {
    Breakfast: [45, 350, 0.3],
    Lunch: [60, 550, 0.34],
    Dinner: [75, 750, 0.36],
  };

  for (let i = 35; i >= 0; i--) {
    const d = addD(T, -i);
    const k = ds(d);
    const w = d.getDay();
    const wm = w === 6 || w === 0 ? 1.3 : w === 5 ? 1.15 : 1;
    const tr = 1 + (35 - i) * 0.004;

    MEALS.forEach((m) => {
      if (i === 0 && m !== 'Breakfast') return;
      const b = base[m];
      const n = Math.round(b[0] * wm * tr * (0.9 + r() * 0.2));
      const rev = Math.round(n * b[1] * (0.95 + r() * 0.1));
      data.sales!.push({ id: uid(), d: k, m, g: n, a: rev });
      const c = rev * (b[2] + (m === 'Lunch' && i < 7 ? 0.04 : 0)) * (0.95 + r() * 0.1);
      data.exp!.push(
        { id: uid(), d: k, m, c: 0, i: 'Vegetables and grocery', a: Math.round(c * 0.55) },
        { id: uid(), d: k, m, c: 1, i: 'Meat, fish and dairy', a: Math.round(c * 0.45) }
      );
    });

    if (i > 0) {
      data.exp!.push(
        { id: uid(), d: k, m: 'General', c: 4, i: 'Kitchen staff', a: 6000 },
        { id: uid(), d: k, m: 'General', c: 3, i: 'Gas and power', a: 1500 }
      );
    }
  }

  return normalizeData(data);
}

export function normalizeData(raw: Partial<AppData>): AppData {
  const T = getTodayNoon();
  const demo = !!raw.demo;
  const cfg = {
    name: raw.cfg?.name ?? 'Your Hotel Name',
    gstin: raw.cfg?.gstin ?? '',
    gst: raw.cfg?.gst ?? 5,
    next: raw.cfg?.next ?? 1001,
    fixed: raw.cfg?.fixed ?? (demo ? 60000 : 0),
    tables: raw.cfg?.tables ?? 10,
    opin: raw.cfg?.opin,
    spin: raw.cfg?.spin,
  };

  let exp = Array.isArray(raw.exp) ? [...raw.exp] : [];
  let mig = raw.mig;
  if (demo && !mig) {
    exp = exp.filter((x) => x.i !== 'Kitchen staff');
    mig = 1;
  }

  const emp: Employee[] = Array.isArray(raw.emp)
    ? raw.emp
    : demo
      ? [
          ['Ramesh', 'Head chef', 35000],
          ['Sunita', 'Cook', 22000],
          ['Ravi', 'Kitchen helper', 15000],
          ['Anil', 'Waiter', 16000],
          ['Mohan', 'Waiter', 16000],
          ['Priya', 'Cashier', 18000],
          ['Lakshmi', 'Cleaner', 11000],
        ].map((x) => ({
          id: uid(),
          n: x[0] as string,
          r: x[1] as string,
          sal: x[2] as number,
          s: ds(addD(T, -40)),
        }))
      : [];

  let sup = Array.isArray(raw.sup) ? raw.sup : undefined;
  let quotes = Array.isArray(raw.quotes) ? raw.quotes : undefined;

  if (!sup) {
    sup = [];
    quotes = [];
    if (demo) {
      const sp = ['Sri Lakshmi Traders', 'Karnataka Wholesale Mart', 'Metro Cash & Carry'].map(
        (n, j) => ({ id: uid(), n, ph: j === 0 ? '9876543210' : '' })
      );
      sup = sp;
      const seedQuotes: [string, string, number[]][] = [
        ['Basmati rice', 'kg', [92, 88, 95]],
        ['Sunflower oil', 'litre', [128, 124, 131]],
        ['Paneer', 'kg', [310, 295, 305]],
        ['Tomato', 'kg', [24, 22, 26]],
        ['Onion', 'kg', [30, 28, 29]],
        ['Chicken', 'kg', [168, 172, 165]],
        ['Milk', 'litre', [54, 52, 55]],
      ];
      seedQuotes.forEach((row) =>
        row[2].forEach((p, j) =>
          quotes!.push({
            id: uid(),
            i: row[0],
            u: row[1],
            sid: sp[j].id,
            p,
            d: ds(addD(T, -3)),
          })
        )
      );
      const seedPurchases: [string, number, number][] = [
        ['Basmati rice', 25, 95],
        ['Sunflower oil', 15, 131],
        ['Paneer', 8, 310],
        ['Tomato', 30, 26],
        ['Chicken', 20, 172],
      ];
      seedPurchases.forEach((row, j) =>
        exp.push({
          id: uid(),
          d: ds(addD(T, -2 - j)),
          m: 'General',
          c: 0,
          i: row[0],
          a: row[1] * row[2],
          q: row[1],
          u: row[2],
          sp: sp[j % 3].id,
        })
      );
    }
  }

  const menu = Array.isArray(raw.menu)
    ? raw.menu
    : (
        [
          ['Idli (2 pcs)', 60, 'Breakfast'],
          ['Masala Dosa', 90, 'Breakfast'],
          ['Poori Bhaji', 80, 'Breakfast'],
          ['Upma', 50, 'Breakfast'],
          ['Veg Thali', 220, 'Mains'],
          ['Paneer Butter Masala', 260, 'Mains'],
          ['Chicken Biryani', 320, 'Mains'],
          ['Dal Tadka', 160, 'Mains'],
          ['Jeera Rice', 120, 'Mains'],
          ['Butter Naan', 40, 'Mains'],
          ['Filter Coffee', 40, 'Drinks'],
          ['Masala Chai', 30, 'Drinks'],
          ['Fresh Lime Soda', 70, 'Drinks'],
          ['Gulab Jamun', 80, 'Desserts'],
        ] as [string, number, string][]
      ).map((x) => ({ id: uid(), n: x[0], p: x[1], c: x[2] }));

  return {
    sales: Array.isArray(raw.sales) ? raw.sales : [],
    exp,
    bills: Array.isArray(raw.bills) ? raw.bills : [],
    menu,
    cfg,
    emp,
    att: raw.att || {},
    sup,
    quotes: quotes || [],
    open: raw.open || {},
    draft: raw.draft,
    kotDay: raw.kotDay,
    kotNo: raw.kotNo,
    demo,
    mig,
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem('hmm1');
    if (raw) {
      return normalizeData(JSON.parse(raw));
    }
  } catch {
    // Fallback to fresh seed data
  }
  return createSeedData();
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem('hmm1', JSON.stringify(data));
  } catch {
    // Storage quota or restricted environment
  }
}

export function isEmpActive(e: Employee, dateStr: string): boolean {
  return e.s <= dateStr && (!e.x || dateStr < e.x);
}

export function computePayroll(
  S: AppData,
  fromDate: string,
  toDate: string
): { by: Record<string, number>; sal: number; fx: number } {
  const by: Record<string, number> = {};
  let sal = 0;
  let fx = 0;
  S.emp.forEach((e) => {
    by[e.id] = 0;
  });

  for (let d = parseDate(fromDate); ds(d) <= toDate; d = addD(d, 1)) {
    const k = ds(d);
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const attDay = S.att[k] || {};
    fx += (S.cfg.fixed || 0) / daysInMonth;
    S.emp.forEach((e) => {
      if (isEmpActive(e, k)) {
        const factor = attDay[e.id] == null ? 1 : attDay[e.id];
        const earned = (e.sal / daysInMonth) * factor;
        by[e.id] = (by[e.id] || 0) + earned;
        sal += earned;
      }
    });
  }

  return { by, sal, fx };
}

export function aggregateRange(
  S: AppData,
  fromDate: string,
  toDate: string
): Record<MealName | 'General', MealAggregate> {
  const out = {} as Record<MealName | 'General', MealAggregate>;
  ([...MEALS, 'General'] as (MealName | 'General')[]).forEach((m) => {
    out[m] = { g: 0, s: 0, e: 0, f: 0 };
  });

  S.sales.forEach((x) => {
    if (x.d >= fromDate && x.d <= toDate && out[x.m]) {
      out[x.m].g += x.g;
      out[x.m].s += x.a;
    }
  });

  S.exp.forEach((x) => {
    if (x.d >= fromDate && x.d <= toDate) {
      const target = out[x.m] || out.General;
      target.e += x.a;
      if (x.c < 3) target.f += x.a;
    }
  });

  const y = computePayroll(S, fromDate, toDate);
  out.General.e += y.sal + y.fx;
  out.General.sal = y.sal;
  out.General.fx = y.fx;
  return out;
}

export function sumAggregates(o: Record<string, MealAggregate>): MealAggregate {
  return Object.values(o).reduce(
    (t, m) => ({
      g: t.g + m.g,
      s: t.s + m.s,
      e: t.e + m.e,
      f: t.f + m.f,
    }),
    { g: 0, s: 0, e: 0, f: 0 }
  );
}

export function computeForecast(S: AppData): ForecastResult | null {
  const T = getTodayNoon();
  const full = ds(addD(T, -1));
  const hist = S.sales.filter((x) => x.d <= full);
  if (new Set(hist.map((x) => x.d)).size < 14) return null;

  const L = aggregateRange(S, ds(addD(T, -7)), full);
  const Q = aggregateRange(S, ds(addD(T, -14)), ds(addD(T, -8)));
  const ts = (o: Record<MealName | 'General', MealAggregate>) =>
    MEALS.reduce((a, m) => a + o[m].s, 0);
  const tr = Math.sqrt(Math.min(1.1, Math.max(0.92, ts(Q) ? ts(L) / ts(Q) : 1)));
  const base = aggregateRange(S, ds(addD(T, -14)), full);
  const gd = base.General.e / 14;
  const cvs: number[] = [];
  const days: ForecastDay[] = [];

  for (let i = 1; i <= 7; i++) {
    const d = addD(T, i);
    const w = d.getDay();
    const o: ForecastDay = {
      d,
      m: {} as Record<MealName, { g: number; s: number; fc: number }>,
      s: 0,
      g: 0,
      e: gd,
      p: 0,
    };

    MEALS.forEach((m) => {
      const h = hist
        .filter((x) => x.m === m && parseDate(x.d).getDay() === w)
        .sort((a, b) => (a.d < b.d ? 1 : -1))
        .slice(0, 4);
      const wt = [4, 3, 2, 1];
      let sw = 0;
      let g = 0;
      let s = 0;
      h.forEach((x, j) => {
        sw += wt[j];
        g += x.g * wt[j];
        s += x.a * wt[j];
      });
      g = sw ? (g / sw) * tr : 0;
      s = sw ? (s / sw) * tr : 0;

      if (i === 1 && h.length) {
        const mn = h.reduce((a, x) => a + x.a, 0) / h.length;
        if (mn > 0) {
          cvs.push(Math.sqrt(h.reduce((a, x) => a + (x.a - mn) ** 2, 0) / h.length) / mn);
        }
      }

      const r = base[m].s ? base[m].e / base[m].s : 0.4;
      const fr = base[m].s ? base[m].f / base[m].s : 0.3;
      o.m[m] = { g, s, fc: s * fr };
      o.s += s;
      o.g += g;
      o.e += s * r;
    });

    o.p = o.s - o.e;
    days.push(o);
  }

  const cv = cvs.length ? cvs.reduce((a, b) => a + b, 0) / cvs.length : 1;
  return {
    days,
    conf: cv < 0.08 ? 'High' : cv < 0.15 ? 'Medium' : 'Low',
  };
}

export function computeInsights(S: AppData, F: ForecastResult | null): InsightItem[] {
  const T = getTodayNoon();
  const out: InsightItem[] = [];
  const L = aggregateRange(S, ds(addD(T, -7)), ds(addD(T, -1)));
  const Q = aggregateRange(S, ds(addD(T, -14)), ds(addD(T, -8)));

  MEALS.forEach((m) => {
    if (L[m].s && Q[m].s) {
      const x = L[m].f / L[m].s;
      const y = Q[m].f / Q[m].s;
      if (x - y >= 0.02) {
        out.push({
          kind: 'warn',
          text: `${m} food cost went up from ${formatPct(y)} to ${formatPct(x)} this week. That is about ${formatINR((x - y) * L[m].s)} extra. Check portion sizes, wastage and supplier rates.`,
        });
      }
    }
  });

  const H = S.sales.filter((x) => x.d < ds(T));
  const sm: Record<number, number> = {};
  const ct: Record<number, number> = {};
  H.forEach((x) => {
    const w = parseDate(x.d).getDay();
    sm[w] = (sm[w] || 0) + x.a;
  });
  new Set(H.map((x) => x.d)).forEach((d) => {
    const w = parseDate(d).getDay();
    ct[w] = (ct[w] || 0) + 1;
  });
  const ws = Object.keys(sm)
    .map(Number)
    .sort((a, b) => sm[b] / ct[b] - sm[a] / ct[a]);
  if (ws.length) {
    out.push({
      kind: 'info',
      text: `${DAYS[ws[0]]} are your busiest days, averaging ${formatINR(sm[ws[0]] / ct[ws[0]])}. Buy fresh stock a day before and plan extra staff.`,
    });
  }

  const ms = MEALS.filter((m) => L[m].s).sort(
    (x, y) => (L[x].s - L[x].e) / L[x].s - (L[y].s - L[y].e) / L[y].s
  );
  if (ms.length) {
    out.push({
      kind: 'info',
      text: `${ms[0]} keeps the smallest share of profit (${formatPct((L[ms[0]].s - L[ms[0]].e) / L[ms[0]].s)} margin last week). Try a combo offer or a small price rise on the best sellers.`,
    });
  }

  if (F) {
    const s = F.days.reduce((t, d) => t + d.s, 0);
    const p = F.days.reduce((t, d) => t + d.p, 0);
    out.unshift({
      kind: 'info',
      text: `Next 7 days: expect about ${formatINR(s)} in sales and ${formatINR(p)} profit before owner costs. Forecast confidence is ${F.conf}.`,
    });
  }

  return out;
}

export function getSupplierName(S: AppData, id?: string): string {
  if (!id) return 'Unknown';
  return S.sup.find((x) => x.id === id)?.n || 'Unknown';
}

export interface QuoteGroup {
  i: string;
  u: string;
  s: Record<string, Quote>;
}

export function latestQuotes(S: AppData): Record<string, QuoteGroup> {
  const m: Record<string, QuoteGroup> = {};
  S.quotes
    .slice()
    .sort((a, b) => (a.d < b.d ? -1 : 1))
    .forEach((q) => {
      const k = nk(q.i);
      if (!m[k]) m[k] = { i: q.i, u: q.u, s: {} };
      m[k].s[q.sid] = q;
    });
  return m;
}

export function bestQuote(S: AppData, itemName: string): { g: QuoteGroup; b: Quote; ls: Quote[] } | null {
  const g = latestQuotes(S)[nk(itemName)];
  if (!g) return null;
  const ls = Object.values(g.s).sort((a, b) => a.p - b.p);
  if (!ls.length) return null;
  return { g, b: ls[0], ls };
}

export function hasOrderItems(o: Pick<OpenOrder, 'cart' | 'sent'> | undefined): boolean {
  if (!o) return false;
  return (
    Object.values(o.cart || {}).some((n) => n > 0) ||
    Object.values(o.sent || {}).some((x) => x.q > 0)
  );
}

export function getPendingKotItems(
  S: AppData,
  o: Pick<OpenOrder, 'cart' | 'sent'>
): PendingKotItem[] {
  const sent = o.sent || {};
  const ids = [...new Set([...Object.keys(o.cart || {}), ...Object.keys(sent)])];
  return ids
    .map((id) => {
      const it = S.menu.find((x) => x.id === id);
      const q = (it ? o.cart[id] || 0 : 0) - (sent[id] ? sent[id].q : 0);
      return { id, q, n: sent[id] ? sent[id].n : it ? it.n : '' };
    })
    .filter((x) => x.q !== 0);
}

export function calcOrderTotals(
  S: AppData,
  order: Pick<OpenOrder, 'cart' | 'disc' | 'dt'>
): { sub: number; d: number; tx: number; gst: number; tot: number; ro: number } {
  let sub = 0;
  Object.keys(order.cart || {}).forEach((id) => {
    const it = S.menu.find((x) => x.id === id);
    if (it && order.cart[id] > 0) sub += it.p * order.cart[id];
  });
  let d = order.dt === '%' ? (sub * (+order.disc || 0)) / 100 : +order.disc || 0;
  d = Math.min(Math.max(d, 0), sub);
  const tx = sub - d;
  const gst = (tx * (S.cfg.gst || 0)) / 100;
  const tot = Math.round(tx + gst);
  return { sub, d, tx, gst, tot, ro: tot - (tx + gst) };
}

export function formatPayText(b: BillRecord): string {
  if (b.parts && b.parts.length) {
    return b.parts.map((p) => `${p.m} ${formatMoney(p.a)}`).join(', ');
  }
  return b.pay;
}

export function generateBillText(S: AppData, b: BillRecord): string {
  return [
    S.cfg.name,
    `Bill no. ${b.no}, ${b.d} ${b.t}`,
    b.tb && `Table or room: ${b.tb}`,
    ...b.items.map((i) => `${i.n} x${i.q}  ${formatINR(i.p * i.q)}`),
    `Subtotal ${formatINR(b.sub)}`,
    b.disc ? `Discount -${formatINR2(b.disc)}` : '',
    `GST (${b.gr}%) ${formatINR2(b.gst)}`,
    `TOTAL ${formatINR(b.tot)}`,
    b.pay && `Paid by ${formatPayText(b)}`,
    'Thank you, please visit again.',
  ]
    .filter(Boolean)
    .join('\n');
}
