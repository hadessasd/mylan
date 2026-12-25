import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../i18n';

// Native dialog: focus trap, Escape and backdrop come with it.
export default function Dialog({ open, onClose, title, side = false, children }) {
  const ref = useRef(null);
  const { t } = useApp();
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.classList.toggle('locked', !!document.querySelector('dialog[open]'));
  }, [open]);
  return (
    <dialog ref={ref} className={side ? 'sheet side' : 'sheet'} aria-label={title} onClose={() => { document.documentElement.classList.remove('locked'); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      {open && (
        <div className="sheet-in">
          <header><h2>{title}</h2><button type="button" className="icon" aria-label={t.close} onClick={() => ref.current.close()}><X size={20} /></button></header>
          {children}
        </div>
      )}
    </dialog>
  );
}
