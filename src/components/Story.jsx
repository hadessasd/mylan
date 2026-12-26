import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DEVICES, SCENTS } from '../data/products';
import { useApp } from '../i18n';
import Tinted from './Tinted';

const HALF = SCENTS.length / 2, SHELF = [...SCENTS.slice(HALF), ...SCENTS.slice(0, HALF)]; // the first scent stands in the middle of the shelf
const LAST = 11; // number of the final scroll stop

export default function Story({ scent, onScent }) {
  const { t, lang, price } = useApp();
  const wrap = useRef(null), host = useRef(null), stage = useRef(null), rack = useRef(null), placed = useRef(false);
  const [failed, setFailed] = useState(false);
  const [day, setDay] = useState(0);

  useEffect(() => {
    let dead = false, st, io, raf;
    const el = wrap.current, root = document.documentElement;
    const panels = [...el.querySelectorAll('[data-stop]')], labels = [...el.querySelectorAll('.part-label')];
    const progress = () => Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight))) * LAST;
    const paint = (p) => {
      for (const n of panels) {
        const off = p - Number(n.dataset.stop), o = Math.min(1, Math.max(0, 1.9 - Math.abs(off) * 4.6));
        n.style.opacity = o; n.style.transform = `translateY(${(-off * 60).toFixed(1)}px)`; n.inert = o < 0.5;
      }
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const p = progress();
      root.classList.toggle('past-story', el.getBoundingClientRect().bottom < 90);
      if (st) { st.target = p; if (Math.abs(p - 8) > 0.45) st.dayPick = undefined; root.classList.toggle('on-cloth', st.pos > LAST - 0.42 && !root.classList.contains('past-story')); paint(st.pos); } else paint(p);
    };
    tick();
    (async () => {
      try {
        const [{ Stage }] = await Promise.all([import('../three/stage'), document.fonts.load('700 80px "Plex Arabic"', 'شذا'), document.fonts.load('500 80px Alexandria', 'A'), document.fonts.load('500 80px "Plex Arabic"', 'شذا')]);
        if (dead) return;
        st = new Stage(host.current, scent, { rtl: lang === 'ar', label: scent.name[lang], unit: t.puffs, words: t.words });
        st.pos = progress();
        st.onLabels = (on, pts) => labels.forEach((l, i) => { l.style.opacity = on; l.style.pointerEvents = on > 0.6 ? 'auto' : 'none'; l.style.transform = `translate(${pts[i][0]}px, ${pts[i][1]}px)`; l.inert = on < 0.6; });
        st.onDay = setDay;
        stage.current = st;
        if (import.meta.env.DEV) window.__stage = st;
        host.current.classList.add('ready');
        io = new IntersectionObserver(([e]) => { st.active = e.isIntersecting; }); io.observe(el);
      } catch (e) { console.warn('3D view unavailable', e); if (!dead) setFailed(true); }
    })();
    return () => { dead = true; cancelAnimationFrame(raf); io?.disconnect(); st?.dispose(); stage.current = null; root.classList.remove('past-story', 'on-cloth'); };
  }, []);

  useEffect(() => { stage.current?.setLanguage(lang === 'ar', scent.name[lang], t.puffs, t.words); }, [lang]);
  useEffect(() => {
    const st = stage.current;
    if (st && st.scent.id !== scent.id) { st.label = scent.name[lang]; st.setScent(scent); }
    // next frame, so the page direction is already set when the language has just changed
    const id = requestAnimationFrame(() => {
      const r = rack.current, b = r?.querySelector('[aria-checked="true"]');
      if (b && r.scrollWidth > r.clientWidth) { const a = b.getBoundingClientRect(), c = r.getBoundingClientRect(); r.scrollBy({ left: a.left + a.width / 2 - c.left - c.width / 2, behavior: placed.current ? 'smooth' : 'instant' }); placed.current = true; }
    });
    return () => cancelAnimationFrame(id);
  }, [scent, lang]);

  const goTo = (n) => { const el = wrap.current; window.scrollTo({ top: el.offsetTop + ((el.offsetHeight - innerHeight) * n) / LAST, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const step = (d) => onScent(SHELF[(SHELF.findIndex((s) => s.id === scent.id) + d + SHELF.length) % SHELF.length]);
  const onKey = (e) => {
    const f = lang === 'ar' ? -1 : 1, d = { ArrowRight: f, ArrowDown: 1, ArrowLeft: -f, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (SHELF.findIndex((s) => s.id === scent.id) + d + SHELF.length) % SHELF.length;
    onScent(SHELF[i]); rack.current.children[i].focus({ preventScroll: true });
  };

  return (
    <section className="story" ref={wrap} aria-label={t.home}>
      <div className="story-stage">
        <div className={`canvas ${failed ? 'failed' : ''}`} ref={host} aria-hidden="true" />
        <div className="story-shade" aria-hidden="true" />

        <div className="hero" data-stop="0">
          <div className="hero-copy"><h1>{t.hero}</h1><p>{t.heroText}</p></div>
          <div className="hero-pick">
            <div aria-live="polite"><h2>{scent.name[lang]}</h2><p className="notes">{scent.notes[lang]}</p></div>
            <div className="shelf">
              <button type="button" className="icon" tabIndex={-1} aria-hidden="true" onClick={() => step(-1)}>{lang === 'ar' ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}</button>
              <div className="rack" role="radiogroup" aria-label={t.chooseScent} ref={rack} onKeyDown={onKey}>
                {SHELF.map((s) => <button key={s.id} type="button" role="radio" aria-checked={s.id === scent.id} aria-label={s.name[lang]} title={s.name[lang]} tabIndex={s.id === scent.id ? 0 : -1} onClick={() => onScent(s)}><Tinted oil={s.oil} /></button>)}
              </div>
              <button type="button" className="icon" tabIndex={-1} aria-hidden="true" onClick={() => step(1)}>{lang === 'ar' ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}</button>
            </div>
            <a className="btn" href="#/catalog">{t.choose}</a>
            <p className="deal">{t.from(price(DEVICES.mini.aed))}</p>
          </div>
        </div>

        <div className="overview" data-stop="1"><h2>{t.inside}</h2><p>{t.insideText}</p></div>
        <div className="labels">
          {t.labels.map((l, i) => { const to = [2, 4, 4, 3, 5, 10, 2][i]; const Tag = to ? 'button' : 'div'; return <Tag key={i} type={to ? 'button' : undefined} className="part-label" onClick={to ? () => goTo(to) : undefined}><span>{l}</span></Tag>; })}
        </div>
        {t.steps.map((p, i) => <div className="part" data-stop={i + 2} key={i}><h2>{p.title}</h2><p>{p.body}</p><strong>{p.fact}</strong></div>)}
        <div className="part" data-stop="8">
          <h2>{t.days}</h2><p>{t.daysText}</p>
          <div className="day-pick" role="group" aria-label={t.strength}>
            {t.day.map((d, i) => <button key={i} type="button" aria-pressed={day === i} style={{ '--k': `${[100, 72, 48, 30][i]}%` }} onClick={() => { if (stage.current) stage.current.dayPick = i; setDay(i); }}><i /><b>{d}</b><span>{t.dayText[i]}</span></button>)}
          </div>
          <p className="fine">{t.daysNote}</p>
        </div>
        <div className="part" data-stop="9"><h2>{t.clean.title}</h2><p>{t.clean.body}</p><strong>{t.clean.fact}</strong></div>
        <div className="part" data-stop="10"><h2>{t.small.title}</h2><p>{t.small.body(t.mm(DEVICES.pocket.mm))}</p><strong>{t.small.fact}</strong></div>
        <div className="part finale" data-stop="11"><h2>{t.pocket}</h2><a className="btn" href="#/catalog">{t.choose}</a></div>
      </div>
    </section>
  );
}
