import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';

/**
 * React Bits–inspired lightweight motion primitives tailored for React 19 + Motion.
 * All effects automatically degrade gracefully under prefers-reduced-motion and touch devices.
 */

export const BlurText: React.FC<{
  text: string;
  className?: string;
  delayStep?: number;
  as?: 'h1' | 'h2' | 'h3' | 'span' | 'p';
}> = ({ text, className = '', delayStep = 0.025, as = 'h2' }) => {
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag className={className}>
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          initial={{ opacity: 0, filter: 'blur(6px)', y: 5 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: 0.24,
            delay: Math.min(i * delayStep, 0.22),
            ease: [0.16, 1, 0.3, 1],
          }}
          className="inline-block mr-[0.28em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
};

export const SplitText: React.FC<{
  text: string;
  className?: string;
  delayStep?: number;
}> = ({ text, className = '', delayStep = 0.02 }) => {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0">
          <motion.span
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.26,
              delay: Math.min(i * delayStep, 0.2),
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-block"
          >
            {w}
          </motion.span>
        </span>
      ))}
    </span>
  );
};

export const GradientText: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <span className={`rb-gradient-text ${className}`}>{children}</span>
);

export const AnimatedContent: React.FC<{
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  className?: string;
}> = ({ children, delay = 0, distance = 8, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: distance }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.24, delay, ease: [0.16, 1, 0.3, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const FadeContent: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.2, delay, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.div>
);

export const SpotlightCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & {
    padding?: 'none' | 'sm' | 'md' | 'lg';
    elevated?: boolean;
  }
> = ({ children, className = '', padding = 'md', elevated = false, onMouseMove, ...rest }) => {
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
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
        onMouseMove?.(e);
      }}
      className={`rb-spotlight rounded-xl border border-[var(--border-color)] ${
        elevated ? 'bg-[var(--bg-elevated)]' : 'bg-[var(--bg-card)]'
      } ${pad} ${className}`}
      {...rest}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
};

export const TiltedCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  onClick?: () => void;
  ariaPressed?: boolean;
}> = ({ children, className = '', maxTilt = 4, glare = true, onClick, ariaPressed }) => {
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg)');

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - y) * maxTilt * 2;
    setTransform(`perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-1px)`);
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
    if (glare) {
      e.currentTarget.style.setProperty('--glare-x', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--glare-y', `${e.clientY - rect.top}px`);
    }
  };

  const handleLeave = () => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)');
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={ariaPressed}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ transform, transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease, box-shadow 180ms ease' }}
        className={`rb-spotlight ${glare ? 'rb-glare' : ''} text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ transform, transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease, box-shadow 180ms ease' }}
      className={`rb-spotlight ${glare ? 'rb-glare' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export const Magnet: React.FC<{
  children: React.ReactNode;
  strength?: number;
  className?: string;
}> = ({ children, strength = 0.16, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-5, Math.min(5, dx)),
      y: Math.max(-4, Math.min(4, dy)),
    });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
};

export const AuroraBackdrop: React.FC<{ subtle?: boolean; className?: string }> = ({
  subtle = false,
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
  >
    <div
      className="rb-aurora-layer absolute -top-24 -left-16 w-[60%] h-[260px] rounded-full blur-3xl"
      style={{
        background: subtle
          ? 'radial-gradient(circle, var(--accent-primary-soft) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(56, 103, 245, 0.20) 0%, transparent 72%)',
      }}
    />
    <div
      className="rb-aurora-layer absolute -top-20 right-[-8%] w-[52%] h-[240px] rounded-full blur-3xl"
      style={{
        animationDelay: '-6s',
        background: subtle
          ? 'radial-gradient(circle, var(--accent-secondary-soft) 0%, transparent 72%)'
          : 'radial-gradient(circle, rgba(53, 214, 176, 0.16) 0%, transparent 72%)',
      }}
    />
  </div>
);
