import React, { useEffect, useState } from 'react';
import { DEVICES, answerOffer } from '../data/products';
import { useApp } from '../i18n';
import Dialog from './Dialog';

export default function OfferModal({ open, onClose, onAccept }) {
  const { t, price } = useApp();
  const [offer, setOffer] = useState('');
  const [reply, setReply] = useState(null);
  const full = DEVICES.pocket.aed;
  useEffect(() => { if (open) { setOffer(''); setReply(null); } }, [open]);

  const submit = (e) => {
    e.preventDefault();
    const v = parseFloat(offer);
    if (!(v > 0)) return setReply({ text: t.offerBad });
    const a = answerOffer(v);
    setReply(a.aed ? { aed: a.aed, text: t[a.kind](price(a.aed)) } : { text: t.low(price(a.near)) });
  };
  return (
    <Dialog open={open} onClose={onClose} title={t.namePrice}>
      <form className="stack" onSubmit={submit}>
        <p>{t.device.pocket.name}, {price(full)}</p>
        <label className="field"><span>{t.offer}</span><input type="number" inputMode="decimal" step="0.01" min="1" value={offer} onChange={(e) => setOffer(e.target.value)} /></label>
        <button className="btn" type="submit">{t.send}</button>
        <div aria-live="polite">{reply && <p className="reply">{reply.text}</p>}</div>
        {reply?.aed && <button type="button" className="btn" onClick={() => onAccept(reply.aed)}>{t.take(price(reply.aed))}</button>}
      </form>
    </Dialog>
  );
}
