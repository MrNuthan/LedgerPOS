export type Role = 'owner' | 'staff';

export type MealName = 'Breakfast' | 'Lunch' | 'Dinner';
export type ExpenseMeal = MealName | 'General';

export type ViewId =
  | 'home'
  | 'bill'
  | 'dash'
  | 'inv'
  | 'today'
  | 'add'
  | 'staff'
  | 'sup'
  | 'rep'
  | 'fc'
  | 'set';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Room charge';

export interface SaleEntry {
  id: string;
  d: string; // YYYY-MM-DD
  m: MealName;
  g: number; // guests
  a: number; // revenue (ex-GST taxable amount)
}

export interface ExpenseEntry {
  id: string;
  d: string;
  m: ExpenseMeal;
  c: number; // category index 0..5
  i: string; // item name
  a: number; // total amount
  q?: number; // quantity
  u?: number; // unit price
  sp?: string; // supplier id
}

export interface MenuItem {
  id: string;
  n: string; // name
  p: number; // price
  c: string; // category
}

export interface KotItem {
  n: string;
  q: number; // positive = new, negative = cancel
}

export interface KotRecord {
  no: number;
  t: string;
  tb: string;
  m: MealName;
  items: KotItem[];
}

export interface SentItem {
  n: string;
  q: number;
}

export interface OpenOrder {
  cart: Record<string, number>;
  sent: Record<string, SentItem>;
  kots: KotRecord[];
  guests: number;
  disc: number;
  dt: '₹' | '%';
  pay: string;
  m: MealName;
}

export interface DraftOrder extends OpenOrder {
  table: string;
}

export interface BillLineItem {
  n: string;
  q: number;
  p: number;
}

export interface BillPaymentPart {
  m: PaymentMethod;
  a: number;
}

export interface BillRecord {
  id: string;
  no: number;
  d: string;
  t: string;
  m: MealName;
  tb: string;
  pay: string; // '' when unpaid, PaymentMethod, or 'Split'
  parts?: BillPaymentPart[];
  items: BillLineItem[];
  sub: number;
  disc: number;
  gst: number;
  gr: number;
  ro: number;
  tot: number;
  sid: string;
  kots: number[];
}

export interface Employee {
  id: string;
  n: string;
  r: string; // job role
  sal: number; // monthly salary
  s: string; // start date YYYY-MM-DD
  x?: string; // end date YYYY-MM-DD
}

export interface Supplier {
  id: string;
  n: string;
  ph: string;
}

export interface Quote {
  id: string;
  i: string; // item name
  u: string; // unit
  sid: string; // supplier id
  p: number; // price per unit
  d: string; // date YYYY-MM-DD
}

export interface AppConfig {
  name: string;
  gstin: string;
  gst: number;
  next: number;
  fixed: number;
  tables: number;
  opin?: string;
  spin?: string;
}

export interface AppData {
  sales: SaleEntry[];
  exp: ExpenseEntry[];
  bills: BillRecord[];
  menu: MenuItem[];
  cfg: AppConfig;
  emp: Employee[];
  att: Record<string, Record<string, number>>; // date -> empId -> 1 | 0.5 | 0
  sup: Supplier[];
  quotes: Quote[];
  open: Record<string, OpenOrder>;
  draft?: DraftOrder;
  kotDay?: string;
  kotNo?: number;
  demo: boolean;
  mig?: number;
}

export interface ExpenseDraftRow {
  id: string;
  i: string;
  q: string | number;
  p: string | number;
  c: number;
  set: boolean;
}

export interface PendingKotItem {
  id: string;
  q: number;
  n: string;
}

export interface MealAggregate {
  g: number;
  s: number;
  e: number;
  f: number;
  sal?: number;
  fx?: number;
}

export interface ForecastDay {
  d: Date;
  m: Record<MealName, { g: number; s: number; fc: number }>;
  s: number;
  g: number;
  e: number;
  p: number;
}

export interface ForecastResult {
  days: ForecastDay[];
  conf: 'High' | 'Medium' | 'Low';
}

export interface InsightItem {
  kind: 'info' | 'warn';
  text: string;
}
