import React, { useState } from 'react';
import { LAYERS, NOTES, mixScent } from '../data/products';
import { useApp } from '../i18n';
import Dialog from './Dialog';
import Tinted from './Tinted';

export default function MixDialog({ open, onClose, onAdd }) {
  const { t, lang, price } = useApp();
  const [pick, setPick] = useState({ base: 'cambodi', heart: 'taif', top: 'honey' });
  const [base, setBase] = useState(50);
  const [heart, setHeart] = useState(30);
  const [name, setName] = useState('');
  const note = (l) => NOTES[l].find((n) => n.id === pick[l]);
  const share = { base, heart, top: 100 - base - heart };
  const extra = LAYERS.reduce((s, l) => s + note(l).aed, 0);
  const blend = mixScent({ ...pick, b: base, h: heart, name });

  return (
    <Dialog open={open} onClose={onClose} title={t.mixTitle}>
      <div className="stack mix-form">
        <div className="mix-view" style={{ background: `radial-gradient(circle, ${blend.glow}, ${blend.deep})` }}><Tinted oil={blend.oil} /></div>
        {LAYERS.map((l) => (
          <fieldset key={l}>
            <legend>{t.layers[l]}<b>{share[l]}%</b></legend>
            <div className="chips">{NOTES[l].map((n) => <button key={n.id} type="button" aria-pressed={pick[l] === n.id} onClick={() => setPick({ ...pick, [l]: n.id })}><i style={{ background: n.color }} />{n[lang]}{n.aed > 0 && <small>{'\u200e+'}{price(n.aed)}</small>}</button>)}</div>
            {l === 'base' && <input type="range" min="30" max="70" value={base} aria-label={t.layers.base} onChange={(e) => { const v = +e.target.value; setBase(v); if (v + heart > 90) setHeart(90 - v); }} />}
            {l === 'heart' && <input type="range" min="15" max={Math.min(55, 90 - base)} value={heart} aria-label={t.layers.heart} onChange={(e) => setHeart(+e.target.value)} />}
          </fieldset>
        ))}
        <label className="field"><span>{t.mixName}</span><input type="text" maxLength={16} value={name} placeholder={t.mixHint} onChange={(e) => setName(e.target.value)} dir="auto" /></label>
        <button type="button" className="btn" onClick={() => onAdd(blend)}>{t.mixAdd}{extra > 0 && ` \u200e+${price(extra)}`}</button>
      </div>
    </Dialog>
  );
}
