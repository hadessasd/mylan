import React from 'react';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP } from '../data/products';
import { useApp } from '../i18n';

export const waNumber = `+${WHATSAPP.replace(/^(971)(\d\d)(\d{3})(\d+)$/, '$1 $2 $3 $4')}`;
// Opens a WhatsApp chat with the shop, with the first line already written
export default function WhatsApp({ text, order, className = 'btn' }) {
  const { t } = useApp();
  return (
    <a className={className} href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(order ? t.waOrder(order) : t.waHello)}`} target="_blank" rel="noopener noreferrer">
      <MessageCircle size={18} aria-hidden="true" /><span>{text || t.wa}</span>
    </a>
  );
}
