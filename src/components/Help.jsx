import React, { useEffect, useRef } from 'react';
import { DELIVERY, FREE_DELIVERY, RETURN_DAYS, WARRANTY_MONTHS } from '../data/products';
import { useApp } from '../i18n';
import Foot from './Foot';
import WhatsApp, { waNumber } from './WhatsApp';

export default function Help({ part }) {
  const { t, price } = useApp();
  const privacy = useRef(null);
  useEffect(() => { if (part === 'privacy') privacy.current?.scrollIntoView(); }, [part]);
  return (
    <main className="help">
      <div className="help-in">
        <h1>{t.help}</h1>
        <section className="help-contact">
          <div><h2>{t.contactH}</h2><p>{t.contactText}</p></div>
          <div><WhatsApp /><span dir="ltr">{waNumber}</span></div>
        </section>
        <section><h2>{t.deliveryH}</h2><p>{t.deliveryText(price(DELIVERY), price(FREE_DELIVERY))}</p></section>
        <section><h2>{t.payH}</h2><p>{t.payText}</p></section>
        <section><h2>{t.wrongH}</h2><p>{t.wrongText}</p></section>
        {RETURN_DAYS > 0 && <section><h2>{t.returnsH}</h2><p>{t.returnsText(RETURN_DAYS)}</p></section>}
        {WARRANTY_MONTHS > 0 && <section><h2>{t.warrantyH}</h2><p>{t.warrantyText(WARRANTY_MONTHS)}</p></section>}
        <section ref={privacy}><h2>{t.privacyH}</h2><ul>{t.privacy.map((x) => <li key={x}>{x}</li>)}</ul></section>
      </div>
      <Foot />
    </main>
  );
}
