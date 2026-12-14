import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PlusCircle,
  Receipt,
  Settings,
  Sun,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Role, ViewId } from '../types';
import { ROLE_ACCESS } from '../lib/store';
import { Button, inputClassName } from './ui';

export type ThemePreference = 'system' | 'light' | 'dark';

interface NavDef {
  id: ViewId;
  group: string;
  label: (role: Role) => string;
  icon: React.FC<{ className?: string }>;
}

const OWNER_GROUPS: NavDef[] = [
  { id: 'home', group: 'Workspace', label: () => 'Home', icon: Home },
  { id: 'today', group: 'Workspace', label: () => 'Overview', icon: LayoutDashboard },
  { id: 'bill', group: 'Operations', label: () => 'Bills', icon: Receipt },
  { id: 'add', group: 'Operations', label: () => 'Expenses', icon: Wallet },
  { id: 'staff', group: 'Operations', label: () => 'Staff', icon: Users },
  { id: 'sup', group: 'Operations', label: () => 'Suppliers', icon: Truck },
  { id: 'rep', group: 'Intelligence', label: () => 'Reports', icon: BarChart3 },
  { id: 'fc', group: 'Intelligence', label: () => 'Forecast', icon: TrendingUp },
  { id: 'set', group: 'Administration', label: () => 'Settings', icon: Settings },
];

const STAFF_GROUPS: NavDef[] = [
  { id: 'home', group: 'POS Counter', label: () => 'Home', icon: Home },
  { id: 'bill', group: 'POS Counter', label: () => 'Billing', icon: Receipt },
  { id: 'dash', group: 'POS Counter', label: () => 'Dashboard', icon: LayoutDashboard },
  { id: 'add', group: 'Operations', label: () => 'Expenses', icon: Wallet },
  { id: 'staff', group: 'Operations', label: () => 'Staff', icon: Users },
  { id: 'sup', group: 'Operations', label: () => 'Suppliers', icon: Truck },
  { id: 'set', group: 'Configuration', label: () => 'Add details', icon: PlusCircle },
];

export function getViewTitle(view: ViewId, role: Role): string {
  if (view === 'inv') return 'Invoice';
  const list = role === 'owner' ? OWNER_GROUPS : STAFF_GROUPS;
  const def = list.find((n) => n.id === view);
  return def ? def.label(role) : 'Home';
}

export const ThemeSelector: React.FC<{
  preference: ThemePreference;
  onChange: (p: ThemePreference) => void;
}> = ({ preference, onChange }) => {
  const options: { id: ThemePreference; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={`${opt.label} theme`}
            aria-label={`${opt.label} theme`}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-all duration-150 cursor-pointer ${
              active
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};

interface LayoutProps {
  role: Role;
  view: ViewId;
  hotelName: string;
  themePreference: ThemePreference;
  hasBottomBar: boolean;
  collapsed: boolean;
  onCollapsedChange: (c: boolean) => void;
  onThemePreferenceChange: (p: ThemePreference) => void;
  onNavigate: (v: ViewId) => void;
  onSwitchToStaff: () => void;
  onVerifyOwnerSwitch: (pin: string) => boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  role,
  view,
  hotelName,
  themePreference,
  hasBottomBar,
  collapsed,
  onCollapsedChange,
  onThemePreferenceChange,
  onNavigate,
  onSwitchToStaff,
  onVerifyOwnerSwitch,
  onLogout,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [pinStep, setPinStep] = useState(false);
  const [ownerPin, setOwnerPin] = useState('');
  const portalRef = useRef<HTMLDivElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const navItems = (role === 'owner' ? OWNER_GROUPS : STAFF_GROUPS).filter((item) =>
    ROLE_ACCESS[role].includes(item.id)
  );
  const groupNames = Array.from(new Set(navItems.map((i) => i.group)));

  useEffect(() => {
    if (!portalOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (portalRef.current && !portalRef.current.contains(e.target as Node)) {
        setPortalOpen(false);
        setPinStep(false);
        setOwnerPin('');
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPortalOpen(false);
        setPinStep(false);
        setOwnerPin('');
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [portalOpen]);

  useEffect(() => {
    if (pinStep) {
      setTimeout(() => pinInputRef.current?.focus(), 40);
    }
  }, [pinStep]);

  const handlePortalSelect = (target: Role) => {
    if (target === role) {
      setPortalOpen(false);
      return;
    }
    if (target === 'owner') {
      setPinStep(true);
      setOwnerPin('');
      return;
    }
    onSwitchToStaff();
    setPortalOpen(false);
    setPinStep(false);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onVerifyOwnerSwitch(ownerPin);
    if (ok) {
      setPortalOpen(false);
      setPinStep(false);
      setOwnerPin('');
    } else {
      setOwnerPin('');
      pinInputRef.current?.focus();
    }
  };

  const renderGroupedNav = (isMobile = false) => (
    <div className="space-y-4">
      {groupNames.map((group) => {
        const items = navItems.filter((i) => i.group === group);
        return (
          <div key={group}>
            {(isMobile || !collapsed) && (
              <div className="px-2.5 mb-1 text-[11px] font-medium text-[var(--text-muted)]">
                {group}
              </div>
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = view === item.id || (view === 'inv' && item.id === 'bill');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      if (isMobile) setMobileOpen(false);
                    }}
                    aria-current={active ? 'page' : undefined}
                    title={!isMobile && collapsed ? item.label(role) : undefined}
                    className={`group relative w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                      !isMobile && collapsed ? 'justify-center px-0' : ''
                    } ${
                      active
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/80'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={isMobile ? 'mob-active-rail' : 'desk-active-rail'}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 rounded-lg bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/20"
                      />
                    )}
                    <Icon
                      className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        active ? 'text-[var(--accent-primary)]' : ''
                      }`}
                    />
                    {(isMobile || !collapsed) && (
                      <span className="relative z-10 truncate">{item.label(role)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="app-shell min-h-screen flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[68px]' : 'w-[228px]'
        }`}
      >
        <div
          className={`h-14 flex items-center border-b border-[var(--border-color)] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded-lg"
          >
            <span
              className="w-8 h-8 rounded-lg text-white font-display font-extrabold text-sm grid place-items-center shrink-0"
              style={{
                background:
                  'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              }}
            >
              ₹
            </span>
            {!collapsed && (
              <div className="min-w-0 text-left">
                <div className="font-display font-bold text-[13.5px] tracking-tight text-[var(--text-primary)] truncate leading-tight">
                  {hotelName || 'LedgerPOS'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate leading-tight">
                  LedgerPOS Suite
                </div>
              </div>
            )}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => onCollapsedChange(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5" aria-label="Main navigation">
          {renderGroupedNav(false)}
        </nav>

        <div className="p-2.5 border-t border-[var(--border-color)]">
          {collapsed ? (
            <button
              type="button"
              onClick={() => onCollapsedChange(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 bg-[var(--bg-secondary)]/70 border border-[var(--border-color)]">
              <span className="w-7 h-7 rounded-md bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] grid place-items-center shrink-0">
                {role === 'owner' ? (
                  <Briefcase className="w-3.5 h-3.5" />
                ) : (
                  <Receipt className="w-3.5 h-3.5" />
                )}
              </span>
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                  {role === 'owner' ? 'Business Owner' : 'Billing Staff POS'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate leading-tight mt-0.5">
                  {role === 'owner' ? 'Store BI & Control' : 'Counter & Tables'}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setMobileOpen(false)}
            className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs lg:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-64 max-w-[82vw] h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] flex flex-col"
            >
              <div className="h-14 flex items-center justify-between px-3.5 border-b border-[var(--border-color)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg text-white font-display font-extrabold text-sm grid place-items-center shrink-0"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                    }}
                  >
                    ₹
                  </span>
                  <span className="font-display font-bold text-[13.5px] text-[var(--text-primary)] truncate">
                    {hotelName || 'LedgerPOS'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-2.5 py-3.5" aria-label="Mobile navigation">
                {renderGroupedNav(true)}
              </nav>
              <div className="p-3 border-t border-[var(--border-color)] text-[11.5px] text-[var(--text-muted)]">
                {role === 'owner' ? 'Business Owner Portal' : 'Billing Staff POS Portal'}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-[228px]'
        }`}
      >
        {/* Compact Top Bar */}
        <header className="no-print sticky top-0 z-20 h-14 border-b border-[var(--border-color)] bg-[var(--bg-card)]/90 backdrop-blur-md px-3.5 sm:px-5 lg:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-[13px] min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="font-display font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] truncate max-w-[120px] sm:max-w-[200px] cursor-pointer"
              >
                {hotelName || 'LedgerPOS'}
              </button>
              <span className="text-[var(--text-muted)]" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-[var(--text-primary)] truncate">
                {getViewTitle(view, role)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeSelector
              preference={themePreference}
              onChange={onThemePreferenceChange}
            />

            <div className="relative" ref={portalRef}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPortalOpen((o) => !o);
                  setPinStep(false);
                  setOwnerPin('');
                }}
                aria-haspopup="true"
                aria-expanded={portalOpen}
                className="min-h-[34px]"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="hidden sm:inline">Switch Portal</span>
                <span className="sm:hidden">Portal</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </Button>

              <AnimatePresence>
                {portalOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-68 max-w-[88vw] rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] shadow-xl overflow-hidden z-40"
                  >
                    {pinStep ? (
                      <form onSubmit={handlePinSubmit} className="p-3.5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                            Business Owner PIN
                          </span>
                          <button
                            type="button"
                            onClick={() => setPinStep(false)}
                            className="text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Back
                          </button>
                        </div>
                        <input
                          ref={pinInputRef}
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          autoComplete="off"
                          placeholder="Enter 4–6 digit PIN"
                          value={ownerPin}
                          onChange={(e) => setOwnerPin(e.target.value)}
                          className={`${inputClassName} font-mono tracking-widest`}
                        />
                        <Button type="submit" variant="primary" className="w-full mt-2.5">
                          Switch to Owner
                        </Button>
                      </form>
                    ) : (
                      <div>
                        <div className="px-3.5 py-2 text-[11.5px] font-medium text-[var(--text-muted)] border-b border-[var(--border-color)]">
                          Switch Workspace Portal
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePortalSelect('owner')}
                          className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                            role === 'owner'
                              ? 'bg-[var(--accent-primary-soft)]'
                              : 'hover:bg-[var(--bg-secondary)]/70'
                          }`}
                        >
                          <Briefcase
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              role === 'owner'
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          />
                          <div>
                            <div
                              className={`text-[13px] font-semibold ${
                                role === 'owner'
                                  ? 'text-[var(--accent-primary)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              Business Owner
                            </div>
                            <div className="text-[11.5px] text-[var(--text-muted)]">
                              Store BI &amp; Management
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePortalSelect('staff')}
                          className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                            role === 'staff'
                              ? 'bg-[var(--accent-primary-soft)]'
                              : 'hover:bg-[var(--bg-secondary)]/70'
                          }`}
                        >
                          <Receipt
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              role === 'staff'
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          />
                          <div>
                            <div
                              className={`text-[13px] font-semibold ${
                                role === 'staff'
                                  ? 'text-[var(--accent-primary)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              Billing Staff POS
                            </div>
                            <div className="text-[11.5px] text-[var(--text-muted)]">
                              Fast Counter &amp; Table POS
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalOpen(false);
                            onLogout();
                          }}
                          className="w-full text-left px-3.5 py-2.5 border-t border-[var(--border-color)] flex items-center gap-2 text-[13px] font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Log out
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          className={`flex-1 w-full max-w-[1320px] mx-auto px-3.5 sm:px-5 lg:px-7 pt-5 ${
            hasBottomBar ? 'pb-36 sm:pb-24' : 'pb-12'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${role}-${view}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
