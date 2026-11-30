import { deleteBudgetLine, saveBudgetLine } from '@/app/actions/budget';
import Link from 'next/link';
import { BUDGET_CATS, fmt, PAY_LABEL, type BudgetRow, type PayStatus } from '@/lib/budget';

type Bookable = { id: string; title: string; price: string; done: boolean };

/** Where the amount of the line comes from, in plain words */
function Origin({ row, rate }: { row: BudgetRow; rate: number }) {
  const eur = (n: number) => fmt(n, '€', n % 1 ? 2 : 0);
  if (row.source === 'manuel') return <p className="small">Montant retenu : <b>{eur(row.forecast)}</b>, saisi à la main ci-dessous. Il passe avant le prix de la réservation liée{row.itemPrice ? ` (${row.itemPrice})` : ''}. Videz le champ pour revenir au prix de la réservation.</p>;
  if (!row.item_id || !row.itemTitle) return <p className="small">Aucune réservation liée : la ligne compte le budget prévu ({eur(row.planned)}) tant qu’aucun montant réel n’est saisi.</p>;
  const conv = row.itemPrice?.endsWith('£') && row.itemEur != null ? ` soit ${eur(row.itemEur)} au taux de 1 £ = ${rate.toLocaleString('fr-FR')} €` : '';
  return (
    <p className="small">
      Le montant vient du champ <b>Tarif</b> de la fiche <Link href={`/fiche/${row.item_id}`} style={{ color: 'var(--brass-2)', textDecoration: 'underline' }}>« {row.itemTitle} »</Link> (onglet Préparatifs) : <b>{row.itemPrice ?? 'pas de tarif renseigné'}</b>{conv}.{' '}
      {row.source === 'reservation' ? 'Cette réservation est « Terminé » : ce prix compte comme coût réel.' : row.itemPrice ? 'Cette réservation n’est pas encore « Terminé » : la ligne compte encore le budget prévu.' : 'Renseignez le tarif dans la fiche pour qu’il soit pris en compte.'}
    </p>
  );
}

export default function BudgetForm({ line, row, rate, items }: { line?: BudgetRow; row?: BudgetRow; rate?: number; items: Bookable[] }) {
  return (
    <>
      <form action={saveBudgetLine} className="form">
        {line && <input type="hidden" name="id" value={line.id} />}
        <fieldset>
          <legend>Poste</legend>
          <div className="grid2">
            <label className="field">Catégorie
              <input className="input" name="category" list="bcats" defaultValue={line?.category ?? 'Transport'} required />
              <datalist id="bcats">{BUDGET_CATS.map(c => <option key={c} value={c} />)}</datalist>
            </label>
            <label className="field">Libellé<input className="input" name="label" defaultValue={line?.label ?? ''} required /></label>
          </div>
          <label className="field">Commentaire<input className="input" name="comment" defaultValue={line?.comment ?? ''} /></label>
        </fieldset>
        <fieldset>
          <legend>Budget prévu (€)</legend>
          <div className="grid2">
            <label className="field">Prix unitaire<input className="input" name="unit_price" inputMode="decimal" defaultValue={line?.unit_price ?? ''} /></label>
            <label className="field">Quantité<input className="input" name="qty" inputMode="decimal" defaultValue={line?.qty ?? ''} /></label>
            <label className="field">Unité<input className="input" name="unit" defaultValue={line?.unit ?? ''} placeholder="pers., forfait, chambres" /></label>
          </div>
          <label className="field">Total prévu (vide = prix × quantité)<input className="input" name="planned" inputMode="decimal" defaultValue={line?.planned ?? ''} /></label>
        </fieldset>
        <fieldset>
          <legend>Coût réel</legend>
          {row && rate && <div className="origin"><Origin row={row} rate={rate} /></div>}
          <label className="field">Réservation liée (fiche de l’onglet Préparatifs dont le tarif sert de coût réel)
            <select className="input" name="item_id" defaultValue={line?.item_id ?? ''}>
              <option value="">Aucune</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.title} — tarif : {i.price || 'non renseigné'}{i.done ? ' (terminé)' : ''}</option>)}
            </select>
          </label>
          <label className="field">Montant réel saisi à la main, en € (prioritaire sur la réservation)<input className="input" name="actual" inputMode="decimal" defaultValue={line?.actual ?? ''} placeholder="Ex. : carburant après le voyage" /></label>
        </fieldset>
        <fieldset>
          <legend>Paiement</legend>
          <div className="seg3" role="radiogroup" aria-label="État du paiement">
            {(Object.keys(PAY_LABEL) as PayStatus[]).map(k => (
              <label key={k} className={`p-${k}`}><input type="radio" name="payment_status" value={k} defaultChecked={(line?.payment_status ?? 'a_payer') === k} />{PAY_LABEL[k]}</label>
            ))}
          </div>
          <label className="field pay-partial">Montant déjà payé, en €<input className="input" name="paid_amount" inputMode="decimal" defaultValue={line?.paid_amount ?? ''} /></label>
        </fieldset>
        <div className="row"><button className="btn primary">Enregistrer</button></div>
      </form>
      {line && (
        <form action={deleteBudgetLine} style={{ marginTop: 22 }}>
          <input type="hidden" name="id" value={line.id} />
          <button className="btn danger small">Supprimer cette ligne</button>
        </form>
      )}
    </>
  );
}
