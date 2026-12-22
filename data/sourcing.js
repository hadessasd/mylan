// PRIVATE: never sent to the browser. Used for SOURCING.md and /api/admin/margins.
// jpRetailYen: typical Japanese shelf price (approximate; confirm with your supplier).
// weightKg: shipped weight incl. packaging (approximate), used to estimate air freight.

export const FX_JPY_TO_AED = 0.0245;
export const WHOLESALE_RATIO = 0.70;
export const DUTY_AND_CLEARANCE = 0.10;
export const AIR_FREIGHT_AED_PER_KG = 25;
export const VAT = 0.05;

export const SOURCING = {
  'dprogram-lotion': { jpRetailYen: 3300, weightKg: 0.20 },
  'elixir-brightening-lotion': { jpRetailYen: 3740, weightKg: 0.28 },
  'hl-gokujyun-lotion': { jpRetailYen: 900, weightKg: 0.23 },
  'hl-premium-lotion': { jpRetailYen: 1300, weightKg: 0.23 },
  'kikumasamune-lotion': { jpRetailYen: 880, weightKg: 0.58 },
  'nameraka-lotion': { jpRetailYen: 1100, weightKg: 0.26 },
  'curel-lotion': { jpRetailYen: 2300, weightKg: 0.21 },
  'minon-lotion': { jpRetailYen: 2000, weightKg: 0.21 },
  'sekkisei-lotion': { jpRetailYen: 5500, weightKg: 0.40 },
  'hatomugi': { jpRetailYen: 700, weightKg: 0.58 },
  'melano-premium': { jpRetailYen: 1628, weightKg: 0.05 },
  'melano-cc': { jpRetailYen: 1300, weightKg: 0.05 },
  'melano-gel': { jpRetailYen: 1500, weightKg: 0.16 },
  'obagi-c25': { jpRetailYen: 11000, weightKg: 0.08 },
  'haku-melano-focus': { jpRetailYen: 11550, weightKg: 0.15 },
  'decorte-liposome': { jpRetailYen: 12100, weightKg: 0.20 },
  'sk2-fte': { jpRetailYen: 29150, weightKg: 0.52 },
  'cpb-le-serum': { jpRetailYen: 30800, weightKg: 0.30 },
  'pola-ba-lotion': { jpRetailYen: 22000, weightKg: 0.38 },
  'albion-skin-conditioner': { jpRetailYen: 5500, weightKg: 0.34 },
  'ipsa-time-reset-aqua': { jpRetailYen: 4400, weightKg: 0.30 },
  'suqqu-vialume-serum': { jpRetailYen: 22000, weightKg: 0.24 },
  'orbis-u-lotion': { jpRetailYen: 2970, weightKg: 0.28 },
  'attenir-cleansing-oil': { jpRetailYen: 1980, weightKg: 0.24 },
  'shiseido-ultimune': { jpRetailYen: 13200, weightKg: 0.28 }, // check current Japan price
  'fancl-oil': { jpRetailYen: 1980, weightKg: 0.16 },
  'dhc-oil': { jpRetailYen: 3000, weightKg: 0.28 },
  'softymo-oil': { jpRetailYen: 750, weightKg: 0.30 },
  'senka-whip': { jpRetailYen: 550, weightKg: 0.15 },
  'melano-az-wash': { jpRetailYen: 1320, weightKg: 0.13 },
  'kikumasamune-wash': { jpRetailYen: 990, weightKg: 0.23 },
  'hl-foam-wash': { jpRetailYen: 800, weightKg: 0.22 },
  'curel-foam': { jpRetailYen: 1500, weightKg: 0.21 },
  'dprogram-emulsion': { jpRetailYen: 3520, weightKg: 0.17 },
  'curel-cream': { jpRetailYen: 2800, weightKg: 0.12 },
  'minon-milk': { jpRetailYen: 2200, weightKg: 0.15 },
  'hl-perfect-gel': { jpRetailYen: 1500, weightKg: 0.17 },
  'ihada-night-pack': { jpRetailYen: 1980, weightKg: 0.12 },
  'biore-watery-essence': { jpRetailYen: 1100, weightKg: 0.10 },
  'anessa-gel': { jpRetailYen: 2860, weightKg: 0.12 },
  'anessa-milk': { jpRetailYen: 3300, weightKg: 0.10 },
  'allie-gel': { jpRetailYen: 2200, weightKg: 0.12 },
  'skinaqua-toneup': { jpRetailYen: 900, weightKg: 0.11 },
  'skinaqua-gel': { jpRetailYen: 1000, weightKg: 0.19 },
  'canmake-mermaid': { jpRetailYen: 825, weightKg: 0.07 },
  'biore-mist': { jpRetailYen: 1500, weightKg: 0.12 },
  'lululun-hydra-pd': { jpRetailYen: 1980, weightKg: 0.20 },
  'lululun-green': { jpRetailYen: 1700, weightKg: 0.55 },
  'saborino-morning': { jpRetailYen: 1430, weightKg: 0.45 },
  'keana-rice-mask': { jpRetailYen: 770, weightKg: 0.25 },
  'lip-fondue': { jpRetailYen: 990, weightKg: 0.03 },
  'biore-sarasara': { jpRetailYen: 500, weightKg: 0.10 },
  'curel-spray': { jpRetailYen: 1100, weightKg: 0.10 },
  'fino-hair-mask': { jpRetailYen: 1000, weightKg: 0.28 },
  'andhoney-oil': { jpRetailYen: 1540, weightKg: 0.18 },
  'oshima-tsubaki': { jpRetailYen: 1800, weightKg: 0.12 },
  'megrhythm': { jpRetailYen: 1320, weightKg: 0.20 },
  'kate-lip-monster-crystal': { jpRetailYen: 1650, weightKg: 0.04 },
  'kate-lip-monster': { jpRetailYen: 1540, weightKg: 0.04 },
  'visee-fake-rouge': { jpRetailYen: 1650, weightKg: 0.04 },
  'majolica-lash-expander': { jpRetailYen: 1760, weightKg: 0.04 },
  'heroine-mascara': { jpRetailYen: 1320, weightKg: 0.04 },
  'dejavu-brow': { jpRetailYen: 990, weightKg: 0.03 },
  'kate-super-sharp-liner': { jpRetailYen: 1210, weightKg: 0.03 },
  'canmake-cream-cheek': { jpRetailYen: 638, weightKg: 0.03 },
  'canmake-marshmallow': { jpRetailYen: 1034, weightKg: 0.06 },
  'canmake-bb': { jpRetailYen: 1320, weightKg: 0.05 },
  'duo-balm-black': { jpRetailYen: 3960, weightKg: 0.16 },
  'suisai-powder-wash': { jpRetailYen: 2200, weightKg: 0.08 },
  'yojiya-blotting': { jpRetailYen: 440, weightKg: 0.02 },
  'biore-pore-pack': { jpRetailYen: 700, weightKg: 0.04 },
  'shiseido-curler': { jpRetailYen: 1100, weightKg: 0.06 },
  'tsubaki-repair-mask': { jpRetailYen: 1320, weightKg: 0.24 },
  'biore-u-body': { jpRetailYen: 1000, weightKg: 0.60 },
  'atrix-hand': { jpRetailYen: 450, weightKg: 0.07 },
  'bub-bath': { jpRetailYen: 700, weightKg: 0.55 },
  'apagard-premio': { jpRetailYen: 1400, weightKg: 0.13 },
  'tokyo-box': { jpRetailYen: 4200, weightKg: 1.10 }
};

export function landedCostAED(id) {
  const s = SOURCING[id] || SOURCING_KR[id];
  if (!s) return null;
  const retailAED = s.krw ? s.krw * FX_KRW_TO_AED : s.jpRetailYen * FX_JPY_TO_AED;
  const wholesale = retailAED * (s.krw ? WHOLESALE_RATIO_KR : WHOLESALE_RATIO);
  return wholesale * (1 + DUTY_AND_CLEARANCE) + s.weightKg * AIR_FREIGHT_AED_PER_KG;
}

export function marginReport(products) {
  return products.map(p => {
    const cost = landedCostAED(p.id);
    const netPrice = p.price / (1 + VAT);
    const profit = cost == null ? null : netPrice - cost;
    return {
      id: p.id, name: `${p.brand} ${p.name}`, price: p.price,
      jpRetailYen: SOURCING[p.id]?.jpRetailYen ?? null,
      krw: SOURCING_KR[p.id]?.krw ?? null,
      landedCost: cost == null ? null : +cost.toFixed(2),
      profitPerUnit: profit == null ? null : +profit.toFixed(2),
      marginPct: profit == null ? null : Math.round((profit / netPrice) * 100)
    };
  });
}

// ---- Korea (prices in won) ----
export const FX_KRW_TO_AED = 0.00266;
export const WHOLESALE_RATIO_KR = 0.50; // K-beauty B2B usually ~45–55% of Korean list price
export const SOURCING_KR = {
  'roundlab-dokdo-toner': { krw: 20000, weightKg: 0.26 },
  'anua-heartleaf-toner': { krw: 28000, weightKg: 0.32 },
  'numbuzin-no9-toner': { krw: 26000, weightKg: 0.22 },
  'torriden-divein-serum': { krw: 25000, weightKg: 0.12 },
  'medicube-pdrn-serum': { krw: 38000, weightKg: 0.09 },
  'vt-reedle-shot-100': { krw: 37000, weightKg: 0.12 },
  'skin1004-centella-ampoule': { krw: 25000, weightKg: 0.2 },
  'boj-glow-serum': { krw: 17000, weightKg: 0.09 },
  'goodal-vita-c': { krw: 29000, weightKg: 0.09 },
  'cosrx-snail-essence': { krw: 25000, weightKg: 0.18 },
  'sulwhasoo-first-care': { krw: 99000, weightKg: 0.25 },
  'sulwhasoo-ginseng-cream': { krw: 260000, weightKg: 0.45 }, // check current Korea price
  'whoo-bichup': { krw: 130000, weightKg: 0.40 }, // check current Korea price
  'manyo-cleansing-oil': { krw: 28000, weightKg: 0.28 },
  'anua-cleansing-oil': { krw: 28000, weightKg: 0.28 },
  'cosrx-lowph-cleanser': { krw: 12000, weightKg: 0.18 },
  'aestura-atobarrier': { krw: 34000, weightKg: 0.12 },
  'torriden-divein-cream': { krw: 28000, weightKg: 0.2 },
  'boj-dynasty-cream': { krw: 24000, weightKg: 0.14 },
  'laneige-water-sleeping': { krw: 38000, weightKg: 0.15 },
  'boj-relief-sun': { krw: 18000, weightKg: 0.08 },
  'roundlab-birch-sun': { krw: 25000, weightKg: 0.08 },
  'mediheal-madecassoside-pads': { krw: 26000, weightKg: 0.35 },
  'torriden-divein-mask': { krw: 22000, weightKg: 0.3 },
  'biodance-collagen-mask': { krw: 28000, weightKg: 0.2 },
  'anua-lha-peeling': { krw: 24000, weightKg: 0.13 },
  'dalba-truffle-spray': { krw: 32000, weightKg: 0.20 },
  'hera-signia-serum': { krw: 195000, weightKg: 0.24 },
  'drg-red-blemish-cream': { krw: 31000, weightKg: 0.18 },
  'tirtir-milk-skin-toner': { krw: 28000, weightKg: 0.26 },
  'isoi-blemish-rose-serum': { krw: 44000, weightKg: 0.14 },
  'tamburins-shell-cream': { krw: 32000, weightKg: 0.10 },
  'seoul-box': { krw: 60000, weightKg: 1.1 } // Korean list value of contents (more than AED 149 at UAE shelf prices)
};
