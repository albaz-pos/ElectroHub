import { NextResponse } from 'next/server';
import { AuthFail, audit, requireAdmin, type AdminCtx } from '@/lib/server/admin-auth';

// Save as app/api/admin/shop-delete/route.ts
// Deletes a shop, its products (offers), its delivery settings and its login. Refused when the shop already has orders.
export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let ctx: AdminCtx;
  try {
    ctx = await requireAdmin(request);
  } catch (e) {
    if (e instanceof AuthFail) return fail(e.message, e.status);
    return fail('غير مصرح', 401);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail('بيانات غير صالحة', 400);
  }
  const shopId = String(body.shop_id ?? '');
  const confirmName = String(body.confirm_name ?? '').trim();
  if (!UUID_RE.test(shopId)) return fail('المحل غير محدد', 400);

  const { data: shop } = await ctx.db.from('shops').select('name').eq('id', shopId).maybeSingle();
  if (!shop) return fail('المحل غير موجود', 404);
  if (confirmName !== String(shop.name).trim()) return fail('اسم المحل المكتوب مش مطابق', 400);

  const { data, error } = await ctx.db.rpc('admin_delete_shop_tx', { p_shop: shopId });
  if (error) {
    if (String(error.message).includes('HAS_ORDERS')) {
      return fail('المحل ده عليه طلبات سابقة ومينفعش يتمسح (سجل العمولة والطلبات). عطّله من زرار "شغال" بدل المسح.', 409);
    }
    console.error('shop-delete', error.code);
    return fail('تعذر مسح المحل. عطّله بدل المسح.', 400);
  }

  // the shop's login(s)
  const userIds: string[] = (data as { user_ids?: string[] } | null)?.user_ids ?? [];
  for (const id of userIds) await ctx.db.auth.admin.deleteUser(id);

  await audit(ctx, 'shop.delete', shopId, { name: shop.name, logins: userIds.length });
  return NextResponse.json({ ok: true });
}
