import Link from 'next/link';
import { notFound } from 'next/navigation';
import BudgetForm from '@/components/BudgetForm';
import { IconBack } from '@/components/Icons';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { bookableItems, type BudgetLine } from '@/lib/budget';

export const dynamic = 'force-dynamic';

export default async function EditBudgetLine({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await db().from('budget_lines').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  return (
    <div className="detail">
      <Link className="back" href="/budget"><IconBack /> Budget</Link>
      <h1>{data.label}</h1>
      <BudgetForm line={data as BudgetLine} items={await bookableItems()} />
    </div>
  );
}
