import React, { useEffect, useRef } from 'react';
import { useApp } from '../i18n';
import WhatsApp, { waNumber } from './WhatsApp';

export default function Foot() {
  const { t, price } = useApp();
  // The footer has its own WhatsApp button, so the floating one steps aside
  const foot = useRef(null);
  useEffect(() => { const root = document.documentElement, io = new IntersectionObserver(([e]) => root.classList.toggle('at-foot', e.isIntersecting)); io.observe(foot.current); return () => { io.disconnect(); root.classList.remove('at-foot'); }; }, []);
  return (
    <footer className="foot" ref={foot}>
      <span className="foot-word" lang="ar">شذا</span>
      <div><p>{t.footer}</p><p>{t.delivery(price(350).replace('.00', ''))}</p></div>
      <nav aria-label={t.help}>
        <WhatsApp /><span dir="ltr">{waNumber}</span>
        <a href="#/catalog">{t.shop}</a><a href="#/help">{t.help}</a><a href="#/help/privacy">{t.privacyH}</a>
      </nav>
    </footer>
  );
}
