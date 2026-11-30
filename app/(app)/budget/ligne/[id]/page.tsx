import Link from 'next/link';
import { notFound } from 'next/navigation';
import BudgetForm from '@/components/BudgetForm';
import { IconBack } from '@/components/Icons';
import { requireAdmin } from '@/lib/auth';
import { bookableItems, loadBudget } from '@/lib/budget';

export const dynamic = 'force-dynamic';

export default async function EditBudgetLine({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ rows, rate }, items] = await Promise.all([loadBudget(), bookableItems()]);
  const row = rows.find(r => r.id === id);
  if (!row) notFound();
  return (
    <div className="detail">
      <Link className="back" href="/budget"><IconBack /> Budget</Link>
      <h1>{row.label}</h1>
      <BudgetForm line={row} row={row} rate={rate} items={items} />
    </div>
  );
}
