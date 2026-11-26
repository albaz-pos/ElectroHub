'use client';

import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/components/providers/language-provider';
import { Button } from '@/components/ui/button';
import { formatEGP } from '@/lib/format';
import { cancelShipmentAfterFeeChange } from '@/data/api';

export type FeeInfo = {
  id: string;
  status: string;
  delivery_fee: number;
  delivery_fee_original?: number | null;
  delivery_fee_note?: string | null;
  delivery_fee_changed_at?: string | null;
};

/** Rendered inside ShipmentTimeline when the shop raised the delivery fee. Needs the order code + phone the customer typed on /track. */
export function FeeChangeBanner({
  shipment,
  code,
  phone,
  onCancelled,
}: {
  shipment: FeeInfo;
  code?: string;
  phone?: string;
  onCancelled?: () => void;
}) {
  const { lang } = useLanguage();
  const L = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(false);
  if (!shipment.delivery_fee_changed_at || shipment.delivery_fee_original == null) return null;
  const canCancel = !!code && !!phone && ['new', 'confirmed', 'preparing'].includes(shipment.status);

  const cancel = async () => {
    if (!window.confirm(L('تلغي الشحنة دي؟', 'Cancel this shipment?'))) return;
    setBusy(true);
    setErr(false);
    const ok = await cancelShipmentAfterFeeChange(code!, phone!, shipment.id).catch(() => false);
    setBusy(false);
    if (ok) onCancelled?.();
    else setErr(true);
  };

  return (
    <div role="alert" className="mb-5 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
      <p className="flex items-start gap-2 font-medium">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          {L('المحل عدّل رسوم التوصيل من ', 'The shop changed the delivery fee from ')}
          {formatEGP(shipment.delivery_fee_original, lang)}
          {L(' إلى ', ' to ')}
          {formatEGP(shipment.delivery_fee, lang)}
        </span>
      </p>
      {shipment.delivery_fee_note && (
        <p className="mt-1 ps-6" dir="auto">
          {L('السبب: ', 'Reason: ')}
          {shipment.delivery_fee_note}
        </p>
      )}
      {canCancel && (
        <div className="mt-2 ps-6">
          <Button size="sm" variant="outline" disabled={busy} onClick={cancel}>
            {L('مش موافق — إلغاء الشحنة', 'I do not agree — cancel shipment')}
          </Button>
          {err && <p className="mt-1 text-destructive">{L('تعذر الإلغاء، جرّب تاني.', 'Could not cancel, try again.')}</p>}
        </div>
      )}
    </div>
  );
}
