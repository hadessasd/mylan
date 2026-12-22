// HADAYA catalogue: real skincare made in Japan and Korea, sourced from authorised channels.
// Prices in AED (VAT inclusive). The server re-reads this file on start.
//
// step:       cleanse_oil | cleanse_foam | lotion | serum | moisturizer | allinone | sunscreen | mask | eye | lip | hair | body | box
// category:   skincare | sun | mask | body | hair | lips | selfcare | box
// concerns:   weights 0–1 for oil, dry, sensitive, spots, texture, dullness, uv
// skinTypes:  dry | normal | combination | oily | sensitive
// benefit:    the one-line reason to buy (shown on cards)
// highlights: three short "why people love it" points
// trending:   1–10 = position in our "Trending in Japan" edit
// award:      only verified awards
// alcoholFree / fragranceFree: only true where the maker states it
// pack/art:   drives the 3D render and the fallback illustration
// Real photos: drop files into public/img/products/<id>/ (1.jpg, 2.jpg…). They appear automatically.

const JAPAN = [
  // ───────────── LOTIONS & TONERS ─────────────
  {
    id: 'dprogram-lotion', name: 'Moist Care Lotion EX', jp: 'd プログラム モイストケア ローション EX',
    brand: 'd program', maker: 'Shiseido Japan', size: '125 ml', price: 149,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, dry: 1, texture: 0.4 }, skinTypes: ['sensitive', 'dry', 'normal', 'combination'],
    alcoholFree: true, fragranceFree: true, trending: 1,
    award: '@cosme Best Cosmetics Awards 2026 (first half): Grand Prize',
    benefit: 'Calms reactive skin and keeps it hydrated all day.',
    highlights: ['Japan’s most-awarded lotion of 2026', 'Made for skin that stings with other toners', 'Supports a weak moisture barrier'],
    key: ['Barrier-supporting moisturisers', 'Medicated (quasi-drug) formula in Japan'],
    desc: 'Shiseido’s sensitive-skin line, relaunched in late 2025 and voted Japan’s best new skincare product of 2026. A soft, hydrating lotion for skin that turns red, tight or patchy when the air-con or the weather changes.',
    howTo: 'Pat into clean skin morning and night. Follow with the Moist Care Emulsion EX.',
    pack: 'bottle', art: { body: '#F4F6F8', cap: '#2C6E9B', band: '#BFD8EA' }, bestseller: true
  },
  {
    id: 'elixir-brightening-lotion', name: 'Brightening Lotion (Moist)', jp: 'エリクシール ブライトニング ローション しっとり',
    brand: 'Elixir', maker: 'Shiseido Japan', size: '170 ml', price: 169,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dullness: 1, spots: 0.7, dry: 0.6 }, skinTypes: ['normal', 'dry', 'combination'],
    alcoholFree: false, fragranceFree: false, trending: 9,
    award: '@cosme Best Cosmetics Awards 2026 (first half): Best Lotion, 3rd place',
    benefit: 'Hydrates while it evens out a dull, uneven tone.',
    highlights: ['Award-winning lotion from Shiseido’s Elixir', 'Rich, moist texture for dry, dull skin', 'Pairs hydration with brightening care'],
    key: ['Brightening care', 'Collagen-supporting moisturisers'],
    desc: 'Elixir is one of Japan’s favourite department-store-quality drugstore lines. This lotion focuses on skin that looks tired and uneven, giving a glossy, hydrated finish.',
    howTo: 'Soak a cotton pad or pat in with hands after cleansing, morning and night.',
    pack: 'bottle_tall', art: { body: '#FBF4EE', cap: '#C9A86A', band: '#E8D3B3', capMetal: true }
  },
  {
    id: 'hl-gokujyun-lotion', name: 'Gokujyun Hyaluronic Lotion', jp: '肌ラボ 極潤ヒアルロン液',
    brand: 'Hada Labo', maker: 'Rohto Pharmaceutical', size: '170 ml', price: 59,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 0.6, texture: 0.4 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'Floods AC-dried skin with water, with no sticky finish.',
    highlights: ['Japan’s classic hyaluronic lotion', 'Free from fragrance, colourants and alcohol', 'Suits every skin type'],
    key: ['Hyaluronic acid (multiple types)'],
    desc: 'The bottle Japan reaches for after every shower. A slightly thick, watery lotion that pulls moisture into skin dried out by air-conditioning, with no stickiness left behind.',
    howTo: 'Pat a coin-sized amount into clean skin, morning and night. Layer twice on very dry days.',
    pack: 'bottle', art: { body: '#E9EEF6', cap: '#1F3A8A', band: '#5B7FD0' }, bestseller: true
  },
  {
    id: 'hl-premium-lotion', name: 'Gokujyun Premium Lotion', jp: '肌ラボ 極潤プレミアム ヒアルロン液',
    brand: 'Hada Labo', maker: 'Rohto Pharmaceutical', size: '170 ml', price: 75,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 0.5, texture: 0.5, dullness: 0.3 }, skinTypes: ['dry', 'normal', 'sensitive'],
    alcoholFree: true, fragranceFree: true, trending: 6,
    benefit: 'Seven kinds of hyaluronic acid for plump, bouncy skin.',
    highlights: ['A richer, serum-like version of the classic', 'Fragrance-free and alcohol-free', 'Mildly acidic, close to skin’s own pH'],
    key: ['7 types of hyaluronic acid'],
    desc: 'The richer sister of the classic lotion, with seven kinds of hyaluronic acid in a serum-like texture. Made for skin that feels tight by mid-afternoon.',
    howTo: 'Press into skin after cleansing. A little goes a long way.',
    pack: 'bottle', art: { body: '#F1E9DA', cap: '#8A6A2A', band: '#C9A55C', capMetal: true }
  },
  {
    id: 'kikumasamune-lotion', name: 'Sake High Moist Lotion', jp: '菊正宗 日本酒の化粧水 高保湿',
    brand: 'Kikumasamune', maker: 'Kiku-Masamune Sake Brewing', size: '500 ml', price: 55,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 0.8, dullness: 0.6, texture: 0.4 }, skinTypes: ['normal', 'combination', 'oily', 'dry'],
    alcoholFree: false, fragranceFree: false, trending: 7,
    benefit: 'A half-litre of sake-brewery lotion for soft, glowing skin.',
    highlights: ['Made by a sake brewery founded in 1659', 'Huge 500 ml bottle lasts for months', 'Great for lotion masks and body'],
    key: ['Japanese sake extract', 'Rice ferment'],
    desc: 'A cult bargain from one of Japan’s oldest sake brewers. Rice-ferment extracts give a fresh, glowy finish, and the giant bottle means you can use it generously on face and body.',
    howTo: 'Splash on or soak cotton pads for a 5-minute lotion mask. Contains alcohol from sake.',
    pack: 'bottle_big', art: { body: '#EEF1F5', cap: '#1E2D5A', band: '#D9E0EA' }
  },
  {
    id: 'nameraka-lotion', name: 'Soy Milk Isoflavone Lotion', jp: 'なめらか本舗 豆乳イソフラボン 化粧水',
    brand: 'Nameraka Honpo', maker: 'Tokiwa Pharmaceutical', size: '200 ml', price: 55,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 0.8, texture: 0.6 }, skinTypes: ['normal', 'dry', 'combination'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Soy-milk hydration that leaves skin silky and smooth.',
    highlights: ['Japan’s much-loved “tofu” skincare line', 'Milky-soft texture', 'Gentle everyday hydration'],
    key: ['Soy milk ferment', 'Soy isoflavones'],
    desc: 'Made with Japanese soy milk, this lotion is a long-standing drugstore favourite for skin that feels rough or lacks bounce.',
    howTo: 'Pat into skin after cleansing.',
    pack: 'bottle', art: { body: '#FFFDF6', cap: '#9C7B4B', band: '#F1E4C8' }
  },
  {
    id: 'curel-lotion', name: 'Moisture Facial Lotion II', jp: 'キュレル 潤浸保湿 化粧水 II',
    brand: 'Curél', maker: 'Kao Corporation', size: '150 ml', price: 109,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, dry: 0.9 }, skinTypes: ['sensitive', 'dry'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'A ceramide-care lotion that won’t sting reactive skin.',
    highlights: ['From Japan’s leading sensitive-skin brand', 'No fragrance, colourant or added alcohol', 'Safe after sun or harsh treatments'],
    key: ['Ceramide care', 'pH balanced'],
    desc: 'A soft, hydrating lotion for reactive skin that stings with most toners. A safe first step after a sunburn or a harsh treatment.',
    howTo: 'Pat into skin after cleansing.',
    pack: 'bottle', art: { body: '#F3F6F2', cap: '#3C6E8F', band: '#7FA9C4' }
  },
  {
    id: 'minon-lotion', name: 'Amino Moist Charge Lotion II', jp: 'ミノン アミノモイスト モイストチャージ ローション II',
    brand: 'Minon', maker: 'Daiichi Sankyo Healthcare', size: '150 ml', price: 99,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { sensitive: 0.9, dry: 1 }, skinTypes: ['sensitive', 'dry'],
    alcoholFree: false, fragranceFree: true,
    benefit: 'Amino-acid moisture for dry, delicate skin.',
    highlights: ['Developed by a pharmaceutical company', 'Fragrance-free', 'Rich, comforting texture'],
    key: ['Amino acids'],
    desc: 'Made for dry, sensitive skin. A rich lotion built around amino acids that leaves skin soft and calm.',
    howTo: 'Press into skin morning and night.',
    pack: 'bottle', art: { body: '#FBEFF1', cap: '#B04A63', band: '#E59AAB' }
  },
  {
    id: 'sekkisei-lotion', name: 'Medicated Lotion', jp: 'コーセー 薬用 雪肌精',
    brand: 'Kosé Sekkisei', maker: 'Kosé Corporation', size: '200 ml', price: 249,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dullness: 1, spots: 0.7, texture: 0.6 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'The famous blue bottle for clearer, brighter-looking skin.',
    highlights: ['Sold in Japan since 1985', 'Japanese herbal extracts', 'The gift people bring back from Tokyo'],
    proof: 'A medicated (quasi-drug) lotion in Japan, with Kosé’s herbal extracts.',
    key: ['Coix seed, angelica and other herbal extracts'],
    desc: 'A clarifying herbal lotion for dull, uneven-looking skin, and one of the most recognisable bottles in Japanese beauty.',
    howTo: 'Soak a cotton pad and sweep over skin, or pat in with hands, morning and night.',
    pack: 'bottle_tall', art: { body: '#CFE0F6', cap: '#EEF2F8', band: '#1C3F94' }
  },
  {
    id: 'hatomugi', name: 'Hatomugi Skin Conditioner', jp: 'ナチュリエ スキンコンディショナー',
    brand: 'Naturie', maker: 'Imju', size: '500 ml', price: 49,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 0.6, texture: 0.5, oil: 0.3 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A light, splash-on lotion for after the gym or beach.',
    highlights: ['Japan’s famous half-litre hatomugi bottle', 'Very light, refreshing texture', 'Lasts for months'],
    key: ['Coix seed (hatomugi) extract'],
    desc: 'Light enough to splash on after the gym, and generous enough for face and body.',
    howTo: 'Pat on generously, or soak cotton pads for a quick lotion mask.',
    pack: 'bottle_big', art: { body: '#EEF6EC', cap: '#5B8C3A', band: '#A3CB86' }
  },

  // ───────────── SERUMS & TREATMENTS ─────────────
  {
    id: 'melano-premium', name: 'Premium Brightening Essence', jp: 'メラノCC 薬用しみ集中対策 プレミアム美容液',
    brand: 'Melano CC', maker: 'Rohto Pharmaceutical', size: '20 ml', price: 85,
    step: 'serum', category: 'skincare', routine: 'pm',
    concerns: { spots: 1, dullness: 0.9, texture: 0.4 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 2,
    benefit: 'Japan’s cult vitamin C serum, upgraded for stubborn dark marks.',
    highlights: ['The premium version of Japan’s best-known spot serum', 'Active vitamin C', 'Fades the look of sun and breakout marks'],
    key: ['Active vitamin C', 'Vitamin C derivatives', 'Vitamin E'],
    desc: 'The upgraded version of the tiny tube that made Melano CC famous. A stronger blend of vitamin C for dark marks left by sun and breakouts.',
    howTo: 'A few drops on marks or the whole face at night after lotion. Start every other night. Always wear sunscreen the next day.',
    pack: 'mini_tube', art: { body: '#FFE9A8', cap: '#C78A00', band: '#F2B705' }, bestseller: true
  },
  {
    id: 'melano-cc', name: 'Intensive Anti-Spot Essence', jp: 'メラノCC 薬用しみ集中対策美容液',
    brand: 'Melano CC', maker: 'Rohto Pharmaceutical', size: '20 ml', price: 69,
    step: 'serum', category: 'skincare', routine: 'pm',
    concerns: { spots: 1, dullness: 0.8, texture: 0.3 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'The tiny yellow tube that fades the look of dark marks.',
    highlights: ['One of Japan’s best-selling serums', 'Active vitamin C', 'Affordable entry to vitamin C'],
    key: ['Active vitamin C', 'Vitamin E'],
    desc: 'The original tiny yellow tube with a cult following for dark marks left by sun and breakouts. Strong vitamin C, so start every other night.',
    howTo: 'Apply a few drops to marks or the whole face at night after lotion. Always wear sunscreen the next day.',
    pack: 'mini_tube', art: { body: '#FFF4C9', cap: '#E2A400', band: '#F7C948' }
  },
  {
    id: 'melano-gel', name: 'Vitamin C Brightening Gel', jp: 'メラノCC 薬用しみ対策 美白ジェル',
    brand: 'Melano CC', maker: 'Rohto Pharmaceutical', size: '100 g', price: 79,
    step: 'allinone', category: 'skincare', routine: 'both',
    concerns: { spots: 0.8, dullness: 0.8, oil: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'An all-in-one vitamin C gel for oily skin in hot weather.',
    highlights: ['Lotion, serum and moisturiser in one', 'Light gel that never feels heavy', 'Ideal for Gulf summers'],
    key: ['Vitamin C', 'Vitamin E'],
    desc: 'A refreshing gel that brings Melano CC’s vitamin C into a single step. Perfect when it’s too hot for layers.',
    howTo: 'Smooth over clean skin morning and night.',
    pack: 'jar', art: { body: '#FFF3C4', cap: '#E3A000', band: '#FBD45B' }
  },
  {
    id: 'obagi-c25', name: 'C25 Serum Neo', jp: 'オバジC25セラム ネオ',
    brand: 'Obagi', maker: 'Rohto Pharmaceutical', size: '12 ml', price: 449,
    step: 'serum', category: 'skincare', routine: 'pm',
    concerns: { dullness: 1, texture: 0.8, spots: 0.7 }, skinTypes: ['normal', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'High-strength pure vitamin C for smooth, radiant skin.',
    highlights: ['Rohto’s Japan-market Obagi C line', 'High concentration of pure vitamin C', 'For visible texture and dullness'],
    proof: '25% pure vitamin C, the strongest in Obagi’s Japanese range.',
    key: ['Pure vitamin C (high concentration)'],
    desc: 'Obagi in Japan is made by Rohto Pharmaceutical, and its C series is known for a high concentration of pure vitamin C. This is the flagship serum for skin that wants a real glow.',
    howTo: 'Use 1–2 drops at night on dry skin before lotion. Start a few times a week. Wear sunscreen daily.',
    pack: 'dropper', art: { body: '#2A2A2E', cap: '#C9A86A', band: '#E6D3A8', capMetal: true }
  },
  {
    id: 'haku-melano-focus', name: 'Melano Focus Spot Serum', jp: 'HAKU メラノフォーカス',
    brand: 'HAKU', maker: 'Shiseido Japan', size: '45 g', price: 469,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { spots: 1, dullness: 0.8 }, skinTypes: ['normal', 'combination', 'oily', 'dry'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Shiseido’s premium serum for dark spots and uneven tone.',
    highlights: ['Shiseido’s dedicated brightening brand', 'Medicated (quasi-drug) in Japan', 'A long-running Japanese bestseller'],
    proof: 'A medicated (quasi-drug) brightening serum in Japan, targeting the look of dark spots.',
    key: ['Brightening actives'],
    desc: 'HAKU is Shiseido’s brand built around dark spots. Melano Focus is its signature serum, a classic in Japanese department stores and drugstores.',
    howTo: 'Apply after lotion, morning and night. Always follow with sunscreen in the day.',
    pack: 'pump_tall', art: { body: '#F7F8FA', cap: '#B9BEC8', band: '#E2E6EE', capMetal: true }
  },
  {
    id: 'decorte-liposome', name: 'Liposome Advanced Repair Serum', jp: 'コスメデコルテ リポソーム アドバンスト リペアセラム',
    brand: 'Cosme Decorte', maker: 'Kosé Corporation', size: '50 ml', price: 529,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, texture: 0.8, dullness: 0.7 }, skinTypes: ['dry', 'normal', 'combination', 'sensitive'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Japan’s luxury bestseller for supple, glowing skin.',
    highlights: ['Kosé’s prestige serum', 'Liposome technology for deep hydration', 'A best-selling luxury serum in Japan'],
    proof: 'Multi-layer liposome capsules that release moisture over time.',
    key: ['Multi-layer liposomes'],
    desc: 'The serum that made Cosme Decorte a global name. Its liposome capsules deliver moisture for skin that looks plumper and smoother.',
    howTo: 'Use straight after cleansing, before lotion, morning and night.',
    pack: 'bottle_slim', art: { body: '#1E2A4F', cap: '#D7DCE6', band: '#33427A', capMetal: true }
  },

  {
    id: 'sk2-fte', name: 'Facial Treatment Essence', jp: 'SK-II フェイシャル トリートメント エッセンス',
    brand: 'SK-II', maker: 'P&G Prestige', size: '230 ml', price: 949,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dullness: 0.9, texture: 0.9, dry: 0.7 }, skinTypes: ['oily', 'combination', 'dry', 'normal', 'sensitive'],
    alcoholFree: true, fragranceFree: true, premium: true,
    benefit: 'The cult essence with over 90% Pitera™ for clearer, smoother-looking skin.',
    highlights: ['Over 90% Pitera™, SK-II’s own fermented ingredient', 'Ranked No.2 lotion by @cosme reviewers, autumn 2026', 'Full-size 230 ml Japan-market bottle'],
    proof: 'Pitera™, a yeast ferment, makes up over 90% of the formula.',
    key: ['Pitera™ (Galactomyces ferment filtrate)'],
    desc: 'The essence that built SK-II. A watery, fermented treatment you press into skin after cleansing. It softens, hydrates and makes the rest of your routine work harder, and regular users say skin looks clearer and more even.',
    howTo: 'After cleansing, pour into your palms or onto a cotton pad and press into face and neck, morning and night.',
    pack: 'bottle_lux', art: { body: '#8E2430', cap: '#C9CDD4', band: '#6E1B25', capMetal: true }
  },
  {
    id: 'cpb-le-serum', name: 'Le Sérum', jp: 'クレ・ド・ポー ボーテ ル・セラム',
    brand: 'Clé de Peau Beauté', maker: 'Shiseido', size: '50 ml', price: 1149,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { texture: 0.9, dullness: 0.9, dry: 0.8 }, skinTypes: ['dry', 'normal', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Shiseido’s most luxurious first serum for soft, plump, radiant skin.',
    highlights: ['Shiseido’s top luxury house', 'Medicated (quasi-drug) formula in Japan', 'Refillable bottle'],
    proof: 'Tested in Japan to make fine lines from dryness less visible.',
    key: ['Skin-Empowering Illuminator complex', 'Hydrating botanicals'],
    desc: 'The first step of the Clé de Peau Beauté ritual. It sinks in instantly, leaves skin silky and supple, and preps it to absorb everything that follows.',
    howTo: 'Three pumps straight after cleansing, morning and night, before lotion.',
    pack: 'pump_lux', art: { body: '#ECE6F3', cap: '#C9A55A', band: '#B6A3D4', capMetal: true }
  },
  {
    id: 'shiseido-ultimune', name: 'Ultimune Power Infusing Serum', jp: 'SHISEIDO アルティミューン パワライジング セラム',
    brand: 'Shiseido', maker: 'Shiseido', size: '50 ml', price: 499,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { texture: 0.8, dullness: 0.8, dry: 0.7, sensitive: 0.4 }, skinTypes: ['oily', 'combination', 'dry', 'normal', 'sensitive'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Shiseido’s No.1 serum for stronger, smoother, more radiant-looking skin.',
    highlights: ['Shiseido’s best-selling serum', 'Fermented camellia and reishi', 'Made in Japan'],
    proof: 'In Shiseido’s consumer test, skin looked smoother and more radiant after one bottle.',
    key: ['Fermented camellia', 'Reishi mushroom extract'],
    desc: 'Shiseido’s flagship serum, used before everything else. It strengthens the look of skin against city life, sun and air-conditioning, for a smoother, bouncier, more radiant finish.',
    howTo: 'Two pumps after cleansing, morning and night, before your other serums.',
    pack: 'pump_lux', art: { body: '#B71E2C', cap: '#D9DCE2', band: '#8F1622', capMetal: true }
  },

  // ───────────── CLEANSERS ─────────────
  {
    id: 'fancl-oil', name: 'Mild Cleansing Oil', jp: 'ファンケル マイルドクレンジング オイル',
    brand: 'Fancl', maker: 'Fancl Corporation', size: '120 ml', price: 99,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.6, sensitive: 0.5 }, skinTypes: ['oily', 'combination', 'normal', 'dry', 'sensitive'],
    alcoholFree: false, fragranceFree: true,
    benefit: 'Melts sunscreen, makeup and blackheads, then rinses clean.',
    highlights: ['One of Japan’s best-known cleansing oils', 'Made without preservatives or fragrance', 'Loved for clearing clogged pores'],
    key: ['Gentle cleansing oils'],
    desc: 'Fancl is known in Japan for preservative-free skincare. Its cleansing oil lifts waterproof sunscreen and the gritty feel of clogged pores without stripping.',
    howTo: 'Massage onto dry skin with dry hands, add water to emulsify, rinse. Follow with a foam wash.',
    pack: 'bottle', art: { body: '#F3F3F0', cap: '#2E7D4F', band: '#BFD8C7' }
  },
  {
    id: 'dhc-oil', name: 'Deep Cleansing Oil', jp: 'DHC 薬用ディープクレンジングオイル',
    brand: 'DHC', maker: 'DHC Corporation', size: '200 ml', price: 139,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { oil: 0.7, texture: 0.8 }, skinTypes: ['oily', 'combination', 'normal', 'dry'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'The original olive cleansing oil for a deep, gentle clean.',
    highlights: ['The original Japanese cleansing oil', 'Olive oil base', 'Rinses off with water'],
    key: ['Olive oil'],
    desc: 'The cleansing oil that started the trend. Melts waterproof sunscreen, makeup and the day’s sebum, then rinses off with water.',
    howTo: 'Massage onto dry skin with dry hands, emulsify with water, rinse.',
    pack: 'pump_tall', art: { body: '#F0EEDB', cap: '#5A6B2E', band: '#A8B565' }
  },
  {
    id: 'softymo-oil', name: 'Speedy Cleansing Oil', jp: 'ソフティモ スピーディ クレンジングオイル',
    brand: 'Softymo', maker: 'Kosé Cosmeport', size: '230 ml', price: 45,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { oil: 0.6, texture: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Removes sunscreen in seconds, for less than AED 50.',
    highlights: ['Best-value first cleanse', 'Big 230 ml pump', 'Fast and light'],
    key: ['Fast, light cleansing oil'],
    desc: 'A drugstore staple that removes sunscreen and light makeup in seconds.',
    howTo: 'Massage onto dry skin, emulsify with water, rinse.',
    pack: 'pump_tall', art: { body: '#FFF6DE', cap: '#D9822B', band: '#F2B661' }
  },
  {
    id: 'senka-whip', name: 'Perfect Whip', jp: 'SENKA パーフェクトホイップ',
    brand: 'Senka', maker: 'Fine Today', size: '120 g', price: 35,
    step: 'cleanse_foam', category: 'skincare', routine: 'both',
    concerns: { oil: 0.8, texture: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Thick, bouncy foam that cuts midday oil.',
    highlights: ['One of Japan’s best-selling face washes', 'Whips into dense foam', 'Great for oily skin in the heat'],
    key: ['Silk proteins', 'Dense whipped foam'],
    desc: 'A tube that whips into thick, bouncy foam. Ideal for oily and combination skin that feels greasy by lunchtime.',
    howTo: 'Lather a pea-sized amount with water until thick, massage, rinse.',
    pack: 'tube', art: { body: '#E4F0FB', cap: '#1E6FC2', band: '#7DB6EC' }, bestseller: true
  },
  {
    id: 'melano-az-wash', name: 'AZmask Enzyme Wash', jp: 'メラノCC+ AZmask',
    brand: 'Melano CC', maker: 'Rohto Pharmaceutical', size: '100 g', price: 65,
    step: 'cleanse_foam', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.7, dullness: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'An enzyme cleanser that smooths rough, congested pores.',
    highlights: ['Enzyme cleanser in a tube', 'For rough texture and pores', 'From the Melano CC family'],
    key: ['Cleansing enzymes'],
    desc: 'Melano CC’s pore-care cleanser keeps active enzymes stable in a tube, for skin that feels rough and congested after sweat and sebum.',
    howTo: 'Use 2–3 times a week at night on damp skin, massage gently and rinse.',
    pack: 'tube', art: { body: '#FFF8DC', cap: '#7A4BA0', band: '#F5C842' }
  },
  {
    id: 'kikumasamune-wash', name: 'Sake Face Wash', jp: '菊正宗 日本酒の洗顔',
    brand: 'Kikumasamune', maker: 'Kiku-Masamune Sake Brewing', size: '200 g', price: 49,
    step: 'cleanse_foam', category: 'skincare', routine: 'both',
    concerns: { dullness: 0.6, oil: 0.5, dry: 0.4 }, skinTypes: ['normal', 'combination', 'dry', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Rich sake foam that cleans without a tight feeling.',
    highlights: ['From a 350-year-old sake brewery', 'Rich, creamy foam', 'Pairs with the Sake Lotion'],
    key: ['Japanese sake extract'],
    desc: 'A creamy foaming wash from the makers of Japan’s favourite sake lotion. Good for dull skin that feels dry after washing.',
    howTo: 'Lather with water, massage and rinse.',
    pack: 'tube', art: { body: '#EEF1F5', cap: '#1E2D5A', band: '#C9D3E2' }
  },
  {
    id: 'hl-foam-wash', name: 'Gokujyun Hyaluronic Foaming Wash', jp: '肌ラボ 極潤 ヒアルロン泡洗顔',
    brand: 'Hada Labo', maker: 'Rohto Pharmaceutical', size: '160 ml', price: 49,
    step: 'cleanse_foam', category: 'skincare', routine: 'both',
    concerns: { dry: 0.7, sensitive: 0.6 }, skinTypes: ['dry', 'normal', 'sensitive', 'combination'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Ready-made foam that never leaves skin tight.',
    highlights: ['Pump dispenses ready foam', 'With hyaluronic acid', 'Gentle enough twice a day'],
    key: ['Hyaluronic acid', 'Ready-made foam'],
    desc: 'A pump that dispenses foam ready to use. Cleans without the squeaky, stripped feeling that makes AC-dried skin worse.',
    howTo: 'Two pumps onto damp skin, massage gently, rinse with lukewarm water.',
    pack: 'pump', art: { body: '#EEF2F8', cap: '#1F3A8A', band: '#8FB0E8' }
  },
  {
    id: 'curel-foam', name: 'Foaming Facial Wash', jp: 'キュレル 潤浸保湿 泡洗顔料',
    brand: 'Curél', maker: 'Kao Corporation', size: '150 ml', price: 75,
    step: 'cleanse_foam', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, dry: 0.7 }, skinTypes: ['sensitive', 'dry', 'normal'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'The gentlest wash we stock, for reactive skin.',
    highlights: ['Protects skin’s own ceramides', 'No fragrance, colourant or added alcohol', 'pH balanced'],
    key: ['Ceramide-protecting cleanse', 'pH balanced'],
    desc: 'Foam comes out of the pump ready to use and cleans without touching the skin’s own ceramides.',
    howTo: 'Two pumps onto damp skin, rinse well. Morning and night.',
    pack: 'pump', art: { body: '#F3F6F2', cap: '#3C6E8F', band: '#C6DCE8' }
  },

  // ───────────── MOISTURISERS ─────────────
  {
    id: 'dprogram-emulsion', name: 'Moist Care Emulsion EX', jp: 'd プログラム モイストケア エマルジョン EX',
    brand: 'd program', maker: 'Shiseido Japan', size: '100 ml', price: 159,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, dry: 0.9 }, skinTypes: ['sensitive', 'dry', 'normal'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'Seals in moisture for sensitive skin, day and night.',
    highlights: ['The partner to Japan’s award-winning lotion', 'Light milky texture', 'For dry, reactive skin'],
    key: ['Barrier-supporting moisturisers'],
    desc: 'The emulsion from the same d program line as the 2026 grand-prize lotion. It locks in hydration without heaviness.',
    howTo: 'After the Moist Care Lotion EX, smooth a pearl-sized amount over face, morning and night.',
    pack: 'bottle', art: { body: '#F4F6F8', cap: '#2C6E9B', band: '#D6E6F2' }
  },
  {
    id: 'curel-cream', name: 'Intensive Moisture Facial Cream', jp: 'キュレル 潤浸保湿 フェイスクリーム',
    brand: 'Curél', maker: 'Kao Corporation', size: '40 g', price: 139,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 1, texture: 0.4 }, skinTypes: ['dry', 'sensitive', 'normal'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'Rebuilds a barrier worn down by sun and air-con.',
    highlights: ['Japan’s No.1 sensitive-skin brand', 'Ceramide care', 'No fragrance or added alcohol'],
    key: ['Ceramide care', 'Eucalyptus extract'],
    desc: 'A ceramide cream that rebuilds a barrier that the sun and AC have worn down.',
    howTo: 'Last step at night, or before sunscreen in the morning on dry days.',
    pack: 'jar', art: { body: '#F3F6F2', cap: '#3C6E8F', band: '#9CC1D6' }
  },
  {
    id: 'minon-milk', name: 'Amino Moist Charge Milk', jp: 'ミノン アミノモイスト モイストチャージ ミルク',
    brand: 'Minon', maker: 'Daiichi Sankyo Healthcare', size: '100 g', price: 109,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 0.8 }, skinTypes: ['dry', 'sensitive', 'normal'],
    alcoholFree: false, fragranceFree: true,
    benefit: 'A soft milk that keeps dry, sensitive skin comfortable.',
    highlights: ['Pairs with the Minon lotion', 'Fragrance-free', 'Light enough for Gulf heat'],
    key: ['Amino acids'],
    desc: 'The milky moisturiser from Minon’s amino acid line, for dry, delicate skin that hates heavy creams.',
    howTo: 'Smooth over skin after lotion.',
    pack: 'bottle', art: { body: '#FBEFF1', cap: '#B04A63', band: '#F2C4CE' }
  },
  {
    id: 'hl-perfect-gel', name: 'Gokujyun Perfect Gel (All-in-One)', jp: '肌ラボ 極潤 パーフェクトゲル',
    brand: 'Hada Labo', maker: 'Rohto Pharmaceutical', size: '100 g', price: 79,
    step: 'allinone', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, texture: 0.4 }, skinTypes: ['normal', 'combination', 'dry'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Lotion, serum, cream and primer in one jar.',
    highlights: ['One step instead of four', 'Great for men and busy mornings', 'Hyaluronic acid, collagen and ceramide'],
    key: ['Hyaluronic acid', 'Collagen', 'Ceramide'],
    desc: 'Our pick for anyone who wants a one-step routine after work.',
    howTo: 'Smooth a pearl-sized amount over clean skin.',
    pack: 'jar', art: { body: '#EAF0FA', cap: '#2D4BA0', band: '#B9CCF0' }
  },
  {
    id: 'ihada-night-pack', name: 'Medicated Night Pack', jp: 'イハダ 薬用ナイトパック',
    brand: 'Ihada', maker: 'Shiseido Japan', size: '70 g', price: 89,
    step: 'moisturizer', category: 'skincare', routine: 'pm',
    concerns: { sensitive: 0.9, dry: 0.9, texture: 0.5 }, skinTypes: ['sensitive', 'dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'An overnight mask for skin that’s rough and irritated.',
    highlights: ['From Shiseido’s drugstore care line', 'Sleep-in texture', 'For dry, rough patches'],
    key: ['Skin-conditioning actives'],
    desc: 'Ihada is a readily available Shiseido line found in almost every drugstore in Japan. Its night pack is a last step for skin that feels rough or easily irritated.',
    howTo: 'Last step at night. Spread a thin layer and leave on until morning.',
    pack: 'jar', art: { body: '#F2F5FA', cap: '#6A86B8', band: '#CBD7EC' }
  },

  // ───────────── SUNSCREEN ─────────────
  {
    id: 'biore-watery-essence', name: 'UV Aqua Rich Watery Essence SPF50+ PA++++', jp: 'ビオレUV アクアリッチ ウォータリーエッセンス',
    brand: 'Bioré', maker: 'Kao Corporation', size: '70 g', price: 59,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, oil: 0.5, spots: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 3,
    benefit: 'Japan’s favourite sunscreen. Feels like water, works like armour.',
    highlights: ['SPF50+ PA++++', 'Invisible under makeup', 'Japan-market formula'],
    key: ['SPF50+ / PA++++', 'Water-based essence'],
    desc: 'Japan’s best-known everyday sunscreen. Feels like a light moisturiser and sits well under makeup. Contains alcohol, which helps it dry down fast in humid heat.',
    howTo: 'Last step every morning. Reapply after the beach, the gym or a long drive.',
    pack: 'tube', art: { body: '#DCEBFA', cap: '#0E5FB5', band: '#38A1E8' }, bestseller: true
  },
  {
    id: 'anessa-gel', name: 'Moisture Perfect UV Skincare Gel SPF50+', jp: 'アネッサ パーフェクトUV スキンケアジェル',
    brand: 'Anessa', maker: 'Shiseido', size: '90 g', price: 129,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dry: 0.5 }, skinTypes: ['dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false, trending: 4,
    award: '@cosme Best Cosmetics Awards 2026: sunscreen category, No.4',
    benefit: 'Hydrating gel sunscreen built for hot, humid days.',
    highlights: ['Award-winning in 2026', 'Water- and sweat-resistant', 'Face and body'],
    key: ['SPF50+', 'Hydrating gel texture'],
    desc: 'A lighter, hydrating gel from Anessa that suits hot, humid days. Water- and sweat-resistant without feeling heavy.',
    howTo: 'Apply evenly as the last morning step. Works on face and body.',
    pack: 'tube', art: { body: '#F6EED6', cap: '#B8902A', band: '#EAD08A', capMetal: true }
  },
  {
    id: 'anessa-milk', name: 'Perfect UV Skincare Milk SPF50+ PA++++', jp: 'アネッサ パーフェクトUV スキンケアミルク',
    brand: 'Anessa', maker: 'Shiseido', size: '60 ml', price: 149,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, spots: 0.6, oil: 0.3 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'The heavyweight for beach days and desert trips.',
    highlights: ['Japan’s No.1-selling sunscreen brand', 'Holds up to sweat, water and rubbing', 'SPF50+ PA++++'],
    key: ['SPF50+ / PA++++', 'Water- and sweat-resistant'],
    desc: 'Shiseido’s sunscreen for real sun: beach days, desert trips and outdoor sport.',
    howTo: 'Shake well. Apply generously and reapply after swimming or towelling.',
    pack: 'bottle_slim', art: { body: '#F4E7C4', cap: '#B8902A', band: '#E3C062', capMetal: true }, bestseller: true
  },
  {
    id: 'allie-gel', name: 'Chrono Beauty Gel UV EX SPF50+ PA++++', jp: 'アリィー クロノビューティ ジェルUV EX',
    brand: 'Allie', maker: 'Kanebo Cosmetics', size: '90 g', price: 109,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, oil: 0.4 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A fresh gel that keeps going through 45°C sweat.',
    highlights: ['Super water-resistant', 'Kanebo’s rival to Anessa', 'Fresh, non-greasy gel'],
    key: ['SPF50+ / PA++++', 'Super water-resistant'],
    desc: 'Kanebo’s answer to Anessa. A fresh gel that keeps going through sweat.',
    howTo: 'Apply before sun exposure. Reapply after swimming.',
    pack: 'tube', art: { body: '#E3F2EF', cap: '#127B6E', band: '#4FB8A8' }
  },
  {
    id: 'skinaqua-toneup', name: 'Tone Up UV Essence SPF50+ PA++++', jp: 'スキンアクア トーンアップUVエッセンス',
    brand: 'Skin Aqua', maker: 'Rohto Pharmaceutical', size: '80 g', price: 55,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dullness: 0.8, spots: 0.4 }, skinTypes: ['normal', 'combination', 'dry', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A lavender tint that brightens tired skin while it protects.',
    highlights: ['Instant brightening tone-up', 'Water- and sweat-resistant', 'Works as a makeup base'],
    key: ['SPF50+ / PA++++', 'Lavender tone-up tint'],
    desc: 'A lavender-tinted sunscreen that brightens a tired-looking complexion while it protects.',
    howTo: 'Apply evenly as the last step of your morning routine.',
    pack: 'tube', art: { body: '#EDE6F7', cap: '#6B4FA8', band: '#A98BDD' }
  },
  {
    id: 'skinaqua-gel', name: 'Super Moisture Gel SPF50+ PA++++', jp: 'スキンアクア スーパーモイスチャージェル',
    brand: 'Skin Aqua', maker: 'Rohto Pharmaceutical', size: '140 g', price: 55,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dry: 0.6 }, skinTypes: ['normal', 'dry', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A big pump of light, hydrating SPF for face and body.',
    highlights: ['Dermatologist-recommended daily SPF', 'Big 140 g size', 'Hydrating gel texture'],
    key: ['SPF50+ / PA++++', 'Hyaluronic acid'],
    desc: 'A lightweight everyday gel sunscreen in a generous pump. Easy to use on face, neck and arms every morning.',
    howTo: 'Apply generously before going out.',
    pack: 'pump', art: { body: '#E2F1FB', cap: '#0F7CC2', band: '#9ED1F2' }
  },
  {
    id: 'canmake-mermaid', name: 'Mermaid Skin Gel UV SPF50+ PA++++', jp: 'キャンメイク マーメイドスキンジェルUV',
    brand: 'Canmake', maker: 'Ida Laboratories', size: '40 g', price: 45,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dullness: 0.5, dry: 0.4 }, skinTypes: ['normal', 'combination', 'dry', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A glowy gel SPF with vitamin C, loved for its finish.',
    highlights: ['Dewy, glass-skin finish', 'With vitamin C derivative', 'Tiny price, cult following'],
    key: ['SPF50+ / PA++++', 'Vitamin C derivative'],
    desc: 'Canmake’s viral gel sunscreen gives a fresh, dewy finish that works on its own or under makeup.',
    howTo: 'Apply as the last morning step.',
    pack: 'tube', art: { body: '#E8F6F6', cap: '#46B5B0', band: '#A9E1DE' }
  },
  {
    id: 'biore-mist', name: 'UV Aqua Rich Aqua Protect Mist SPF50 PA++++', jp: 'ビオレUV アクアリッチ アクアプロテクトミスト',
    brand: 'Bioré', maker: 'Kao Corporation', size: '60 ml', price: 75,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1 }, skinTypes: ['oily', 'combination', 'normal', 'dry'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Reapply SPF over makeup in two seconds.',
    highlights: ['Fine mist that dries fast', 'Fits in any bag', 'Face, body and hair'],
    key: ['SPF50 / PA++++', 'Ultra-fine mist'],
    desc: 'A fine mist for topping up sun protection through the day without ruining makeup.',
    howTo: 'Hold 15 cm away and mist evenly. Avoid inhaling. Reapply through the day.',
    pack: 'spray', art: { body: '#DCEBFA', cap: '#0E5FB5', band: '#64B5F0' }
  },

  // ───────────── MASKS ─────────────
  {
    id: 'lululun-hydra-pd', name: 'Hydra PD Mask', jp: 'ルルルン HYDRA-PD マスク',
    brand: 'Lululun', maker: 'Lululun Co.', size: '1 box', price: 99,
    step: 'mask', category: 'mask', routine: 'pm',
    concerns: { dry: 0.8, texture: 0.8, dullness: 0.7 }, skinTypes: ['normal', 'dry', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false, trending: 5,
    benefit: 'Japan’s viral PDRN sheet mask for firm, glowing skin.',
    highlights: ['One of 2026’s biggest viral masks in Japan', 'Multiple forms of PDRN', 'Firmer-looking, radiant skin'],
    key: ['PDRN (several forms)'],
    desc: 'Lululun’s premium mask built around PDRN, the ingredient everyone in Japan and Korea is talking about.',
    howTo: 'After cleansing and lotion, leave on for 10 minutes. 2–3 times a week.',
    pack: 'pouch', art: { body: '#F4ECF6', cap: '#8E4FA0', band: '#D9B7E2' }
  },
  {
    id: 'lululun-green', name: 'Precious Green (Balance)', jp: 'ルルルン プレシャス GREEN',
    brand: 'Lululun', maker: 'Lululun Co.', size: '32 sheets', price: 89,
    step: 'mask', category: 'mask', routine: 'both',
    concerns: { dry: 0.7, sensitive: 0.5, oil: 0.4 }, skinTypes: ['combination', 'normal', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A 5-minute daily mask habit for balanced skin.',
    highlights: ['A box of 32 daily masks', 'Balancing formula', 'Japan’s daily-mask brand'],
    key: ['Daily sheet masks', 'Balancing'],
    desc: 'Japan’s daily sheet mask. A box of 32 for a 5-minute mask every morning.',
    howTo: 'Use after cleansing for 5–10 minutes, then continue your routine.',
    pack: 'box', art: { body: '#E8F3E4', cap: '#3E7F3A', band: '#8CC584' }
  },
  {
    id: 'saborino-morning', name: 'Morning Facial Sheet Mask', jp: 'サボリーノ 目ざまシート',
    brand: 'Saborino', maker: 'BCL Company', size: '32 sheets', price: 69,
    step: 'mask', category: 'mask', routine: 'am',
    concerns: { dry: 0.6, oil: 0.4, dullness: 0.4 }, skinTypes: ['normal', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Cleanse, tone and moisturise in one 60-second sheet.',
    highlights: ['Viral “lazy morning” mask', 'Done in 60 seconds', 'Fresh herbal scent'],
    key: ['All-in-one morning sheet'],
    desc: 'The Japanese shortcut for busy mornings: one sheet does the job of cleanser, lotion and moisturiser.',
    howTo: 'Apply for 60 seconds on waking, remove, then apply sunscreen.',
    pack: 'box', art: { body: '#FFF4E0', cap: '#E98A2C', band: '#FFC777' }
  },
  {
    id: 'keana-rice-mask', name: 'Rice Mask', jp: '毛穴撫子 お米のマスク',
    brand: 'Keana Nadeshiko', maker: 'Ishizawa Lab', size: '10 sheets', price: 55,
    step: 'mask', category: 'mask', routine: 'pm',
    concerns: { texture: 1, dry: 0.6, dullness: 0.5 }, skinTypes: ['oily', 'combination', 'normal', 'dry'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Japanese rice extracts for smoother-looking pores.',
    highlights: ['Rice ferment and rice bran', 'For rough, congested skin', 'A weekly reset'],
    key: ['Rice ferment', 'Rice bran'],
    desc: 'Sheet masks soaked in Japanese rice extracts for skin that looks rough and congested.',
    howTo: 'After cleansing and lotion, leave on for 10 minutes. 2–3 times a week.',
    pack: 'pouch', art: { body: '#F7F2E6', cap: '#9C7A3C', band: '#D8C090' }
  },

  {
    id: 'curel-spray', name: 'Deep Moisture Spray', jp: 'キュレル 潤浸保湿 ディープモイスチャースプレー',
    brand: 'Curél', maker: 'Kao Corporation', size: '60 g', price: 59,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, sensitive: 0.8 }, skinTypes: ['dry', 'sensitive', 'normal'],
    alcoholFree: true, fragranceFree: true,
    benefit: 'Ceramide moisture in one spray, for face and body.',
    highlights: ['Micro-ceramide care in a spray', 'No fragrance or added alcohol', 'Travel size'],
    key: ['Micro-ceramide care'],
    desc: 'A quick spray of Curél’s ceramide care for dry patches on face and body, anywhere, any time.',
    howTo: 'Spray from about 10 cm onto face or body.',
    pack: 'spray', art: { body: '#F3F6F2', cap: '#3C6E8F', band: '#9CC1D6' }
  },


  // ───────────── CLEANSING EXTRAS ─────────────
  {
    id: 'duo-balm-black', name: 'The Cleansing Balm Black Repair', jp: 'DUO ザ クレンジングバーム ブラックリペア',
    brand: 'DUO', maker: 'Premier Anti-Aging', size: '90 g', price: 169,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.8 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 8,
    award: '@cosme Best Cosmetics Awards 2025 (first half): Best Cleanser, 1st place',
    benefit: 'A melting charcoal balm for blackheads and clogged pores.',
    highlights: ['Japan’s No.1 cleanser in the 2025 mid-year awards', 'Pore and blackhead focus', 'Melts makeup and sunscreen'],
    key: ['Charcoal', 'Cleansing balm base'],
    desc: 'DUO made cleansing balms a craze in Japan. The Black Repair version is the one for congested pores and blackheads.',
    howTo: 'Massage a scoop onto dry skin until it melts, then rinse with lukewarm water.',
    pack: 'jar', art: { body: '#1E1E22', cap: '#2A2A30', band: '#3C3C44' }
  },
  {
    id: 'suisai-powder-wash', name: 'Beauty Clear Powder Wash', jp: 'スイサイ ビューティクリア パウダーウォッシュ',
    brand: 'Suisai', maker: 'Kanebo Cosmetics', size: '32 capsules', price: 99,
    step: 'cleanse_foam', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.7, dullness: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 10,
    benefit: 'Enzyme powder in single capsules to unclog pores.',
    highlights: ['A cult enzyme face wash', 'One fresh capsule per wash', 'For rough, congested skin'],
    key: ['Two enzymes', 'Amino-acid cleansers'],
    desc: 'Kanebo’s famous powder wash: each capsule holds a single dose of enzyme powder that foams up to clear clogged pores.',
    howTo: 'Mix one capsule with water to foam, massage, rinse. 2–3 times a week or daily for oily skin.',
    pack: 'box', art: { body: '#EAF3F7', cap: '#3A8DB0', band: '#9ACDE0' }
  },

  {
    id: 'biore-pore-pack', name: 'Pore Cleansing Strips', jp: 'ビオレ 毛穴すっきりパック',
    brand: 'Bioré', maker: 'Kao Corporation', size: '10 strips', price: 35,
    step: 'tool', category: 'mask', routine: 'pm',
    concerns: { texture: 0.8, oil: 0.6 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'The satisfying nose strips that lift out blackheads.',
    highlights: ['The original Japanese pore strip', 'Instant visible results', 'Weekly treat'],
    key: ['Pore-lifting strip'],
    desc: 'Kao’s classic nose strips: wet, apply, wait, peel, and see what came out.',
    howTo: 'Wet your nose, apply the strip, leave 10–15 minutes until dry and peel slowly. Once a week.',
    pack: 'pouch', art: { body: '#E3F0FA', cap: '#0E5FB5', band: '#9CCAEF' }
  },


  // ───────────── BOX ─────────────
  {
    id: 'tokyo-box', name: 'Tokyo Drugstore Box', jp: '東京ドラッグストア ボックス',
    brand: 'HADAYA', maker: 'Curated in Dubai', size: '5–6 full-size items', price: 149,
    step: 'box', category: 'box', routine: 'both',
    concerns: { dry: 0.4, oil: 0.4, uv: 0.4, texture: 0.4 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A Tokyo drugstore haul, packed for your skin type.',
    highlights: ['5–6 full-size Japanese favourites', 'Worth more than the box price', 'New contents every month'],
    key: ['A changing mix of Japan drugstore bestsellers'],
    desc: 'The haul people fly to Tokyo for: a hand-picked mix of full-size drugstore icons, worth more than the box price. Contents change every month.',
    howTo: 'Open it, film it, try everything. Tell us your skin type at checkout and we’ll pack for it.',
    pack: 'giftbox', art: { body: '#F3F5F8', cap: '#F2C230', band: '#CFE0F2' }, featured: true
  }
];

// ═════════════ KOREA ═════════════
// Korean products: `jp` holds the Korean (hangul) name.
const KOREA = [
  {
    id: 'roundlab-dokdo-toner', name: '1025 Dokdo Toner', jp: '라운드랩 1025 독도 토너',
    brand: 'Round Lab', maker: 'Round Lab', size: '200 ml', price: 79,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, texture: 0.6, sensitive: 0.5 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false, trending: 1,
    award: 'Olive Young Awards 2025: Best Toner, 1st place',
    benefit: 'Korea’s No.1 toner: gentle hydration with deep-sea water.',
    highlights: ['Korea’s best-selling toner on Olive Young', 'Gentle enough for every skin type', 'Doubles as a cotton-pad mask'],
    key: ['Ulleungdo deep-sea water', 'Mild exfoliating care'],
    desc: 'The toner Koreans buy more than any other. Mineral-rich deep-sea water hydrates while a gentle formula smooths rough patches without stinging.',
    howTo: 'Pat into skin after cleansing, or soak cotton pads and leave on dry areas for 3–5 minutes.',
    pack: 'bottle_tall', art: { body: '#EAF4FB', cap: '#1E4E8C', band: '#8EC3E6', clear: true, liquid: '#D8ECF8' }, bestseller: true
  },
  {
    id: 'anua-heartleaf-toner', name: 'Heartleaf 77% Soothing Toner', jp: '아누아 어성초 77 수딩 토너',
    brand: 'Anua', maker: 'The Founders', size: '250 ml', price: 109,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, oil: 0.6, texture: 0.5 }, skinTypes: ['sensitive', 'oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 3,
    award: 'Olive Young Awards 2025: Best Toner, 2nd place',
    benefit: 'Calms redness and breakout-prone skin with 77% heartleaf.',
    highlights: ['A global K-beauty bestseller', '77% heartleaf (houttuynia) extract', 'For redness and breakout-prone skin'],
    key: ['77% heartleaf extract'],
    desc: 'The pale-green toner that made Anua famous. A high dose of heartleaf extract soothes skin that turns red, shiny or bumpy in the heat.',
    howTo: 'Pat in after cleansing, morning and night, or use as a soothing pad mask.',
    pack: 'bottle_tall', art: { body: '#F1F7EE', cap: '#F4F4F2', band: '#B9D8A8', clear: true, liquid: '#E6F0DC' }, bestseller: true
  },
  {
    id: 'numbuzin-no9-toner', name: 'No.9+ NAD+ PDRN Glow Boosting Toner', jp: '넘버즈인 9번 PDRN 광채 토너',
    brand: 'numbuzin', maker: 'numbuzin', size: '1 bottle', price: 99,
    step: 'lotion', category: 'skincare', routine: 'both',
    concerns: { dullness: 1, texture: 0.6, dry: 0.5 }, skinTypes: ['normal', 'combination', 'dry'],
    alcoholFree: false, fragranceFree: false,
    award: 'Stylevana VANA Award 2026 (mid-year): Best Toner',
    benefit: 'A PDRN glow toner for dull, tired-looking skin.',
    highlights: ['Award-winning glow toner of 2026', 'PDRN and NAD+', 'Lit-from-within finish'],
    key: ['PDRN', 'NAD+'],
    desc: 'numbuzin numbers each product by what it does. No.9 is all about glow, built around PDRN, the ingredient of the year in Korea.',
    howTo: 'Pat into skin after cleansing, morning and night.',
    pack: 'bottle', art: { body: '#FBEFF2', cap: '#E8A3B6', band: '#F6C9D5', clear: true, liquid: '#F9DDE5' }
  },
  {
    id: 'torriden-divein-serum', name: 'DIVE-IN Low Molecular Hyaluronic Acid Serum', jp: '토리든 다이브인 저분자 히알루론산 세럼',
    brand: 'Torriden', maker: 'Torriden', size: '50 ml', price: 95,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 0.5, texture: 0.4 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false, trending: 2,
    award: 'Olive Young Awards 2025: Best Serum, 1st place',
    benefit: 'Korea’s No.1 hydrating serum, light enough for oily skin.',
    highlights: ['Korea’s top-ranked moisturising serum', 'Five types of hyaluronic acid', 'Absorbs fast, never sticky'],
    key: ['Low-molecular hyaluronic acid (5 types)', 'Panthenol'],
    desc: 'The serum that tops Olive Young’s rankings year after year. Lightweight and quick to absorb, it suits dry skin and oily skin in the heat.',
    howTo: 'A few drops after toner, morning and night.',
    pack: 'dropper', art: { body: '#EAF4FF', cap: '#2C6FD1', band: '#A9CCF5', clear: true, liquid: '#DCEBFF' }, bestseller: true
  },
  {
    id: 'medicube-pdrn-serum', name: 'PDRN Pink Peptide Serum', jp: '메디큐브 PDRN 핑크 펩타이드 세럼',
    brand: 'medicube', maker: 'APR', size: '30 ml', price: 129,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dullness: 1, spots: 0.6, texture: 0.7 }, skinTypes: ['normal', 'combination', 'dry', 'oily'],
    alcoholFree: false, fragranceFree: false, trending: 4,
    award: 'Stylevana VANA Award 2026 (mid-year): Best Serum',
    benefit: 'Pink PDRN capsules for brighter, bouncier skin.',
    highlights: ['Award-winning serum of 2026', 'Plant-derived PDRN with peptides', 'With niacinamide for a more even tone'],
    key: ['Plant-derived PDRN', 'Peptides', 'Niacinamide'],
    desc: 'medicube’s viral pink serum pairs PDRN with niacinamide in pink capsules, for skin that looks brighter, firmer and more even.',
    howTo: 'Apply 2–3 drops after toner, morning and night.',
    pack: 'dropper', art: { body: '#FDE7EE', cap: '#E2668E', band: '#F7B8CB', clear: true, liquid: '#F9C9D8' }
  },
  {
    id: 'vt-reedle-shot-100', name: 'Reedle Shot 100 Essence', jp: 'VT 리들샷 100',
    brand: 'VT Cosmetics', maker: 'VT Cosmetics', size: '50 ml', price: 129,
    step: 'serum', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, dullness: 0.7 }, skinTypes: ['normal', 'combination', 'oily', 'dry'],
    alcoholFree: false, fragranceFree: false, trending: 7,
    benefit: '“Liquid microneedling” for smoother texture and better absorption.',
    highlights: ['One of Korea’s most-talked-about launches', 'Micro-spicules for a gentle tingle', 'Boosts the rest of your routine'],
    key: ['Micro-spicules (Reedle)', 'Centella'],
    desc: 'Tiny needle-shaped particles create micro-channels so the rest of your routine absorbs better. The 100 is the beginner strength. A light prickle is normal.',
    howTo: 'Use at night after cleansing. Start 2–3 times a week. Avoid with strong acids or retinol on the same night.',
    pack: 'bottle_slim', art: { body: '#F2F5F2', cap: '#2E3A33', band: '#A8C3B0' }
  },
  {
    id: 'skin1004-centella-ampoule', name: 'Madagascar Centella Ampoule', jp: '스킨1004 마다가스카르 센텔라 앰플',
    brand: 'SKIN1004', maker: 'Craver Corporation', size: '100 ml', price: 89,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { sensitive: 1, oil: 0.4, texture: 0.4 }, skinTypes: ['sensitive', 'oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A watery centella ampoule that calms stressed skin.',
    highlights: ['A K-beauty cult classic', 'Single-ingredient centella extract', 'Water-light texture'],
    key: ['Centella asiatica extract (Madagascar)'],
    desc: 'Almost pure centella extract in a watery ampoule. A favourite for skin stressed by sun, heat or breakouts.',
    howTo: 'A few drops after toner, morning and night.',
    pack: 'dropper', art: { body: '#EEF5EC', cap: '#3F7F4E', band: '#BBD9B6', clear: true, liquid: '#F3F0D6' }
  },
  {
    id: 'boj-glow-serum', name: 'Glow Serum: Propolis + Niacinamide', jp: '조선미녀 광채 프로폴리스 세럼',
    brand: 'Beauty of Joseon', maker: 'Gooddaymall', size: '30 ml', price: 69,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dullness: 0.9, oil: 0.5, texture: 0.5 }, skinTypes: ['oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Honey-gold glow with propolis and niacinamide.',
    highlights: ['From K-beauty’s word-of-mouth sensation', 'Propolis for a healthy glow', 'Niacinamide for even-looking tone'],
    key: ['Propolis extract', 'Niacinamide'],
    desc: 'Beauty of Joseon blends traditional Korean ingredients with modern actives. This amber serum gives a soft, healthy glow.',
    howTo: 'Apply after toner, morning and night.',
    pack: 'dropper', art: { body: '#FFF3DC', cap: '#B7892F', band: '#F1CE86', clear: true, liquid: '#F2B84B', capMetal: true }
  },
  {
    id: 'goodal-vita-c', name: 'Green Tangerine Vita C Dark Spot Serum', jp: '구달 청귤 비타C 잡티 세럼',
    brand: 'Goodal', maker: 'Clio Cosmetics', size: '30 ml', price: 99,
    step: 'serum', category: 'skincare', routine: 'pm',
    concerns: { spots: 1, dullness: 0.9 }, skinTypes: ['normal', 'combination', 'oily', 'dry'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Jeju green tangerine vitamin C for dark marks.',
    highlights: ['A long-time Olive Young favourite', 'Green tangerine from Jeju', 'For dark marks and dullness'],
    key: ['Green tangerine extract', 'Vitamin C derivative'],
    desc: 'Korea’s gentle take on vitamin C, made with green tangerines from Jeju island, for dark marks left by sun and breakouts.',
    howTo: 'A few drops at night after toner. Always wear sunscreen the next day.',
    pack: 'dropper', art: { body: '#F3F8E6', cap: '#5E8F2A', band: '#C8DE8F', clear: true, liquid: '#E9D86E' }
  },
  {
    id: 'cosrx-snail-essence', name: 'Advanced Snail 96 Mucin Power Essence', jp: '코스알엑스 어드밴스드 스네일 96 뮤신 파워 에센스',
    brand: 'COSRX', maker: 'COSRX', size: '100 ml', price: 89,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, texture: 0.7, sensitive: 0.5 }, skinTypes: ['dry', 'normal', 'combination', 'sensitive'],
    alcoholFree: false, fragranceFree: false, trending: 6,
    benefit: 'The world-famous 96% snail mucin essence for bouncy, repaired skin.',
    highlights: ['One of the best-selling K-beauty products worldwide', '96% snail secretion filtrate', 'Repairs and plumps dry skin'],
    key: ['96% snail secretion filtrate'],
    desc: 'The essence that took K-beauty global. A silky, stretchy texture that leaves skin plump, soft and calm.',
    howTo: 'Pump 1–2 times after toner and pat in, morning and night.',
    pack: 'pump', art: { body: '#F3F3EF', cap: '#2A2A2A', band: '#D8D8D0', clear: true, liquid: '#EFEDE2' }, bestseller: true
  },
  {
    id: 'sulwhasoo-first-care', name: 'First Care Activating Serum', jp: '설화수 윤조에센스',
    brand: 'Sulwhasoo', maker: 'Amorepacific', size: '60 ml', price: 399,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dry: 0.8, dullness: 0.8, texture: 0.7 }, skinTypes: ['dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Korea’s iconic luxury first-step serum with ginseng.',
    highlights: ['Amorepacific’s prestige herbal brand', 'Korean ginseng and herbal complex', 'The serum Korea gifts'],
    proof: 'Amorepacific’s signature first serum with Korean ginseng and herbs.',
    key: ['Korean ginseng', 'Herbal complex'],
    desc: 'Sulwhasoo’s signature serum is used straight after cleansing to prepare skin for the rest of the routine, with ginseng and traditional Korean herbs.',
    howTo: 'First step after cleansing, morning and night.',
    pack: 'bottle_slim', art: { body: '#C79A55', cap: '#E9D3A6', band: '#8A5E25', capMetal: true }
  },

  {
    id: 'sulwhasoo-ginseng-cream', name: 'Concentrated Ginseng Rejuvenating Cream', jp: '설화수 자음생크림',
    brand: 'Sulwhasoo', maker: 'Amorepacific', size: '50 ml', price: 849,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { texture: 0.9, dry: 0.9, dullness: 0.7 }, skinTypes: ['dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'Korea’s luxury ginseng cream for firmer, plumper-looking skin.',
    highlights: ['Sulwhasoo’s No.1 anti-aging cream in Korea for 11 years running (brand data)', 'Ginsenomics™: ginseng saponin concentrated 6,000×', 'Rich, cocooning texture for AC-dried skin'],
    proof: 'Sulwhasoo reports visibly firmer, plumper skin after 4 weeks in its own testing.',
    key: ['Ginsenomics™ (ginseng saponin)', 'Korean ginseng'],
    desc: 'Six decades of Sulwhasoo’s ginseng research in one jar. A rich cream that wraps skin in moisture and, with daily use, leaves it looking firmer, plumper and smoother.',
    howTo: 'Last step of your routine, morning and night. Warm a pearl-sized amount and press over face and neck.',
    pack: 'jar_lux', art: { body: '#A86A2E', cap: '#C9A55A', band: '#7A4A1C', capMetal: true }
  },
  {
    id: 'whoo-bichup', name: 'Bichup First Moisture Anti-Aging Essence', jp: '더후 비첩 순환 에센스',
    brand: 'The History of Whoo', maker: 'LG H&H', size: '90 ml', price: 379,
    step: 'serum', category: 'skincare', routine: 'both',
    concerns: { dry: 0.8, dullness: 0.8, texture: 0.6 }, skinTypes: ['dry', 'normal', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false, premium: true,
    benefit: 'The royal-court first essence that preps skin for the rest of your routine.',
    highlights: ['LG H&H’s palace-inspired luxury line', 'Fermented herbs with niacinamide and panthenol', 'Watery first step after cleansing'],
    proof: 'A fermented first essence with niacinamide and panthenol.',
    key: ['Fermented herbal complex', 'Niacinamide', 'Panthenol'],
    desc: 'Whoo’s best-known essence, inspired by the beauty rituals of Korea’s royal court. A light, watery first step that softens skin and helps everything after it absorb.',
    howTo: 'First step after cleansing, morning and night. Pat two pumps into face and neck.',
    pack: 'bottle_lux', art: { body: '#C9A86A', cap: '#D4B572', band: '#8E6A2E', capMetal: true }
  },
  {
    id: 'manyo-cleansing-oil', name: 'Pure Cleansing Oil', jp: '마녀공장 퓨어 클렌징 오일',
    brand: 'ma:nyo', maker: 'Manyo Factory', size: '200 ml', price: 99,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.7 }, skinTypes: ['oily', 'combination', 'normal', 'dry'],
    alcoholFree: false, fragranceFree: false,
    award: 'Olive Young Awards 2026: No.1 makeup remover',
    benefit: 'Korea’s favourite cleansing oil for blackheads and sunscreen.',
    highlights: ['Olive Young’s No.1 remover in 2026', 'Lifts blackheads and sebum', 'Rinses clean, no film'],
    key: ['Cleansing oil blend'],
    desc: 'ma:nyo’s oil has won award after award in Korea. It melts sunscreen and the grit in pores, then rinses away clean.',
    howTo: 'Massage onto dry skin for a minute, add water to emulsify, rinse. Follow with a foam cleanser.',
    pack: 'pump_tall', art: { body: '#FFF8E6', cap: '#2B2B2B', band: '#F0D79A', clear: true, liquid: '#F4DC8C' }
  },
  {
    id: 'anua-cleansing-oil', name: 'Heartleaf Pore Control Cleansing Oil', jp: '아누아 어성초 포어 컨트롤 클렌징 오일',
    brand: 'Anua', maker: 'The Founders', size: '200 ml', price: 99,
    step: 'cleanse_oil', category: 'skincare', routine: 'pm',
    concerns: { texture: 1, oil: 0.8, sensitive: 0.5 }, skinTypes: ['oily', 'combination', 'sensitive', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 10,
    benefit: 'Dissolves blackheads and makeup while calming skin.',
    highlights: ['A global bestseller', 'Heartleaf to soothe while you cleanse', 'Great for sensitive, breakout-prone skin'],
    key: ['Heartleaf extract', 'Cleansing oils'],
    desc: 'Anua’s best-selling cleansing oil lifts makeup residue, blackheads and sebum, with heartleaf to keep sensitive skin calm.',
    howTo: 'Massage onto dry skin, emulsify with water, rinse.',
    pack: 'pump_tall', art: { body: '#F4F8EE', cap: '#F4F4F2', band: '#C4DDB0', clear: true, liquid: '#EFE7B8' }
  },
  {
    id: 'cosrx-lowph-cleanser', name: 'Low pH Good Morning Gel Cleanser', jp: '코스알엑스 약산성 굿모닝 젤 클렌저',
    brand: 'COSRX', maker: 'COSRX', size: '150 ml', price: 49,
    step: 'cleanse_foam', category: 'skincare', routine: 'both',
    concerns: { oil: 0.7, sensitive: 0.6 }, skinTypes: ['oily', 'combination', 'normal', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A gentle, low-pH gel wash that doesn’t strip.',
    highlights: ['A K-beauty starter classic', 'Low pH, close to skin’s own', 'Fresh tea-tree feel'],
    key: ['Tea tree oil', 'Mild BHA'],
    desc: 'A soft gel cleanser that cleans oil and sweat without the tight feeling, so it suits both mornings and second cleanses.',
    howTo: 'Lather with water, massage, rinse.',
    pack: 'tube', art: { body: '#EAF2F7', cap: '#2A6FA3', band: '#B4D3E8' }
  },
  {
    id: 'aestura-atobarrier', name: 'Atobarrier 365 Cream', jp: '에스트라 아토베리어365 크림',
    brand: 'AESTURA', maker: 'Amorepacific', size: '80 ml', price: 139,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 1, sensitive: 1 }, skinTypes: ['dry', 'sensitive', 'normal'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A derm-brand ceramide cream that rebuilds the skin barrier.',
    highlights: ['Once sold mainly through Korean skin clinics', 'Ceramide capsules melt on skin', 'For very dry, sensitive skin'],
    key: ['Ceramide capsules'],
    desc: 'AESTURA is a dermatology-focused Korean brand. Its cream holds moisturising capsules that melt with body heat to release barrier-repairing ceramides.',
    howTo: 'Last step morning and night.',
    pack: 'tube', art: { body: '#F5F8FA', cap: '#2F7DB3', band: '#CFE3F1' }
  },
  {
    id: 'torriden-divein-cream', name: 'DIVE-IN Soothing Cream', jp: '토리든 다이브인 수딩 크림',
    brand: 'Torriden', maker: 'Torriden', size: '100 ml', price: 95,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 0.9, sensitive: 0.7 }, skinTypes: ['dry', 'normal', 'combination', 'sensitive', 'oily'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A light gel-cream that locks in the DIVE-IN serum.',
    highlights: ['From Korea’s top hydration line', 'Light, cooling texture', 'Works in Gulf heat'],
    key: ['Hyaluronic acid', 'Panthenol'],
    desc: 'The finishing step of the DIVE-IN line: hydration sealed in with a cooling gel-cream that never feels heavy.',
    howTo: 'Last step morning and night.',
    pack: 'jar', art: { body: '#EEF6FF', cap: '#2C6FD1', band: '#BCD7F6' }
  },
  {
    id: 'boj-dynasty-cream', name: 'Dynasty Cream', jp: '조선미녀 조선왕조 크림',
    brand: 'Beauty of Joseon', maker: 'Gooddaymall', size: '50 ml', price: 85,
    step: 'moisturizer', category: 'skincare', routine: 'both',
    concerns: { dry: 1, dullness: 0.6 }, skinTypes: ['dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'An ultra-creamy moisturiser inspired by royal Joseon recipes.',
    highlights: ['Beauty editors’ favourite K-moisturiser', 'Rice water and ginseng', 'Sinks in, lasts all day'],
    key: ['Rice bran water', 'Ginseng water'],
    desc: 'A rich but fast-absorbing cream based on traditional Korean ingredients, for long-lasting comfort in air-conditioned rooms.',
    howTo: 'Last step at night, or before sunscreen in the morning.',
    pack: 'jar', art: { body: '#FBF6EC', cap: '#7A1F2B', band: '#E9D7B4', capMetal: false }
  },
  {
    id: 'laneige-water-sleeping', name: 'Water Sleeping Mask', jp: '라네즈 워터 슬리핑 마스크',
    brand: 'Laneige', maker: 'Amorepacific', size: '70 ml', price: 135,
    step: 'moisturizer', category: 'skincare', routine: 'pm',
    concerns: { dry: 1, dullness: 0.6 }, skinTypes: ['dry', 'normal', 'combination'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'Wake up to plump, hydrated skin with the original overnight mask.',
    highlights: ['The overnight mask that started a category', 'Cooling gel texture', 'Wakes up skin dried by AC'],
    key: ['Hydrating overnight gel'],
    desc: 'Laneige’s famous sleeping mask works as the last step of your night routine, so skin wakes up soft and refreshed.',
    howTo: 'Smooth a thin layer as the last step at night, 2–3 times a week or nightly.',
    pack: 'jar', art: { body: '#DDEBFA', cap: '#3B6FC2', band: '#A9C8EF' }
  },
  {
    id: 'boj-relief-sun', name: 'Relief Sun: Rice + Probiotics SPF50+ PA++++', jp: '조선미녀 맑은쌀 선크림',
    brand: 'Beauty of Joseon', maker: 'Gooddaymall', size: '50 ml', price: 69,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dry: 0.5 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false, trending: 5,
    benefit: 'The world’s favourite K-sunscreen: creamy, invisible, no white cast.',
    highlights: ['One of the best-selling K-beauty products worldwide', 'No white cast on any skin tone', 'Feels like a moisturiser'],
    key: ['SPF50+ / PA++++', 'Rice extract', 'Probiotics'],
    desc: 'The sunscreen that converted sunscreen-haters. A creamy, moisturising texture that disappears into skin, with rice and probiotics.',
    howTo: 'Last step every morning. Reapply through the day.',
    pack: 'tube', art: { body: '#FBF4E8', cap: '#E9E2D3', band: '#D9C29A' }, bestseller: true
  },
  {
    id: 'roundlab-birch-sun', name: 'Birch Juice Moisturizing Sunscreen SPF50+', jp: '라운드랩 자작나무 수분 선크림',
    brand: 'Round Lab', maker: 'Round Lab', size: '50 ml', price: 79,
    step: 'sunscreen', category: 'sun', routine: 'am',
    concerns: { uv: 1, dry: 0.6 }, skinTypes: ['dry', 'normal', 'combination', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'A watery, hydrating sunscreen with birch sap.',
    highlights: ['From Korea’s No.1 toner brand', 'Hydrating birch juice', 'Light, dewy finish'],
    key: ['SPF50+', 'Birch sap'],
    desc: 'Round Lab’s hydrating sunscreen feels like a light moisturiser and leaves a fresh, dewy finish.',
    howTo: 'Apply as the last morning step and reapply through the day.',
    pack: 'tube', art: { body: '#EEF6FB', cap: '#3A86C8', band: '#B6D8F0' }
  },
  {
    id: 'mediheal-madecassoside-pads', name: 'Madecassoside Blemish Pads', jp: '메디힐 마데카소사이드 흔적 패드',
    brand: 'Mediheal', maker: 'L&P Cosmetic', size: '100 pads', price: 95,
    step: 'mask', category: 'mask', routine: 'both',
    concerns: { sensitive: 0.9, spots: 0.6, texture: 0.6 }, skinTypes: ['sensitive', 'oily', 'combination', 'normal'],
    alcoholFree: false, fragranceFree: false, trending: 9,
    award: 'Olive Young Awards 2026: No.1 toner pad',
    benefit: 'Centella pads that calm skin and fade the look of marks.',
    highlights: ['Olive Young’s No.1 toner pad in 2026', 'Textured side to smooth, soft side to soak', 'Chill them for a cooling mask'],
    key: ['Madecassoside (centella)'],
    desc: 'Two-sided pads: the textured side smooths away dead skin, the soft side works as a mini soothing mask. Lovely straight from the fridge.',
    howTo: 'Swipe the textured side over skin, then lay the soft side on areas that need calming for a few minutes.',
    pack: 'jar', art: { body: '#EEF6EE', cap: '#2F8F5B', band: '#BFE0C6' }
  },
  {
    id: 'torriden-divein-mask', name: 'DIVE-IN Hyaluronic Acid Mask', jp: '토리든 다이브인 마스크',
    brand: 'Torriden', maker: 'Torriden', size: '10 sheets', price: 85,
    step: 'mask', category: 'mask', routine: 'pm',
    concerns: { dry: 1, sensitive: 0.5 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    award: 'Olive Young Awards 2026: No.1 sheet mask',
    benefit: 'Korea’s No.1 sheet mask, soaked in the DIVE-IN serum.',
    highlights: ['Olive Young’s No.1 mask in 2026', 'Five hyaluronic acids', 'Thin, close-fitting sheet'],
    key: ['Low-molecular hyaluronic acid'],
    desc: 'The sheet-mask version of Korea’s favourite hydrating serum. A 15-minute rescue for dehydrated, AC-dried skin.',
    howTo: 'After toner, leave on for 15–20 minutes. Pat in the rest.',
    pack: 'pouch', art: { body: '#EAF4FF', cap: '#2C6FD1', band: '#B8D4F6' }
  },
  {
    id: 'biodance-collagen-mask', name: 'Bio-Collagen Real Deep Mask', jp: '바이오던스 바이오 콜라겐 리얼 딥 마스크',
    brand: 'Biodance', maker: 'Biodance', size: '4 masks', price: 99,
    step: 'mask', category: 'mask', routine: 'pm',
    concerns: { dry: 0.9, texture: 0.7, dullness: 0.7 }, skinTypes: ['dry', 'normal', 'combination', 'oily'],
    alcoholFree: false, fragranceFree: false, trending: 8,
    benefit: 'The viral overnight hydrogel mask that turns clear as it works.',
    highlights: ['The brand reports 150 million+ masks sold', 'Hydrogel turns transparent overnight', 'Glass-skin results by morning'],
    key: ['Collagen peptides', 'Hydrogel'],
    desc: 'A jelly-like hydrogel mask you can sleep in. It slowly turns transparent as your skin drinks it in, for a bouncy, glossy morning.',
    howTo: 'Apply after toner, leave for 3+ hours or overnight, remove and pat in the essence.',
    pack: 'box', art: { body: '#F2F0FB', cap: '#6D5BC9', band: '#D2CCF2' }
  },
  {
    id: 'anua-lha-peeling', name: 'Heartleaf LHA Moisture Peeling Gel', jp: '아누아 어성초 LHA 모이스처 필링 젤',
    brand: 'Anua', maker: 'The Founders', size: '1 tube', price: 79,
    step: 'mask', category: 'mask', routine: 'pm',
    concerns: { texture: 1, oil: 0.5 }, skinTypes: ['oily', 'combination', 'normal', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    award: 'Stylevana VANA Award 2026 (mid-year): Best Exfoliator',
    benefit: 'A gentle peeling gel that smooths rough texture.',
    highlights: ['Award-winning exfoliator of 2026', 'LHA for gentle exfoliation', 'Heartleaf keeps skin calm'],
    key: ['LHA', 'Heartleaf extract'],
    desc: 'A moisturising peeling gel that lifts dead skin and smooths texture without the sting of strong acids.',
    howTo: 'Massage onto damp skin 1–2 times a week, then rinse.',
    pack: 'tube', art: { body: '#F1F7EE', cap: '#7DB36A', band: '#CDE3BE' }
  },
  {
    id: 'seoul-box', name: 'Seoul Skincare Box', jp: '서울 스킨케어 박스',
    brand: 'HADAYA', maker: 'Curated in Dubai', size: '5–6 full-size items', price: 149,
    step: 'box', category: 'box', routine: 'both',
    concerns: { dry: 0.4, sensitive: 0.4, uv: 0.4, texture: 0.4 }, skinTypes: ['dry', 'normal', 'combination', 'oily', 'sensitive'],
    alcoholFree: false, fragranceFree: false,
    benefit: 'An Olive Young haul, packed for your skin type.',
    highlights: ['5–6 full-size Korean bestsellers', 'Worth more than the box price', 'New contents every month'],
    key: ['A changing mix of Korean bestsellers'],
    desc: 'The haul people bring back from Myeongdong: a hand-picked mix of full-size Korean skincare favourites, worth more than the box price.',
    howTo: 'Tell us your skin type at checkout and we’ll pack for it.',
    pack: 'giftbox', art: { body: '#F3F5F8', cap: '#E2668E', band: '#F7D7E1' }, featured: true
  }
];

export const PRODUCTS = [
  ...JAPAN.map(p => ({ origin: 'JP', ...p })),
  ...KOREA.map(p => ({ origin: 'KR', ...p }))
];

export const KITS = [
  {
    id: 'tokyo-prestige', name: 'Tokyo Prestige Ritual', jp: '極', for: 'Premium · all skin types', premium: true,
    line: 'Three of Japan’s most celebrated luxury formulas: Shiseido’s No.1 serum, SK-II’s Pitera™ essence and Decorte’s liposome serum.',
    items: ['shiseido-ultimune', 'sk2-fte', 'decorte-liposome']
  },
  {
    id: 'seoul-royal', name: 'Seoul Royal Ritual', jp: '王', for: 'Premium · dry & mature skin', premium: true,
    line: 'Korea’s palace-inspired luxury routine: Whoo’s first essence, Sulwhasoo’s ginseng serum and its famous ginseng cream.',
    items: ['whoo-bichup', 'sulwhasoo-first-care', 'sulwhasoo-ginseng-cream']
  },
  {
    id: 'gulf-summer', name: 'Gulf Summer Kit', jp: '夏', for: 'Oily & combination skin',
    line: 'Everything for 45°C days: a foam that cuts oil, a weightless lotion, Japan’s favourite sunscreen and a calming centella ampoule.',
    items: ['senka-whip', 'hl-gokujyun-lotion', 'biore-watery-essence', 'skin1004-centella-ampoule']
  },
  {
    id: 'seoul-glass-skin', name: 'Seoul Glass Skin Kit', jp: '光', for: 'All skin types',
    line: 'Korea’s award-winning four-step routine: double cleanse, No.1 toner, No.1 hydrating serum and the sunscreen everyone loves.',
    items: ['anua-cleansing-oil', 'roundlab-dokdo-toner', 'torriden-divein-serum', 'boj-relief-sun']
  },
  {
    id: 'sensitive-reset', name: 'Sensitive Reset Kit', jp: '敏', for: 'Sensitive & dry skin',
    line: 'Japan’s 2026 award-winning sensitive line with a ceramide cleanser: calm, comfortable skin in three steps.',
    items: ['curel-foam', 'dprogram-lotion', 'dprogram-emulsion']
  },
  {
    id: 'pdrn-glow', name: 'PDRN Glow Kit', jp: '艶', for: 'Dull, tired-looking skin',
    line: 'The ingredient of the year, layered: PDRN toner, pink PDRN serum, Reedle Shot and an overnight collagen mask.',
    items: ['numbuzin-no9-toner', 'medicube-pdrn-serum', 'vt-reedle-shot-100', 'biodance-collagen-mask']
  },
  {
    id: 'bright-even', name: 'Bright & Even Kit', jp: '白', for: 'Dark marks & dullness',
    line: 'The Melano CC routine Japan swears by, with a tone-up sunscreen so marks don’t come back.',
    items: ['melano-az-wash', 'melano-premium', 'skinaqua-toneup']
  },
  {
    id: 'calm-repair', name: 'Calm & Repair Kit', jp: '癒', for: 'Redness & breakouts',
    line: 'Korea’s soothing heroes: a low-pH gel wash, 77% heartleaf toner, centella pads and a clinic-born ceramide cream.',
    items: ['cosrx-lowph-cleanser', 'anua-heartleaf-toner', 'mediheal-madecassoside-pads', 'aestura-atobarrier']
  },
  {
    id: 'pore-reset', name: 'Pore Reset Kit', jp: '毛', for: 'Oily skin & blackheads',
    line: 'Melt, polish and lift: the balm Japan voted No.1, an enzyme powder wash, a gentle peeling gel and pore strips.',
    items: ['duo-balm-black', 'suisai-powder-wash', 'anua-lha-peeling', 'biore-pore-pack']
  }
];


export const STEP_LABELS = {
  cleanse_oil: 'Oil cleanse', cleanse_foam: 'Foam cleanse', lotion: 'Lotion', serum: 'Serum',
  moisturizer: 'Moisturiser', allinone: 'All-in-one', sunscreen: 'Sunscreen', mask: 'Mask',
  box: 'Gift box', tool: 'Treatment'
};
