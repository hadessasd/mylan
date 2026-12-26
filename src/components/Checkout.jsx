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
  const aed = (v) => money(v, 'AED', lang), count = cart.reduce((n, i) => n + i.qty, 0);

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

  const button = <button type="submit" className="btn" disabled={loading || live === null}>{live === false ? <MessageCircle size={18} /> : <Lock size={17} />}{loading ? t.placing : live === false ? t.waPay : t.pay(price(total))}</button>;
  return (
    <main className="pay">
      <form onSubmit={pay}>
        <header><h1>{t.checkout}</h1><a className="link" href="#/catalog">{t.keep}</a></header>

        <div className="pay-main">
          <p className="ship" style={{ '--k': `${Math.min(100, (subtotal / FREE_DELIVERY) * 100)}%` }}><Truck size={20} aria-hidden="true" /><span>{delivery ? t.toFree(price(+(FREE_DELIVERY - subtotal).toFixed(2))) : t.gotFree}</span><i aria-hidden="true" /></p>

          <ul className="bag">
            {cart.map((i) => (
              <li key={i.id}>
                <span className="thumb" style={{ background: i.scents[0] ? `radial-gradient(${i.scents[0].glow}, ${i.scents[0].deep})` : '#e9d9c0' }}>{i.type === 'stand' ? <img className="stand-img" src={`/images/stand${lang === 'ar' ? '-ar' : ''}.webp`} alt="" /> : i.type === 'disc' ? <img src="/images/disc.webp" alt="" /> : <Tinted kind={i.type === 'pod' ? 'pod' : i.size} oil={i.scents[0].oil} />}</span>
                <div className="what">
                  <b>{label(i)}</b>
                  <div className="in">{i.scents.map((s, k) => <span key={k}><i style={{ background: s.oil }} /><span>{s.name[lang]}</span>{i.free && k > 0 && <em>{t.free}</em>}</span>)}
                  {i.engrave && <span>{t.engraved(i.engrave)}</span>}</div>
                </div>
                <b className="cost">{price(+(i.priceAed * i.qty).toFixed(2))}</b>
                <div className="qty">
                  {!i.free && <span className="count-box">
                    <button type="button" aria-label={t.less(label(i))} onClick={() => onUpdateQty(i.id, -1)}><Minus size={18} /></button>
                    <span>{i.qty}</span>
                    <button type="button" aria-label={t.plus(label(i))} onClick={() => onUpdateQty(i.id, 1)}><Plus size={18} /></button>
                  </span>}
                  <button type="button" className="bin" aria-label={t.removeItem(label(i))} onClick={() => onRemoveItem(i.id)}><Trash2 size={19} /></button>
                </div>
              </li>
            ))}
          </ul>

          <fieldset className="gift-box" data-on={gift}>
            <label className="check"><Gift size={22} aria-hidden="true" /><span><b>{t.giftH}</b>{t.wrap}</span><input type="checkbox" role="switch" checked={gift} onChange={(e) => setGift(e.target.checked)} /></label>
            {gift && <div className="stack">
              <label className="field"><span>{t.who}</span><input value={f.recipient} maxLength={120} dir="auto" autoComplete="off" onChange={(e) => setF({ ...f, recipient: e.target.value })} /></label>
              <label className="field"><span>{t.card}</span><textarea rows={3} maxLength={480} dir="auto" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
              {live && <label className="check"><span>{t.hide}</span><input type="checkbox" role="switch" checked={f.hidePrices} onChange={(e) => setF({ ...f, hidePrices: e.target.checked })} /></label>}
            </div>}
          </fieldset>
        </div>

        <aside className="pay-side">
          <h2>{t.sumH}</h2>
          <dl className="sums">
            <div><dt>{t.subtotal} <span>({t.items(count)})</span></dt><dd>{price(subtotal)}</dd></div>
            <div><dt>{t.deliveryH}</dt><dd>{delivery ? price(delivery) : t.freeShip}</dd></div>
            <div><dt>{t.total}</dt><dd>{price(total)}</dd></div>
          </dl>
          {live === false && <p className="test">{t.waPayText}</p>}
          {currency !== 'AED' && <p className="small">{t.inAed(aed(total))}</p>}
          {err && <p className="error" role="alert">{err}</p>}
          <div className="pay-bar"><div><strong>{price(total)}</strong><span>{delivery ? t.withShip : t.freeShipping}</span></div>{button}</div>
          <ul className="next">{(live === false ? [t.next[0], t.next[2]] : t.next).map(([h, x], i) => <li key={h}><b>{h}</b><span>{x}</span>{h === t.next[2][0] && live && <WhatsApp className="link" />}</li>)}</ul>
        </aside>
      </form>
    </main>
  );
}
