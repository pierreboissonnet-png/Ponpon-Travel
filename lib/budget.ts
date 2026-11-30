import 'server-only';
import { db } from './db';
import { formatPrice } from './items';
import type { Item } from './types';

export const BUDGET_CATS = ['Transport', 'Hébergement', 'Distilleries & dégustations', 'Repas', 'Autre'];
export const TRAVELLERS = 4, COUPLES = 2;

export interface BudgetLine {
  id: string; category: string; label: string; unit_price: number | null; qty: number | null; unit: string | null;
  planned: number; actual: number | null; comment: string | null; item_id: string | null; sort: number;
  payment_status: PayStatus; paid_amount: number | null;
}
export type PayStatus = 'a_payer' | 'partiel' | 'paye';
export const PAY_LABEL: Record<PayStatus, string> = { a_payer: 'À payer', partiel: 'Paiement partiel', paye: 'Paiement réalisé' };
export interface BudgetRow extends BudgetLine {
  /** real cost when known, otherwise the planned amount */
  forecast: number;
  state: 'reel' | 'prevu';
  source: 'manuel' | 'reservation' | 'budget';
  itemTitle: string | null;
  itemPrice: string | null;
  itemStatus: string | null;
  /** linked booking price converted to € (null without a price) */
  itemEur: number | null;
  /** € already paid */
  paid: number;
}

export async function gbpRate(): Promise<number> {
  const { data } = await db().from('app_config').select('value').eq('key', 'gbp_eur').maybeSingle();
  const r = Number((data?.value as { rate?: number } | undefined)?.rate);
  return r > 0 ? r : 1.195;
}

/** Budget lines with their real cost: typed by hand, or the price of the linked booking once it is done. */
export async function loadBudget() {
  const [{ data: lines }, rate] = await Promise.all([
    db().from('budget_lines').select('*').order('sort').order('created_at'),
    gbpRate(),
  ]);
  const ids = (lines ?? []).map(l => l.item_id).filter(Boolean) as string[];
  const { data: items } = ids.length
    ? await db().from('items').select('id,title,status,price_amount,price_currency').in('id', ids)
    : { data: [] as { id: string; title: string; status: string; price_amount: number | null; price_currency: string | null }[] };
  const rows: BudgetRow[] = (lines ?? []).map(raw => {
    const l = {
      ...raw, planned: Number(raw.planned), actual: raw.actual == null ? null : Number(raw.actual),
      unit_price: raw.unit_price == null ? null : Number(raw.unit_price), qty: raw.qty == null ? null : Number(raw.qty),
      payment_status: (raw.payment_status ?? 'a_payer') as PayStatus, paid_amount: raw.paid_amount == null ? null : Number(raw.paid_amount),
    } as BudgetLine;
    const it = items?.find(i => i.id === l.item_id);
    const itemEur = it?.price_amount != null ? round2(Number(it.price_amount) * (it.price_currency === '£' ? rate : 1)) : null;
    const itemPrice = it?.price_amount != null ? `${fmt(Number(it.price_amount), it.price_currency === '£' ? '£' : '€', Number(it.price_amount) % 1 ? 2 : 0)}` : null;
    const base = { itemTitle: it?.title ?? null, itemPrice, itemStatus: it?.status ?? null, itemEur };
    const r: Omit<BudgetRow, 'paid'> =
      l.actual != null ? { ...l, ...base, forecast: l.actual, state: 'reel', source: 'manuel' }
      : it && it.status === 'termine' && itemEur != null ? { ...l, ...base, forecast: itemEur, state: 'reel', source: 'reservation' }
      : { ...l, ...base, forecast: l.planned, state: 'prevu', source: 'budget' };
    const paid = l.payment_status === 'paye' ? r.forecast : l.payment_status === 'partiel' ? Math.min(l.paid_amount ?? 0, r.forecast) : 0;
    return { ...r, paid };
  });
  return { rows, rate };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
export function fmt(n: number, cur = '€', digits = 0) {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n) + ' ' + cur;
}
export function signed(n: number, digits = 0) {
  const s = fmt(Math.abs(n), '€', digits);
  return Math.round(n * 10 ** digits) === 0 ? '0 €' : (n > 0 ? '+' : '−') + s;
}

/** Preparation tasks a budget line can be linked to */
export async function bookableItems() {
  const { data } = await db().from('items').select('id,title,status,price_amount,price_currency,sort').eq('kind', 'tache').order('sort');
  return (data ?? []).map(i => ({ id: i.id as string, title: i.title as string, price: formatPrice(i as unknown as Item) ?? '', done: i.status === 'termine' }));
}
