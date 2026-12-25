import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Minus, Play, Shirt, Timer } from 'lucide-react';
import { DEVICES, DISCS, ENGRAVE, FAMILIES, SCENTS, STAND, TIMERS, cleanName, podPrice, priceSet } from '../data/products';
import { useApp } from '../i18n';
import Tinted from './Tinted';
import WhatsApp from './WhatsApp';
import MixDialog from './MixDialog';

export default function Catalog({ naming, order, setOrder, freePods, deal, onScent, scent, onOffer, onAdd }) {
  const { t, lang, price } = useApp();
  const host = useRef(null), stage = useRef(null), step2 = useRef(null), nameBox = useRef(null), turn = useRef(0);
  const [failed, setFailed] = useState(false);
  const [demo, setDemo] = useState(-1);
  const [family, setFamily] = useState('all');
  const [query, setQuery] = useState('');
  const [mixing, setMixing] = useState(false);
  const [view, setView] = useState('device');
  const [timer, setTimer] = useState(null); // null: ready, otherwise minutes
  const runTimer = (m) => { const n = timer === m ? null : m; setTimer(n); if (view === 'device') stage.current?.face(false); stage.current?.timer(n); };
  const lookBack = (on) => { clearTimeout(turn.current); if (on) { setView('device'); stage.current?.face(true); } else turn.current = setTimeout(() => stage.current?.face(false), 1800); };
  const show = (v) => { setView(v); stage.current?.view(v); };
  const { mode, size, picks, name } = order;
  const plus = lang === 'ar' ? '\u200e+' : '+'; // keeps the sign left of the number in Arabic
  const latest = useRef(); latest.current = order;

  const sync = (st, o, { insert = false } = {}) => {
    st.chooseDevice(o.size);
    const last = o.picks.at(-1);
    if (last && insert) st.insert(last, last.name[lang]);
    st.showPods(o.picks.slice(0, -1).reverse().slice(0, 4).map((p) => p.oil));
  };

  useEffect(() => {
    let dead = false, st;
    (async () => {
      try {
        const [{ Stage }] = await Promise.all([import('../three/stage'), document.fonts.load('700 80px "Plex Arabic"', 'شذا'), document.fonts.load('700 80px "Amiri Name"', 'شذا'), document.fonts.load('500 80px Alexandria', 'A'), document.fonts.load('500 80px "Plex Arabic"', 'شذا')]);
        if (dead) return;
        const s = latest.current.picks.at(-1) || scent;
        st = new Stage(host.current, s, { rtl: false, label: s.name[lang], unit: t.puffs, catalog: true });
        st.paint(s.oil); st.onDemo = setDemo; stage.current = st; sync(st, latest.current); st.engrave(latest.current.mode === 'set' ? latest.current.name : ''); if (document.activeElement === nameBox.current) st.face(true);
        if (import.meta.env.DEV) window.__stage = st;
        host.current.classList.add('ready');
      } catch (e) { console.warn('3D view unavailable', e); if (!dead) setFailed(true); }
    })();
    return () => { dead = true; st?.dispose(); stage.current = null; };
  }, []);
  useEffect(() => { const st = stage.current; if (st) st.setLanguage(false, st.scent.name[lang], t.puffs, t.words); }, [lang]);

  useEffect(() => { stage.current?.engrave(mode === 'set' ? name : ''); }, [name, mode]);
  useEffect(() => { if (naming && nameBox.current) { nameBox.current.scrollIntoView({ block: 'center' }); nameBox.current.focus({ preventScroll: true }); } }, [naming]);

  const update = (o, opt) => { setOrder(o); if (stage.current) sync(stage.current, o, opt); };
  const chooseSize = (id) => {
    update({ ...order, size: id });
    if (!size) setTimeout(() => step2.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 350);
  };
  const add = (s) => { if (view === 'clothes') show('device'); update({ ...order, picks: [...picks, s] }, { insert: true }); onScent(s); };
  const removeAt = (i) => update({ ...order, picks: picks.filter((_, k) => k !== i) });
  const removeOne = (s) => removeAt(picks.map((p) => p.id).lastIndexOf(s.id));

  const sum = size ? priceSet(order, freePods, size === 'pocket' ? deal : undefined) : null;
  const missing = sum ? (mode === 'pods' ? (order.discs || order.stand ? 0 : Math.max(0, 1 - picks.length)) : Math.max(0, sum.included - picks.length)) : 0;
  const q = query.trim().toLowerCase();
  const list = useMemo(() => SCENTS.filter((s) => (family === 'all' || s.family === family) && (!q || [s.name.en, s.name.ar, s.notes.en, s.notes.ar, s.family].join(' ').toLowerCase().includes(q))), [family, q]);
  const nextFree = mode === 'set' && sum && picks.length < sum.included;
  const tag = (s) => (nextFree ? (picks.length === 0 ? t.included : t.free) : `${plus}${price(podPrice(s, size))}`);

  return (
    <main className="cat">
      <div className="cat-view">
        <div className={`canvas ${failed ? 'failed' : ''}`} ref={host} aria-hidden="true" />
        <div className="cat-view-ui">
          <p className="cat-caption" data-quiet={demo < 0} aria-live="polite">{demo >= 0 ? t.demo[demo] : view === 'clothes' && size ? t.wearText : ''}</p>
          {size && !failed && <div className="cat-btns">
            <button type="button" className="ghost" onClick={() => { setView('device'); stage.current?.demo(); }} disabled={demo >= 0}><Play size={16} />{t.see}</button>
            <button type="button" className="ghost" aria-pressed={view === 'clothes'} onClick={() => show(view === 'clothes' ? 'device' : 'clothes')}><Shirt size={16} />{view === 'clothes' ? t.back3d : t.wear}</button>
            <button type="button" className="ghost" onClick={() => stage.current?.puff()}><Cloud size={16} />{t.burn}</button>
          </div>}
          {size && !failed && <div className="cat-timer" role="group" aria-label={t.timerH}><Timer size={18} aria-hidden="true" />{TIMERS.map((m) => <button key={m} type="button" aria-pressed={timer === m} disabled={demo >= 0} onClick={() => runTimer(m)}>{t.minutes(m)}</button>)}</div>}
        </div>
      </div>

      <div className="cat-panel">
        <div className="cat-in">
          <h1>{t.build}</h1>
          <p className="gift">{freePods ? t.gift : t.gifted}</p>

          <div className="seg" role="group" aria-label={t.build}>
            {['set', 'pods'].map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => update({ ...order, mode: m })}>{t.mode[m]}</button>)}
          </div>

          <h2>{mode === 'set' ? t.which : t.whichPods}</h2>
          <div className="models" role="radiogroup" aria-label={mode === 'set' ? t.which : t.whichPods}>
            {Object.values(DEVICES).map((d) => (
              <button key={d.id} type="button" role="radio" aria-checked={size === d.id} disabled={mode === 'set' && !d.inStock} onClick={() => chooseSize(d.id)}>
                <Tinted kind={d.id} oil={(picks.at(-1) || scent).oil} />
                <span>
                  <b>{t.device[d.id].name}</b>
                  <span>{t.device[d.id].line}</span>
                  <span>{t.mm(d.mm)}</span>
                  <span>{t.perPod(d.puffs)}</span>
                  <strong>{mode === 'set' && !d.inStock ? t.soldOut : mode === 'set' ? price(d.id === 'pocket' && deal ? deal : d.aed) : `${price(d.podAed)} ${t.eachPod}`}</strong>
                </span>
              </button>
            ))}
          </div>
          {mode === 'set' && !deal && DEVICES[size || 'pocket'].offers && <button type="button" className="link" onClick={onOffer}>{t.namePrice}</button>}

          <WhatsApp className="link ask-scent" text={t.askScent} />

          {size && mode === 'set' && <label className="name-row" data-on={!!name}>
            <span><b>{t.engraveLabel}</b><strong>{`${plus}${price(ENGRAVE.aed)}`}</strong></span>
            <input ref={nameBox} value={name} dir="auto" placeholder={t.engraveHint} maxLength={ENGRAVE.max} autoComplete="off" spellCheck="false" onFocus={() => lookBack(true)} onBlur={() => lookBack(false)} onChange={(e) => { setOrder({ ...order, name: cleanName(e.target.value) }); lookBack(true); }} />
            <small>{t.engraveNote(ENGRAVE.max)}</small>
          </label>}
          {size && <button type="button" className="stand-row" aria-pressed={!!order.discs} onClick={() => update({ ...order, discs: !order.discs })}>
            <img src="/images/disc.webp" alt="" /><span><b>{t.discName}</b><span>{t.discText}</span></span><strong>{order.discs ? t.standAdded : `${plus}${price(DISCS.aed)}`}</strong>
          </button>}
          {size && <button type="button" className="stand-row" aria-pressed={!!order.stand} onClick={() => { update({ ...order, stand: !order.stand }); if (!order.stand) show('clothes'); }}>
            <img src={`/images/stand${lang === 'ar' ? '-ar' : ''}.webp`} alt="" /><span><b>{t.standName}</b><span>{t.standText}</span></span><strong>{order.stand ? t.standAdded : `${plus}${price(STAND.aed)}`}</strong>
          </button>}

          {size && <section ref={step2} className="fill">
            <h2>{mode === 'pods' ? t.pickPods : t.pick(sum.included)}</h2>
            {mode === 'set' && <p>{freePods ? t.pickText : t.pickOne}</p>}
            {mode === 'set' && <ol className="slots">
              {Array.from({ length: sum.included }, (_, i) => {
                const p = picks[i];
                return <li key={i} data-on={!!p}>
                  {p ? <button type="button" onClick={() => removeAt(i)} aria-label={t.remove(p.name[lang])}><Tinted oil={p.oil} /></button> : <i />}
                  <span><b>{i ? t.slotFree : t.slotIn}</b>{p?.name[lang]}</span>
                </li>;
              })}
            </ol>}

            <div className="filters">
              <div className="chips" role="group">{[{ id: 'all', en: t.all, ar: t.all }, ...FAMILIES].map((f) => <button key={f.id} type="button" aria-pressed={family === f.id} onClick={() => setFamily(f.id)}>{f[lang]}</button>)}</div>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} />
            </div>

            <div className="wall">
              {list.map((s) => {
                const n = picks.filter((p) => p.id === s.id).length;
                return (
                  <article key={s.id} data-light={s.light} data-on={n > 0} style={{ '--d': s.deep, '--g': s.glow }}>
                    <button type="button" className="tile" onClick={() => add(s)}>
                      <Tinted oil={s.oil} />
                      {lang === 'en' && <span className="tile-ar" lang="ar">{s.arabic}</span>}
                      <b>{s.name[lang]}</b><small>{s.notes[lang]}</small>
                      <span className="tag">{tag(s)}</span>
                    </button>
                    {n > 0 && <span className="count"><button type="button" aria-label={t.remove(s.name[lang])} onClick={() => removeOne(s)}><Minus size={16} /></button>{n}</span>}
                  </article>
                );
              })}
              {!q && family === 'all' && <article className="mix"><button type="button" className="tile" onClick={() => setMixing(true)}>
                <span className="mix-dots"><i /><i /><i /></span><b>{t.mixTitle}</b><small>{t.mixText}</small><span className="tag">{t.add}</span>
              </button></article>}
              {!list.length && <p className="none">{t.none}</p>}
            </div>
          </section>}
        </div>

        <div className="bar" aria-live="polite">
          {sum ? <>
            <div><strong>{price(sum.total)}</strong><span>{mode === 'set' && sum.saved > 0 ? t.saved(price(sum.saved)) : sum.extra.length > 0 ? t.extraPods(sum.extra.length) : t.device[size].name}{mode === 'set' && sum.saved > 0 && sum.extra.length > 0 && ` ${t.extraPods(sum.extra.length)}`}</span></div>
            <button type="button" className="btn" data-wait={missing > 0} onClick={() => (missing ? step2.current?.scrollIntoView({ behavior: 'smooth' }) : onAdd(sum))}>{missing ? t.more(missing) : t.toBag}</button>
          </> : <p>{t.start}</p>}
        </div>
      </div>
      <MixDialog open={mixing} onClose={() => setMixing(false)} onAdd={(s) => { setMixing(false); add(s); }} />
    </main>
  );
}
