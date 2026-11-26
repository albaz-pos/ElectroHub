'use client';

import * as React from 'react';
import { Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { createBrowserSupabaseClient } from '@/utils/supabase/client';
import { errMsg } from '@/lib/dashboard';

/**
 * Button + dialog for ONE shipment in the shop's orders list.
 * <ShopFeeAdjust shipmentId={s.id} currentFee={s.delivery_fee} changed={!!s.delivery_fee_changed_at} status={s.status} onDone={reload} />
 */
export function ShopFeeAdjust({
  shipmentId,
  currentFee,
  changed,
  status,
  onDone,
}: {
  shipmentId: string;
  currentFee: number;
  changed: boolean;
  status: string;
  onDone?: () => void;
}) {
  const supabase = React.useMemo(() => createBrowserSupabaseClient(), []);
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [fee, setFee] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  if (changed || !['new', 'confirmed', 'preparing'].includes(status)) return null;

  const submit = async () => {
    const value = Number(fee);
    if (!(value > currentFee)) {
      toast({ title: `الرسوم الجديدة لازم تكون أكبر من ${currentFee} ج.م`, variant: 'destructive' });
      return;
    }
    if (reason.trim().length < 3) {
      toast({ title: 'اكتب سبب الزيادة', variant: 'destructive' });
      return;
    }
    if (!window.confirm('التعديل مرة واحدة بس للشحنة، والعميل هيتبلّغ وممكن يلغي. تكمّل؟')) return;
    setBusy(true);
    const { error } = await supabase.rpc('shop_adjust_delivery_fee', { p_shipment: shipmentId, p_fee: value, p_reason: reason.trim() });
    setBusy(false);
    if (error) {
      toast({ title: 'تعذر التعديل', description: errMsg(error), variant: 'destructive' });
      return;
    }
    toast({ title: 'تم تعديل رسوم التوصيل' });
    setOpen(false);
    setFee('');
    setReason('');
    onDone?.();
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Scale className="h-4 w-4" />
        تعديل رسوم التوصيل
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل رسوم التوصيل</DialogTitle>
            <DialogDescription>
              الرسوم الحالية {currentFee} ج.م. الزيادة مسموحة مرة واحدة للشحنة (مثلًا بعد الوزن)، وبتظهر للعميل مع السبب.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>الرسوم الجديدة (ج.م)</Label>
              <Input type="number" dir="ltr" min={0} value={fee} onChange={(e) => setFee(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>السبب</Label>
              <Input maxLength={200} placeholder="مثلًا: وزن الطلب بعد التغليف 3 كيلو" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={submit} disabled={busy}>
              {busy ? 'جاري الحفظ...' : 'تأكيد'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
