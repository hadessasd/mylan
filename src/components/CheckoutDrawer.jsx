import React, { useEffect, useState } from 'react';
import { Lock, Minus, Plus, Trash2 } from 'lucide-react';
import { sumBag } from '../data/products';
import { money, useApp } from '../i18n';
import { paymentStatus, startCheckout } from '../lib/stripe';
import Dialog from './Dialog';
import Tinted from './Tinted';
import WhatsApp from './WhatsApp';

export default function CheckoutDrawer({ isOpen, onClose, cart, receipt, onUpdateQty, onRemoveItem, onOrdered }) {
  const { t, lang, currency, price } = useApp();
  const [gift, setGift] = useState(false);
  const [f, setF] = useState({ recipient: '', note: '', hidePrices: true });
  const [live, setLive] = useState(null); // null while we ask the server
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const { subtotal, delivery, total } = sumBag(cart);
  const aed = (v) => money(v, 'AED', lang);

  useEffect(() => { if (isOpen && !live) paymentStatus().then((s) => setLive(!!s.payments)); }, [isOpen]);
  // Safari and Chrome can restore this page from memory when someone presses back on Stripe
  useEffect(() => { const on = (e) => { if (e.persisted) setLoading(false); }; window.addEventListener('pageshow', on); return () => window.removeEventListener('pageshow', on); }, []);

  const pay = async (e) => {
    e.preventDefault(); setErr(''); setLoading(true);
    if (!live) { await new Promise((r) => setTimeout(r, 600)); setLoading(false); onOrdered({ practice: true, total }); return; }
    try { const { url } = await startCheckout({ cart, gift: gift ? f : null, lang }); location.assign(url); }
    catch (x) { setErr(x.message.startsWith('bag') ? t.badBag : t.fail); setLoading(false); }
  };

  const close = () => { setErr(''); onClose(); };
  const label = (i) => (i.type === 'stand' ? t.standName : i.type === 'disc' ? t.discFor(t.device[i.size].name) : i.type === 'pod' ? t.podItem(t.device[i.size].name) : t.device[i.size].name);

  return (
    <Dialog open={isOpen} onClose={close} title={receipt && !receipt.missing && !receipt.loading ? t.placed : t.yourBag} side>
      {receipt ? (
        <div className="stack" aria-live="polite">
          {receipt.loading ? <p>{t.placing}</p> : <>
            {receipt.ref && <p>{t.orderNo} <b dir="ltr">{receipt.ref}</b></p>}
            <p>{receipt.missing ? t.noOrder : receipt.practice ? t.doneTest(price(receipt.total)) : receipt.pending ? t.waiting : t.done(aed(receipt.total))}</p>
            <button type="button" className="btn" onClick={close}>{t.back}</button>
            {!receipt.practice && <WhatsApp className="link" order={receipt.ref} />}
          </>}
        </div>
      ) : cart.length === 0 ? (
        <div className="stack"><p>{t.empty}</p><a className="btn" href="#/catalog" onClick={close}>{t.choose}</a></div>
      ) : (
        <form className="stack" onSubmit={pay}>
          <ul className="bag">
            {cart.map((i) => (
              <li key={i.id}>
                <span className="thumb" style={{ background: i.scents[0] ? `radial-gradient(${i.scents[0].glow}, ${i.scents[0].deep})` : '#e9d9c0' }}>{i.type === 'stand' ? <img className="stand-img" src={`/images/stand${lang === 'ar' ? '-ar' : ''}.webp`} alt="" /> : i.type === 'disc' ? <img src="/images/disc.webp" alt="" /> : <Tinted kind={i.type === 'pod' ? 'pod' : i.size} oil={i.scents[0].oil} />}</span>
                <div>
                  <b>{label(i)}</b>
                  {i.scents.map((s, k) => <span key={k}><i style={{ background: s.oil }} />{s.name[lang]}{k > 0 && <>{' '}<em>{t.free}</em></>}</span>)}
                  {i.engrave && <span>{t.engraved(i.engrave)}</span>}
                  <div className="qty">
                    {i.free ? null : <>
                      <button type="button" className="icon" aria-label={t.less(label(i))} onClick={() => onUpdateQty(i.id, -1)}><Minus size={16} /></button>
                      <span>{i.qty}</span>
                      <button type="button" className="icon" aria-label={t.plus(label(i))} onClick={() => onUpdateQty(i.id, 1)}><Plus size={16} /></button>
                    </>}
                    <button type="button" className="icon" aria-label={t.removeItem(label(i))} onClick={() => onRemoveItem(i.id)}><Trash2 size={16} /></button>
                  </div>
                </div>
                <b>{price(i.priceAed * i.qty)}</b>
              </li>
            ))}
          </ul>

          <label className="check"><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} /> {t.wrap}</label>
          {gift && <>
            <label className="field"><span>{t.who}</span><input value={f.recipient} maxLength={120} dir="auto" onChange={(e) => setF({ ...f, recipient: e.target.value })} /></label>
            <label className="field"><span>{t.card}</span><textarea rows={2} maxLength={480} dir="auto" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
            <label className="check"><input type="checkbox" checked={f.hidePrices} onChange={(e) => setF({ ...f, hidePrices: e.target.checked })} /> {t.hide}</label>
          </>}

          <dl className="sums">
            <div><dt>{t.subtotal}</dt><dd>{price(subtotal)}</dd></div>
            <div><dt>{t.deliveryH}</dt><dd>{delivery ? price(delivery) : t.freeShip}</dd></div>
            <div><dt>{t.total}</dt><dd>{price(total)}</dd></div>
          </dl>
          {live === false && <p className="test">{t.test}</p>}
          {err && <p className="error" role="alert">{err}</p>}
          <button type="submit" className="btn" disabled={loading || live === null}>{live && <Lock size={16} />}{loading ? t.placing : live === false ? t.testOrder : t.pay(price(total))}</button>
          <WhatsApp className="link" text={t.askBag} />
          {live && <p className="small">{t.secure}{currency !== 'AED' && ` ${t.inAed(aed(total))}`}</p>}
        </form>
      )}
    </Dialog>
  );
}
