import Link from 'next/link';
import BudgetForm from '@/components/BudgetForm';
import { IconBack } from '@/components/Icons';
import { requireAdmin } from '@/lib/auth';
import { bookableItems } from '@/lib/budget';

export const dynamic = 'force-dynamic';

export default async function NewBudgetLine() {
  await requireAdmin();
  return (
    <div className="detail">
      <Link className="back" href="/budget"><IconBack /> Budget</Link>
      <h1>Nouvelle ligne de budget</h1>
      <BudgetForm items={await bookableItems()} />
    </div>
  );
}
