import 'server-only';
import { db } from './db';
import { isAdmin, type Booking, type Item, type Member } from './types';

const PUBLIC_COLS = 'id,kind,category,title,summary,details,day,start_time,end_time,location,address,phone,link,due_date,due_time,due_note,need_date,remind_offsets,status,done_at,guest_visible,sort,booking_item_id';
const ADMIN_COLS = PUBLIC_COLS + ',price_amount,price_currency,price_note,booking_ref,private_note';

/** Select builder that never returns prices or private fields to guests. */
export function itemsQuery(m: Member) {
  const q = db().from('items').select(isAdmin(m.role) ? ADMIN_COLS : PUBLIC_COLS);
  return isAdmin(m.role) ? q : q.eq('guest_visible', true);
}

export async function getItem(m: Member, id: string): Promise<Item | null> {
  const { data } = await itemsQuery(m).eq('id', id).maybeSingle();
  if (!data) return null;
  return (await withBookings(m, [data as unknown as Item]))[0];
}

/**
 * Adds to each activity the booking task it depends on, so that ticking or editing the task in
 * Préparatifs shows on the programme. Guests only receive the booking status.
 */
export async function withBookings(m: Member, items: Item[]): Promise<Item[]> {
  const ids = [...new Set(items.map(i => i.booking_item_id).filter(Boolean))] as string[];
  if (!ids.length) return items;
  const admin = isAdmin(m.role);
  const { data } = await db().from('items')
    .select(admin ? 'id,status,title,due_date,due_time,due_note,price_amount,price_currency,price_note,booking_ref,private_note' : 'id,status')
    .in('id', ids);
  const map = new Map(((data ?? []) as unknown as Booking[]).map(b => [b.id, b]));
  return items.map(i => ({ ...i, booking: i.booking_item_id ? map.get(i.booking_item_id) ?? null : null }));
}

/** Price shown for an item: the booking task's price wins over the activity's own estimate. */
export function effectivePrice(it: Item) {
  const b = it.booking;
  return b && b.price_amount != null ? formatPrice({ ...it, price_amount: b.price_amount, price_currency: b.price_currency }) : formatPrice(it);
}

/** Activities fed by a booking task (shown on the task's sheet) */
export async function activitiesFor(taskId: string) {
  const { data } = await db().from('items').select('id,title,day,start_time').eq('booking_item_id', taskId).order('day').order('start_time');
  return (data ?? []) as { id: string; title: string; day: string | null; start_time: string | null }[];
}

export function formatPrice(it: Item) {
  if (it.price_amount == null) return null;
  const n = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(it.price_amount));
  return it.price_currency === '£' ? `${n} £` : `${n} ${it.price_currency || '€'}`;
}

export const CATEGORIES = ['Administratif', 'Avion', 'Vol', 'Aéroport', 'Voiture', 'Déplacement', 'Taxi', 'Hôtel', 'Restaurant', 'Bar', 'Visite', 'Autre'];
