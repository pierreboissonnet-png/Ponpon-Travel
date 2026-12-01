import ItemForm from '@/components/ItemForm';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function bookingTasks() {
  const { data } = await db().from('items').select('id,title').eq('kind', 'tache').order('sort');
  return (data ?? []) as { id: string; title: string }[];
}

export default async function NewItemPage({ searchParams }: { searchParams: Promise<{ type?: string; jour?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const kind = sp.type === 'tache' ? 'tache' : 'activite';
  const day = sp.jour && /^\d{4}-\d{2}-\d{2}$/.test(sp.jour) ? sp.jour : undefined;
  return (
    <div className="detail">
      <h1>{kind === 'tache' ? 'Nouvelle tâche' : 'Nouvelle activité'}</h1>
      <ItemForm kind={kind} day={day} tasks={await bookingTasks()} />
    </div>
  );
}
