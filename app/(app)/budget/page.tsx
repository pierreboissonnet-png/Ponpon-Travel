import Link from 'next/link';
import { saveRate } from '@/app/actions/budget';
import { requireAdmin } from '@/lib/auth';
import { BUDGET_CATS, COUPLES, fmt, loadBudget, PAY_LABEL, signed, TRAVELLERS, type BudgetRow } from '@/lib/budget';

export const dynamic = 'force-dynamic';

/** categorical slots (validated on the dark surface), fixed per category */
const CAT_COLOR: Record<string, string> = { 'Transport': 'var(--s1)', 'Hébergement': 'var(--s2)', 'Distilleries & dégustations': 'var(--s3)', 'Repas': 'var(--s4)', 'Autre': 'var(--s5)' };
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

export default async function BudgetPage() {
  await requireAdmin();
  const { rows, rate } = await loadBudget();
  const cats = [...BUDGET_CATS, ...[...new Set(rows.map(r => r.category))].filter(c => !BUDGET_CATS.includes(c))]
    .map(c => {
      const L = rows.filter(r => r.category === c);
      const planned = sum(L, 'planned'), forecast = sum(L, 'forecast'), real = sum(L.filter(r => r.state === 'reel'), 'forecast');
      return { c, L, planned, forecast, real, gap: forecast - planned };
    }).filter(x => x.L.length);
  const planned = sum(rows, 'planned'), forecast = sum(rows, 'forecast');
  const real = sum(rows.filter(r => r.state === 'reel'), 'forecast');
  const gap = forecast - planned;
  const paid = rows.reduce((t, r) => t + r.paid, 0);
  const maxGap = Math.max(1, ...cats.map(x => Math.abs(x.gap)));

  return (
    <>
      <div className="page-head">
        <p className="eyebrow">Réservé aux organisateurs</p>
        <h1>Budget</h1>
        <p>Le budget prévisionnel de novembre 2026 comparé aux coûts réels. Une ligne passe en « réel » dès que la réservation liée est terminée, ou quand un montant est saisi à la main.</p>
      </div>

      <section className="kpis" aria-label="Chiffres clés">
        <div className="kpi"><span>Budget prévu</span><b>{fmt(planned)}</b><small>{fmt(planned / TRAVELLERS)} par personne</small></div>
        <div className="kpi"><span>Prévision actuelle</span><b>{fmt(forecast)}</b><small>{fmt(forecast / COUPLES)} par couple · {fmt(forecast / TRAVELLERS)} par personne</small></div>
        <div className={`kpi ${gap > 0.5 ? 'over' : gap < -0.5 ? 'under' : ''}`}>
          <span>Écart vs prévisionnel</span>
          <b>{signed(gap)}</b>
          <small>{gap > 0.5 ? `▲ ${pct(gap, planned)} % au-dessus du budget` : gap < -0.5 ? `▼ ${pct(-gap, planned)} % sous le budget` : 'Dans le budget'}</small>
        </div>
        <div className="kpi"><span>Déjà réservé</span><b>{fmt(real)}</b><small>{pct(real, forecast)} % de la prévision · reste {fmt(forecast - real)} estimés</small></div>
        <div className="kpi"><span>Déjà payé</span><b>{fmt(paid)}</b><small>Reste à payer : {fmt(forecast - paid)} · {rows.filter(r => r.payment_status === 'partiel').length} paiement(s) partiel(s)</small></div>
      </section>

      <section className="section">
        <h2>Écart par poste</h2>
        <p className="small muted">Prévision actuelle moins budget prévu. À droite, au-dessus du budget ; à gauche, en dessous.</p>
        <div className="dv" role="img" aria-label={'Écart par poste : ' + cats.map(x => `${x.c} ${signed(x.gap)}`).join(', ')}>
          {cats.map(x => {
            const w = `${(Math.abs(x.gap) / maxGap) * 100}%`;
            const tip = `${x.c} : prévu ${fmt(x.planned)}, prévision ${fmt(x.forecast)}, écart ${signed(x.gap)}`;
            return (
              <div className="dv-row" key={x.c} title={tip}>
                <span className="dv-label">{x.c}</span>
                <span className="dv-half left">{x.gap < -0.5 && <i className="dv-bar under" style={{ width: w }} />}</span>
                <span className="dv-half right">{x.gap > 0.5 && <i className="dv-bar over" style={{ width: w }} />}</span>
                <span className="dv-val">{signed(x.gap)}</span>
              </div>
            );
          })}
        </div>
        <p className="dv-legend small"><span><i className="sw under" /> Sous le budget</span><span><i className="sw over" /> Au-dessus du budget</span></p>
      </section>

      <section className="section">
        <h2>Répartition de la prévision</h2>
        <div className="stack" role="img" aria-label={'Répartition : ' + cats.map(x => `${x.c} ${pct(x.forecast, forecast)} %`).join(', ')}>
          {cats.filter(x => x.forecast > 0).map(x => <i key={x.c} style={{ flexGrow: x.forecast, background: CAT_COLOR[x.c] ?? 'var(--s5)' }} title={`${x.c} : ${fmt(x.forecast)} (${pct(x.forecast, forecast)} %)`} />)}
        </div>
        <ul className="stack-legend">
          {cats.map(x => (
            <li key={x.c}><i style={{ background: CAT_COLOR[x.c] ?? 'var(--s5)' }} /><span>{x.c}</span><b>{fmt(x.forecast)}</b><em>{pct(x.forecast, forecast)} %</em></li>
          ))}
        </ul>
      </section>

      <section className="section">
        <div className="spread"><h2>Détail par poste</h2><Link className="btn small primary" href="/budget/ligne/nouvelle">+ Ajouter une ligne</Link></div>
        {cats.map(x => (
          <div key={x.c} className="bcat">
            <div className="bcat-head">
              <span><i className="sw" style={{ background: CAT_COLOR[x.c] ?? 'var(--s5)' }} /> {x.c}</span>
              <span className="small">Prévu {fmt(x.planned)} · Prévision <b>{fmt(x.forecast)}</b> · <span className={x.gap > 0.5 ? 'txt-over' : x.gap < -0.5 ? 'txt-under' : ''}>{signed(x.gap)}</span></span>
            </div>
            {x.L.map(r => <Line key={r.id} r={r} />)}
          </div>
        ))}
        <p className="dim small">Les montants en livres sont convertis au taux de 1 £ = {rate.toLocaleString('fr-FR')} €. « Réel » : tarif d’une réservation terminée (fiche Préparatifs) ou montant saisi à la main ; « Prévu » : montant du budget initial.</p>
        <form action={saveRate} className="row">
          <label className="field" style={{ maxWidth: 220 }}>Taux 1 £ en €<input className="input" name="rate" inputMode="decimal" defaultValue={String(rate)} /></label>
          <button className="btn small" style={{ alignSelf: 'end', marginBottom: 4 }}>Mettre à jour</button>
        </form>
      </section>
    </>
  );
}

function sum(L: BudgetRow[], k: 'planned' | 'forecast') { return L.reduce((s, r) => s + (r[k] || 0), 0); }

function Line({ r }: { r: BudgetRow }) {
  const g = r.forecast - r.planned;
  return (
    <Link href={`/budget/ligne/${r.id}`} className="bline">
      <span className="bl-main">
        <b>{r.label}</b>
        <small className="dim">
          {[
            r.unit_price != null && r.qty != null ? `${fmt(r.unit_price, '€', r.unit_price % 1 ? 2 : 0)} × ${r.qty} ${r.unit ?? ''}`.trim() : null,
            r.source === 'reservation' ? `tarif de la réservation : ${r.itemPrice}` : r.source === 'manuel' ? 'montant saisi à la main' : r.comment,
          ].filter(Boolean).join(' · ')}
        </small>
      </span>
      <span className="bl-num"><small>Prévu</small>{fmt(r.planned)}</span>
      <span className="bl-num"><small>{r.state === 'reel' ? 'Réel' : 'Prévision'}</small>{fmt(r.forecast)}</span>
      <span className={`bl-num ${g > 0.5 ? 'txt-over' : g < -0.5 ? 'txt-under' : ''}`}><small>Écart</small>{signed(g)}</span>
      <span className="bl-chips">
        <span className={`chip ${r.state === 'reel' ? 's-termine' : ''}`}>{r.state === 'reel' ? 'Réel' : 'Prévu'}</span>
        <span className={`chip pay-${r.payment_status}`} title={r.payment_status === 'partiel' ? `${fmt(r.paid)} payés` : undefined}>{r.payment_status === 'partiel' ? `Partiel · ${fmt(r.paid)}` : PAY_LABEL[r.payment_status]}</span>
      </span>
    </Link>
  );
}
