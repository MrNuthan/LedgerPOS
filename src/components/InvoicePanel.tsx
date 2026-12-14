import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  MessageCircle,
  Printer,
  Split,
  X,
} from 'lucide-react';
import { AppData, BillPaymentPart, BillRecord, PaymentMethod, Role, ViewId } from '../types';
import {
  METHODS,
  formatINR,
  formatINR2,
  formatMoney,
  formatPayText,
  generateBillText,
} from '../lib/store';
import { Magnet } from './ReactBits';
import { Button, Card, StatusLabel, inputClassName, labelClassName } from './ui';

interface InvoicePanelProps {
  data: AppData;
  bill: BillRecord;
  role: Role;
  view: ViewId;
  inModal?: boolean;
  onSettleSingle: (billId: string, method: PaymentMethod, cashReceived?: number) => boolean;
  onSettleSplit: (billId: string, parts: BillPaymentPart[]) => boolean;
  onClose: () => void;
  onCopyText: (text: string) => void;
  onPrint: () => void;
  onToast: (msg: string) => void;
}

export const InvoicePanel: React.FC<InvoicePanelProps> = ({
  data,
  bill,
  role,
  view,
  inModal = false,
  onSettleSingle,
  onSettleSplit,
  onClose,
  onCopyText,
  onPrint,
  onToast,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | ''>('');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [splitMode, setSplitMode] = useState<boolean>(false);
  const [splitValues, setSplitValues] = useState<Record<PaymentMethod, string>>({
    Cash: '',
    UPI: '',
    Card: '',
    'Room charge': '',
  });

  useEffect(() => {
    setSelectedMethod('');
    setCashReceived('');
    setSplitMode(false);
    setSplitValues({ Cash: '', UPI: '', Card: '', 'Room charge': '' });
  }, [bill.id]);

  const canSettle = !bill.pay && role === 'staff';
  const billText = generateBillText(data, bill);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(billText)}`;

  const splitSum = METHODS.reduce((acc, m) => acc + (Number(splitValues[m]) || 0), 0);
  const remaining = Math.round((bill.tot - splitSum) * 100) / 100;

  const cashNum = Number(cashReceived) || 0;

  const handleSettle = () => {
    if (splitMode) {
      const hasNeg = METHODS.some((m) => (Number(splitValues[m]) || 0) < 0);
      if (hasNeg) {
        onToast('Amounts cannot be negative');
        return;
      }
      if (Math.abs(bill.tot - splitSum) > 0.005) {
        onToast('Amounts must add up to the total');
        return;
      }
      const parts: BillPaymentPart[] = METHODS.filter((m) => (Number(splitValues[m]) || 0) > 0).map(
        (m) => ({ m, a: Number(splitValues[m]) })
      );
      onSettleSplit(bill.id, parts);
      return;
    }

    if (!selectedMethod) {
      onToast('Choose how the customer paid');
      return;
    }
    if (selectedMethod === 'Cash' && cashNum > 0 && cashNum < bill.tot) {
      onToast('Cash received is less than the total');
      return;
    }
    onSettleSingle(bill.id, selectedMethod, cashNum > 0 ? cashNum : undefined);
  };

  const primaryBackLabel =
    role === 'owner'
      ? 'Back to bills'
      : view === 'dash'
        ? 'Close'
        : bill.pay
          ? 'New bill'
          : 'Settle later';

  return (
    <div
      className={`${
        inModal
          ? 'rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-4 sm:p-5 shadow-2xl'
          : ''
      }`}
    >
      {inModal && (
        <div className="no-print flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
              Bill #{bill.no}
            </span>
            <StatusLabel tone={bill.pay ? 'success' : 'danger'}>
              {bill.pay ? 'Settled' : 'Pending settlement'}
            </StatusLabel>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bill modal"
            className="w-8 h-8 rounded-lg grid place-items-center text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Printable Invoice Paper */}
        <div
          style={{ boxShadow: 'var(--card-shadow)' }}
          className={`print-sheet lg:col-span-7 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 ${
            canSettle ? 'order-2 lg:order-1' : 'order-1'
          }`}
        >
          <div className="text-center pb-3.5 border-b border-dashed border-[var(--border-color)]">
            <div className="font-display text-lg font-bold text-[var(--text-primary)]">
              {data.cfg.name}
            </div>
            {data.cfg.gstin && (
              <div className="font-mono text-[11.5px] text-[var(--text-muted)] mt-0.5">
                GSTIN: {data.cfg.gstin}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12.5px] text-[var(--text-secondary)] border-b border-dashed border-[var(--border-color)]">
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              Bill no. {bill.no}
            </span>
            <span className="font-mono tabular-nums">
              {bill.d}, {bill.t}
            </span>
          </div>

          {(bill.tb || (bill.kots && bill.kots.length > 0)) && (
            <div className="py-2 text-[12px] text-[var(--text-muted)] flex flex-wrap gap-x-4 gap-y-1 border-b border-[var(--border-subtle)]">
              {bill.tb && <span>Table / Room: {bill.tb}</span>}
              {bill.kots && bill.kots.length > 0 && <span>KOT no. {bill.kots.join(', ')}</span>}
            </div>
          )}

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11.5px] text-[var(--text-muted)]">
                  <th className="py-2 text-left font-semibold">Item</th>
                  <th className="py-2 px-2 text-right font-semibold">Qty</th>
                  <th className="py-2 px-2 text-right font-semibold">Rate</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bill.items.map((item, idx) => (
                  <tr key={`${item.n}-${idx}`}>
                    <td className="py-2 pr-2 text-[var(--text-primary)]">{item.n}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {item.q}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {formatINR(item.p)}
                    </td>
                    <td className="py-2 text-right font-mono font-medium tabular-nums text-[var(--text-primary)]">
                      {formatINR(item.p * item.q)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-[var(--border-color)] text-[13px]">
                <tr>
                  <td colSpan={3} className="pt-2.5 pb-1 text-[var(--text-secondary)]">
                    Subtotal
                  </td>
                  <td className="pt-2.5 pb-1 text-right font-mono tabular-nums text-[var(--text-primary)]">
                    {formatINR(bill.sub)}
                  </td>
                </tr>
                {bill.disc > 0 && (
                  <tr>
                    <td colSpan={3} className="py-1 text-[var(--success)]">
                      Discount
                    </td>
                    <td className="py-1 text-right font-mono tabular-nums text-[var(--success)]">
                      −{formatINR2(bill.disc)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td colSpan={3} className="py-1 text-[var(--text-secondary)]">
                    CGST {bill.gr / 2}%
                  </td>
                  <td className="py-1 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                    {formatINR2(bill.gst / 2)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="py-1 text-[var(--text-secondary)]">
                    SGST {bill.gr / 2}%
                  </td>
                  <td className="py-1 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                    {formatINR2(bill.gst / 2)}
                  </td>
                </tr>
                {Math.abs(bill.ro) > 0.001 && (
                  <tr>
                    <td colSpan={3} className="py-1 text-[var(--text-muted)]">
                      Round off
                    </td>
                    <td className="py-1 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {formatINR2(bill.ro)}
                    </td>
                  </tr>
                )}
                <tr className="border-t border-[var(--border-color)]">
                  <td colSpan={3} className="pt-2.5 font-display font-bold text-[15px] text-[var(--text-primary)]">
                    Total
                  </td>
                  <td className="pt-2.5 text-right font-mono font-bold text-lg tabular-nums text-[var(--text-primary)]">
                    {formatINR(bill.tot)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {bill.pay && (
            <div className="mt-3.5 pt-3 border-t border-dashed border-[var(--border-color)] flex items-center gap-2 text-[13px] font-medium text-[var(--success)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Paid by {formatPayText(bill)}
            </div>
          )}

          <p className="mt-3.5 text-center text-[11.5px] text-[var(--text-muted)]">
            Thank you, please visit again.
          </p>
        </div>

        {/* Settlement & Share Actions */}
        <div
          className={`no-print lg:col-span-5 space-y-3.5 ${
            canSettle ? 'order-1 lg:order-2' : 'order-2'
          }`}
        >
          {canSettle && (
            <Card>
              {splitMode ? (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
                      Split payment
                    </h4>
                    <Button size="sm" variant="secondary" onClick={() => setSplitMode(false)}>
                      Cancel split
                    </Button>
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)] mb-3.5">
                    Amount to collect:{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {formatINR(bill.tot)}
                    </strong>
                    . Enter how much is paid by each method.
                  </p>

                  <div className="space-y-2.5">
                    {METHODS.map((m) => {
                      const curVal = Number(splitValues[m]) || 0;
                      const showFill = remaining > 0 && curVal <= 0;
                      return (
                        <div key={m}>
                          <label htmlFor={`split-${m}`} className={labelClassName}>
                            {m} (₹)
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              id={`split-${m}`}
                              type="number"
                              min={0}
                              inputMode="decimal"
                              value={splitValues[m]}
                              onChange={(e) =>
                                setSplitValues((prev) => ({ ...prev, [m]: e.target.value }))
                              }
                              placeholder="0"
                              className={`${inputClassName} font-mono tabular-nums`}
                            />
                            {showFill && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  setSplitValues((prev) => ({ ...prev, [m]: String(remaining) }))
                                }
                                className="font-mono text-[var(--accent-primary)]"
                              >
                                = {formatMoney(remaining)}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3.5 text-[13px] font-semibold tabular-nums">
                    {Math.abs(remaining) < 0.005 ? (
                      <span className="text-[var(--success)]">
                        Amounts match the total
                      </span>
                    ) : remaining > 0 ? (
                      <span className="text-[var(--danger)]">
                        {formatINR2(remaining)} still to be paid
                      </span>
                    ) : (
                      <span className="text-[var(--danger)]">
                        {formatINR2(-remaining)} more than the total
                      </span>
                    )}
                  </div>

                  <Magnet className="w-full mt-3.5">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleSettle}
                      className="w-full"
                    >
                      Settle bill
                    </Button>
                  </Magnet>
                </div>
              ) : (
                <div>
                  <h4 className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
                    Settlement
                  </h4>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    Amount to collect:{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {formatINR(bill.tot)}
                    </strong>
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3.5">
                    {METHODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedMethod(m);
                          setCashReceived('');
                        }}
                        aria-pressed={selectedMethod === m}
                        className={`px-3 py-2 rounded-lg border text-[12px] font-semibold transition-all cursor-pointer ${
                          selectedMethod === m
                            ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-secondary)]/60 border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSplitMode(true)}
                      className="col-span-2 sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/80 text-[12px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]/60 transition-all cursor-pointer"
                    >
                      <Split className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      Split payment
                    </button>
                  </div>

                  {selectedMethod === 'Cash' && (
                    <div className="mt-3.5">
                      <label htmlFor="cash-got" className={labelClassName}>
                        Cash received (optional)
                      </label>
                      <input
                        id="cash-got"
                        type="number"
                        min={0}
                        inputMode="decimal"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder={`e.g. ${bill.tot}`}
                        className={`${inputClassName} font-mono tabular-nums`}
                      />
                      {cashNum > 0 && (
                        <div className="mt-2 text-[13px] font-semibold tabular-nums">
                          {cashNum < bill.tot ? (
                            <span className="text-[var(--danger)]">
                              Short by {formatINR(bill.tot - cashNum)}
                            </span>
                          ) : (
                            <span className="text-[var(--success)]">
                              Return {formatINR(cashNum - bill.tot)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <Magnet className="w-full mt-3.5">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleSettle}
                      className="w-full"
                    >
                      Settle bill
                    </Button>
                  </Magnet>
                </div>
              )}
            </Card>
          )}

          <Card>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Button
                variant={canSettle ? 'secondary' : 'primary'}
                onClick={onClose}
                className="sm:col-span-2"
              >
                {primaryBackLabel}
              </Button>
              <Button variant="secondary" onClick={onPrint}>
                <Printer className="w-3.5 h-3.5" />
                Print bill
              </Button>
              <Button variant="secondary" onClick={() => onCopyText(billText)}>
                <Copy className="w-3.5 h-3.5" />
                Copy bill text
              </Button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-1.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] min-h-[36px] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[var(--success)]" />
                Share on WhatsApp
              </a>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
