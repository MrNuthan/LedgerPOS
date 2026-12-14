import React from 'react';
import { Printer } from 'lucide-react';
import { KotRecord } from '../types';
import { Button, Modal } from './ui';

interface KotModalProps {
  kot: KotRecord | null;
  hotelName: string;
  onClose: () => void;
  onPrint: () => void;
}

export const KotModal: React.FC<KotModalProps> = ({
  kot,
  hotelName,
  onClose,
  onPrint,
}) => {
  return (
    <Modal
      open={!!kot}
      onClose={onClose}
      label="Kitchen order ticket"
      maxWidth="max-w-sm"
      rootClassName="kot-modal-root"
    >
      {kot && (
        <div className="print-sheet rounded-2xl bg-white text-slate-950 p-5 shadow-2xl border border-slate-200">
          <div className="text-center pb-3 border-b border-dashed border-slate-300">
            <div className="font-display text-lg font-extrabold tracking-tight text-slate-950">
              KOT no. {kot.no}
            </div>
            <div className="text-[12px] text-slate-600 mt-0.5">{hotelName}</div>
          </div>

          <div className="flex items-center justify-between text-[13px] py-2.5 border-b border-dashed border-slate-300">
            <span className="font-semibold text-slate-900">
              {kot.tb ? `Table / Room: ${kot.tb}` : 'No table'}
            </span>
            <span className="font-mono text-[11.5px] text-slate-600 tabular-nums">
              {kot.t} · {kot.m}
            </span>
          </div>

          <table className="w-full my-2.5 text-[14px] border-collapse">
            <tbody className="divide-y divide-slate-200">
              {kot.items.map((item, idx) => (
                <tr key={`${item.n}-${idx}`}>
                  <td className="py-2 pr-3 text-left leading-snug text-slate-900">
                    {item.q < 0 && (
                      <strong className="text-red-700 mr-1.5">CANCEL</strong>
                    )}
                    {item.n}
                  </td>
                  <td className="py-2 pl-2 text-right font-mono font-bold tabular-nums text-slate-950">
                    {Math.abs(item.q)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="no-print flex items-center gap-2 pt-3 border-t border-slate-200">
            <Button variant="primary" onClick={onPrint} className="flex-1">
              <Printer className="w-4 h-4" />
              Print KOT
            </Button>
            <Button
              variant="secondary"
              onClick={onClose}
              className="flex-1 !bg-white !text-slate-900 !border-slate-300 hover:!bg-slate-100"
            >
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
