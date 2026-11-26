'use client';

import * as React from 'react';
import { Save, Copy, Truck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { createBrowserSupabaseClient } from '@/utils/supabase/client';
import { errMsg } from '@/lib/dashboard';

type Zone = { gov_id: number; name_ar: string; active: boolean; fee: string; free_over: string; eta_text: string };

/** Shop dashboard tab: the shop sets delivery fee / free-delivery threshold / ETA for each governorate. */
export function ShopDelivery() {
  const supabase = React.useMemo(() => createBrowserSupabaseClient(), []);
  const { toast } = useToast();
  const [zones, setZones] = React.useState<Zone[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    const [g, z] = await Promise.all([
      supabase.from('governorates').select('id, name_ar').order('id'),
      supabase.from('shop_delivery_zones').select('gov_id, active, fee, free_over, eta_text'),
    ]);
    if (g.error || z.error) {
      toast({ title: 'تعذر تحميل التوصيل', description: (g.error ?? z.error)?.message, variant: 'destructive' });
    }
    const byGov = new Map<number, Record<string, unknown>>((z.data ?? []).map((r: Record<string, unknown>) => [Number(r.gov_id), r]));
    setZones(
      (g.data ?? []).map((x: { id: number; name_ar: string }) => {
        const r = byGov.get(x.id);
        return {
          gov_id: x.id,
          name_ar: x.name_ar,
          active: r ? Boolean(r.active) : false, // not set yet = not delivering
          fee: r && r.active ? String(r.fee ?? 0) : '', // a shop must type its price (0 = free delivery on purpose)
          free_over: r && r.free_over != null ? String(r.free_over) : '',
          eta_text: r ? String(r.eta_text ?? '') : '',
        };
      })
    );
    setDirty(false);
    setLoading(false);
  }, [supabase, toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const patch = (id: number, p: Partial<Zone>) => {
    setZones((zs) => zs.map((z) => (z.gov_id === id ? { ...z, ...p } : z)));
    setDirty(true);
  };

  // copy the first active row's values to every governorate
  const applyToAll = () => {
    const src = zones.find((z) => z.active && z.fee !== '') ?? zones[0];
    if (!src) return;
    if (!window.confirm(`تطبّق أرقام ${src.name_ar} على كل المحافظات؟`)) return;
    setZones((zs) => zs.map((z) => ({ ...z, active: true, fee: src.fee, free_over: src.free_over, eta_text: src.eta_text })));
    setDirty(true);
  };

  const save = async () => {
    for (const z of zones) {
      if (!z.active) continue;
      const fee = Number(z.fee);
      if (z.fee.trim() === '' || !(fee >= 0 && fee <= 5000)) {
        toast({ title: `اكتب سعر التوصيل في ${z.name_ar}`, description: 'رقم بين 0 و 5000 (اكتب 0 لو التوصيل مجاني).', variant: 'destructive' });
        return;
      }
      if (z.free_over.trim() !== '' && !(Number(z.free_over) > 0)) {
        toast({ title: `رقم التوصيل المجاني غير صحيح في ${z.name_ar}`, variant: 'destructive' });
        return;
      }
    }
    setSaving(true);
    const { error } = await supabase.rpc('shop_set_delivery_zones', {
      p_zones: zones.map((z) => ({
        gov_id: z.gov_id,
        active: z.active,
        fee: z.active ? Number(z.fee) : 0,
        free_over: z.active && z.free_over.trim() !== '' ? Number(z.free_over) : null,
        eta_text: z.active ? z.eta_text.trim() : '',
      })),
    });
    setSaving(false);
    if (error) {
      toast({ title: 'تعذر الحفظ', description: errMsg(error), variant: 'destructive' });
      return;
    }
    toast({ title: 'تم حفظ أسعار التوصيل' });
    setDirty(false);
  };

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Truck className="h-5 w-5 text-primary" />
        <p className="min-w-[240px] flex-1 text-sm text-muted-foreground">
          حدّد لكل محافظة سعر التوصيل، والتوصيل المجاني لو الطلب فوق مبلغ معيّن (سيبه فاضي لو مفيش)، ومدة التوصيل. أي محافظة مش مفعّلة
          العميل مش هيقدر يطلب منك منها.
        </p>
        <Button variant="outline" onClick={applyToAll}>
          <Copy className="h-4 w-4" />
          تطبيق على الكل
        </Button>
        <Button onClick={save} disabled={saving || !dirty}>
          <Save className="h-4 w-4" />
          {saving ? 'جاري الحفظ...' : 'حفظ'}
        </Button>
      </Card>

      <Card className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>المحافظة</TableHead>
              <TableHead>بوصّل؟</TableHead>
              <TableHead>سعر التوصيل (ج.م)</TableHead>
              <TableHead>مجاني فوق (ج.م)</TableHead>
              <TableHead>مدة التوصيل</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {zones.map((z) => (
              <TableRow key={z.gov_id} className={z.active ? '' : 'opacity-60'}>
                <TableCell className="font-medium">{z.name_ar}</TableCell>
                <TableCell>
                  <Switch checked={z.active} onCheckedChange={(v) => patch(z.gov_id, { active: v })} />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} max={5000} dir="ltr" className="w-28" disabled={!z.active} value={z.fee} onChange={(e) => patch(z.gov_id, { fee: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} dir="ltr" className="w-32" disabled={!z.active} placeholder="—" value={z.free_over} onChange={(e) => patch(z.gov_id, { free_over: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Input maxLength={60} className="w-44" disabled={!z.active} placeholder="مثلًا: يومين" value={z.eta_text} onChange={(e) => patch(z.gov_id, { eta_text: e.target.value })} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
