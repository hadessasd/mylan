import React from 'react';
import { DEVICES } from '../data/products';
import { useApp } from '../i18n';
import Story from './Story';
import Tinted from './Tinted';
import Foot from './Foot';
import WhatsApp from './WhatsApp';

export default function Home({ scent, onScent }) {
  const { t, price } = useApp();
  return (
    <main>
      <Story scent={scent} onScent={onScent} />

      <section className="tech" id="pod">
        <div className="tech-art"><img src="/images/disc.webp" alt="" loading="lazy" width="531" height="475" /><Tinted oil={scent.oil} /></div>
        <div>
          <h2>{t.tech}</h2><p className="lead">{t.techText}</p>
          <ul className="promise">{t.promise.map(([n, x]) => <li key={n}><b>{n}</b><span>{x}</span></li>)}</ul>
          <dl>{t.parts.map(([n, x]) => <div key={n}><dt>{n}</dt><dd>{x}</dd></div>)}</dl>
          <p className="small">{t.techNote}</p>
        </div>
      </section>

      <section className="days carve" id="name">
        <div>
          <h2>{t.engrave}</h2><p>{t.engraveText}</p>
          <a className="btn" href="#/catalog/pocket/name">{t.engraveBtn}</a>
        </div>
        <img src="/images/engraved.webp" alt="" loading="lazy" />
      </section>

      <section className="days" id="use">
        <img src="/images/wardrobe.webp" alt="" loading="lazy" />
        <div>
          <h2>{t.useTitle}</h2>
          <ol>{t.use.map((u, i) => <li key={i}><b>{u}</b><span>{t.useText[i]}</span></li>)}</ol>
        </div>
      </section>

      <section className="sell">
        <div><h2>{t.sell}</h2><p>{t.sellText}</p><a className="btn" href="#/catalog">{t.choose}</a></div>
        {['pocket', 'mini'].map((id) => (
          <a key={id} href={`#/catalog/${id}`} className={`sell-${id}`}>
            <Tinted kind={id} oil={scent.oil} />
            <span><b>{t.device[id].name}</b>{t.mm(DEVICES[id].mm)}<br />{t.perPod(DEVICES[id].puffs)}<br />{DEVICES[id].inStock ? price(DEVICES[id].aed) : t.soldOut}</span>
          </a>
        ))}
      </section>

      <section className="faq" id="questions">
        <h2>{t.questions}</h2>
        <div>
          {t.faq.map(([q, a], i) => <details key={i} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
          <p className="ask">{t.askMore} <WhatsApp className="link" /></p>
        </div>
      </section>

      <Foot />
      <WhatsApp className="wa-float" />
    </main>
  );
}
