import React from 'react';
import { useApp } from '../i18n';

const RATIO = { pod: [504, 899], pocket: [454, 1045], mini: [454, 1045] };
// A rendered product with its oil tinted in CSS, so any scent colour works.
export default function Tinted({ kind = 'pod', oil = '#e8dcc6', className = '' }) {
  const [w, h] = RATIO[kind], { lang } = useApp();
  return (
    <div className={`tinted ${kind} ${className}`} style={{ '--oil': oil, '--mask': `url(/images/${kind}-oil.webp)`, aspectRatio: `${w} / ${h}` }} aria-hidden="true">
      <img src={`/images/${kind}${kind !== 'pod' && lang === 'ar' ? '-ar' : ''}.webp`} alt="" width={w} height={h} />
      <i />
    </div>
  );
}
