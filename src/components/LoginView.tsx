import React, { useRef, useState } from 'react';
import { Briefcase, Lock, Receipt, ShieldCheck } from 'lucide-react';
import { Role } from '../types';
import { ThemePreference, ThemeSelector } from './Layout';
import {
  AnimatedContent,
  AuroraBackdrop,
  BlurText,
  GradientText,
  Magnet,
  TiltedCard,
} from './ReactBits';
import { Button, Card, inputClassName, labelClassName } from './ui';

interface LoginViewProps {
  hotelName: string;
  needsSetup: boolean;
  themePreference: ThemePreference;
  onThemePreferenceChange: (p: ThemePreference) => void;
  onSetupPins: (ownerPin: string, staffPin: string) => void;
  onLogin: (role: Role, pin: string) => boolean;
  onToast: (msg: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  hotelName,
  needsSetup,
  themePreference,
  onThemePreferenceChange,
  onSetupPins,
  onLogin,
  onToast,
}) => {
  const [ownerPin, setOwnerPin] = useState('');
  const [staffPin, setStaffPin] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [pin, setPin] = useState('');
  const pinRef = useRef<HTMLInputElement>(null);

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSetupPins(ownerPin, staffPin);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      onToast('Choose Owner or Staff first');
      return;
    }
    const ok = onLogin(selectedRole, pin);
    if (!ok) {
      setPin('');
      pinRef.current?.focus();
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col bg-[var(--bg-primary)] bg-enterprise-grid overflow-hidden">
      <AuroraBackdrop />

      <header className="relative z-10 h-14 px-4 sm:px-7 flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-card)]/85 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span
            className="w-8 h-8 rounded-lg text-white font-display font-extrabold text-sm grid place-items-center"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            }}
          >
            ₹
          </span>
          <span className="font-display font-bold text-sm tracking-tight text-[var(--text-primary)]">
            LedgerPOS
          </span>
        </div>
        <ThemeSelector preference={themePreference} onChange={onThemePreferenceChange} />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <AnimatedContent className="w-full max-w-[440px]">
          {needsSetup ? (
            <Card padding="lg">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] grid place-items-center mb-3.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <BlurText
                text="First-time setup"
                as="h1"
                className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]"
              />
              <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                Choose a 4 to 6 digit PIN for each portal. The owner can update them later in
                Settings.
              </p>

              <form onSubmit={handleSetupSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="setup-owner-pin" className={labelClassName}>
                    Owner PIN (4–6 digits)
                  </label>
                  <input
                    id="setup-owner-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="new-password"
                    placeholder="e.g. 1234"
                    value={ownerPin}
                    onChange={(e) => setOwnerPin(e.target.value)}
                    className={`${inputClassName} font-mono tracking-widest`}
                  />
                </div>
                <div>
                  <label htmlFor="setup-staff-pin" className={labelClassName}>
                    Staff PIN (4–6 digits, different from Owner)
                  </label>
                  <input
                    id="setup-staff-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="new-password"
                    placeholder="e.g. 5678"
                    value={staffPin}
                    onChange={(e) => setStaffPin(e.target.value)}
                    className={`${inputClassName} font-mono tracking-widest`}
                  />
                </div>
                <div className="pt-1">
                  <Magnet className="w-full">
                    <Button type="submit" variant="primary" size="lg" className="w-full">
                      Save and continue
                    </Button>
                  </Magnet>
                </div>
              </form>
            </Card>
          ) : (
            <div>
              <div className="text-center mb-5">
                <h1 className="font-display text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-[var(--text-primary)]">
                  <GradientText>{hotelName}</GradientText>
                </h1>
                <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                  Select your workspace portal and enter your PIN
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3.5">
                {(
                  [
                    {
                      role: 'owner' as Role,
                      title: 'Business Owner',
                      desc: 'Store BI & management',
                      icon: Briefcase,
                    },
                    {
                      role: 'staff' as Role,
                      title: 'Billing Staff POS',
                      desc: 'Counter & table POS',
                      icon: Receipt,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = selectedRole === item.role;
                  return (
                    <TiltedCard
                      key={item.role}
                      maxTilt={4}
                      ariaPressed={active}
                      onClick={() => {
                        setSelectedRole(item.role);
                        setTimeout(() => pinRef.current?.focus(), 30);
                      }}
                      className={`rounded-xl border p-4 flex flex-col items-center text-center ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] ring-1 ring-[var(--accent-primary)]/30'
                          : 'border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/60'
                      }`}
                    >
                      <span
                        className={`relative z-10 w-10 h-10 rounded-xl grid place-items-center mb-2.5 transition-colors ${
                          active
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="relative z-10 font-display font-semibold text-[13.5px] text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="relative z-10 text-[11.5px] text-[var(--text-muted)] mt-0.5">
                        {item.desc}
                      </span>
                    </TiltedCard>
                  );
                })}
              </div>

              <Card>
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div>
                    <label htmlFor="login-pin" className={labelClassName}>
                      {selectedRole
                        ? `${selectedRole === 'owner' ? 'Owner' : 'Staff'} PIN`
                        : 'PIN'}
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={pinRef}
                        id="login-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="off"
                        placeholder={
                          selectedRole
                            ? `Enter ${selectedRole === 'owner' ? 'Owner' : 'Staff'} PIN`
                            : 'Select a portal above first'
                        }
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                        className={`${inputClassName} pl-9 font-mono tracking-widest`}
                      />
                    </div>
                  </div>
                  <Magnet className="w-full">
                    <Button type="submit" variant="primary" size="lg" className="w-full">
                      Log in
                    </Button>
                  </Magnet>
                </form>
              </Card>
            </div>
          )}
        </AnimatedContent>
      </main>
    </div>
  );
};
