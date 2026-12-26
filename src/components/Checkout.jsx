import React, { useEffect, useState } from 'react';
import { Check, Gift, Lock, MessageCircle, Minus, Plus, Trash2, Truck } from 'lucide-react';
import { FREE_DELIVERY, WHATSAPP, sumBag } from '../data/products';
import { money, useApp } from '../i18n';
import { paymentStatus, startCheckout } from '../lib/stripe';
import Tinted from './Tinted';
import WhatsApp from './WhatsApp';

// The bag and payment page. With a Stripe key the button opens Stripe; without one it sends the bag on WhatsApp.
export default function Checkout({ cart, receipt, onLeave, onUpdateQty, onRemoveItem }) {
  const { t, lang, currency, price } = useApp();
  const [gift, setGift] = useState(false);
  const [f, setF] = useState({ recipient: '', note: '', hidePrices: true });
  const [live, setLive] = useState(null); // null while we ask the server
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const { subtotal, delivery, total } = sumBag(cart);
  const aed = (v) => money(v, 'AED', lang);

  useEffect(() => { paymentStatus().then((s) => setLive(!!s.payments)); }, []);
  // Safari and Chrome can restore this page from memory when someone presses back on Stripe
  useEffect(() => { const on = (e) => { if (e.persisted) setLoading(false); }; window.addEventListener('pageshow', on); return () => window.removeEventListener('pageshow', on); }, []);

  const label = (i) => (i.type === 'stand' ? t.standName : i.type === 'disc' ? t.discFor(t.device[i.size].name) : i.type === 'pod' ? t.podItem(t.device[i.size].name) : t.device[i.size].name);
  const comma = lang === 'ar' ? '، ' : ', ';
  const message = () => {
    const lines = cart.map((i) => `• ${i.qty} × ${label(i)}${i.scents.length ? `: ${i.scents.map((s) => (s.mix ? `${s.name[lang]} (${s.notes[lang]})` : s.name[lang])).join(comma)}` : ''}${i.engrave ? `${comma}${t.engraved(i.engrave)}` : ''}`);
    if (gift) { lines.push(`• ${t.waGift(f.recipient.trim())}`); if (f.note.trim()) lines.push(`• ${t.waCard(f.note.trim())}`); }
    return t.waBag(lines.join('\n'), aed(total));
  };
  const pay = async (e) => {
    e.preventDefault(); setErr('');
    if (!live) { window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message())}`, '_blank', 'noopener'); return; }
    setLoading(true);
    try { const { url } = await startCheckout({ cart, gift: gift ? f : null, lang }); location.assign(url); }
    catch (x) { setErr(x.message.startsWith('bag') ? t.badBag : t.fail); setLoading(false); }
  };

  if (receipt) {
    const ok = !receipt.loading && !receipt.missing;
    return (
      <main className="pay"><div className="pay-note" aria-live="polite">
        {ok && <span className="tick"><Check size={34} strokeWidth={2.5} /></span>}
        <h1>{receipt.loading ? t.placing : ok ? t.placed : t.checkout}</h1>
        {!receipt.loading && <>
          <p>{receipt.missing ? t.noOrder : receipt.pending ? t.waiting : t.done(aed(receipt.total))}</p>
          {receipt.ref && <p className="ref">{t.orderNo} <b dir="ltr">{receipt.ref}</b></p>}
          <a className="btn" href="#/catalog" onClick={onLeave}>{t.back}</a>
          <WhatsApp className="link" order={receipt.ref} />
        </>}
      </div></main>
    );
  }
  if (!cart.length) return <main className="pay"><div className="pay-note"><h1>{t.yourBag}</h1><p>{t.empty}</p><a className="btn" href="#/catalog">{t.choose}</a></div></main>;

  const sum = (v) => money(v, currency, lang, true); // always two decimals here, so the prices line up
  const what = (i) => <>
    {i.scents[0] && <span>{(i.free ? i.scents.slice(0, 1) : i.scents).map((x) => x.name[lang]).join(comma)}</span>}
    {i.free && i.scents.length > 1 && <span><em>{t.free}</em> {i.scents.slice(1).map((x) => x.name[lang]).join(comma)}</span>}
    {i.engrave && <span>{t.engraved(i.engrave)}</span>}
  </>;
  return (
    <main className="pay">
      <form onSubmit={pay}>
        <header><h1>{t.checkout}</h1><a className="link" href="#/catalog">{t.keep}</a></header>

        <div className="pay-main">
          <ul className="bag">
            {cart.map((i) => (
              <li key={i.id}>
                <span className="thumb" style={{ background: i.scents[0] ? `radial-gradient(${i.scents[0].glow}, ${i.scents[0].deep})` : '#e9d9c0' }}>{i.type === 'stand' ? <img src={`/images/stand${lang === 'ar' ? '-ar' : ''}.webp`} alt="" /> : i.type === 'disc' ? <img src="/images/disc.webp" alt="" /> : <Tinted kind={i.type === 'pod' ? 'pod' : i.size} oil={i.scents[0].oil} />}</span>
                <div className="what"><b>{label(i)}</b>{what(i)}</div>
                <div className="end"><b>{sum(i.priceAed * i.qty)}</b><span className="count-box">
                  <button type="button" aria-label={i.qty > 1 ? t.less(label(i)) : t.removeItem(label(i))} onClick={() => (i.qty > 1 ? onUpdateQty(i.id, -1) : onRemoveItem(i.id))}>{i.qty > 1 ? <Minus size={18} /> : <Trash2 size={18} />}</button>
                  {!i.free && <><span>{i.qty}</span><button type="button" aria-label={t.plus(label(i))} onClick={() => onUpdateQty(i.id, 1)}><Plus size={18} /></button></>}
                </span></div>
              </li>
            ))}
          </ul>

          <div className="gift-box">
            <label className="check"><Gift size={21} aria-hidden="true" /><span>{t.wrap}</span><input type="checkbox" role="switch" checked={gift} onChange={(e) => setGift(e.target.checked)} /></label>
            {gift && <div className="stack">
              <label className="field"><span>{t.who}</span><input value={f.recipient} maxLength={120} dir="auto" autoComplete="off" onChange={(e) => setF({ ...f, recipient: e.target.value })} /></label>
              <label className="field"><span>{t.card}</span><textarea rows={3} maxLength={480} dir="auto" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
              {live && <label className="check"><span>{t.hide}</span><input type="checkbox" role="switch" checked={f.hidePrices} onChange={(e) => setF({ ...f, hidePrices: e.target.checked })} /></label>}
            </div>}
          </div>
        </div>

        <aside className="pay-side">
          <dl className="sums">
            <div><dt>{t.subtotal}</dt><dd>{sum(subtotal)}</dd></div>
            <div><dt>{t.deliveryH}</dt><dd>{delivery ? sum(delivery) : t.freeShip}</dd></div>
          </dl>
          {delivery > 0 && <p className="to-free">{t.toFree(sum(FREE_DELIVERY - subtotal))}</p>}
          <div className="pay-bar">
            {err && <p className="error" role="alert">{err}</p>}
            <p className="due"><span>{t.total}</span><strong>{sum(total)}</strong></p>
            <button type="submit" className="btn" disabled={loading || live === null}>{live === false ? <MessageCircle size={19} /> : <Lock size={18} />}{loading || live === null ? t.placing : live ? t.payNow : t.waPay}</button>
          </div>
          <ul className="next">
            <li>{live === false ? <MessageCircle size={19} aria-hidden="true" /> : <Lock size={19} aria-hidden="true" />}<span>{live === false ? t.waPayText : t.secure}{currency !== 'AED' && ` ${t.inAed(money(total, 'AED', lang, true))}`}</span></li>
            <li><Truck size={19} aria-hidden="true" /><span>{t.within}</span></li>
          </ul>
          {live && <WhatsApp className="link" />}
        </aside>
      </form>
    </main>
  );
}
