import React, { useEffect, useMemo, useState } from 'react';
import { Menu, ShoppingBag } from 'lucide-react';
import { CURRENCIES, DEVICES, FREE_PODS, SCENTS, fullItem, leanItem } from './data/products';
import { AppContext, STRINGS, money } from './i18n';
import Home from './components/Home';
import Catalog from './components/Catalog';
import Dialog from './components/Dialog';
import WhatsApp from './components/WhatsApp';
import OfferModal from './components/OfferModal';
import Help from './components/Help';
import Checkout from './components/Checkout';
import { findOrder } from './lib/stripe';

const recall = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const remember = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const readRoute = () => { const [, page, size, step] = location.hash.split('/'); if (page === 'help') return { page, part: size }; if (page === 'checkout') return { page }; return page === 'catalog' ? { page, size: DEVICES[size]?.inStock ? size : null, naming: step === 'name' } : { page: 'home' }; };
const savedBag = () => { try { return JSON.parse(recall('shadha-bag') || '[]').flatMap((x) => { try { return [fullItem(x.offer != null && !DEVICES[x.size]?.offers ? { ...x, offer: undefined } : x)]; } catch { return []; } }); } catch { return []; } };
const NEW_ORDER = { mode: 'set', size: null, picks: [], stand: false, discs: false, name: '' };

export default function App() {
  const [lang, setLang] = useState(() => recall('shadha-lang') || (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  const [currency, setCurrency] = useState('AED');
  const [route, setRoute] = useState(readRoute);
  const [scent, setScent] = useState(SCENTS[0]);
  const [order, setOrder] = useState({ ...NEW_ORDER, size: readRoute().size ?? null });
  const [cart, setCart] = useState(savedBag);
  const [receipt, setReceipt] = useState(null);
  const [ordered, setOrdered] = useState(() => recall('shadha-ordered') === '1');
  const [deal, setDeal] = useState();
  const [offerOpen, setOfferOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const t = STRINGS[lang];
  const ctx = useMemo(() => ({ t, lang, currency, price: (aed) => money(aed, currency, lang) }), [t, lang, currency]);
  const count = cart.reduce((s, i) => s + i.qty, 0);
  // The two free pods go with the first device only.
  const freePods = ordered || cart.some((i) => i.free) ? 0 : FREE_PODS;

  useEffect(() => { const el = document.documentElement; el.lang = lang; el.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = t.title; remember('shadha-lang', lang); }, [lang]);
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scent.deep); }, [scent]);
  useEffect(() => {
    const on = () => {
      const h = location.hash;
      if (h && !h.startsWith('#/')) return;
      const r = readRoute(); setRoute(r); setMenuOpen(false);
      if (r.size) setOrder((o) => ({ ...o, size: r.size, ...(r.naming && { mode: 'set' }) }));
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => { remember('shadha-bag', JSON.stringify(cart.map(leanItem))); }, [cart]);

  const openBag = () => { location.hash = '#/checkout'; };
  const finish = (r) => { setReceipt(r); setCart([]); setDeal(undefined); if (r.paid || r.pending) { setOrdered(true); remember('shadha-ordered', '1'); } };
  // Coming back from Stripe: ?order=cs_... after paying, ?bag=1 after pressing back
  useEffect(() => {
    const q = new URLSearchParams(location.search), id = q.get('order');
    if (!id && !q.get('bag')) return;
    history.replaceState(null, '', location.pathname + location.hash); if (location.hash !== '#/checkout') openBag();
    if (id) { setReceipt({ loading: true }); findOrder(id).then((r) => (r.paid || r.pending ? finish(r) : setReceipt(null))).catch(() => setReceipt({ missing: true })); }
  }, []);

  const put = (list, x) => { const item = fullItem({ qty: 1, ...x }); return list.some((p) => p.id === item.id) ? list.map((p) => (p.id === item.id ? { ...p, qty: p.qty + 1 } : p)) : [...list, item]; };
  const lean = (s) => (s.mix ? { mix: s.mix } : s.id);
  const addSet = (sum) => {
    let next = cart;
    const { mode, size } = order;
    if (mode === 'set') next = put(next, { type: 'device', size, scents: sum.inside.map(lean), free: freePods > 0, offer: size === 'pocket' ? deal : undefined, engrave: order.name });
    for (const s of sum.extra) next = put(next, { type: 'pod', size, scents: [lean(s)] });
    if (order.stand) next = put(next, { type: 'stand' });
    if (order.discs) next = put(next, { type: 'disc', size });
    setCart(next); setOrder({ ...order, picks: [], stand: false, discs: false, name: '' }); setReceipt(null); openBag();
  };
  const updateQty = (id, d) => setCart((p) => p.map((i) => (i.id === id ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0));

  const swap = <button type="button" className="lang" lang={t.otherCode} onClick={() => setLang(t.otherCode)}>{t.other}</button>;
  const money$ = <select aria-label={t.currency} value={currency} onChange={(e) => setCurrency(e.target.value)}>{Object.keys(CURRENCIES).map((c) => <option key={c} value={c}>{lang === 'ar' ? CURRENCIES[c].ar : c}</option>)}</select>;
  const links = [['#/', t.home, route.page === 'home'], ['#/catalog', t.shop, route.page === 'catalog'], ['#/help', t.help, route.page === 'help']];

  return (
    <AppContext.Provider value={ctx}>
      <div className={`site on-${route.page}`} data-light={scent.light} style={{ '--deep': scent.deep, '--glow': scent.glow }}>
        <header className="top">
          <a href="#/" className="brand">{lang === 'en' && t.brand} <span lang="ar">شذا</span></a>
          <nav aria-label={t.menu}>{links.map(([h, l, on]) => <a key={h} href={h} aria-current={on ? 'page' : undefined}>{l}</a>)}</nav>
          <div className="top-right">
            <span className="wide-only">{money$}</span>
            {swap}
            <a className="bag-btn" href="#/checkout" aria-label={t.openBag(count)} aria-current={route.page === 'checkout' ? 'page' : undefined}><ShoppingBag size={18} /> {count}</a>
            <button type="button" className="menu-btn" aria-label={t.menu} onClick={() => setMenuOpen(true)}><Menu size={22} /></button>
          </div>
        </header>

        {route.page === 'catalog'
          ? <Catalog key="catalog" naming={route.naming} order={order} setOrder={setOrder} freePods={freePods} deal={deal} scent={scent} onScent={setScent} onOffer={() => setOfferOpen(true)} onAdd={addSet} />
          : route.page === 'help' ? <Help key="help" part={route.part} />
          : route.page === 'checkout' ? <Checkout key="checkout" cart={cart} receipt={receipt} onLeave={() => setReceipt(null)} onUpdateQty={updateQty} onRemoveItem={(id) => setCart((p) => p.filter((x) => x.id !== id))} />
          : <Home key="home" scent={scent} onScent={setScent} />}

        <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title={t.menu} side>
          <nav className="menu">
            {links.map(([h, l]) => <a key={h} href={h} onClick={() => setMenuOpen(false)}>{l}</a>)}
            {route.page === 'home' && [['#pod', t.tech], ['#name', t.engrave], ['#use', t.useTitle], ['#questions', t.questions]].map(([h, l]) => <a key={h} href={h} onClick={() => setMenuOpen(false)}>{l}</a>)}
          </nav>
          <label className="field"><span>{t.currency}</span>{money$}</label>
          <p className="menu-wa"><WhatsApp /></p>
        </Dialog>
        <OfferModal open={offerOpen} onClose={() => setOfferOpen(false)} onAccept={(aed) => { setDeal(aed); setOfferOpen(false); setOrder((o) => ({ ...o, mode: 'set', size: 'pocket' })); }} />
      </div>
    </AppContext.Provider>
  );
}
