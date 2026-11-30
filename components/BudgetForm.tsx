import { deleteBudgetLine, saveBudgetLine } from '@/app/actions/budget';
import { BUDGET_CATS, type BudgetLine } from '@/lib/budget';

export default function BudgetForm({ line, items }: { line?: BudgetLine; items: { id: string; title: string; price: string }[] }) {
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
          <label className="field">Réservation liée (son prix compte dès qu’elle est « Terminé »)
            <select className="input" name="item_id" defaultValue={line?.item_id ?? ''}>
              <option value="">Aucune</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.title}{i.price ? ` · ${i.price}` : ''}</option>)}
            </select>
          </label>
          <label className="field">Montant réel saisi à la main, en € (prioritaire)<input className="input" name="actual" inputMode="decimal" defaultValue={line?.actual ?? ''} placeholder="Ex. : carburant après le voyage" /></label>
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
