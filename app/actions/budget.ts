'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? '').trim(); return v === '' ? null : v; };
const num = (f: FormData, k: string) => { const v = str(f, k); if (v == null) return null; const n = Number(v.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

export async function saveBudgetLine(form: FormData) {
  await requireAdmin();
  const id = str(form, 'id');
  const unit_price = num(form, 'unit_price'), qty = num(form, 'qty');
  let planned = num(form, 'planned');
  if (planned == null && unit_price != null) planned = Math.round(unit_price * (qty ?? 1) * 100) / 100;
  const row = {
    category: str(form, 'category') || 'Autre',
    label: str(form, 'label') || 'Sans titre',
    unit_price, qty, unit: str(form, 'unit'),
    planned: planned ?? 0,
    actual: num(form, 'actual'),
    comment: str(form, 'comment'),
    item_id: str(form, 'item_id'),
    payment_status: ['a_payer', 'partiel', 'paye'].includes(String(form.get('payment_status'))) ? String(form.get('payment_status')) : 'a_payer',
    paid_amount: String(form.get('payment_status')) === 'partiel' ? num(form, 'paid_amount') : null,
    updated_at: new Date().toISOString(),
  };
  if (id) await db().from('budget_lines').update(row).eq('id', id);
  else {
    const { data: last } = await db().from('budget_lines').select('sort').order('sort', { ascending: false }).limit(1).maybeSingle();
    await db().from('budget_lines').insert({ ...row, sort: (last?.sort ?? 0) + 1 });
  }
  revalidatePath('/budget');
  redirect('/budget');
}

export async function deleteBudgetLine(form: FormData) {
  await requireAdmin();
  const id = str(form, 'id');
  if (id) await db().from('budget_lines').delete().eq('id', id);
  revalidatePath('/budget');
  redirect('/budget');
}

export async function saveRate(form: FormData) {
  await requireAdmin();
  const r = num(form, 'rate');
  if (r && r > 0.5 && r < 3) await db().from('app_config').upsert({ key: 'gbp_eur', value: { rate: r } });
  revalidatePath('/budget');
}
