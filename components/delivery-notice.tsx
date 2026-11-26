'use client';

import * as React from 'react';
import { Info } from 'lucide-react';
import { useLanguage } from '@/components/providers/language-provider';

/** Shown on the checkout page under the shipping fees. */
export function DeliveryNotice({ className }: { className?: string }) {
  const { lang } = useLanguage();
  return (
    <p role="note" className={`flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200 ${className ?? ''}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'رسوم التوصيل المعروضة تقديرية. المحل ممكن يعدّلها بعد تجهيز الطلب ووزنه لو فيه زيادة في الوزن أو الحجم، وهنعرّفك بالسعر الجديد وتقدر تلغي الشحنة لو مش موافق.'
          : 'Shipping fees shown are estimates. The shop may adjust them after packing and weighing the order if the weight or size is higher. You will be told the new price and can cancel the shipment if you do not agree.'}
      </span>
    </p>
  );
}
