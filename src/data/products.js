export const CURRENCIES = {
  AED: { rate: 1, en: 'AED', ar: 'درهم' },
  SAR: { rate: 1.02, en: 'SAR', ar: 'ريال' },
  USD: { rate: 0.2723, en: '$', ar: 'دولار' },
};

/* ---- Devices and pods. Change prices and puff counts here. ---- */
export const DEVICES = {
  pocket: { id: 'pocket', name: { en: 'Shadha Pocket', ar: 'شذا بوكيت' }, aed: 399, podAed: 79.99, puffs: 2000, inStock: true, image: '/images/pocket.webp', mm: [90, 40, 19], offers: false },
  mini: { id: 'mini', name: { en: 'Shadha Mini', ar: 'شذا ميني' }, aed: 279, podAed: 79.99, puffs: 2000, inStock: true, image: '/images/mini.webp', mm: [72, 32, 16], offers: false },
};
export const STAND = { aed: 99, name: { en: 'Floor stand', ar: 'قاعدة أرضية' } };
export const DISCS = { aed: 39.99, pack: 3, name: { en: 'Oud discs, pack of 3', ar: 'أقراص عود، 3 قطع' } }; // spare discs, cut for each size
export const ENGRAVE = { aed: 29.99, max: 14 }; // a name carved into the back
/* Your details. inStock above: set it to false and that device shows "Sold out" and cannot be bought. */
export const WHATSAPP = '971543399351'; // country code first, no + and no 0
export const RETURN_DAYS = 0; // for example 14. While it is 0, the Help page says nothing about returns
export const WARRANTY_MONTHS = 0; // for example 12. While it is 0, the Help page says nothing about a warranty
export const TIMERS = [5, 10, 15]; // minutes
export const SHIP_TO = ['AE']; // countries Stripe accepts an address from. Before adding one, check DELIVERY covers sending there
export const FREE_PODS = 2; // extra pods with the first device
export const FREE_DELIVERY = 350;
export const DELIVERY = 25;

/*
  To add a scent, add one line. The 3D oil, page colour and catalog tile are built from it.
  oil = liquid, deep = page colour at the edges, glow = page colour behind the device,
  light: true switches the page text to dark, for pale scents. rare: true also lists it under "Something different". podAed overrides the pod price.
*/
const S = (id, family, en, ar, notesEn, notesAr, oil, deep, glow, extra = {}) => ({ id, family, name: { en, ar }, arabic: ar, notes: { en: notesEn, ar: notesAr }, oil, deep, glow, light: false, ...extra });

export const FAMILIES = [
  { id: 'rare', en: 'Something different', ar: 'روائح مميّزة' },
  { id: 'oud', en: 'Oud', ar: 'عود' }, { id: 'musk', en: 'Musk', ar: 'مسك' }, { id: 'bakhoor', en: 'Bakhoor', ar: 'بخور' }, { id: 'floral', en: 'Floral', ar: 'زهور' }, { id: 'fresh', en: 'Fresh & warm', ar: 'منعش ودافئ' },
  { id: 'japan', en: 'Japanese', ar: 'ياباني' }, { id: 'korea', en: 'Korean', ar: 'كوري' }, { id: 'west', en: 'Western', ar: 'غربي' },
];

export const SCENTS = [
  S('oud-layl', 'oud', 'Oud Al Layl', 'عود الليل', 'Cardamom, aged agarwood, amber', 'هيل، عود معتّق، عنبر', '#C26A12', '#5A2206', '#D9741A'),
  S('cambodi', 'oud', 'Royal Cambodi', 'عود كمبودي', 'Saffron, Cambodi oud, Sidr honey', 'زعفران، عود كمبودي، عسل سدر', '#8E3410', '#33090A', '#9C2A16', { podAed: 94.99 }),
  S('oud-pistachio', 'oud', 'Oud & Pistachio Cream', 'عود وفستق', 'Roasted pistachio, sweet cream, soft oud', 'فستق محمّص، كريمة، عود ناعم', '#A9B458', '#36380F', '#93A03C', { rare: true }),
  S('oud-ward', 'oud', 'Oud & Damask Rose', 'عود وورد', 'Damask rose, blonde oud, clove', 'ورد دمشقي، عود فاتح، قرنفل', '#A82038', '#3E0618', '#B01E3E'),

  S('misk-tahara', 'musk', 'Misk Tahara', 'مسك الطهارة', 'White cotton, white musk, sandalwood', 'قطن أبيض، مسك أبيض، صندل', '#EADFC8', '#CDBFA6', '#F7F0E2', { light: true }),
  S('taif-misk', 'musk', 'Taif Rose & White Musk', 'ورد ومسك أبيض', 'Taif rose, peony, white musk', 'ورد طائفي، فاوانيا، مسك أبيض', '#E79A9C', '#D98C90', '#FBD9D5', { light: true }),
  S('misk-rumman', 'musk', 'Musk & Pomegranate', 'مسك الرمان', 'Pomegranate, red musk, raspberry leaf', 'رمان، مسك أحمر، ورق التوت', '#D01838', '#5A0320', '#E01F48'),
  S('cashmere', 'musk', 'Cashmere Musk', 'مسك الكشمير', 'Cashmere wood, almond milk, skin musk', 'خشب الكشمير، حليب اللوز، مسك ناعم', '#C99A78', '#4A2A20', '#BC8868'),

  S('bakhoor-gold', 'bakhoor', 'Emirates Bakhoor Gold', 'بخور الإمارات', 'Rosewater, ma’amoul, ambergris', 'ماء ورد، معمول، عنبر رمادي', '#D98A1C', '#6A3A04', '#EBA426'),
  S('dukhoon', 'bakhoor', 'Dukhoon Al Arous', 'دخون العروس', 'Saffron petals, sugared oud, jasmine', 'زعفران، عود محلّى، ياسمين', '#C7588A', '#4B0E3C', '#C84A8C'),
  S('amber-sandal', 'bakhoor', 'Amber & Sandalwood', 'عنبر وصندل', 'Amber resin, sandalwood, benzoin', 'عنبر، صندل، جاوي', '#E09A34', '#7A3D0A', '#F0A83C'),

  S('luban', 'bakhoor', 'Omani Hojari Luban', 'لبان حوجري', 'Green Hojari resin, dry oud, cedar', 'لبان حوجري أخضر، عود جاف، خشب الأرز', '#A9A548', '#2C3A1C', '#8E9A46'),
  S('rain', 'bakhoor', 'Rain on Sand', 'مطر على الرمال', 'First rain, warm sand, white amber', 'أول المطر، رمال دافئة، عنبر أبيض', '#8FA3A6', '#2E3230', '#A08C6C', { rare: true }),

  S('taif-rose', 'floral', 'Taif Rose & Amber', 'ورد الطائف', 'Taif rose, honey, warm amber', 'ورد طائفي، عسل، عنبر دافئ', '#E0607C', '#7C1238', '#EE6488'),
  S('yasmin', 'floral', 'Arabian Jasmine', 'ياسمين', 'Night jasmine, green tea, white cedar', 'ياسمين الليل، شاي أخضر، خشب الأرز الأبيض', '#C9D07A', '#1E4A36', '#5FA06C'),
  S('azhar', 'floral', 'Orange Blossom', 'زهر البرتقال', 'Neroli, blossom water, petitgrain', 'نيرولي، ماء الزهر، ورق البرتقال', '#FFA63A', '#E07A14', '#FFD27A', { light: true }),
  S('violet-oud', 'floral', 'Violet & Iris', 'بنفسج وسوسن', 'Violet leaf, iris root, suede', 'ورق البنفسج، سوسن، جلد شامواه', '#8A5AC8', '#2A1454', '#7E4CC4'),
  S('tuberose', 'floral', 'Tuberose & Coconut', 'مسك الروم وجوز الهند', 'Night tuberose, coconut milk, ylang-ylang', 'مسك الروم، حليب جوز الهند، يلانغ يلانغ', '#EFE2B4', '#D2BE84', '#FBF3D6', { light: true }),

  S('gahwa', 'fresh', 'Gahwa & Cardamom', 'قهوة وهيل', 'Light-roast coffee, cardamom, saffron', 'قهوة شقراء، هيل، زعفران', '#B98A3E', '#3C2A12', '#B08440'),
  S('tamr-vanilla', 'fresh', 'Date & Vanilla', 'تمر وفانيليا', 'Khalas date, vanilla, brown sugar', 'تمر خلاص، فانيليا، سكر بني', '#7C3A1C', '#2E100E', '#8E3E26'),
  S('saffron-milk', 'fresh', 'Saffron Milk & Rose', 'حليب بالزعفران', 'Warm milk, saffron threads, rosewater', 'حليب دافئ، خيوط الزعفران، ماء ورد', '#F5B83C', '#DE8E20', '#FFDC8C', { light: true, rare: true }),

  S('bahr', 'fresh', 'Gulf Salt & Ambergris', 'بحر وعنبر', 'Sea salt, ambergris, driftwood', 'ملح البحر، عنبر، أخشاب بحرية', '#3FA8B8', '#063A4C', '#2A9CB0'),
  S('teen', 'fresh', 'Green Fig & Cedar', 'تين وخشب الأرز', 'Fig leaf, coconut milk, cedar', 'ورق التين، حليب جوز الهند، خشب الأرز', '#8FB04A', '#23401A', '#7DA440'),
  S('mango', 'fresh', 'Mango Blossom & Musk', 'زهر المانجو', 'Mango blossom, ripe mango, clean musk', 'زهر المانجو، مانجو ناضجة، مسك نقي', '#F28A1E', '#8A3206', '#FF9E2C', { rare: true }),

  S('hinoki', 'japan', 'Hinoki & Yuzu', 'هينوكي ويوزو', 'Hinoki cypress, yuzu peel, clean steam', 'سرو الهينوكي، قشر اليوزو، بخار نقي', '#D9BE5A', '#3A3A14', '#B8A03C'),
  S('sakura', 'japan', 'Sakura & Rice Milk', 'ساكورا', 'Cherry blossom, rice milk, soft musk', 'زهر الكرز، حليب الأرز، مسك ناعم', '#F2A8BE', '#E08FAA', '#FFDCE6', { light: true }),
  S('matcha', 'japan', 'Matcha & Cedar', 'ماتشا', 'Ground matcha, cedar, warm milk', 'ماتشا مطحونة، خشب الأرز، حليب دافئ', '#86A83C', '#1F3A18', '#6E9A38'),
  S('peach-oolong', 'japan', 'White Peach & Oolong', 'خوخ أبيض وشاي', 'White peach, oolong tea, soft woods', 'خوخ أبيض، شاي الأولونغ، أخشاب ناعمة', '#F0A07C', '#8C3A24', '#F2946C', { rare: true }),
  S('osmanthus', 'japan', 'Osmanthus & Apricot', 'أوسمانثوس ومشمش', 'Kinmokusei blossom, apricot, suede', 'زهر الأوسمانثوس، مشمش، جلد شامواه', '#EE8C2E', '#6E2C08', '#EE8A2C', { rare: true }),

  S('seoul-pear', 'korea', 'Seoul Pear & Freesia', 'كمثرى وفريزيا', 'Korean pear, freesia, white musk', 'كمثرى كورية، فريزيا، مسك أبيض', '#DDE08A', '#B9C06A', '#F4F6CE', { light: true }),
  S('strawberry-milk', 'korea', 'Seoul Strawberry Milk', 'حليب بالفراولة', 'Fresh strawberry, cold milk, white musk', 'فراولة طازجة، حليب بارد، مسك أبيض', '#F58A9C', '#E4697E', '#FFC9D0', { light: true, rare: true }),
  S('magnolia', 'korea', 'Magnolia & Clean Cotton', 'ماغنوليا وقطن', 'Magnolia, washed cotton, dewy pear leaf', 'ماغنوليا، قطن نظيف، ورق كمثرى ندي', '#E6D6E6', '#BFA6C2', '#F6ECF6', { light: true }),

  S('amalfi', 'west', 'Amalfi Lemon', 'ليمون أمالفي', 'Lemon peel, sea air, white thyme', 'قشر الليمون، نسيم البحر، زعتر أبيض', '#F2D544', '#E3B92E', '#FFF0A0', { light: true }),
  S('linen', 'west', 'White Linen', 'كتان أبيض', 'Fresh linen, iris, cool aldehydes', 'كتان نظيف، سوسن، نسيم بارد', '#C4D4E0', '#9FB6C8', '#EAF2F8', { light: true }),
  S('caramel', 'west', 'Salted Caramel & Vanilla', 'كراميل مملّح وفانيليا', 'Salted caramel, bourbon vanilla, toasted sugar', 'كراميل مملّح، فانيليا، سكر محمّص', '#C97A2C', '#4C200A', '#CC7A2A'),
  S('cherry', 'west', 'Black Cherry & Almond', 'كرز أسود ولوز', 'Black cherry, bitter almond, tonka', 'كرز أسود، لوز، تونكا', '#9C1230', '#2C0410', '#A4163A'),
];

export const NOTES = {
  base: [
    { id: 'cambodi', en: 'Aged Cambodi oud', ar: 'عود كمبودي معتّق', aed: 12, color: '#8E3410' }, { id: 'oud', en: 'Smoky oud', ar: 'عود مدخّن', aed: 5, color: '#C26A12' }, { id: 'tahara', en: 'Misk Tahara', ar: 'مسك الطهارة', aed: 0, color: '#EADFC8' },
    { id: 'cashmere', en: 'Cashmere musk', ar: 'مسك الكشمير', aed: 7, color: '#C99A78' }, { id: 'luban', en: 'Hojari luban', ar: 'لبان حوجري', aed: 4, color: '#A9A548' }, { id: 'ambergris', en: 'Grey ambergris', ar: 'عنبر رمادي', aed: 9, color: '#3FA8B8' },
  ],
  heart: [
    { id: 'taif', en: 'Taif rose', ar: 'ورد طائفي', aed: 5, color: '#E0607C' }, { id: 'saffron', en: 'Saffron', ar: 'زعفران', aed: 7, color: '#D2550F' }, { id: 'bakhoor', en: 'Emirati bakhoor', ar: 'بخور إماراتي', aed: 4, color: '#D98A1C' },
    { id: 'jasmine', en: 'Jasmine', ar: 'ياسمين', aed: 2, color: '#C9D07A' }, { id: 'cardamom', en: 'Cardamom', ar: 'هيل', aed: 0, color: '#8FB04A' }, { id: 'vanilla', en: 'Smoked vanilla', ar: 'فانيليا مدخّنة', aed: 2, color: '#D0A468' },
  ],
  top: [
    { id: 'bergamot', en: 'Bergamot', ar: 'برغموت', aed: 0, color: '#D8CF5A' }, { id: 'honey', en: 'Sidr honey', ar: 'عسل سدر', aed: 5, color: '#E0A010' }, { id: 'pepper', en: 'Pink pepper', ar: 'فلفل وردي', aed: 0, color: '#E07C84' },
    { id: 'cedar', en: 'Cedar', ar: 'خشب الأرز', aed: 0, color: '#A0713C' }, { id: 'mint', en: 'Mint', ar: 'نعناع', aed: 0, color: '#4FB07A' }, { id: 'rosewater', en: 'Rosewater', ar: 'ماء ورد', aed: 0, color: '#F0C4C4' },
  ],
};

export const podPrice = (scent, size) => (scent.podAed ?? DEVICES[size].podAed) + (scent.extraAed || 0);

// Prices one set: the first pods are included with the device, the rest are paid.
export function priceSet({ mode, size, picks, stand, discs, name }, freePods, deal) {
  const included = mode === 'pods' ? 0 : 1 + freePods;
  const inside = picks.slice(0, included), extra = picks.slice(included);
  const device = mode === 'pods' ? 0 : (deal ?? DEVICES[size].aed) + inside.reduce((s, p) => s + (p.extraAed || 0), 0) + (cleanName(name).trim() ? ENGRAVE.aed : 0);
  const pods = extra.reduce((s, p) => s + podPrice(p, size), 0);
  return { included, inside, extra, device, total: device + pods + (stand ? STAND.aed : 0) + (discs ? DISCS.aed : 0), saved: mode === 'pods' ? 0 : inside.slice(1).reduce((s, p) => s + podPrice(p, size) - (p.extraAed || 0), 0) };
}


/* ---- "Name your price", Pocket only ---- */
export function answerOffer(v) {
  const full = DEVICES.pocket.aed, r = v / full;
  if (r >= 0.85) return { kind: 'yes', aed: +Math.min(v, full).toFixed(2) };
  if (r >= 0.72) return { kind: 'counter', aed: +(full * 0.87).toFixed(2) };
  return { kind: 'low', near: full * 0.85 };
}

/* ---- Mix your own ---- */
export const LAYERS = ['base', 'heart', 'top'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function mixScent({ base, heart, top, b, h, name = '' }) {
  const pick = { base, heart, top }, share = { base: b, heart: h, top: 100 - b - h };
  const note = (l) => NOTES[l].find((n) => n.id === pick[l]);
  if (!LAYERS.every(note) || !(b >= 30 && b <= 70 && h >= 15 && h <= 55 && b + h <= 90) || !Number.isInteger(b) || !Number.isInteger(h)) throw new Error('blend');
  const nm = String(name).trim().slice(0, 16), c = [0, 1, 2].map((i) => LAYERS.reduce((s, l) => s + (rgb(note(l).color)[i] * share[l]) / 100, 0));
  const lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, text = (g) => LAYERS.map((l) => `${share[l]}% ${note(l)[g]}`).join(g === 'ar' ? '، ' : ', ');
  return { id: `mix-${base}-${heart}-${top}-${b}-${h}-${nm}`, mix: { base, heart, top, b, h, name: nm }, name: { en: nm || 'Your blend', ar: nm || 'خلطتك' }, arabic: 'خلطتك', notes: { en: text('en'), ar: text('ar') }, oil: hex(c), deep: hex(c.map((v) => (v * 0.3) / Math.max(0.42, lum))), glow: hex(c), light: false, extraAed: LAYERS.reduce((s, l) => s + note(l).aed, 0) };
}

/* ---- Bag. The browser and the payment server both price the bag here, so they always agree,
   and the server never trusts a price sent by the browser. ---- */
// Letters, numbers, spaces and . ' & - only, so every name can really be carved
export const cleanName = (s) => (typeof s === 'string' ? s : '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'&-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, ENGRAVE.max);

export const leanItem = (i) => ({ type: i.type, size: i.size, qty: i.qty, free: !!i.free, offer: i.offer, engrave: i.engrave || undefined, scents: i.scents.map((s) => (s.mix ? { mix: s.mix } : s.id)) });

export function fullItem(x) {
  const qty = Number(x?.qty); if (!Number.isInteger(qty) || qty < 1 || qty > 50) throw new Error('quantity');
  if (x.type === 'stand') return { id: 'stand', type: 'stand', size: null, scents: [], qty, priceAed: STAND.aed };
  const d = Object.hasOwn(DEVICES, x.size) ? DEVICES[x.size] : null; if (!d) throw new Error('device');
  if (x.type === 'disc') return { id: `disc-${x.size}`, type: 'disc', size: x.size, scents: [], qty, priceAed: DISCS.aed };
  if (!Array.isArray(x.scents)) throw new Error('scent');
  const scents = x.scents.map((s) => { const f = s?.mix ? mixScent(s.mix) : SCENTS.find((k) => k.id === s); if (!f) throw new Error('scent'); return f; });
  if (x.type === 'pod') { if (scents.length !== 1) throw new Error('scent'); return { id: `pod-${x.size}-${scents[0].id}`, type: 'pod', size: x.size, scents, qty, priceAed: podPrice(scents[0], x.size) }; }
  if (x.type !== 'device') throw new Error('type');
  const engrave = cleanName(x.engrave).trim();
  const free = !!x.free; if (scents.length !== (free ? 1 + FREE_PODS : 1) || (free && qty !== 1)) throw new Error('free pods');
  let base = d.aed, offer; if (x.offer != null) { const a = d.offers && answerOffer(Number(x.offer)); if (!a || a.kind !== 'yes') throw new Error('offer'); base = offer = a.aed; }
  return { id: `${x.size}-${free ? 'first' : 'next'}-${offer ?? ''}-${engrave}-${scents.map((s) => s.id).join('+')}`, type: 'device', size: x.size, scents, free, offer, engrave, qty, priceAed: +(base + (engrave ? ENGRAVE.aed : 0) + scents.reduce((s, p) => s + (p.extraAed || 0), 0)).toFixed(2) };
}

export function sumBag(items) {
  const subtotal = items.reduce((s, i) => s + Math.round(i.priceAed * 100) * i.qty, 0) / 100;
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY ? 0 : DELIVERY;
  return { subtotal, delivery, total: +(subtotal + delivery).toFixed(2) };
}
