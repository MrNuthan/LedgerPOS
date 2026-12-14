import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Info, X } from 'lucide-react';
import { BlurText } from './ReactBits';

export function useAnimatedNumber(target: number, duration = 380): number {
  const [val, setVal] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const start = prevRef.current;
    if (start === target || !Number.isFinite(target)) {
      setVal(target);
      prevRef.current = target;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVal(target);
      prevRef.current = target;
      return;
    }

    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(start + (target - start) * eased);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setVal(target);
        prevRef.current = target;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return val;
}

export function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  spotlight?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  spotlight = false,
  padding = 'md',
  onMouseMove,
  ...rest
}) => {
  const pad =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-3.5'
        : padding === 'lg'
          ? 'p-5'
          : 'p-4';
  return (
    <div
      onMouseMove={(e) => {
        if (spotlight) handleSpotlightMove(e);
        onMouseMove?.(e);
      }}
      style={{ boxShadow: 'var(--card-shadow)' }}
      className={`rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] ${
        spotlight ? 'rb-spotlight' : ''
      } ${pad} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string;
  numericValue?: number;
  formatter?: (n: number) => string;
  subtext?: string;
  trend?: { text: string; tone: 'positive' | 'negative' | 'neutral' };
  icon?: React.FC<{ className?: string }>;
  tone?: 'default' | 'positive' | 'negative' | 'warning';
  active?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  numericValue,
  formatter,
  subtext,
  trend,
  icon: Icon,
  tone = 'default',
  active = false,
  onClick,
}) => {
  const animated = useAnimatedNumber(numericValue ?? 0);
  const display =
    numericValue !== undefined && formatter ? formatter(animated) : value;

  const toneColor =
    tone === 'positive'
      ? 'text-[var(--success)]'
      : tone === 'negative'
        ? 'text-[var(--danger)]'
        : tone === 'warning'
          ? 'text-[var(--warning)]'
          : 'text-[var(--text-primary)]';

  const iconTint =
    tone === 'positive'
      ? 'bg-[var(--success-soft)] text-[var(--success)]'
      : tone === 'negative'
        ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
        : tone === 'warning'
          ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
          : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]';

  const baseClass = `rb-spotlight text-left w-full rounded-xl border px-4 py-3.5 min-h-[112px] flex flex-col justify-between transition-all duration-150 ${
    active
      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] ring-1 ring-[var(--accent-primary)]/30'
      : 'border-[var(--border-color)] bg-[var(--bg-card)]'
  } ${
    onClick
      ? 'cursor-pointer hover:border-[var(--accent-primary)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]'
      : ''
  }`;

  const inner = (
    <div className="relative z-10 flex flex-col justify-between h-full gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
          {label}
        </span>
        {Icon && (
          <span
            className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 ${iconTint}`}
          >
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <span
            className={`font-mono text-[1.45rem] sm:text-[1.6rem] font-bold tracking-tight tabular-nums leading-none ${toneColor}`}
          >
            {display}
          </span>
          {trend && (
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                trend.tone === 'positive'
                  ? 'text-[var(--success)]'
                  : trend.tone === 'negative'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              {trend.text}
            </span>
          )}
        </div>
        {subtext && (
          <div className="text-[11.5px] text-[var(--text-muted)] mt-1.5 leading-tight truncate">
            {subtext}
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onMouseMove={handleSpotlightMove}
        aria-pressed={active}
        className={baseClass}
      >
        {inner}
      </button>
    );
  }

  return (
    <div onMouseMove={handleSpotlightMove} className={baseClass}>
      {inner}
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const variantStyles = {
    primary:
      'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] border border-transparent disabled:opacity-45 disabled:pointer-events-none shadow-xs',
    amber:
      'bg-[var(--warning)] text-slate-950 font-semibold hover:brightness-95 active:scale-[0.98] border border-transparent disabled:opacity-40 disabled:pointer-events-none',
    secondary:
      'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-color)] hover:bg-[var(--bg-secondary)] active:scale-[0.98] disabled:opacity-45',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] disabled:opacity-45',
    danger:
      'bg-transparent text-[var(--danger)] border border-transparent hover:bg-[var(--danger-soft)] disabled:opacity-45',
  }[variant];

  const sizeStyles = {
    sm: 'px-2.5 py-1 text-xs min-h-[32px]',
    md: 'px-3.5 py-1.5 text-[13px] min-h-[36px]',
    lg: 'px-4 py-2 text-sm min-h-[40px]',
  }[size];

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${variantStyles} ${sizeStyles} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const inputClassName =
  'w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] min-h-[38px] transition-colors duration-150 focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20';

export const labelClassName =
  'block text-[12px] font-medium text-[var(--text-secondary)] mb-1';

export const StatusLabel: React.FC<{
  tone: 'success' | 'warning' | 'danger' | 'info' | 'muted';
  children: React.ReactNode;
}> = ({ tone, children }) => {
  const styles = {
    success: 'bg-[var(--success-soft)] text-[var(--success)]',
    warning: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    danger: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    info: 'bg-[var(--info-soft)] text-[var(--info)]',
    muted: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]',
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap ${styles}`}
    >
      {children}
    </span>
  );
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
    <div className="min-w-0">
      <BlurText
        text={title}
        as="h2"
        className="font-display text-[1.45rem] sm:text-[1.6rem] font-bold tracking-tight text-[var(--text-primary)] leading-tight"
      />
      {subtitle && (
        <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-snug">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </div>
);

export const SectionHeading: React.FC<{
  title: string;
  meta?: string;
  action?: React.ReactNode;
  id?: string;
  compactTop?: boolean;
}> = ({ title, meta, action, id, compactTop = false }) => (
  <div
    id={id}
    className={`flex items-center justify-between gap-3 ${
      compactTop ? 'mt-0' : 'mt-6'
    } mb-2.5 scroll-mt-20`}
  >
    <div className="flex items-baseline gap-2 flex-wrap min-w-0">
      <h3 className="font-display text-[15px] font-semibold text-[var(--text-primary)] truncate">
        {title}
      </h3>
      {meta && (
        <span className="text-[12px] text-[var(--text-muted)] truncate">{meta}</span>
      )}
    </div>
    {action}
  </div>
);

export const Callout: React.FC<{
  kind?: 'info' | 'warn';
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ kind = 'info', children, action, className = '' }) => (
  <div
    className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] ${
      kind === 'warn'
        ? 'border-[var(--warning)]/35 bg-[var(--warning-soft)] text-[var(--text-primary)]'
        : 'border-[var(--border-color)] bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)]'
    } ${className}`}
  >
    {kind === 'warn' ? (
      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[var(--warning)]" />
    ) : (
      <Info className="w-4 h-4 mt-0.5 shrink-0 text-[var(--info)]" />
    )}
    <div className="flex-1 leading-relaxed">{children}</div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const AnimatedBar: React.FC<{
  pct: number;
  label: string;
  valueText: string;
  subText?: string;
  accent?: 'primary' | 'secondary';
}> = ({ pct, label, valueText, subText, accent = 'primary' }) => (
  <div className="py-2">
    <div className="flex items-baseline justify-between gap-3 text-[13px] mb-1">
      <span className="font-medium text-[var(--text-primary)] truncate">{label}</span>
      <span className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
        {valueText}
        {subText ? (
          <span className="font-sans font-normal text-[var(--text-muted)] ml-1.5">
            {subText}
          </span>
        ) : null}
      </span>
    </div>
    <div className="h-1.5 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.max(0.008, Math.min(1, pct / 100)) }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        style={{
          transformOrigin: 'left',
          backgroundColor:
            accent === 'secondary' ? 'var(--accent-secondary)' : 'var(--accent-primary)',
        }}
        className="h-full w-full rounded-full"
      />
    </div>
  </div>
);

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] max-w-full overflow-x-auto">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`relative rounded-md font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
              size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3 py-1 text-[12.5px]'
            } ${
              active
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  label: string;
  maxWidth?: string;
  rootClassName?: string;
  children: React.ReactNode;
}> = ({ open, onClose, label, maxWidth = 'max-w-4xl', rootClassName = '', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className={`fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 ${rootClassName}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`relative w-full ${maxWidth} my-auto`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const Toast: React.FC<{ message: string | null; lifted?: boolean; onDismiss: () => void }> = ({
  message,
  lifted = false,
  onDismiss,
}) => (
  <AnimatePresence>
    {message && (
      <motion.div
        role="status"
        aria-live="polite"
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.96 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={`no-print fixed left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-primary)] px-4 py-2.5 text-[13px] font-medium shadow-xl max-w-[92vw] ${
          lifted ? 'bottom-28 sm:bottom-20' : 'bottom-5'
        }`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-9 px-4">
    <p className="text-[13px] font-semibold text-[var(--text-primary)]">{title}</p>
    {description && (
      <p className="text-[12px] text-[var(--text-muted)] mt-1 max-w-md">{description}</p>
    )}
    {action && <div className="mt-3.5">{action}</div>}
  </div>
);
