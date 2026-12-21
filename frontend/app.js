
// Universal Asset Resolver for Shopify CDN vs Local
function resolveShopifyAsset(url) {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const rawFname = url.split('/').pop().split('?')[0];
  const lowerFname = rawFname.toLowerCase();
  if (typeof window !== 'undefined' && window.AULA_ASSET_MAP) {
    if (window.AULA_ASSET_MAP[rawFname]) return window.AULA_ASSET_MAP[rawFname];
    if (window.AULA_ASSET_MAP[lowerFname]) return window.AULA_ASSET_MAP[lowerFname];
  }
  if (typeof window !== 'undefined' && window.AULA_THEME_ASSETS) {
    if (lowerFname.includes('hero-date-sweets') && window.AULA_THEME_ASSETS.heroDateSweets) return window.AULA_THEME_ASSETS.heroDateSweets;
    if (lowerFname.includes('hero-orchard') && window.AULA_THEME_ASSETS.heroOrchard) return window.AULA_THEME_ASSETS.heroOrchard;
    if (lowerFname.includes('hero-palms') && window.AULA_THEME_ASSETS.heroPalms) return window.AULA_THEME_ASSETS.heroPalms;
    if (lowerFname.includes('hero-chocolates') && window.AULA_THEME_ASSETS.heroChocolates) return window.AULA_THEME_ASSETS.heroChocolates;
    if (lowerFname.includes('hero-seeds') && window.AULA_THEME_ASSETS.heroSeeds) return window.AULA_THEME_ASSETS.heroSeeds;
    if (lowerFname.includes('hero-fruits') && window.AULA_THEME_ASSETS.heroFruits) return window.AULA_THEME_ASSETS.heroFruits;
    if (lowerFname.includes('assorted-fruits') && window.AULA_THEME_ASSETS.carouselFruits) return window.AULA_THEME_ASSETS.carouselFruits;
    if (lowerFname.includes('gallery-harvest') && window.AULA_THEME_ASSETS.galleryHarvest) return window.AULA_THEME_ASSETS.galleryHarvest;
    if (lowerFname.includes('gallery-orchard') && window.AULA_THEME_ASSETS.galleryOrchard) return window.AULA_THEME_ASSETS.galleryOrchard;
    if (lowerFname.includes('gallery-pack') && window.AULA_THEME_ASSETS.galleryPack) return window.AULA_THEME_ASSETS.galleryPack;
    if (lowerFname.includes('logo') && window.AULA_THEME_ASSETS.logo) return window.AULA_THEME_ASSETS.logo;
    if (lowerFname.includes('date-palm') && window.AULA_THEME_ASSETS.datePalmJson) return window.AULA_THEME_ASSETS.datePalmJson;
  }
  if (typeof window !== 'undefined' && window.__SHOPIFY_ASSET_URL_ROOT__) {
    let root = window.__SHOPIFY_ASSET_URL_ROOT__;
    if (root.startsWith('//')) {
      const proto = (typeof window !== 'undefined' && window.location && window.location.protocol === 'http:') ? 'http:' : 'https:';
      root = proto + root;
    }
    if (!root.endsWith('/')) root += '/';
    return root + rawFname;
  }
  if (lowerFname.startsWith('hero-')) {
    return 'assets/hero/' + rawFname + '?v=20261201';
  }
  if (url.startsWith('assets/products/')) {
    return url + '?v=20261201';
  }
  return url;
}

function isShopifyStorefront() {
  if (typeof window === 'undefined') return false;
  const host = (window.location && window.location.hostname) || '';
  if (host === 'localhost' || host === '127.0.0.1') return false;
  return Boolean(window.Shopify || window.__SHOPIFY_ASSET_URL_ROOT__ || host);
}

async function redirectToShopifyCheckout(cartItems) {
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  const toHandle = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const itemsPayload = [];
  for (const item of cartItems) {
    const prodName = item && item.product ? item.product.name : '';
    const handle = (item && item.product && item.product.handle) || toHandle(prodName);
    const res = await fetch('/products/' + encodeURIComponent(handle) + '.js');
    if (!res.ok) {
      throw new Error('Product "' + prodName + '" (handle: ' + handle + ') was not found in Shopify. Please import shopify_products_import.csv in Shopify Admin.');
    }
    const pData = await res.json();
    const variants = Array.isArray(pData.variants) ? pData.variants : [];
    const targetWeight = norm(item.weight || '500 g');
    const matched = variants.find(v => norm(v.option1) === targetWeight || norm(v.title) === targetWeight) || variants[0];
    if (!matched || !matched.id) {
      throw new Error('No Shopify variant found for "' + prodName + '".');
    }
    itemsPayload.push({ id: matched.id, quantity: Math.max(1, Number(item.qty) || 1) });
  }

  await fetch('/cart/clear.js', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
  const addRes = await fetch('/cart/add.js', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: itemsPayload })
  });
  if (!addRes.ok) {
    const errText = await addRes.text().catch(() => '');
    throw new Error('Unable to add items to Shopify cart' + (errText ? ': ' + errText : '.'));
  }
  window.location.href = '/checkout';
}

const DRIED_KHAJOOR_SRC = "assets/products/dried-khajoor.png";
const DATES_BITE_SRC = "assets/products/dates-bite.png";
const HERO_SWEETS_SRC = "assets/hero-date-sweets.jpg";
const AULA_LOGO_SRC = "assets/logo.png";

// ========================================================
// CRM ATTRIBUTION & UTM INITIALIZATION
// ========================================================
try {
  const urlParams = new URLSearchParams(window.location.search);
  window.__CRM_UTM = {
    utm_source: urlParams.get('utm_source') || 'direct',
    utm_medium: urlParams.get('utm_medium') || 'organic',
    utm_campaign: urlParams.get('utm_campaign') || 'brand',
    utm_term: urlParams.get('utm_term') || '',
    utm_content: urlParams.get('utm_content') || '',
    referrer: document.referrer || 'direct'
  };
} catch(e) {
  window.__CRM_UTM = {};
}

// Aula Dates & Dry Fruits Storefront Application
// - Responsive SPA views (Home, Products, Product Detail, Cart, Account)
// - Native Shopify /checkout sync on live storefront; local preview checkout on localhost
// - Shareable hash routing for Home sections and product category filters

const { useState, useEffect, useMemo, useRef } = React;

// ========================================================
// 1. PRODUCT CATALOG
// ========================================================
const PRODUCTS = [
  {
    "id": 1,
    "name": "Medjool Dates",
    "category": "Dates",
    "tagline": "Soft, fleshy & rich in natural caramel",
    "badge": "Royal Harvest",
    "price": 2065,
    "originalPrice": 2565,
    "rating": 4.9,
    "reviewsCount": 312,
    "image": "assets/products/medjool-dates.jpg",
    "gallery": [
      "assets/products/medjool-dates.jpg"
    ],
    "origin": "Jordan Valley & Premium California Groves",
    "description": "Handpicked from certified heritage groves in Saudi Arabia & California at optimum sun-ripened maturity. Each Medjool date is sorted by hand, ensuring only plump, soft fruits reach your table.",
    "tasteTexture": "Rich, caramel-like sweetness with a velvety, melt-in-the-mouth bite. A generous centrepiece for festive sharing and daily vitality.",
    "features": [
      "Plump, soft king-size dates with natural caramel sweetness",
      "Handpicked and triple-stage quality certified",
      "100% natural, no artificial sugar or preservatives",
      "Nitrogen-flushed packaging preserving optimum softness",
      "FSSAI Grade AAA certified for purity and hygiene",
      "Ideal for pre-workout energy, desserts, and royal gifting"
    ],
    "storage": "Store in a cool, dry place in an airtight jar. Refrigerate after opening for lasting freshness.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 2,
    "name": "Ajwa Dates",
    "category": "Dates",
    "tagline": "Sacred dark dates with fine herbal undertones",
    "badge": "Sacred Harvest",
    "price": 1265,
    "originalPrice": 1565,
    "rating": 5,
    "reviewsCount": 284,
    "image": "assets/products/ajwa-dates.jpg",
    "gallery": [
      "assets/products/ajwa-dates.jpg"
    ],
    "origin": "Al-Madinah Al-Munawwarah, Saudi Arabia",
    "description": "Revered globally for its spiritual tradition and cardiac wellness qualities. Authentic Madinah Ajwa with deep prune-black skin and fine white micro-ridges.",
    "tasteTexture": "Delicate, smooth, mildly sweet with subtle hints of honey and liquorice.",
    "features": [
      "Authentic Madinah origin with certificate of provenance",
      "Rich in essential minerals, polyphenols and dietary fibre",
      "Hand-graded for size, dryness and clean wrinkle definition",
      "Hygienically sealed under strict cold-chain supervision"
    ],
    "storage": "Keep in a cool, dry place away from direct sunlight.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 3,
    "name": "Safawi Dates",
    "category": "Dates",
    "tagline": "Glossy dark dates, wonderfully chewy & energising",
    "badge": "Daily Wellness",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.8,
    "reviewsCount": 196,
    "image": "assets/products/safawi-dates.png",
    "gallery": [
      "assets/products/safawi-dates.png"
    ],
    "origin": "Madinah Region, Saudi Arabia",
    "description": "Famous for its deep black hue, satisfying chewiness, and rich iron content. An essential superfood date favored for daily family snacking.",
    "tasteTexture": "Medium sweetness, firm exterior with a delightfully chewy, satisfying pulp.",
    "features": [
      "Rich in potassium, magnesium, and natural iron",
      "Long shelf life without losing its characteristic chew",
      "Direct orchard harvest, pesticide-free"
    ],
    "storage": "Store in a cool pantry or refrigerator.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 4,
    "name": "Mabroom Dates",
    "category": "Dates",
    "tagline": "Slender amber dates with dense, toffee-like chew",
    "badge": "Artisanal Selection",
    "price": 1265,
    "originalPrice": 1565,
    "rating": 4.9,
    "reviewsCount": 168,
    "image": "assets/products/mabroom-dates.png",
    "gallery": [
      "assets/products/mabroom-dates.png"
    ],
    "origin": "Al-Ula & Madinah Valley, Saudi Arabia",
    "description": "Distinctively long and slender with a golden-amber glow. Mabroom dates are revered for their firm skin and prolonged toffee-sweet finish.",
    "tasteTexture": "Subtle pleasant sweetness, dense toffee-like texture that lingers pleasantly.",
    "features": [
      "Signature elongated fruit profile with taut, translucent skin",
      "Zero added sugars, naturally dried on the palm tree",
      "Perfect partner for black coffee and herbal tea"
    ],
    "storage": "Store in an airtight container in a dry, cool environment.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 5,
    "name": "Mazafati A Grade Dates",
    "category": "Dates",
    "tagline": "Juicy, dark black silk dates with lush nectar pulp",
    "badge": "Super Soft",
    "price": 565,
    "originalPrice": 690,
    "rating": 4.9,
    "reviewsCount": 220,
    "image": "assets/products/mazafati-dates.png",
    "gallery": [
      "assets/products/mazafati-dates.png"
    ],
    "origin": "Bam Oasis Heritage Groves",
    "description": "Known affectionately as Kimia dates, our A-Grade Mazafati are harvested in cool night breezes to preserve their exceptionally juicy, melt-in-mouth nectar.",
    "tasteTexture": "Ultra-soft, silky texture bursting with rich, molasses-caramel juice.",
    "features": [
      "Maximum natural moisture content for effortless eating",
      "Stored and shipped under strict chilled temperature controls",
      "Wonderful natural sweetener for smoothies and children's nutrition"
    ],
    "storage": "Must be refrigerated (0°C to 4°C) to maintain optimum moisture.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 53,
    "name": "Khenaizi Dates",
    "category": "Dates",
    "tagline": "Glossy Arabian dates with amber caps and succulent honeyed pulp",
    "badge": "Arabian Heritage",
    "price": 665,
    "originalPrice": 815,
    "rating": 4.9,
    "reviewsCount": 185,
    "image": "assets/products/khenaizi-dates.png",
    "gallery": [
      "assets/products/khenaizi-dates.png"
    ],
    "origin": "Heritage Arabian Groves",
    "description": "Celebrated across Oman and the Arabian Peninsula for their deep mahogany-black sheen and distinct golden caps. Khenaizi dates feature a tender, thick flesh with a rich molasses-caramel finish.",
    "tasteTexture": "Luscious, soft chew with a balanced, honey-sweet nectar aroma.",
    "features": [
      "100% naturally tree-ripened with zero added sugars or preservatives",
      "Abundant in natural potassium, dietary fibre, and vitality nutrients",
      "A revered Arabian hospitality staple served alongside cardamom coffee"
    ],
    "storage": "Store in an airtight container in a cool, dry place or refrigerate.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 6,
    "name": "Almond Regular",
    "category": "Dry Fruits & Nuts",
    "tagline": "Crunchy California nonpareil almonds with nutty sweetness",
    "badge": "High Protein",
    "price": 1465,
    "originalPrice": 1815,
    "rating": 4.8,
    "reviewsCount": 180,
    "image": "assets/products/almond-regular.png",
    "gallery": [
      "assets/products/almond-regular.png"
    ],
    "origin": "Central Valley, California, USA",
    "description": "Sun-dried California Nonpareil almonds with smooth, uniform kernels and sweet nuttiness. Ideal for morning soaking, trail mixes, and almond milk.",
    "tasteTexture": "Crisp, buttery crunch with a mildly sweet, clean nutty finish.",
    "features": [
      "100% whole unbroken kernels, zero bitter almonds",
      "Packed with Vitamin E, plant protein, and dietary fibre",
      "Unpasteurised and naturally sun-dried"
    ],
    "storage": "Store in an airtight jar in a cool, moisture-free pantry.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 7,
    "name": "Almond Jumbo",
    "category": "Dry Fruits & Nuts",
    "tagline": "King-sized mammoth California almonds with maximum crunch",
    "badge": "Mammoth Grade",
    "price": 1665,
    "originalPrice": 2065,
    "rating": 4.9,
    "reviewsCount": 142,
    "image": "assets/products/almond-jumbo.png",
    "gallery": [
      "assets/products/almond-jumbo.png"
    ],
    "origin": "Select California Reserves, USA",
    "description": "Our top-tier jumbo almonds are selected from the largest 18/20 grade kernels. Substantially larger, sweeter, and denser than standard almonds.",
    "tasteTexture": "Deep, satisfying snap with rich natural oils and creamy almond sweetness.",
    "features": [
      "Hand-sorted mammoth 18/20 size specification",
      "High natural oil content for superior memory and skin health",
      "Nitrogen-flushed pack ensuring zero oxidation"
    ],
    "storage": "Store airtight in a cool, dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 8,
    "name": "Walnut Kernals",
    "category": "Dry Fruits & Nuts",
    "tagline": "Snow-white Chilean walnut halves packed with brain-boosting Omega-3",
    "badge": "Extra Light Halves",
    "price": 2065,
    "originalPrice": 2565,
    "rating": 4.9,
    "reviewsCount": 175,
    "image": "assets/products/walnut-kernals.png",
    "gallery": [
      "assets/products/walnut-kernals.png"
    ],
    "origin": "Chile",
    "description": "Premium Chilean snow-white walnut halves with zero bitterness. Hand-cracked from pristine orchard trees to preserve delicate plant-based Omega-3 fatty acids.",
    "tasteTexture": "Buttery, smooth, with a delicate earthy sweetness and no astringency.",
    "features": [
      "Over 85% full intact halves (Akhrot Giri)",
      "High concentration of plant-derived Omega-3 (ALA)",
      "Unbleached, vacuum-packed to prevent rancidity"
    ],
    "storage": "Store in the refrigerator to keep delicate natural oils fresh.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 9,
    "name": "Cashew W320",
    "category": "Dry Fruits & Nuts",
    "tagline": "Standard grade whole cashews, naturally sweet & creamy",
    "badge": "Everyday Choice",
    "price": 1065,
    "originalPrice": 1315,
    "rating": 4.8,
    "reviewsCount": 160,
    "image": "assets/products/cashew-whole-w320.png",
    "gallery": [
      "assets/products/cashew-whole-w320.png"
    ],
    "origin": "Mangalore & Konkan Coast, India",
    "description": "The gold standard for whole cashew nuts. Our W320 grade guarantees 300 to 320 whole kernels per pound, evenly dried with a pleasant ivory hue.",
    "tasteTexture": "Creamy, mild sweetness with an authentic tender crunch.",
    "features": [
      "Certified W320 whole kernels, zero scorching",
      "Excellent source of plant protein and healthy monounsaturated fats",
      "Versatile for curries, garnishing, and wholesome snacking"
    ],
    "storage": "Store in an airtight container in a dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 10,
    "name": "Cashew W240",
    "category": "Dry Fruits & Nuts",
    "tagline": "King-sized jumbo whole cashews with luxurious buttery richness",
    "badge": "Jumbo Grade",
    "price": 1165,
    "originalPrice": 1440,
    "rating": 4.9,
    "reviewsCount": 188,
    "image": "assets/products/cashew-w240.png",
    "gallery": [
      "assets/products/cashew-w240.png"
    ],
    "origin": "Goa & South Canara, India",
    "description": "Large, bold W240 grade cashews with only 220 to 240 kernels per pound. Noticeably plumper with an unmistakable buttery decadence.",
    "tasteTexture": "Rich, luscious, ultra-buttery with a firm, satisfying bite.",
    "features": [
      "Selected large-grain jumbo whole cashews",
      "Hand-graded for immaculate ivory colour and shape",
      "Top choice for royal festive hampers and gourmet gifting"
    ],
    "storage": "Keep in an airtight jar away from humidity.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 11,
    "name": "Cashew JH (2pc)",
    "category": "Dry Fruits & Nuts",
    "tagline": "Clean split cashew halves, ideal for cooking & roasting",
    "badge": "Best Value",
    "price": 1015,
    "originalPrice": 1253,
    "rating": 4.7,
    "reviewsCount": 95,
    "image": "assets/products/cashew-jh-2pc.jpg",
    "gallery": [
      "assets/products/cashew-whole-w320.png"
    ],
    "origin": "Kerala & Karnataka Coast, India",
    "description": "Jumbo Half (JH) 2-piece split cashews offering the same sweet creamy flavour as whole kernels at a cost-effective price point.",
    "tasteTexture": "Tender, nutty, ideal for pan-roasting with ghee or curry bases.",
    "features": [
      "Evenly split two-piece jumbo halves",
      "Clean, unblemished and ready for culinary preparations",
      "Great value for everyday home kitchens and sweet makers"
    ],
    "storage": "Store airtight in a cool dry area.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 12,
    "name": "Cashew LWP (4PC)",
    "category": "Dry Fruits & Nuts",
    "tagline": "Large white pieces (4pc), perfect for gravies & kaju katli",
    "badge": "Chef Choice",
    "price": 915,
    "originalPrice": 1128,
    "rating": 4.7,
    "reviewsCount": 82,
    "image": "assets/products/cashew-lwp-4pc.jpg",
    "gallery": [
      "assets/products/cashew-whole-w320.png"
    ],
    "origin": "Goa & Maharashtra Coast, India",
    "description": "Large White Pieces (LWP) broken into 4 parts. Clean, white, and unroasted. The secret ingredient of master chefs for silken gravies and sweets.",
    "tasteTexture": "Rich, creamy, readily blends into smooth nut pastes.",
    "features": [
      "Even 4-piece cuts, free of dust and shells",
      "Blends smoothly into creamy North Indian gravies and desserts",
      "Economical bulk kitchen essential"
    ],
    "storage": "Store in an airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 13,
    "name": "Cashew SP (8PC)",
    "category": "Dry Fruits & Nuts",
    "tagline": "Small cashew pieces (8pc) for bakery, toppings & confectionery",
    "badge": "Baking Essential",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.6,
    "reviewsCount": 65,
    "image": "assets/products/cashew-sp-8pc.jpg",
    "gallery": [
      "assets/products/cashew-whole-w320.png"
    ],
    "origin": "Karnataka, India",
    "description": "Small Pieces (SP) divided into 8 parts. Clean, white, and ideal for sprinkling onto ice creams, biscuits, barfis, and pulao.",
    "tasteTexture": "Delicate crunch with sweet cashew flavour in every tiny bite.",
    "features": [
      "Evenly chopped small cashew bits ready to use",
      "Zero sorting required, free of shell residue",
      "Affordable kitchen workhorse for home bakers"
    ],
    "storage": "Airtight container in a dry location.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 58,
    "name": "Cashew BB (Baby Bits)",
    "category": "Dry Fruits & Nuts",
    "tagline": "Fine baby cashew bits (BB) ideal for kheer, gravies & confectionery",
    "badge": "Chef's Value",
    "price": 665,
    "originalPrice": 815,
    "rating": 4.6,
    "reviewsCount": 54,
    "image": "assets/products/cashew-bb.jpg",
    "gallery": [
      "assets/products/cashew-bb.jpg"
    ],
    "origin": "Karnataka, India",
    "description": "Cashew Baby Bits (BB) are finely broken natural cashew kernels with rich creamy flavour. Clean, unroasted, and ready to blend into kheer, halwa, rich gravies, biscuits, and ice cream toppings.",
    "tasteTexture": "Naturally sweet, creamy cashew richness in finely crushed crunch-ready pieces.",
    "features": [
      "Pure natural unroasted cashew baby bits",
      "Zero shell residue, thoroughly cleaned and graded",
      "Ideal for Indian sweets, desserts, bakery, and thick gravies"
    ],
    "storage": "Airtight container in a cool, dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 14,
    "name": "Cashew Pepper",
    "category": "Dry Fruits & Nuts",
    "tagline": "Slow-roasted jumbo cashews tossed in crushed Malabar black pepper",
    "badge": "Spicy & Savoury",
    "price": 1165,
    "originalPrice": 1440,
    "rating": 4.9,
    "reviewsCount": 154,
    "image": "assets/products/cashew-pepper.png",
    "gallery": [
      "assets/products/cashew-pepper.png"
    ],
    "origin": "Western Ghats, India",
    "description": "Premium jumbo whole cashews dry-roasted to a golden hue and seasoned with stone-ground Tellicherry black pepper and pink Himalayan salt.",
    "tasteTexture": "Crisp crunch opening into a warm, aromatic peppery zing.",
    "features": [
      "Zero oil roasting process for clean snacking",
      "Authentic freshly ground Kerala black pepper",
      "Addictive evening tea and beverage accompaniment"
    ],
    "storage": "Seal tightly after opening to preserve peppery aroma.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 15,
    "name": "Cashew Chilli",
    "category": "Dry Fruits & Nuts",
    "tagline": "Fiery roasted cashews coated with tangy Kashmiri red chilli & chaat masala",
    "badge": "Zesty & Spicy",
    "price": 1165,
    "originalPrice": 1440,
    "rating": 4.9,
    "reviewsCount": 138,
    "image": "assets/products/cashew-chilli.png",
    "gallery": [
      "assets/products/cashew-chilli.png"
    ],
    "origin": "Goa & Maharashtra, India",
    "description": "Bold whole cashews dry roasted with spicy Kashmiri chilli, amchur, and fragrant desi spices. A punchy balance of heat, tang, and buttery nuttiness.",
    "tasteTexture": "Spicy, tangy initial bite followed by smooth, calming cashew creaminess.",
    "features": [
      "Signature spice rub made with real ground whole spices",
      "Low sodium, roasted without hydrogenated oils",
      "Top selling party and celebration cocktail snack"
    ],
    "storage": "Keep in a tightly sealed container away from moisture.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 16,
    "name": "Pista Roasted & Salted",
    "category": "Dry Fruits & Nuts",
    "tagline": "Naturally opened California pistachios lightly tossed in sea salt",
    "badge": "Top Seller",
    "price": 2265,
    "originalPrice": 2815,
    "rating": 4.9,
    "reviewsCount": 240,
    "image": "assets/products/pista-roasted-shell.png",
    "gallery": [
      "assets/products/pista-roasted-shell.png"
    ],
    "origin": "San Joaquin Valley, California, USA",
    "description": "Sun-ripened in-shell pistachios with natural smiling splits. Dry-roasted with just a hint of sea salt to accentuate the vibrant green kernel.",
    "tasteTexture": "Crisp snap, savoury sea-salt crunch with rich nutty pistachio sweetness.",
    "features": [
      "100% naturally opened shells for effortless de-shelling",
      "Vibrant emerald and purple anthocyanin-rich kernels",
      "High in lutein and zeaxanthin for eye health"
    ],
    "storage": "Store in an airtight container to keep shells crisp.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 17,
    "name": "Pista Kernals",
    "category": "Dry Fruits & Nuts",
    "tagline": "Vibrant emerald shelled pistachio kernels ready for baking & royal sweets",
    "badge": "Pure Kernel",
    "price": 3265,
    "originalPrice": 4065,
    "rating": 4.9,
    "reviewsCount": 110,
    "image": "assets/products/pista-kernals.png",
    "gallery": [
      "assets/products/pista-kernals.png"
    ],
    "origin": "Kerman Orchards, Iran",
    "description": "100% raw shelled pistachio kernels without shells. Intensely green and aromatic, perfect for kulfi, baklava, biryani garnishing, and luxury chocolates.",
    "tasteTexture": "Tender, buttery, sweet and deeply aromatic.",
    "features": [
      "Zero shell weight — pure edible green kernels",
      "Hand-selected for uniform green coloration",
      "Unsalted and unroasted for versatile cooking"
    ],
    "storage": "Refrigerate in an airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 18,
    "name": "Hazelnut",
    "category": "Dry Fruits & Nuts",
    "tagline": "Slow-roasted Turkish hazelnuts with a rich, nutty cocoa affinity",
    "badge": "Rich in Folate",
    "price": 3265,
    "originalPrice": 4065,
    "rating": 4.8,
    "reviewsCount": 94,
    "image": "assets/products/hazelnut.jpg",
    "gallery": [
      "assets/products/hazelnut.jpg"
    ],
    "origin": "Black Sea Coast, Turkey",
    "description": "Globular, fragrant hazelnuts lightly roasted to shed their outer skins and release deep natural oils. The soulmate of dark chocolate and artisanal baking.",
    "tasteTexture": "Crisp, deeply aromatic with a round, warm earthy sweetness.",
    "features": [
      "Giresun quality standard from Turkey's finest orchards",
      "Packed with Vitamin E, manganese, and antioxidants",
      "Flawlessly roasted and peeled"
    ],
    "storage": "Store in a cool, airtight pantry jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 19,
    "name": "Brazilnut",
    "category": "Dry Fruits & Nuts",
    "tagline": "Mammoth Amazonian whole nuts, nature's richest source of selenium",
    "badge": "Super Immunity",
    "price": 3265,
    "originalPrice": 4065,
    "rating": 4.9,
    "reviewsCount": 88,
    "image": "assets/products/brazilnut-studio.png",
    "gallery": [
      "assets/products/brazilnut-studio.png"
    ],
    "origin": "Wild Amazon Rainforest, Bolivia & Brazil",
    "description": "Wild-harvested from towering rainforest trees. Just two Brazil nuts supply 100% of your daily required selenium for thyroid and immune function.",
    "tasteTexture": "Exceptionally dense, buttery, and smooth with a mild coconut-like richness.",
    "features": [
      "Sustainably wild-harvested by Amazonian indigenous communities",
      "Highest natural food source of organic selenium",
      "Unrefined and raw to protect vital enzymes"
    ],
    "storage": "Store in a refrigerator in an airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 20,
    "name": "Macadamia Nuts",
    "category": "Dry Fruits & Nuts",
    "tagline": "The queen of nuts — velvety, creamy & melt-in-the-mouth indulgence",
    "badge": "Ultra Luxury",
    "price": 3265,
    "originalPrice": 4065,
    "rating": 5,
    "reviewsCount": 76,
    "image": "assets/products/macadamia-nuts.png",
    "gallery": [
      "assets/products/macadamia-nuts.png"
    ],
    "origin": "Queensland Subtropical Groves, Australia",
    "description": "Renowned as the most luxurious nut in the world. Whole Style-1 macadamias boasting an incredible 75% natural heart-healthy oil content.",
    "tasteTexture": "Silky, delicate crunch that melts into pure, velvety cream.",
    "features": [
      "Style 1 whole unbroken jumbo kernels",
      "Highest level of heart-protective monounsaturated fats",
      "Lightly dry roasted without salt"
    ],
    "storage": "Keep in a cool, airtight container in the fridge.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 21,
    "name": "Fig Small",
    "category": "Figs & Raisins",
    "tagline": "Bite-sized Turkish dried figs, chewy with delightful seed crunch",
    "badge": "High Fibre",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.8,
    "reviewsCount": 112,
    "image": "assets/products/fig-small.jpg",
    "gallery": [
      "assets/products/fig-jumbo.jpg"
    ],
    "origin": "Aydin Valley, Turkey",
    "description": "Naturally sun-cured small Anjeer garland figs. Compact, chewy, and loaded with essential digestive fibre and plant calcium.",
    "tasteTexture": "Honeyed fig sweetness with a pleasant interior seed crunch.",
    "features": [
      "Naturally dried without chemical sulphur dioxide bleaching",
      "Excellent traditional remedy for digestion and bone strength",
      "Thread garland packed to maintain shape"
    ],
    "storage": "Store in a cool, moisture-proof jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 22,
    "name": "Fig Medium",
    "category": "Figs & Raisins",
    "tagline": "Golden amber medium figs with moist, jammy seed pulp",
    "badge": "Golden Grade",
    "price": 1265,
    "originalPrice": 1565,
    "rating": 4.8,
    "reviewsCount": 135,
    "image": "assets/products/fig-medium.jpg",
    "gallery": [
      "assets/products/fig-jumbo.jpg"
    ],
    "origin": "Izmir Orchards, Turkey",
    "description": "Plump, golden-amber medium figs with balanced moisture and sweet honeyed nectar. Excellent for soaking in milk overnight.",
    "tasteTexture": "Soft skin, rich jammy centre with signature crackling seeds.",
    "features": [
      "Hand-graded for uniform 40–45mm diameter",
      "Rich in iron, potassium, and digestive prebiotic fibre",
      "No added glucose or artificial glossing agents"
    ],
    "storage": "Store airtight in a dry, dark cupboard.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 23,
    "name": "Fig Jumbo",
    "category": "Figs & Raisins",
    "tagline": "Royal mammoth garland figs, extra fleshy with supreme honey nectar",
    "badge": "Royal Jumbo",
    "price": 1565,
    "originalPrice": 1940,
    "rating": 5,
    "reviewsCount": 164,
    "image": "assets/products/fig-jumbo.jpg",
    "gallery": [
      "assets/products/fig-jumbo.jpg"
    ],
    "origin": "Select Aegean Foothills, Turkey",
    "description": "Our crowning fig harvest: mammoth Grade 1 jumbo Anjeer with thick, succulent walls and a rich golden-amber interior.",
    "tasteTexture": "Luxuriously thick, chewy, with deep floral honey sweetness.",
    "features": [
      "Largest available grade (>50mm size)",
      "Traditional garland strung packing",
      "Premium choice for festive gifting and pregnant mothers"
    ],
    "storage": "Keep in an airtight jar in a cool pantry.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 24,
    "name": "Yellow Grapes",
    "category": "Figs & Raisins",
    "tagline": "Golden Afghan Kishmish, long, sweet & burst of fruit sunshine",
    "badge": "Natural Sweet",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.8,
    "reviewsCount": 140,
    "image": "assets/products/yellow-grapes.jpg",
    "gallery": [
      "assets/products/yellow-grapes.jpg"
    ],
    "origin": "Kandahar & Sangin Valleys, Afghanistan",
    "description": "Slender, elongated golden Afghan Kishmish shade-dried in traditional brick kishmish khanas. Unmatched natural sweetness with zero seeds.",
    "tasteTexture": "Tender, juicy, with a delicate citrus-honey finish.",
    "features": [
      "Long slender seedless golden berries",
      "Rich in natural fruit fructose, iron, and boron",
      "Perfect for kheer, biryani, and children's snack boxes"
    ],
    "storage": "Store in an airtight jar to preserve softness.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 25,
    "name": "Black Raisins Seed",
    "category": "Figs & Raisins",
    "tagline": "Sun-cured dark Kali Draksh with seeds, revered for Ayurvedic wellness",
    "badge": "Ayurvedic Classic",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.9,
    "reviewsCount": 122,
    "image": "assets/products/black-raisins-seed.png",
    "gallery": [
      "assets/products/black-raisins-seed.png"
    ],
    "origin": "Nashik & Sangli, India",
    "description": "Traditional seeded black raisins (Kali Draksh) sun-dried on vine racks. Highly regarded in Ayurveda for purifying blood and boosting haemoglobin.",
    "tasteTexture": "Rich tart-sweet profile with a crunchy edible seed centre.",
    "features": [
      "Natural sun-dried dark purple skin loaded with antioxidants",
      "High natural iron and resveratrol content",
      "Classic ingredient for overnight water soaking therapy"
    ],
    "storage": "Airtight container in a cool spot.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 26,
    "name": "Black Raisins Seedless",
    "category": "Figs & Raisins",
    "tagline": "Plump seedless dark raisins, deeply sweet & rich in iron",
    "badge": "Seedless Delight",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.8,
    "reviewsCount": 155,
    "image": "assets/products/black-raisins-seedless.png",
    "gallery": [
      "assets/products/black-raisins-seedless.png"
    ],
    "origin": "Solapur, Maharashtra, India",
    "description": "Juicy, 100% seedless black grapes sun-cured to perfection. Deep purplish-black skin with a soft, jammy chew and intense berry sweetness.",
    "tasteTexture": "Chewy, juicy, deep natural sweetness without any seed interference.",
    "features": [
      "Seedless convenience for cereal, baking, and direct snacking",
      "Excellent natural energy booster for athletic training",
      "Cleaned and destemmed under optical sorters"
    ],
    "storage": "Keep in a cool, airtight jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 27,
    "name": "Makhana",
    "category": "Superfood Seeds",
    "tagline": "Handpicked royal foxnuts, light, crispy & packed with plant protein",
    "badge": "Low Calorie",
    "price": 1365,
    "originalPrice": 1690,
    "rating": 4.9,
    "reviewsCount": 198,
    "image": "assets/products/makhana.png",
    "gallery": [
      "assets/products/makhana.png"
    ],
    "origin": "Mithila Region, Bihar, India",
    "description": "Directly harvested from fresh water ponds of Bihar. Hand-popped 5-Suta jumbo Phool Makhana, naturally gluten-free and low on the glycemic index.",
    "tasteTexture": "Airy, crisp, delightfully crunchy when dry roasted in ghee.",
    "features": [
      "Premium 5-Suta and 6-Suta size jumbo popped lotus seeds",
      "Zero cholesterol, low sodium, ideal for fasting and diabetic snacking",
      "Hand-sorted to eliminate hard unpopped shells"
    ],
    "storage": "Store in an airtight container to keep perfectly crisp.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 28,
    "name": "Pumpkin Seed",
    "category": "Superfood Seeds",
    "tagline": "Raw emerald green pepitas loaded with zinc & magnesium",
    "badge": "Zinc Rich",
    "price": 865,
    "originalPrice": 1065,
    "rating": 4.9,
    "reviewsCount": 165,
    "image": "assets/products/pumpkin-seed.png",
    "gallery": [
      "assets/products/pumpkin-seed.png"
    ],
    "origin": "Styria, Austria & Selected Farms",
    "description": "Plump, vibrant green hull-less pumpkin pepitas. A powerhouse of natural dietary zinc, healthy fats, and tryptophan for restorative sleep.",
    "tasteTexture": "Crisp, mild, nutty flavour that pairs beautifully with salads and smoothies.",
    "features": [
      "Grade AAA whole unbroken green kernels",
      "Supports prostate, heart, and metabolic health",
      "Raw and unroasted to preserve living enzymes"
    ],
    "storage": "Keep in a cool, airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 29,
    "name": "Sunflower Seed",
    "category": "Superfood Seeds",
    "tagline": "Shelled raw sunflower kernels bursting with Vitamin E",
    "badge": "Heart Vitality",
    "price": 465,
    "originalPrice": 565,
    "rating": 4.7,
    "reviewsCount": 110,
    "image": "assets/products/sunflower-seed.jpg",
    "gallery": [
      "assets/products/sunflower-seed.jpg"
    ],
    "origin": "Ukraine & Selected Indian Crops",
    "description": "Shelled, cleaned grey-white sunflower seeds. One of nature's most concentrated sources of Vitamin E and selenium for glowing skin.",
    "tasteTexture": "Delicate nutty crunch with a mellow, soothing earthiness.",
    "features": [
      "100% de-hulled clean whole kernels",
      "Powerful antioxidant protection against cellular stress",
      "Great for homemade granola and bakery breads"
    ],
    "storage": "Store in a cool dry pantry jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 30,
    "name": "Chia Seed",
    "category": "Superfood Seeds",
    "tagline": "Organic black chia seeds with astronomical Omega-3 & soluble fibre",
    "badge": "Super Hydration",
    "price": 565,
    "originalPrice": 690,
    "rating": 4.9,
    "reviewsCount": 210,
    "image": "assets/products/chia-seed.png",
    "gallery": [
      "assets/products/chia-seed.png"
    ],
    "origin": "Andean Foothills, Bolivia",
    "description": "Ancient Aztec superfood seeds capable of absorbing 12x their weight in water. Ideal for overnight chia puddings, weight management, and hydration.",
    "tasteTexture": "Subtle neutral taste that swells into a soothing gel in liquids.",
    "features": [
      "Highest vegetable source of Omega-3 ALA",
      "Stabilises blood sugar and extends satiety",
      "Triple-cleaned, 99.9% purity certified"
    ],
    "storage": "Store in a sealed jar in a cool place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": true
  },
  {
    "id": 31,
    "name": "Sabja Seed",
    "category": "Superfood Seeds",
    "tagline": "Natural sweet basil seeds, instant cooling agent & digestive detox",
    "badge": "Cooling Tonic",
    "price": 465,
    "originalPrice": 565,
    "rating": 4.8,
    "reviewsCount": 130,
    "image": "assets/products/sabja-seed.png",
    "gallery": [
      "assets/products/sabja-seed.png"
    ],
    "origin": "Madhya Pradesh & Gujarat, India",
    "description": "Tiny jet-black sweet basil seeds (Falooda seeds). Swells in water within 5 minutes into a transparent cooling jelly that calms body heat and acidity.",
    "tasteTexture": "Mild herbal undertone with a fun, translucent gelatinous pop.",
    "features": [
      "Classic Ayurvedic remedy for summer body heat and GERD",
      "Expands in water within 3–5 minutes",
      "Essential for faloodas, lemonades, and coconut water"
    ],
    "storage": "Airtight container away from moisture.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 32,
    "name": "Flac Seed",
    "category": "Superfood Seeds",
    "tagline": "Golden-brown roasted flax seeds packed with lignans & heart health",
    "badge": "Omega Power",
    "price": 365,
    "originalPrice": 440,
    "rating": 4.7,
    "reviewsCount": 98,
    "image": "assets/products/flac-seed.jpg",
    "gallery": [
      "assets/products/flac-seed.jpg"
    ],
    "origin": "Rajasthan, India",
    "description": "Gently roasted golden-brown Alsi seeds. Rich in plant lignans and soluble mucilage fibre that supports healthy cholesterol and gut microbiome.",
    "tasteTexture": "Nutty, toasted crunch with a pleasant sesame-like aroma.",
    "features": [
      "Gently dry-roasted to neutralise anti-nutrients and boost bioavailability",
      "World's top source of protective dietary lignans",
      "Grind into roti dough or sprinkle onto curd and salads"
    ],
    "storage": "Store in a cool, airtight jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 33,
    "name": "Watermelon Seed",
    "category": "Superfood Seeds",
    "tagline": "Shelled creamy Tarbooj Magaz kernels, rich in plant zinc & copper",
    "badge": "Magaz Kernel",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.8,
    "reviewsCount": 85,
    "image": "assets/products/cucumber-seed.png",
    "gallery": [
      "assets/products/cucumber-seed.png"
    ],
    "origin": "Rajasthan & Karnataka, India",
    "description": "Shelled watermelon seeds (Char Magaz) with flat, creamy kernels. Widely prized in royal Mughlai cooking and energy bar formulations.",
    "tasteTexture": "Subtle, buttery crunch with mild nutty sweetness.",
    "features": [
      "100% de-hulled whole seeds, machine sorted",
      "Rich in copper, manganese, and essential amino acids",
      "Blend into rich curry bases or toss in trail mix"
    ],
    "storage": "Store in an airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 34,
    "name": "Cucumber Seed",
    "category": "Superfood Seeds",
    "tagline": "Delicate Kheera Magaz seeds, refreshing & cooling for brain vitality",
    "badge": "Brain Tonic",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.7,
    "reviewsCount": 72,
    "image": "assets/products/cucumber-seed.png",
    "gallery": [
      "assets/products/cucumber-seed.png"
    ],
    "origin": "Punjab & Haryana, India",
    "description": "Tiny, delicate shelled cucumber seeds (Kheera Magaz). Traditionally valued for cooling the nervous system and supporting kidney hydration.",
    "tasteTexture": "Ultra-crisp, light, with a refreshing clean finish.",
    "features": [
      "Traditional component of the sacred Char Magaz formula",
      "Supports skin glow and cellular hydration",
      "Cleaned, dried, and ready for use in thandai and ladoos"
    ],
    "storage": "Keep in a cool dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 35,
    "name": "Halim Seed",
    "category": "Superfood Seeds",
    "tagline": "Ruby garden cress seeds (Asaliya), nature's foremost iron supplement",
    "badge": "High Iron",
    "price": 465,
    "originalPrice": 565,
    "rating": 4.9,
    "reviewsCount": 145,
    "image": "assets/products/halim-seed.png",
    "gallery": [
      "assets/products/halim-seed.png"
    ],
    "origin": "Rajasthan, India",
    "description": "Tiny reddish-brown Garden Cress seeds packed with non-heme iron and folic acid. A trusted maternal and postpartum superfood in Indian tradition.",
    "tasteTexture": "Pungent, peppery initial crunch that softens when soaked in milk.",
    "features": [
      "Contains over 100mg of natural iron per 100g",
      "Traditional remedy for raising haemoglobin and postnatal recovery",
      "Cook with ghee and jaggery into therapeutic Halim ladoos"
    ],
    "storage": "Airtight jar in a cool, dry area.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 36,
    "name": "White Sesame Seed",
    "category": "Superfood Seeds",
    "tagline": "Pearly white hulled sesame seeds, brimming with plant calcium",
    "badge": "Bone Strength",
    "price": 465,
    "originalPrice": 565,
    "rating": 4.8,
    "reviewsCount": 105,
    "image": "assets/products/white-sesame-seed.jpg",
    "gallery": [
      "assets/products/white-sesame-seed.jpg"
    ],
    "origin": "Saurashtra, Gujarat, India",
    "description": "Pearly white machine-cleaned hulled Til seeds. Exceptionally high in plant-based bioavailable calcium and copper for bone and joint resilience.",
    "tasteTexture": "Nutty, sweet, developing deep fragrant oils when lightly toasted.",
    "features": [
      "99.9% Sortex machine cleaned, free from impurities",
      "Essential for tahini, til laddoos, and Asian cooking",
      "Natural source of sesamin and sesamolin antioxidants"
    ],
    "storage": "Keep in a cool dry container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 37,
    "name": "Dried Kiwi",
    "category": "Dried Berries & Fruits",
    "tagline": "Dehydrated vibrant green kiwi slices with tangy-sweet tropical zing",
    "badge": "Vitamin C",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.8,
    "reviewsCount": 115,
    "image": "assets/products/dried-kiwi.png",
    "gallery": [
      "assets/products/dried-kiwi.png"
    ],
    "origin": "Bay of Plenty, New Zealand & Greece",
    "description": "Thick, emerald-green kiwi wheels gently dehydrated to concentrate their natural citrus tang, digestive enzymes, and Vitamin C content.",
    "tasteTexture": "Pleasantly chewy with a burst of tangy tropical kiwi zing.",
    "features": [
      "Retains natural emerald color and kiwi seed texture",
      "Rich in actinidin enzyme that supports protein digestion",
      "Colourful, crowd-pleasing addition to fruit platters"
    ],
    "storage": "Store in a cool, airtight pantry container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 38,
    "name": "Dried Cranberry",
    "category": "Dried Berries & Fruits",
    "tagline": "Whole ruby cranberries, sweetly tart & loaded with proanthocyanidins",
    "badge": "UTI Wellness",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.9,
    "reviewsCount": 185,
    "image": "assets/products/dried-cranberry.png",
    "gallery": [
      "assets/products/dried-cranberry.png"
    ],
    "origin": "Wisconsin Bogs, USA",
    "description": "Whole ruby-red cranberries infused with pure apple juice. Renowned for protecting urinary tract health and combating free-radical cellular damage.",
    "tasteTexture": "Juicy, chewy, with an invigorating balance of tart and sweet.",
    "features": [
      "Plump whole sliced berries, never dried out",
      "High concentration of bioactive proanthocyanidins (PACs)",
      "Great for salads, muffins, and oat bowls"
    ],
    "storage": "Store in a cool dry pantry jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 39,
    "name": "Dried Blueberry",
    "category": "Dried Berries & Fruits",
    "tagline": "Wild Canadian sun-cured blueberries, the ultimate brain antioxidant",
    "badge": "Brain Berry",
    "price": 1565,
    "originalPrice": 1940,
    "rating": 5,
    "reviewsCount": 192,
    "image": "assets/products/dried-blueberry-studio.jpg",
    "gallery": [
      "assets/products/dried-blueberry-studio.jpg"
    ],
    "origin": "Nova Scotia & Quebec, Canada",
    "description": "Deep indigo wild blueberries harvested from clean boreal soils. Packed with concentrated anthocyanins for mental sharpness and cardiovascular youth.",
    "tasteTexture": "Intensely sweet, wild floral berry flavour with a tender bite.",
    "features": [
      "Twice the antioxidant capacity of cultivated blueberries",
      "No artificial food colorings or corn syrup",
      "Superfood topper for morning muesli and Greek yoghurt"
    ],
    "storage": "Refrigerate after opening to preserve delicate berry moisture.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 40,
    "name": "Dried Cherry",
    "category": "Dried Berries & Fruits",
    "tagline": "Tart Montmorency cherries, natural melatonin for deep restorative sleep",
    "badge": "Sleep Tonic",
    "price": 965,
    "originalPrice": 1190,
    "rating": 4.8,
    "reviewsCount": 104,
    "image": "assets/products/dried-cherry.png",
    "gallery": [
      "assets/products/dried-cherry.png"
    ],
    "origin": "Michigan Orchards, USA",
    "description": "Pitted tart Montmorency red cherries. Celebrated by runners and athletes for reducing muscle inflammation and naturally regulating circadian sleep cycles.",
    "tasteTexture": "Rich, complex tartness balanced with gentle orchard sweetness.",
    "features": [
      "Natural source of plant melatonin and anthocyanins",
      "Accelerates post-exercise muscle recovery",
      "100% pitted and ready to eat"
    ],
    "storage": "Store in a cool, airtight jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 41,
    "name": "Dried Amla",
    "category": "Dried Berries & Fruits",
    "tagline": "Ayurvedic Indian gooseberry candy, supreme Vitamin C immunity shield",
    "badge": "Immunity Star",
    "price": 565,
    "originalPrice": 690,
    "rating": 4.9,
    "reviewsCount": 160,
    "image": "assets/products/dried-amla.png",
    "gallery": [
      "assets/products/dried-amla.png"
    ],
    "origin": "Pratapgarh, Uttar Pradesh, India",
    "description": "Hand-sliced Desi Amla candies lightly candied in pure cane sugar. Delivers twenty times more Vitamin C than oranges while soothing digestion.",
    "tasteTexture": "Pleasantly sweet with the authentic tangy, astringent kick of fresh Amla.",
    "features": [
      "Ancient Rasayana herb for hair, eye, and metabolic longevity",
      "Rich in heat-stable natural Vitamin C",
      "Refreshing post-meal digestive candy"
    ],
    "storage": "Keep in a dry airtight jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 42,
    "name": "Dried Pineapple Coin",
    "category": "Dried Berries & Fruits",
    "tagline": "Golden sun-dried pineapple rings, chewy, tropical & bromelain-rich",
    "badge": "Tropical Energy",
    "price": 865,
    "originalPrice": 1065,
    "rating": 4.8,
    "reviewsCount": 96,
    "image": "assets/products/dried-pineapple-coin.png",
    "gallery": [
      "assets/products/dried-pineapple-coin.png"
    ],
    "origin": "Kerala & Costa Rica Tropical Groves",
    "description": "Golden rings of sun-ripened pineapple gently sliced and dehydrated without added sugar. Rich in bromelain enzyme for joint comfort and digestion.",
    "tasteTexture": "Fleshy, chewy, packed with mouthwatering sweet-tart pineapple essence.",
    "features": [
      "100% pure pineapple fruit coins, core intact",
      "Rich in natural digestive bromelain and Vitamin C",
      "Healthy snack for children and tropical dessert recipes"
    ],
    "storage": "Store airtight in a cool dry area.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 43,
    "name": "Dried Mango Slice",
    "category": "Dried Berries & Fruits",
    "tagline": "Succulent Alphonso mango strips, sun-concentrated tropical gold",
    "badge": "Alphonso Gold",
    "price": 965,
    "originalPrice": 1190,
    "rating": 5,
    "reviewsCount": 230,
    "image": "assets/products/dried-mango-slice.png",
    "gallery": [
      "assets/products/dried-mango-slice.png"
    ],
    "origin": "Ratnagiri, Maharashtra, India",
    "description": "Made from real King of Mangoes: mature Ratnagiri Alphonso mangoes sliced and sun-cured. Pure fruit leather texture with intoxicating mango aroma.",
    "tasteTexture": "Chewy, luscious, intensely rich with real Alphonso floral sweetness.",
    "features": [
      "Zero artificial flavourings or yellow food colours",
      "Packed with Vitamin A, beta-carotene, and dietary fibre",
      "Year-round taste of genuine summer Alphonso"
    ],
    "storage": "Keep in a cool, airtight pantry jar.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 44,
    "name": "BLACK PLUM",
    "category": "Dried Berries & Fruits",
    "tagline": "Tender California prunes, famous for digestive regularity & bone health",
    "badge": "Gut Harmony",
    "price": 765,
    "originalPrice": 940,
    "rating": 4.8,
    "reviewsCount": 118,
    "image": "assets/products/black-plum.webp",
    "gallery": [
      "assets/products/black-plum.webp"
    ],
    "origin": "Sacramento Valley, California, USA",
    "description": "Moist, pitted Californian black plums (Prunes). Famous worldwide for promoting natural gut motility, bone density in adults, and heart vitality.",
    "tasteTexture": "Plump, soft, deep prune sweetness with a gentle fruit tang.",
    "features": [
      "Pitted for effortless snacking",
      "High in sorbitol and soluble pectin fibre for gut harmony",
      "Rich in Vitamin K and potassium"
    ],
    "storage": "Keep sealed in a cool, dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 45,
    "name": "DRIED STRAWBERRY",
    "category": "Dried Berries & Fruits",
    "tagline": "Whole sun-blessed strawberries, sweet, ruby red & intensely fragrant",
    "badge": "Ruby Sweet",
    "price": 1065,
    "originalPrice": 1315,
    "rating": 4.9,
    "reviewsCount": 140,
    "image": "assets/products/dried-strawberry.png",
    "gallery": [
      "assets/products/dried-strawberry.png"
    ],
    "origin": "Mahabaleshwar Hills, India",
    "description": "Whole fresh Mahabaleshwar strawberries gently candied and dehydrated. Captures the romantic sweetness and bright berry perfume in every bite.",
    "tasteTexture": "Soft, chewy whole berry bursting with sweet strawberry juice essence.",
    "features": [
      "Whole berries, not pulped or pressed",
      "Rich in polyphenols and Vitamin C",
      "Gourmet partner for chocolate fondue and cereal bowls"
    ],
    "storage": "Store in a cool, dry place.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 54,
    "name": "Dried Khajoor",
    "category": "Dates",
    "tagline": "Sun-cured golden Chuara dates, mineral-rich & nutrient-dense",
    "badge": "Heritage Chuara",
    "price": 485,
    "originalPrice": 585,
    "rating": 4.8,
    "reviewsCount": 184,
    "image": "assets/products/dried-khajoor.png",
    "gallery": [
      "assets/products/dried-khajoor.png",
      "assets/products/dried-khajoor.jpg"
    ],
    "origin": "Al-Madinah & Heritage Oases",
    "description": "Selected premium sun-cured yellow Chuara dried dates. Renowned for their firm, chewy texture and concentrated natural sweetness, packed with vital iron, calcium, and dietary minerals.",
    "tasteTexture": "Naturally sweet, firm bite with deep caramelized notes. Excellent when soaked or simmered in warm spiced milk.",
    "features": [
      "Premium sun-cured yellow Chuara dates with rich natural sweetness",
      "High density of bioavailable iron, potassium, and calcium",
      "100% natural, zero sulfur or artificial preservatives",
      "Traditional Ayurvedic vitality food for strength and stamina",
      "FSSAI Grade AAA certified for purity and cleanliness",
      "Ideal for soaking, desserts, festive offerings, and milk decoctions"
    ],
    "storage": "Store in a cool, dry place in an airtight container.",
    "weights": [
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 55,
    "name": "Mixed Fruit",
    "category": "Dried Berries & Fruits",
    "tagline": "Gourmet medley of dried kiwi, strawberry, papaya, cranberries & raisins",
    "badge": "Tropical Medley",
    "price": 1015,
    "originalPrice": 1265,
    "rating": 4.9,
    "reviewsCount": 246,
    "image": "assets/products/mixed-fruit.png",
    "gallery": [
      "assets/products/mixed-fruit.png",
      "assets/products/mixed-fruit.jpg"
    ],
    "origin": "Global Exotic Orchards",
    "description": "An exquisite gourmet rainbow blend of sun-ripened exotic dried fruits. Featuring vibrant kiwi slices, succulent whole strawberries, sweet tropical papaya cubes, tart cranberries, and plump raisins.",
    "tasteTexture": "Bursting with juicy, sweet and tangy fruity flavors with contrasting chewy and tender textures.",
    "features": [
      "Premium colorful blend of 5+ exotic sun-cured fruits",
      "Naturally packed with vitamins A & C, bioflavonoids, and antioxidants",
      "Zero cholesterol, no artificial colors, pure fruit vitality",
      "Gourmet topping for granolas, smoothie bowls, oatmeal, and cakes",
      "Nitrogen-flushed resealable pouch to maintain plump softness",
      "Family-favorite healthy snacking alternative to sugary confections"
    ],
    "storage": "Store in a cool dry pantry. Refrigerate after opening to preserve peak freshness.",
    "weights": [
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 56,
    "name": "Date Bites",
    "category": "Dates",
    "tagline": "Artisan date squares with roasted almonds, cashews & seeds (250g pack)",
    "badge": "No Added Sugar",
    "price": 315,
    "originalPrice": 365,
    "rating": 4.9,
    "reviewsCount": 298,
    "image": "assets/products/date-bites.png",
    "gallery": [
      "assets/products/date-bites.png",
      "assets/products/date-bites.jpg"
    ],
    "origin": "Handcrafted Artisan Confectionery",
    "description": "Artisanal handcrafted sweet squares crafted purely from soft, mashed royal dates and generously folded with slow-roasted California almonds, golden cashews, and crunchy seeds. 100% naturally sweet with zero refined sugar.",
    "tasteTexture": "Chewy, fudgy date base studded with intensely crunchy roasted nuts and a warm hint of natural cardamom.",
    "features": [
      "Crafted from 100% pure dates, zero refined sugar or syrups",
      "Packed with roasted California almonds, cashews, and seeds",
      "Clean label, gluten-free, vegan-friendly superfood indulgence",
      "Sustained clean energy for pre-workout and wholesome mid-day bites",
      "Individually wrapped bite portions for elegant gifting and on-the-go snacking",
      "FSSAI certified artisan confectionery"
    ],
    "storage": "Store in a cool, dry place. Keep sealed in an airtight jar.",
    "weights": [
      {
        "label": "250 g Box",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 57,
    "name": "Dried Papaya",
    "category": "Dried Berries & Fruits",
    "tagline": "Tender sun-concentrated tropical papaya chunks, naturally sweet & digestive-friendly",
    "badge": "Tropical Goodness",
    "price": 715,
    "originalPrice": 865,
    "rating": 4.8,
    "reviewsCount": 156,
    "image": "assets/products/dried-papaya.png",
    "gallery": [
      "assets/products/dried-papaya.png",
      "assets/products/dried-papaya.jpg"
    ],
    "origin": "Tropical Orchards",
    "description": "Luscious, naturally sweetened tropical papaya cut into chewy bite-sized chunks. Rich in natural papain digestive enzymes, beta-carotene, and dietary fiber.",
    "tasteTexture": "Pleasantly chewy, soft candy-like texture with vibrant natural tropical papaya sweetness.",
    "features": [
      "Premium ripe tropical papaya cured into tender fruit gems",
      "Rich in natural digestive enzyme papain and Vitamin A",
      "Delicious on-the-go snack, smoothie bowl topper, and clean confectionery",
      "100% vegetarian, cholesterol-free exotic dried fruit",
      "Resealable pouch packaging to maintain moist tenderness"
    ],
    "storage": "Store in a cool dry pantry in an airtight container.",
    "weights": [
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 59,
    "name": "Seedless Dates",
    "category": "Dates",
    "tagline": "Naturally sweet, pitted sun-cured dates ready for instant snacking & culinary delight",
    "badge": "Everyday Pure",
    "price": 325,
    "originalPrice": 385,
    "rating": 4.8,
    "reviewsCount": 164,
    "image": "assets/products/seedless-dates.png",
    "gallery": [
      "assets/products/seedless-dates.png",
      "assets/products/seedless-dates.jpg"
    ],
    "origin": "Heritage Arabian Palm Orchards",
    "description": "Selected premium sun-cured dates with the seed carefully removed for effortless snacking, dessert preparation, and baking. 100% natural, sweet, and wholesome with zero added sugars or preservatives.",
    "tasteTexture": "Tender, pleasantly chewy, and rich in natural honeyed caramel sweetness.",
    "features": [
      "100% pitted and seedless convenience",
      "Zero added sugars or synthetic syrups",
      "Rich in natural dietary fibre, potassium, and minerals",
      "Ideal for pre-workout energy, milkshakes, and healthy baking"
    ],
    "storage": "Store in a cool, dry place in an airtight container.",
    "weights": [
      {
        "label": "100 g",
        "priceMultiplier": 0.1
      },
      {
        "label": "250 g",
        "priceMultiplier": 0.25
      },
      {
        "label": "500 g",
        "priceMultiplier": 0.5
      },
      {
        "label": "1 kg",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 60,
    "name": "Cadbury Dairy Milk Malaysia",
    "category": "Imported Chocolates",
    "tagline": "Smooth, creamy Dairy Milk chocolate imported from Malaysia",
    "badge": "Imported Malaysia",
    "price": 320,
    "originalPrice": 380,
    "rating": 4.9,
    "reviewsCount": 164,
    "image": "assets/products/cadbury-logo.png",
    "gallery": [
      "assets/products/cadbury-milk.png",
      "assets/products/cadbury-fruit-nut.png",
      "assets/products/cadbury-hazelnut.png",
      "assets/products/cadbury-roast-almond.png"
    ],
    "origin": "Malaysia (Imported)",
    "description": "Authentic imported Malaysian Cadbury Dairy Milk bars crafted for a rich, velvety cocoa-and-milk melt. Choose from classic Milk Chocolate, Fruit & Nut, Hazelnut, or Roasted Almond.",
    "tasteTexture": "Velvety, creamy milk chocolate with optional crunchy roasted nuts or plump raisins.",
    "features": [
      "100% authentic Cadbury Dairy Milk imported from Malaysia",
      "Available in 4 popular flavours: Milk Chocolate, Fruit & Nut, Hazelnut, and Roasted Almond",
      "Halal certified & hygienically sealed for freshness",
      "Ideal for gifting, festive hampers, and indulgent snacking"
    ],
    "storage": "Keep in a cool, dry place (15°C–20°C), away from heat and direct sunlight.",
    "flavours": [
      {
        "label": "Milk Chocolate",
        "price": 320,
        "image": "assets/products/cadbury-milk.png"
      },
      {
        "label": "Fruit & Nut",
        "price": 320,
        "image": "assets/products/cadbury-fruit-nut.png"
      },
      {
        "label": "Hazelnut",
        "price": 320,
        "image": "assets/products/cadbury-hazelnut.png"
      },
      {
        "label": "Roasted Almond",
        "price": 320,
        "image": "assets/products/cadbury-roast-almond.png"
      }
    ],
    "weights": [
      {
        "label": "Milk Chocolate",
        "priceMultiplier": 1
      },
      {
        "label": "Fruit & Nut",
        "priceMultiplier": 1
      },
      {
        "label": "Hazelnut",
        "priceMultiplier": 1
      },
      {
        "label": "Roasted Almond",
        "priceMultiplier": 1
      }
    ],
    "isCloseUp": false
  },
  {
    "id": 61,
    "name": "Lindt Excellence Chocolate",
    "category": "Imported Chocolates",
    "tagline": "Swiss Master Chocolatier dark chocolate bars (70%, 99%, 100%)",
    "badge": "Master Chocolatier",
    "price": 550,
    "originalPrice": 650,
    "rating": 5,
    "reviewsCount": 212,
    "image": "assets/products/lindt-logo.png",
    "gallery": [
      "assets/products/lindt-70-cocoa.png",
      "assets/products/lindt-99-cocoa.png",
      "assets/products/lindt-100-cacao.png"
    ],
    "origin": "Switzerland (Lindt Master Chocolatier)",
    "description": "Crafted by Lindt Master Chocolatiers since 1845 using the finest cacao beans. Choose from balanced 70% Cocoa, intense 99% Cocoa Dark Absolute, or pure 100% Cacao.",
    "tasteTexture": "Silky, slow-melting Swiss dark chocolate with deep roasted cacao notes and zero bitterness.",
    "features": [
      "Authentic Lindt Excellence Swiss dark chocolate bars",
      "Choose from 70% Cocoa (₹550), 99% Cocoa (₹600), or 100% Cacao (₹600)",
      "Rich in natural cacao antioxidants with minimal to zero added sugar",
      "Ideal for dark chocolate connoisseurs and luxury corporate gifting"
    ],
    "storage": "Store in a cool, dry place away from heat and direct sunlight.",
    "flavours": [
      {
        "label": "70% Cocoa",
        "price": 550,
        "image": "assets/products/lindt-70-cocoa.png"
      },
      {
        "label": "99% Cocoa",
        "price": 600,
        "image": "assets/products/lindt-99-cocoa.png"
      },
      {
        "label": "100% Cacao",
        "price": 600,
        "image": "assets/products/lindt-100-cacao.png"
      }
    ],
    "weights": [
      {
        "label": "70% Cocoa",
        "priceMultiplier": 1
      },
      {
        "label": "99% Cocoa",
        "priceMultiplier": 1.0909
      },
      {
        "label": "100% Cacao",
        "priceMultiplier": 1.0909
      }
    ],
    "isCloseUp": false
  }
];

// --- 2. WHY CHOOSE VALUES ---
const VALUES = [
  {
    title: "Handpicked Selection",
    description: "Every single date is meticulously sorted by our expert growers so only the plumpest, sweetest fruit reaches your table.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />'
  },
  {
    title: "Direct Farm Sourcing",
    description: "Partnered directly with heritage orchards across Madinah and Al-Qassim, guaranteeing ethical harvest and direct freshness.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />'
  },
  {
    title: "No Added Sugar",
    description: "100% natural, unadulterated sweetness straight from the palm tree with zero syrups, additives, or artificial ripeners.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />'
  },
  {
    title: "Artisanal Packing",
    description: "Sealed in protective, food-grade luxury tins preserving tenderness, aroma, and delicate moisture levels.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />'
  },
  {
    title: "Gift of Wellness",
    description: "Packed with dietary fiber, potassium, magnesium, and essential nutrients, making each bite an investment in vitality.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />'
  },
  {
    title: "Pan-India Express",
    description: "Rapid, temperature-controlled delivery to ensure pristine orchard freshness arrives right at your doorstep.",
    icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />'
  }
];

// --- 3. JOURNEY STEPS ---
const JOURNEY_STEPS = [
  {
    step: "01",
    title: "Sourcing",
    description: "Handpicked from certified heritage groves in Saudi Arabia & California at optimum sunlight maturity."
  },
  {
    step: "02",
    title: "Grading",
    description: "Only AAA grade fruits pass our strict size, moisture, skin adherence, and sweetness criteria."
  },
  {
    step: "03",
    title: "Packaging",
    description: "Sealed in custom nitrogen-flushed luxury containers to lock in natural tenderness and aroma."
  },
  {
    step: "04",
    title: "Delivery",
    description: "Direct to your doorstep with guaranteed freshness in 48-72 hours across India."
  }
];

// --- 4. TESTIMONIALS ---
const TESTIMONIALS = [
  {
    name: "Kavitha Sundaram",
    role: "Verified Gourmet Buyer",
    rating: 5,
    text: "The Medjool dates are exceptionally soft and rich in natural caramel flavour. They make the perfect wholesome sweet treat for my family, and the gold foil packaging is simply breathtaking."
  },
  {
    name: "Karthik Venkatraman",
    role: "Corporate Gifting Director",
    rating: 5,
    text: "We ordered 250 customized Royal Gift Boxes for our festive corporate gifting across Bengaluru and Chennai. Every single client commended the exquisite date selection and regal presentation."
  },
  {
    name: "Meera Nambiar",
    role: "Culinary Stylist & Baker",
    rating: 5,
    text: "Aula's Sukkari and Mazafati dates have a velvety, melt-in-the-mouth texture that is unmatched. They elevate my baking, traditional payasam, and artisanal dessert platters to another level."
  },
  {
    name: "Dr. Arvind Subramanian",
    role: "Holistic Wellness & Nutrition Mentor",
    rating: 5,
    text: "As someone dedicated to clean, unprocessed nutrition, these unadulterated Ajwa and Safawi dates are my daily energy ritual. Pure, wholesome nourishment without artificial sugar crashes."
  },
  {
    name: "Divya Reddy",
    role: "Luxury Wedding Curator",
    rating: 5,
    text: "Aula created bespoke date & dry fruit hampers for our high-profile destination wedding in Hyderabad. Every guest raved about the unparalleled freshness and royal aesthetic."
  },
  {
    name: "Chef Raghuveer Hegde",
    role: "Executive Gourmet Chef",
    rating: 5,
    text: "The moisture consistency and caramel depth of their sun-ripened Medjool and premium nuts make them an absolute dream for pairing with traditional festive sweets and artisanal delicacies."
  }
];

// --- 5. FAQS ---
const FAQS = [
  {
    q: "How should I store my premium dates?",
    a: "Keep them in an airtight container in a cool, dry place. For extended freshness exceeding 3 months, refrigeration is recommended to preserve natural tenderness and prevent sugar crystallization."
  },
  {
    q: "Are your dates organic and preservative-free?",
    a: "Yes, 100%. Our dates are harvested naturally from certified heritage orchards without chemical ripeners, artificial glazes, sulfur dioxide, or added sugars."
  },
  {
    q: "How long does shipping take across India?",
    a: "Orders are dispatched within 24 hours via express cold-chain logistics. Metro deliveries arrive in 24-48 hours, while other regions take 48-72 hours."
  },
  {
    q: "Do you offer corporate and wedding gifting?",
    a: "Yes! We specialize in custom corporate hampers, wedding favors, and festive gift boxes with personalized foiled sleeves, wax seals, and custom inserts."
  },
  {
    q: "How can I track my order?",
    a: "As soon as your package leaves our fulfillment center, you will receive an SMS and WhatsApp update with live GPS tracking and delivery estimate."
  },
  {
    q: "Can I return or exchange food products?",
    a: "We guarantee 100% satisfaction. If your package arrives damaged or does not meet our pristine standards, contact our concierge within 48 hours for an instant replacement or refund."
  }
];


// ========================================================
// VECTOR DATE PALM LOADING SCREEN (FALLING DATES IN LOOP)
// ========================================================
// =========================================================================
// OFFICIAL LOTTIE ANIMATION DATA: Date Palm (from https://lottiefiles.com/free-animation/date-palm-6bjNQPpsxw)
// =========================================================================
const DATE_PALM_LOTTIE_DATA = {"v":"4.8.0","meta":{"g":"LottieFiles AE 3.5.4","a":"","k":"","d":"","tc":""},"fr":30,"ip":0,"op":90,"w":2160,"h":2160,"nm":"Date Palm","ddd":0,"assets":[{"id":"comp_0","layers":[{"ddd":0,"ind":1,"ty":4,"nm":"Layer 8 Outlines - Group 1","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[34.601,0],[0,0],[0,34.6],[-34.601,0],[0,0],[0,-34.601]],"o":[[0,0],[-34.601,0],[0,-34.601],[0,0],[34.601,0],[0,34.6]],"v":[[584.714,62.648],[-584.714,62.648],[-647.362,0],[-584.714,-62.648],[584.714,-62.648],[647.362,0]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,162.648],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":2,"ty":4,"nm":"Layer 8 Outlines - Group 2","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[2.209,0],[0,0],[0,2.21],[0,0],[0,0],[0,0]],"o":[[0,0],[-2.209,0],[0,0],[0,0],[0,0],[0,2.21]],"v":[[267.474,52.206],[-267.475,52.206],[-271.475,48.206],[-271.475,-52.206],[271.474,-52.206],[271.474,48.206]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,716.038],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":3,"ty":4,"nm":"Layer 8 Outlines - Group 3","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[125.839,0],[0,0],[39.794,119.382],[0,0],[0,0],[0,0]],"o":[[0,0],[-125.839,0],[0,0],[0,0],[0,0],[-39.794,119.382]],"v":[[227.818,219.267],[-227.817,219.267],[-505.17,19.362],[-584.714,-219.267],[584.714,-219.267],[505.171,19.362]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,444.564],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":4,"ty":4,"nm":"Layer 8 Outlines - Group 4","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[-3.341,0.418],[31.114,0],[0,0],[0,46.151],[0,0],[0,0],[-38.842,0],[0,0]],"o":[[-14.409,25.269],[0,0],[-46.151,0],[0,0],[0,0],[9.188,36.126],[0,0],[3.34,0]],"v":[[266.045,9.815],[193.374,52.207],[-182.514,52.207],[-266.045,-31.324],[-266.045,-52.206],[-200.682,-52.206],[-119.866,10.442],[256.022,10.442]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.944999964097,0.513999968884,0.13300000359,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[741.932,716.038],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":5,"ty":4,"nm":"Layer 8 Outlines - Group 5","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[2.209,0],[0,0],[0,2.21],[0,0],[0,0],[0,0]],"o":[[0,0],[-2.209,0],[0,0],[0,0],[0,0],[0,2.21]],"v":[[267.474,52.206],[-267.475,52.206],[-271.475,48.206],[-271.475,-52.206],[271.474,-52.206],[271.474,48.206]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.957000014361,0.611999990426,0.305999995213,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,716.038],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":6,"ty":4,"nm":"Layer 8 Outlines - Group 6","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[-48.866,35.71],[94.807,0],[0,0],[39.677,119.24],[0,0],[0,0],[0,0],[-125.923,0],[0,0]],"o":[[-53.878,73.507],[0,0],[-125.923,0],[0,0],[0,0],[0,0],[39.677,119.24],[0,0],[63.692,0]],"v":[[523.946,100.236],[288.598,219.267],[-167.061,219.267],[-444.383,19.421],[-523.946,-219.267],[-440.415,-219.267],[-381.735,-43.228],[-104.413,156.621],[351.246,156.621]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.944999964097,0.513999968884,0.13300000359,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[686.594,444.563],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 6","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":7,"ty":4,"nm":"Layer 8 Outlines - Group 7","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[125.839,0],[0,0],[39.794,119.382],[0,0],[0,0],[0,0]],"o":[[0,0],[-125.839,0],[0,0],[0,0],[0,0],[-39.794,119.382]],"v":[[227.818,219.267],[-227.817,219.267],[-505.17,19.362],[-584.714,-219.267],[584.714,-219.267],[505.171,19.362]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.957000014361,0.611999990426,0.305999995213,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,444.564],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 7","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":8,"ty":4,"nm":"Layer 8 Outlines - Group 8","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[6.473,-6.474],[17.333,0],[0,0],[0,34.665],[-11.277,11.277],[-17.332,0],[0,0],[0,-7.309],[-34.666,0]],"o":[[-2.924,8.979],[-11.277,11.276],[0,0],[-34.665,0],[0,-17.332],[11.276,-11.277],[0,0],[-2.506,6.474],[0,34.665],[0,0]],"v":[[645.483,20.882],[630.865,44.271],[586.593,62.648],[-582.835,62.648],[-645.483,-0.001],[-627.106,-44.272],[-582.835,-62.648],[-558.193,-62.648],[-561.952,-41.766],[-499.304,20.882]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.944999964097,0.513999968884,0.13300000359,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[745.483,162.648],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 8","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":9,"ty":4,"nm":"Layer 8 Outlines - Group 9","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1920,1330.192,0],"t":46,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1327.397,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1319.811,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1305.036,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1280.679,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1208.005,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1183.647,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1168.873,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1161.286,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.491,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1158.757,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1163.416,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1176.061,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1200.684,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1241.28,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1362.403,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1402.999,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1427.623,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1440.268,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1444.926,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1445.326,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1443.462,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1438.404,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1428.555,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1412.316,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1363.867,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1347.629,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1337.779,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1332.721,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1920,1330.858,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[747.362,434.122,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,-34.665],[11.276,-11.276],[17.333,0],[0,0],[0,34.665],[-11.277,11.276],[-17.332,0],[0,0]],"o":[[0,17.333],[-11.276,11.277],[0,0],[-34.665,0],[0,-17.333],[11.277,-11.277],[0,0],[34.666,0]],"v":[[647.363,0],[628.985,44.271],[584.714,62.648],[-584.715,62.648],[-647.363,0],[-628.986,-44.271],[-584.715,-62.648],[584.714,-62.648]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.957000014361,0.611999990426,0.305999995213,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[747.362,162.648],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 9","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0}]},{"id":"comp_1","layers":[{"ddd":0,"ind":1,"ty":4,"nm":"Layer 7 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[2284.569,932.288,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,929.371,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,921.454,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,906.038,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,880.621,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,804.788,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,779.371,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,763.954,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,756.038,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,753.121,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,753.399,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,758.26,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,771.454,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,797.149,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,839.51,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,965.899,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1008.26,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1033.954,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1047.149,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1052.01,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1052.426,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1050.482,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1045.204,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1034.926,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,1017.982,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,967.426,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,950.482,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,940.204,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,934.926,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2284.569,932.982,0],"t":83,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[284.718,293.482,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[7.737,-39.201]],"o":[[0,0],[0,0]],"v":[[-11.877,-38.279],[4.14,38.279]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[337.303,310.507],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-0.733,36.645]],"o":[[-30.919,-48.694],[0,0]],"v":[[21.296,71.796],[-20.563,-71.796]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[217.146,294.347],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[60.537,-38.641],[-61.976,-97.246],[-37.833,-1.109],[-54.787,70.506]],"o":[[-64.525,-78.978],[-68.257,43.234],[33.904,53.666],[0,0],[69.86,-89.9]],"v":[[107.794,-69.794],[-116.461,-154.841],[-116.742,117.369],[-7.85,193.482],[114.858,121.771]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[284.718,293.482],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[26.104,-33.621],[0,0],[33.83,53.669],[-68.286,43.227],[-10.441,2.297],[-0.627,-32.786],[-57.427,0],[0,0]],"o":[[-54.922,70.375],[-37.798,-1.044],[-62.021,-97.313],[8.98,-5.638],[-13.155,22.971],[1.252,57.427],[0,0],[3.341,30.906]],"v":[[133.963,108.485],[11.172,180.112],[-97.627,104.101],[-97.418,-168.21],[-68.182,-180.112],[-86.766,-94.703],[18.69,8.666],[162.362,8.666]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[265.652,306.815],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[60.537,-38.641],[-61.976,-97.246],[-37.833,-1.109],[-54.787,70.506]],"o":[[-64.525,-78.978],[-68.257,43.234],[33.904,53.666],[0,0],[69.86,-89.9]],"v":[[107.794,-69.794],[-116.461,-154.841],[-116.742,117.369],[-7.85,193.482],[114.858,121.771]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[284.718,293.482],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":2,"ty":4,"nm":"Layer 6 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1565.872,909.821,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,908.917,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,904.763,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,894.859,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,876.705,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,847.801,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,806.996,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,773.092,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,750.938,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,738.034,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,731.88,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,729.976,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,729.851,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,731.358,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,738.282,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,754.789,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,785.046,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,833.22,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,901.226,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,957.733,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,994.657,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1016.164,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1026.421,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1029.595,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1029.222,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1026.453,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1019.85,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,1007.747,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,988.478,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,961.275,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,938.672,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,923.903,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,915.3,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,911.197,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1565.872,909.928,0],"t":83,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[274.579,297.973,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[59.725,39.886],[64.11,-95.851],[-14.2,-35.083],[-86.586,-21.808]],"o":[[46.359,-90.839],[-67.033,-45.106],[-35.5,52.624],[0,0],[110.404,27.805]],"v":[[127.175,86.657],[114.854,-152.866],[-134.485,-43.651],[-160.379,86.657],[-45.374,170.167]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[274.579,297.973],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[39.002,-8.683]],"o":[[0,0],[0,0]],"v":[[31.826,-22.727],[-31.826,22.727]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[298.509,365.458],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-33.844,14.067]],"o":[[32.151,-47.893],[0,0]],"v":[[-57.317,48.036],[57.317,-48.036]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[266.681,252.823],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[59.725,39.886],[64.11,-95.851],[-14.2,-35.083],[-86.586,-21.808]],"o":[[46.359,-90.839],[-67.033,-45.106],[-35.5,52.624],[0,0],[110.404,27.805]],"v":[[127.175,86.657],[114.854,-152.866],[-134.485,-43.651],[-160.379,86.657],[-45.374,170.167]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[274.579,297.973],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[6.891,-13.574],[110.469,27.773],[0,0],[-35.501,52.624],[-56.592,14.409],[20.464,-30.488],[0.417,-0.627],[-66.198,0]],"o":[[-4.803,13.991],[0,0],[-86.663,-21.718],[-14.201,-35.082],[40.095,-59.934],[-27.983,20.674],[-0.418,0.627],[-36.545,54.921],[0,0]],"v":[[159.753,27.565],[142.003,69.33],[-30.489,152.861],[-145.552,69.33],[-119.658,-60.977],[38.215,-180.635],[-36.127,-102.743],[-37.171,-101.072],[33.621,27.565]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[259.71,315.278],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[59.725,39.886],[64.11,-95.851],[-14.2,-35.083],[-86.586,-21.808]],"o":[[46.359,-90.839],[-67.033,-45.106],[-35.5,52.624],[0,0],[110.404,27.805]],"v":[[127.175,86.657],[114.854,-152.866],[-134.485,-43.651],[-160.379,86.657],[-45.374,170.167]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[274.579,297.973],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 6","np":2,"cix":2,"bm":0,"ix":6,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":3,"ty":4,"nm":"Layer 5 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1863.356,879.526,0],"t":47,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,878.172,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,873.068,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,861.714,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,841.61,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,810.255,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,768.901,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,737.547,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,717.443,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,706.089,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,700.985,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,699.63,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,699.665,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,701.922,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,710.429,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,729.353,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,762.86,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,815.117,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,884.04,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,936.297,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,969.804,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,988.728,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,997.235,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,999.492,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,998.641,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,995.238,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,987.669,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,974.266,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,953.363,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,925.794,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,904.891,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,891.488,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,883.919,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,880.516,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1863.356,879.613,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[250.215,293.908,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[27.584,-28.908]],"o":[[0,0],[0,0]],"v":[[13.81,-36.589],[-13.81,36.589]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[293.699,333.903],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-20.304,30.514]],"o":[[0.083,-57.682],[0,0]],"v":[[-20.919,71.799],[20.919,-71.799]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[204.606,257.995],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[71.818,-0.069],[-0.028,-115.316],[-31.311,-21.259],[-84.088,30.033]],"o":[[-11.992,-101.276],[-80.797,-0.205],[-0.236,63.479],[0,0],[107.221,-38.295]],"v":[[139.951,-1.493],[-3.5,-193.703],[-149.979,35.737],[-99.028,158.433],[42.995,163.875]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[250.215,293.908],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[49.492,-17.75],[0,0],[-0.418,63.483],[-73.716,13.365],[3.967,-44.272],[-72.88,0]],"o":[[-11.903,34.457],[-84.157,30.071],[-31.324,-21.301],[-0.209,-107.755],[-29.653,36.545],[-6.265,72.671],[0,0]],"v":[[139.601,74.342],[53.773,163.094],[-88.23,157.664],[-139.183,34.875],[-8.248,-193.164],[-64.632,-59.932],[61.708,74.342]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[239.513,294.691],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[71.818,-0.069],[-0.028,-115.316],[-31.311,-21.259],[-84.088,30.033]],"o":[[-11.992,-101.276],[-80.797,-0.205],[-0.236,63.479],[0,0],[107.221,-38.295]],"v":[[139.951,-1.493],[-3.5,-193.703],[-149.979,35.737],[-99.028,158.433],[42.995,163.875]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[250.215,293.908],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":4,"ty":4,"nm":"Layer 4 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1703.879,698.672,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,696.585,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,690.26,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,677.343,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,655.481,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,622.318,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,584.542,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,558.442,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,542.23,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,533.551,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,530.051,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,529.708,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,533.187,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,543.728,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,565.256,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,601.693,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,656.963,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,719.924,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,763.424,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,790.445,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,804.91,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,810.743,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,811.868,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,811.739,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,810.347,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,806.131,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,797.52,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,782.945,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,760.837,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,735.652,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,718.252,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,707.444,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,701.658,0],"t":83,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1703.879,699.325,0],"t":84,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[287.672,292.521,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[58.793,-41.247],[-66.16,-94.448],[-37.843,0.545],[-51.659,72.828]],"o":[[-67.911,-76.088],[-66.305,46.169],[36.212,52.138],[0,0],[65.871,-92.863]],"v":[[106.385,-76.092],[-121.368,-151.274],[-109.77,120.687],[2.339,191.976],[121.802,114.982]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[287.672,292.521],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-5.221,-8.353],[-4.176,-7.727]],"o":[[6.265,7.518],[2.714,4.385],[0,0]],"v":[[-14.2,-21.301],[3.133,2.714],[14.2,21.301]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[346.171,296.946],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-18.794,-41.14]],"o":[[-0.626,29.235],[0,0]],"v":[[-12.321,-56.801],[12.947,56.801]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[214.402,279.614],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[9.054,-54.109],[7.727,-3.341],[0,0],[15.871,7.935],[20.882,30.072],[-63.275,47.404],[0,0],[0.836,-11.486],[-52.625,-1.67],[-14.618,-9.815],[-7.1,-21.927]],"o":[[-8.771,5.847],[-25.476,11.904],[-15.87,0.209],[-21.718,-10.651],[-65.155,-93.136],[5.638,-2.506],[-2.924,10.232],[-3.967,52.624],[18.585,0.627],[17.959,11.903],[0,0]],"v":[[124.946,145.134],[99.885,159.126],[55.615,172.282],[7.793,161.215],[-56.525,101.071],[-70.724,-168.523],[-61.745,-172.491],[-67.385,-139.705],[21.577,-39.677],[71.903,-24.223],[109.283,27.566]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[234.34,312.169],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[58.793,-41.247],[-66.16,-94.448],[-37.843,0.545],[-51.659,72.828]],"o":[[-67.911,-76.088],[-66.305,46.169],[36.212,52.138],[0,0],[65.871,-92.863]],"v":[[106.385,-76.092],[-121.368,-151.274],[-109.77,120.687],[2.339,191.976],[121.802,114.982]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[287.672,292.521],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":5,"ty":4,"nm":"Layer 3 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[1934.764,663.719,0],"t":48,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,662.143,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,656.667,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,644.853,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,624.264,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,592.463,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,552.277,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,522.913,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,504.274,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,493.923,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,489.422,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,488.333,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,488.453,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,491.08,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,500.207,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,519.897,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,554.211,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,607.213,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,674.191,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,723.13,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,754.195,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,771.447,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,778.949,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,780.763,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,780.748,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,779.697,0],"t":73,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,776.047,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,768.171,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,754.445,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,733.244,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,706.453,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,686.877,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,674.452,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,667.551,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,664.55,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[1934.764,663.824,0],"t":83,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[271.873,296.992,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[38.353,-11.203]],"o":[[0,0],[0,0]],"v":[[30.278,-24.751],[-30.278,24.751]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[299.122,366.448],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-32.856,16.24]],"o":[[28.962,-49.882],[0,0]],"v":[[-54.068,51.666],[54.068,-51.666]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[260.031,256.126],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[62.193,35.911],[57.733,-99.821],[-16.454,-34.085],[-87.824,-16.123]],"o":[[40.348,-93.667],[-69.83,-40.646],[-31.998,54.826],[0,0],[111.981,20.559]],"v":[[131.525,81.868],[103.636,-156.346],[-138.064,-31.128],[-155.419,100.59],[-35.221,176.433]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[271.873,296.992],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[-21.719,-81.86],[62.856,11.695],[0,0],[-32.159,54.922],[-29.027,23.18],[-15.036,-23.807],[-0.209,-0.211],[-3.341,-7.102],[-2.924,0]],"o":[[-27.147,29.446],[-87.916,-16.081],[-16.288,-34.039],[19.629,-34.249],[-11.276,23.809],[0.208,0],[4.804,7.724],[2.923,-0.42],[61.186,0]],"v":[[135.633,92.718],[0.94,141.794],[-119.345,65.988],[-101.803,-65.78],[-26.626,-153.489],[-20.987,-76.64],[-20.57,-76.22],[-8.04,-53.876],[0.522,-54.505]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[235.704,331.598],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[62.193,35.911],[57.733,-99.821],[-16.454,-34.085],[-87.824,-16.123]],"o":[[40.348,-93.667],[-69.83,-40.646],[-31.998,54.826],[0,0],[111.981,20.559]],"v":[[131.525,81.868],[103.636,-156.346],[-138.064,-31.128],[-155.419,100.59],[-35.221,176.433]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[271.873,296.992],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":6,"ty":4,"nm":"Layer 2 Outlines","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"k":[{"s":[0],"t":0,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}},{"s":[0],"t":89,"i":{"x":[1],"y":[1]},"o":{"x":[0],"y":[0]}}]},"p":{"k":[{"s":[2064.793,853.663,0],"t":49,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,852.574,0],"t":50,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,848.073,0],"t":51,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,837.721,0],"t":52,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,819.083,0],"t":53,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,789.719,0],"t":54,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,749.533,0],"t":55,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,717.731,0],"t":56,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,697.143,0],"t":57,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,685.329,0],"t":58,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,679.853,0],"t":59,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,678.276,0],"t":60,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,678.232,0],"t":61,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,680.047,0],"t":62,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,687.549,0],"t":63,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,704.801,0],"t":64,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,735.865,0],"t":65,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,784.805,0],"t":66,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,851.782,0],"t":67,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,904.784,0],"t":68,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,939.099,0],"t":69,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,958.788,0],"t":70,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,967.915,0],"t":71,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,970.542,0],"t":72,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,969.946,0],"t":74,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,966.945,0],"t":75,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,960.044,0],"t":76,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,947.618,0],"t":77,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,928.042,0],"t":78,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,901.251,0],"t":79,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,880.051,0],"t":80,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,866.325,0],"t":81,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,858.449,0],"t":82,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,854.798,0],"t":83,"i":{"x":1,"y":1},"o":{"x":0,"y":0}},{"s":[2064.793,853.747,0],"t":84,"i":{"x":1,"y":1},"o":{"x":0,"y":0}}]},"a":{"a":0,"k":[271.872,296.992,0],"ix":1},"s":{"k":[{"s":[100,100,100],"t":0,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}},{"s":[100,100,100],"t":89,"i":{"x":[1,1,1],"y":[1,1,1]},"o":{"x":[0,0,0],"y":[0,0,0]}}]}},"ao":0,"shapes":[{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[35.545,-18.251]],"o":[[0,0],[0,0]],"v":[[25.055,-30.028],[-25.055,30.028]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[313.218,371.012],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 1","np":2,"cix":2,"bm":0,"ix":1,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[-29.196,22.158]],"o":[[19.014,-54.458],[0,0]],"v":[[-43.329,60.954],[43.329,-60.954]],"c":false},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[253.98,270.065],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 2","np":2,"cix":2,"bm":0,"ix":2,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[62.196,35.911],[57.733,-99.823],[-16.453,-34.084],[-87.824,-16.124]],"o":[[40.346,-93.665],[-69.827,-40.646],[-31.998,54.823],[0,0],[111.978,20.559]],"v":[[131.526,81.866],[103.634,-156.346],[-138.063,-31.128],[-155.419,100.589],[-35.22,176.433]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"st","c":{"a":0,"k":[0,0,0,1],"ix":3},"o":{"a":0,"k":100,"ix":4},"w":{"a":0,"k":40,"ix":5},"lc":2,"lj":2,"bm":0,"nm":"Stroke 1","mn":"ADBE Vector Graphic - Stroke","hd":false},{"ty":"tr","p":{"a":0,"k":[271.872,296.992],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 3","np":2,"cix":2,"bm":0,"ix":3,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[-17.75,5.012],[94.599,17.541],[0,0],[-31.951,54.922],[-68.286,-6.474],[11.694,-17.542],[4.385,-5.638],[-2.924,-29.027],[0,-10.442],[1.253,-9.814],[-27.984,0],[0,0]],"o":[[-14.409,25.06],[-87.916,-16.08],[-16.497,-34.039],[48.447,-83.53],[-7.517,19.212],[-4.385,6.474],[-18.168,22.762],[0.835,10.441],[0,11.276],[-3.341,27.774],[0,0],[27.773,-2.297]],"v":[[149.833,79.354],[-13.052,166.644],[-133.336,90.84],[-116.003,-40.93],[88.229,-177.711],[58.993,-122.372],[45.838,-104.413],[22.031,-23.597],[23.493,7.727],[21.613,39.259],[69.018,91.257],[81.965,91.257]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.647000002394,0.219999994016,0.294000004787,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[249.764,306.75],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 4","np":2,"cix":2,"bm":0,"ix":4,"mn":"ADBE Vector Group","hd":false},{"ty":"gr","it":[{"ind":0,"ty":"sh","ix":1,"ks":{"a":0,"k":{"i":[[0,0],[62.196,35.911],[57.733,-99.823],[-16.453,-34.084],[-87.824,-16.124]],"o":[[40.346,-93.665],[-69.827,-40.646],[-31.998,54.823],[0,0],[111.978,20.559]],"v":[[131.526,81.866],[103.634,-156.346],[-138.063,-31.128],[-155.419,100.589],[-35.22,176.433]],"c":true},"ix":2},"nm":"Path 1","mn":"ADBE Vector Shape - Group","hd":false},{"ty":"fl","c":{"a":0,"k":[0.717999985639,0.375999989229,0.435000011968,1],"ix":4},"o":{"a":0,"k":100,"ix":5},"r":1,"bm":0,"nm":"Fill 1","mn":"ADBE Vector Graphic - Fill","hd":false},{"ty":"tr","p":{"a":0,"k":[271.872,296.992],"ix":2},"a":{"a":0,"k":[0,0],"ix":1},"s":{"a":0,"k":[100,100],"ix":3},"r":{"a":0,"k":0,"ix":6},"o":{"a":0,"k":100,"ix":7},"sk":{"a":0,"k":0,"ix":4},"sa":{"a":0,"k":0,"ix":5},"nm":"Transform"}],"nm":"Group 5","np":2,"cix":2,"bm":0,"ix":5,"mn":"ADBE Vector Group","hd":false}],"ip":0,"op":90,"st":0,"bm":0}]}],"layers":[{"ddd":0,"ind":1,"ty":0,"nm":"Cup","refId":"comp_0","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"a":0,"k":0,"ix":10},"p":{"a":0,"k":[1080,1080,0],"ix":2},"a":{"a":0,"k":[1920,1080,0],"ix":1},"s":{"a":0,"k":[100,100,100],"ix":6}},"ao":0,"w":3840,"h":2160,"ip":0,"op":90,"st":0,"bm":0},{"ddd":0,"ind":2,"ty":0,"nm":"Date Palm","refId":"comp_1","sr":1,"ks":{"o":{"a":0,"k":100,"ix":11},"r":{"a":0,"k":0,"ix":10},"p":{"a":0,"k":[1080,1080,0],"ix":2},"a":{"a":0,"k":[1920,1080,0],"ix":1},"s":{"a":0,"k":[100,100,100],"ix":6}},"ao":0,"w":3840,"h":2160,"ip":0,"op":90,"st":0,"bm":0}],"markers":[]};

function DatePalmLoader({ isVisible, onClose }) {
  if (!isVisible) return null;

  const lottieContainerRef = useRef(null);
  const [quoteIndex, setQuoteIndex] = useState(0);

  // Mount Official Vector Lottie Animation (from https://lottiefiles.com/free-animation/date-palm-6bjNQPpsxw)
  useEffect(() => {
    let anim = null;
    let pollTimer = null;

    const startAnimation = () => {
      if (lottieContainerRef.current && window.lottie && typeof DATE_PALM_LOTTIE_DATA !== 'undefined') {
        try {
          if (anim) anim.destroy();
          lottieContainerRef.current.innerHTML = '';
          anim = window.lottie.loadAnimation({
            container: lottieContainerRef.current,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData: DATE_PALM_LOTTIE_DATA
          });
        } catch (e) {
          console.warn('Lottie mount warning:', e);
        }
      }
    };

    if (window.lottie) {
      startAnimation();
    } else {
      pollTimer = setInterval(() => {
        if (window.lottie) {
          clearInterval(pollTimer);
          startAnimation();
        }
      }, 80);
    }

    return () => {
      if (pollTimer) clearInterval(pollTimer);
      if (anim) {
        try { anim.destroy(); } catch (e) {}
      }
    };
  }, [isVisible]);

  // Quirky / Sarcastic quotes: A person determined to start a healthy lifestyle discovers Aula Dates as their sweet, guilt-free oasis!
  const OASIS_QUOTES = [
    {
      badge: "🌿 The 'Healthy Lifestyle' Oasis",
      quote: "Day 4 of my 'healthy diet': Celery tasted like sadness. Then I discovered Aula Dates. Guilt-free oasis unlocked!",
      sub: "100% Sun-Ripened Sweetness • Zero Refined Sugar"
    },
    {
      badge: "🐫 Mirage or Miracle?",
      quote: "I broke up with refined sugar. Aula Dates was the caramel rebound that actually had their life together.",
      sub: "FSSAI Grade AAA Certified • Pure Orchard Harvest"
    },
    {
      badge: "✨ Diet Dilemma Solved",
      quote: "They told me fitness requires suffering. Clearly, they never tasted an Ajwa date stuffed with roasted almond butter.",
      sub: "Mindful Nourishment for Everyday Energy"
    },
    {
      badge: "🌴 Sweet Desert Salvation",
      quote: "Swapped artificial donuts for royal Medjool dates. My body thinks it's a diet, my soul knows it's a feast.",
      sub: "Handpicked at Peak Maturity • Direct From Heritage Groves"
    },
    {
      badge: "🥣 Beyond Bland Bowls",
      quote: "Walking through the desert of kale smoothies and boiled oats... until Aula appeared like a sweet, juicy oasis.",
      sub: "Naturally High in Fibre, Potassium & Vital Antioxidants"
    },
    {
      badge: "🍬 Nature's True Candy",
      quote: "My nutritionist told me to 'eat nature\'s candy.' For the first time in my life, I didn't roll my eyes.",
      sub: "Satisfying Your Sweet Cravings Authentically"
    },
    {
      badge: "🎯 The Guilt-Free Hack",
      quote: "Determined to live healthy. Refusing to live without joy. Aula Dates: The ultimate oasis loophole.",
      sub: "Unprocessed Goodness Delivered to Your Table"
    }
  ];

  // Rotate quotes every 3.2s
  useEffect(() => {
    const qTimer = setInterval(() => {
      setQuoteIndex(prev => (prev + 1) % OASIS_QUOTES.length);
    }, 3200);
    return () => clearInterval(qTimer);
  }, []);

  const activeQuote = OASIS_QUOTES[quoteIndex];

  return React.createElement("div", {
    className: "fixed inset-0 z-[100] bg-brand-canvas/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 transition-all duration-700 select-none"
  },
    React.createElement("div", { className: "text-center space-y-5 max-w-lg mx-auto relative bg-brand-card/95 border border-brand-border p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-md overflow-hidden" },
      // Close / Skip button
      onClose && React.createElement("button", {
        onClick: onClose,
        className: "absolute top-4 right-4 text-brand-sand hover:text-brand-gold transition text-xs font-bold font-satoshi px-3 py-1.5 rounded-full bg-brand-surface border border-brand-border cursor-pointer flex items-center gap-1.5 active:scale-95 z-30 min-h-[44px] min-w-[44px] justify-center"
      },
        React.createElement("span", null, "Skip"),
        React.createElement("span", null, "✕")
      ),

      // Official Date Palm Vector Animation (from https://lottiefiles.com/free-animation/date-palm-6bjNQPpsxw)
      React.createElement("div", {
        className: "relative w-52 h-52 sm:w-60 sm:h-60 mx-auto flex items-center justify-center"
      },
        // Glowing Golden Aura Backlight
        React.createElement("div", {
          className: "absolute inset-4 rounded-full bg-brand-gold/15 blur-2xl animate-pulse pointer-events-none"
        }),
        // Native Lottie SVG Animation Container
        React.createElement("div", {
          ref: lottieContainerRef,
          className: "w-full h-full relative z-20 flex items-center justify-center pointer-events-none drop-shadow-[0_10px_25px_rgba(255,206,34,0.35)]"
        })
      ),

      React.createElement("div", { className: "space-y-1.5" },
        React.createElement("div", { className: "text-2xl sm:text-3xl font-bold font-serif text-brand-gold tracking-wide" },
          "أولا للتمور والفواكه المجففة"
        ),
        React.createElement("h2", { className: "text-sm sm:text-base font-bold font-cabinet text-white uppercase tracking-wider" },
          "Harvesting Fresh Orchard Dates"
        )
      ),

      // Quirky Sarcastic Healthy Oasis Quote Card
      React.createElement("div", {
        className: "bg-brand-surface/90 border border-brand-gold/30 rounded-2xl p-4 sm:p-5 space-y-2 shadow-lg transition-all duration-500 min-h-[105px] flex flex-col justify-center"
      },
        React.createElement("div", { className: "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold text-[11px] font-satoshi font-bold tracking-wider mx-auto" },
          activeQuote.badge
        ),
        React.createElement("p", {
          className: "text-sm sm:text-base font-satoshi font-semibold text-brand-sand leading-snug italic transition-opacity duration-300"
        }, `“${activeQuote.quote}”`),
        React.createElement("span", {
          className: "text-[11px] font-satoshi text-brand-sandMuted block"
        }, activeQuote.sub)
      ),

      // Shimmer Progress Bar
      React.createElement("div", { className: "space-y-2.5 pt-1" },
        React.createElement("div", { className: "w-56 h-1.5 bg-brand-surface rounded-full mx-auto overflow-hidden relative border border-brand-border" },
          React.createElement("div", { className: "absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-brand-gold to-transparent rounded-full animate-shimmer-bar" })
        ),
        React.createElement("p", { className: "text-xs text-brand-sandMuted font-satoshi" },
          "Entering the oasis of pure indulgence..."
        )
      ),

      // Enter Boutique CTA Button
      onClose && React.createElement("button", {
        onClick: onClose,
        className: "mt-2 px-8 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-brand-gold text-brand-canvas hover:bg-yellow-400 transition shadow-xl shadow-brand-gold/25 inline-flex items-center gap-2 active:scale-95 cursor-pointer"
      },
        React.createElement("span", null, "Enter Boutique"),
        React.createElement("span", { className: "text-base" }, "→")
      )
    )
  );
}


// ========================================================
// FIGMA ACCENT THEME SVG HELPER COMPONENTS
// ========================================================
function StarburstIcon({ className = "w-5 h-5 text-[#E5A869]" }) {
  return React.createElement("svg", {
    viewBox: "0 0 100 100",
    className: className,
    fill: "currentColor"
  },
    React.createElement("circle", { cx: "50", cy: "50", r: "8" }),
    [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345].map((angle, i) =>
      React.createElement("line", {
        key: i,
        x1: "50",
        y1: "36",
        x2: "50",
        y2: (i % 2 === 0 ? "5" : "12"),
        stroke: "currentColor",
        strokeWidth: (i % 2 === 0 ? "2.5" : "1.8"),
        strokeLinecap: "round",
        transform: "rotate(" + angle + " 50 50)"
      })
    )
  );
}

function CornerSunburst({ className = "w-36 h-36 text-[#D7C6B0]/50 pointer-events-none select-none" }) {
  return React.createElement("svg", {
    viewBox: "0 0 140 140",
    className: className,
    fill: "currentColor"
  },
    React.createElement("circle", { cx: "140", cy: "0", r: "24", opacity: "0.9" }),
    [100, 112, 124, 136, 148, 160, 172, 184, 196, 208, 220, 232, 244, 256].map((deg, i) => {
      const rad = (deg * Math.PI) / 180;
      const r1 = 32;
      const r2 = i % 2 === 0 ? 135 : 110;
      const dRad = 0.035;
      const x1 = 140 + r1 * Math.cos(rad - dRad);
      const y1 = 0 + r1 * Math.sin(rad - dRad);
      const x2 = 140 + r2 * Math.cos(rad);
      const y2 = 0 + r2 * Math.sin(rad);
      const x3 = 140 + r1 * Math.cos(rad + dRad);
      const y3 = 0 + r1 * Math.sin(rad + dRad);
      return React.createElement("polygon", {
        key: i,
        points: x1 + "," + y1 + " " + x2 + "," + y2 + " " + x3 + "," + y3,
        opacity: i % 2 === 0 ? "0.95" : "0.75"
      });
    })
  );
}

function MarqueeRibbon() {
  const items = ["DATES", "DRY FRUITS", "GIFT BOXES", "IMPORTED CHOCOLATES", "HEALTHY LUXURY"];
  return React.createElement("div", {
    className: "py-3.5 md:py-6 lg:py-7 overflow-hidden border-t border-b border-dashed border-[#5A4526] bg-[#140E02]"
  },
    React.createElement("div", {
      className: "flex gap-8 md:gap-12 whitespace-nowrap animate-marquee items-center text-xs sm:text-sm md:text-base lg:text-lg font-satoshi tracking-widest text-[#A8987E] uppercase select-none"
    },
      [...Array(6)].map((_, loopIdx) =>
        items.map((item, itemIdx) =>
          React.createElement("span", {
            key: loopIdx + "-" + itemIdx,
            className: "flex items-center gap-8 md:gap-12"
          },
            React.createElement("span", { className: "text-[#EBDCB9] font-bold tracking-widest" }, item),
            React.createElement(StarburstIcon, { className: "w-5 h-5 md:w-7 md:h-7 text-[#E5A869]" })
          )
        )
      )
    )
  );
}

function formatInr(amount) {
  const num = Number(amount) || 0;
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded)
    ? "₹" + rounded.toLocaleString("en-IN")
    : "₹" + rounded.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const PRODUCT_FILTER_CATEGORIES = [
  "Dates",
  "Dry Fruits & Nuts",
  "Figs & Raisins",
  "Superfood Seeds",
  "Dried Berries & Fruits",
  "Imported Chocolates"
];

function categoryToSlug(cat) {
  return String(cat || "all").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function slugToCategory(slug) {
  const norm = String(slug || "").toLowerCase();
  if (!norm || norm === "all") return "All";
  return PRODUCT_FILTER_CATEGORIES.find(c => categoryToSlug(c) === norm) || "All";
}

function App() {
  const [currentView, setCurrentView] = useState("home"); // "home" | "products" | "detail" | "cart"
  const [productsFilter, setProductsFilter] = useState("All");
  const [selectedProductId, setSelectedProductId] = useState(1);
  const [isViewFading, setIsViewFading] = useState(false);
  const [isSkeletonLoading, setIsSkeletonLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToHomeSection = (sectionId) => {
    const attemptScroll = (triesLeft) => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (triesLeft > 0) {
        setTimeout(() => attemptScroll(triesLeft - 1), 80);
      }
    };
    setTimeout(() => attemptScroll(12), 60);
  };

  const navigateToSection = (sectionId) => {
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
    if (typeof window !== "undefined" && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", "#" + sectionId);
    }
    if (currentView !== "home") {
      setCurrentView("home");
      setIsSkeletonLoading(false);
      setIsViewFading(false);
      scrollToHomeSection(sectionId);
    } else {
      scrollToHomeSection(sectionId);
    }
  };

  const navigateToProductsCategory = (category = "All") => {
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
    const validCat = category === "All" || PRODUCT_FILTER_CATEGORIES.includes(category) ? category : "All";
    setProductsFilter(validCat);
    if (typeof window !== "undefined" && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", validCat === "All" ? "#products" : "#products/" + categoryToSlug(validCat));
    }
    if (currentView !== "products") {
      setCurrentView("products");
      setIsSkeletonLoading(false);
      setIsViewFading(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Support shareable hash URLs (#why-us, #about-us, #testimonials, #faqs, #products/<category>)
  useEffect(() => {
    const applyHashRoute = () => {
      const rawHash = (window.location.hash || "").replace(/^#/, "").trim().toLowerCase();
      if (!rawHash) return;
      if (["why-us", "about-us", "testimonials", "faqs"].includes(rawHash)) {
        setCurrentView("home");
        setIsSkeletonLoading(false);
        scrollToHomeSection(rawHash);
      } else if (rawHash === "products") {
        setProductsFilter("All");
        setCurrentView("products");
        setIsSkeletonLoading(false);
      } else if (rawHash.startsWith("products/")) {
        const slug = rawHash.slice("products/".length);
        setProductsFilter(slugToCategory(slug));
        setCurrentView("products");
        setIsSkeletonLoading(false);
      }
    };
    applyHashRoute();
    window.addEventListener("hashchange", applyHashRoute);
    return () => window.removeEventListener("hashchange", applyHashRoute);
  }, []);

  // Smooth fade-in + skeleton transition
  const navigateWithFade = (targetView, productId = null) => {
    setIsMobileMenuOpen(false);
    setIsAccountMenuOpen(false);
    setIsViewFading(true);
    setTimeout(() => {
      if (productId) setSelectedProductId(productId);
      setCurrentView(targetView);
      setIsSkeletonLoading(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setIsViewFading(false);
      setTimeout(() => setIsSkeletonLoading(false), 180);
    }, 100);
  };
  const [cart, setCart] = useState([]);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [isCrmOpen, setIsCrmOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Customer Account & Onboarding state (persisted in localStorage)
  const [accountUser, setAccountUser] = useState(() => {
    try {
      const saved = localStorage.getItem("aula_customer_account");
      return saved ? JSON.parse(saved) : null;
    } catch (e) { return null; }
  });
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [accountTab, setAccountTab] = useState(() => {
    try {
      return localStorage.getItem("aula_customer_account") ? "overview" : "signin";
    } catch (e) { return "signin"; }
  });
  const [customerOrders, setCustomerOrders] = useState(() => {
    try {
      const saved = localStorage.getItem("aula_customer_orders");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: "AUL-10428",
        placedOn: "18 Jun 2025",
        total: 1850,
        status: "On the way",
        itemsCount: 2,
        eta: "Sunday, 22 June",
        carrier: "Aramex",
        trackingNumber: "3489217604",
        productName: "Medjool Dates",
        productSub: "Premium selection • 500 g",
        productImage: "assets/products/medjool-dates.jpg",
        productQty: 2
      },
      {
        id: "AUL-10276",
        placedOn: "04 Jun 2025",
        total: 1450,
        status: "Delivered",
        itemsCount: 1,
        eta: "Delivered on 08 Jun",
        carrier: "Aramex",
        trackingNumber: "3489214091",
        productName: "Ajwa Al-Madinah Dates",
        productSub: "Royal harvest • 500 g",
        productImage: "assets/products/ajwa-dates.jpg",
        productQty: 1
      }
    ];
  });

  const handleLoginSuccess = (userObj) => {
    setAccountUser(userObj);
    try { localStorage.setItem("aula_customer_account", JSON.stringify(userObj)); } catch (e) {}
  };

  const handleUpdateAccount = (userObj) => {
    setAccountUser(userObj);
    try { localStorage.setItem("aula_customer_account", JSON.stringify(userObj)); } catch (e) {}
  };

  const handleSignOut = () => {
    setAccountUser(null);
    setAccountTab("signin");
    try { localStorage.removeItem("aula_customer_account"); } catch (e) {}
  };

  // Scroll once trigger for Quote / Inquiry pop-up modal
  const hasTriggeredScrollPopupRef = useRef(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("aula_scroll_popup_triggered") === "true") {
        hasTriggeredScrollPopupRef.current = true;
        return;
      }
    } catch (e) {}

    const handleScrollOnce = () => {
      if (hasTriggeredScrollPopupRef.current) return;
      if (window.scrollY > 350) {
        hasTriggeredScrollPopupRef.current = true;
        try {
          sessionStorage.setItem("aula_scroll_popup_triggered", "true");
        } catch (e) {}
        window.removeEventListener("scroll", handleScrollOnce);
        setTimeout(() => {
          setIsQuoteOpen(true);
        }, 300);
      }
    };

    window.addEventListener("scroll", handleScrollOnce, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollOnce);
  }, []);
  
  // Micro-interaction states
  const [isCartBouncing, setIsCartBouncing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [flyingBadge, setFlyingBadge] = useState(null);

  // Initialize Lucide icons safely on view/UI state change (without MutationObserver loop)
  useEffect(() => {
    const refreshIcons = () => {
      try {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
          window.lucide.createIcons();
        }
      } catch (e) {}
    };
    refreshIcons();
    const timer = setTimeout(refreshIcons, 80);

    return () => {
      clearTimeout(timer);
    };
  }, [currentView, selectedProductId, isQuoteOpen, isCheckoutOpen, cart, isMobileMenuOpen, isSkeletonLoading]);

  // Smooth scroll ease IntersectionObserver
  useEffect(() => {
    if (isSkeletonLoading) return;
    try {
      if (typeof IntersectionObserver !== 'undefined') {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              entry.target.classList.remove('animate-pending');
            }
          });
        }, { threshold: 0.05, rootMargin: '60px 0px 60px 0px' });

        const timer = setTimeout(() => {
          const sections = document.querySelectorAll('.fade-in-section');
          sections.forEach(s => {
            const rect = s.getBoundingClientRect();
            if (rect.top < window.innerHeight + 100) {
              s.classList.add('is-visible');
              s.classList.remove('animate-pending');
            } else {
              s.classList.add('animate-pending');
            }
            observer.observe(s);
          });
        }, 50);

        return () => {
          clearTimeout(timer);
          observer.disconnect();
        };
      }
    } catch (e) {
      console.warn("IntersectionObserver:", e);
    }
  }, [currentView, isSkeletonLoading]);

  // Cart total items
  const totalCartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }, [cart]);

  // Add to cart with bouncy feedback & confetti
  const handleAddToCart = (product, weightLabel = "500 g", quantity = 1, event = null) => {
    const flavourObj = product.flavours?.find(f => f.label === weightLabel);
    const weightObj = product.weights?.find(w => w.label === weightLabel) || product.weights?.[0];
    const unitPrice = flavourObj ? flavourObj.price : (weightObj ? Math.round(product.price * (weightObj.priceMultiplier || 1) * 100) / 100 : product.price);

    setCart(prev => {
      const idx = prev.findIndex(item => item.product.id === product.id && item.weight === weightLabel);
      if (idx > -1) {
        const next = [...prev];
        next[idx].qty += quantity;
        return next;
      }
      return [...prev, { product, weight: weightLabel, qty: quantity, price: unitPrice }];
    });

    // Trigger cart badge bounce
    setIsCartBouncing(true);
    setTimeout(() => setIsCartBouncing(false), 700);

    // Bouncy Toast message
    setToastMessage(`Added ${quantity}x ${product.name} to your cart!`);
    setTimeout(() => setToastMessage(null), 3800);

    // Confetti burst
    if (window.confetti) {
      window.confetti({
        particleCount: 35,
        spread: 60,
        origin: { y: 0.75 },
        colors: ['#FFCE22', '#C2B4A3', '#FFFFFF', '#E69747']
      });
    }
  };

  const handleUpdateQty = (idx, delta) => {
    setCart(prev => {
      const next = [...prev];
      next[idx].qty += delta;
      if (next[idx].qty <= 0) {
        next.splice(idx, 1);
      }
      return next;
    });
    setIsCartBouncing(true);
    setTimeout(() => setIsCartBouncing(false), 600);
  };

  const handleRemoveFromCart = (idx) => {
    setCart(prev => prev.filter((_, i) => i !== idx));
  };

  const selectedProduct = useMemo(() => {
    return PRODUCTS.find(p => p.id === selectedProductId) || PRODUCTS[0];
  }, [selectedProductId]);

  return React.createElement("div", { className: "min-h-screen bg-brand-canvas text-white selection:bg-brand-gold selection:text-brand-canvas flex flex-col font-satoshi" },
    // Vector Date Palm Loading Screen
    React.createElement(DatePalmLoader, { isVisible: isLoading, onClose: () => setIsLoading(false) }),
        // ========================================================
    // HEADER & NAVIGATION
    // ========================================================
    React.createElement("header", { className: "max-w-[1780px] 2xl:max-w-[1920px] w-full mx-auto px-3 sm:px-12 lg:px-20 py-3 sm:py-5 grid grid-cols-[1fr_auto_1fr] items-center border-b border-dashed border-[#5A4526]/80 relative z-40" },
      // Left: Desktop navigation pills (Home, Products) + Mobile Hamburger toggle
      React.createElement("div", { className: "flex items-center gap-1.5 sm:gap-3 justify-self-start" },
        // Mobile Hamburger button (visible on mobile < md)
        React.createElement("button", {
          type: "button",
          onClick: () => setIsMobileMenuOpen(prev => !prev),
          className: "md:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-dashed border-[#5A4526] hover:border-[#EAA352] text-[#EBDCB9] flex items-center justify-center bg-[#201505]/90 active:scale-95 transition cursor-pointer shadow-sm",
          "aria-label": isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu",
          "aria-expanded": isMobileMenuOpen,
          title: isMobileMenuOpen ? "Close Menu" : "Open Navigation Menu"
        },
          isMobileMenuOpen
            ? React.createElement("svg", {
                viewBox: "0 0 24 24",
                width: "22",
                height: "22",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2.2",
                strokeLinecap: "round",
                strokeLinejoin: "round"
              },
                React.createElement("line", { x1: "18", y1: "6", x2: "6", y2: "18" }),
                React.createElement("line", { x1: "6", y1: "6", x2: "18", y2: "18" })
              )
            : React.createElement("svg", {
                viewBox: "0 0 24 24",
                width: "22",
                height: "22",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2.2",
                strokeLinecap: "round",
                strokeLinejoin: "round"
              },
                React.createElement("line", { x1: "4", y1: "6", x2: "20", y2: "6" }),
                React.createElement("line", { x1: "4", y1: "12", x2: "20", y2: "12" }),
                React.createElement("line", { x1: "4", y1: "18", x2: "20", y2: "18" })
              )
        ),
        // Desktop Home & Products pills (hidden on mobile)
        React.createElement("div", { className: "hidden md:flex items-center gap-2 lg:gap-3" },
          React.createElement("button", {
            onClick: () => navigateWithFade("home"),
            className: "px-4 lg:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold min-h-[44px] flex items-center justify-center transition shadow-sm cursor-pointer " + (
              currentView === "home"
                ? "bg-[#EBDCB9] text-[#181102]"
                : "border border-dashed border-[#5A4526] text-[#EBDCB9] hover:border-[#E5A869] bg-transparent"
            )
          }, "Home"),
          React.createElement("button", {
            onClick: () => navigateWithFade("products"),
            className: "px-4 lg:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold min-h-[44px] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm " + (
              (currentView === "products" || currentView === "detail")
                ? "bg-[#EBDCB9] text-[#181102]"
                : "border border-dashed border-[#5A4526] text-[#EBDCB9] hover:border-[#E5A869] bg-transparent"
            )
          },
            React.createElement("span", null, "Products"),
            React.createElement("i", { "data-lucide": "chevron-down", className: "w-3.5 h-3.5 " + ((currentView === "products" || currentView === "detail") ? "text-[#181102]" : "text-[#A8987E]") })
          )
        )
      ),

      // Center: Tightly Cropped Full-Vector Aula Logo (Mathematically Centered Across All Viewports)
      React.createElement("div", {
        onClick: () => navigateWithFade("home"),
        className: "cursor-pointer flex flex-col items-center justify-self-center group py-0.5 shrink"
      },
        React.createElement("img", {
          src: resolveShopifyAsset(AULA_LOGO_SRC),
          alt: "Aula Dates & Dry Fruits",
          className: "h-9 sm:h-16 md:h-20 max-w-[110px] sm:max-w-none w-auto object-contain transition duration-300 group-hover:scale-105 drop-shadow-md"
        })
      ),

      // Right: Account Icon (with Hover Dropdown), Gold Cart Icon & Contact Us Pill
      React.createElement("div", { className: "flex items-center gap-1.5 sm:gap-3 justify-self-end" },
        React.createElement("div", {
          id: "header-account-dropdown-wrap",
          className: "relative group py-1",
          onMouseEnter: () => setIsAccountMenuOpen(true),
          onMouseLeave: () => setIsAccountMenuOpen(false)
        },
          React.createElement("button", {
            onClick: () => {
              setAccountTab(accountUser ? "overview" : "signin");
              navigateWithFade("account");
            },
            className: "relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl overflow-hidden flex items-center justify-center transition shadow-sm cursor-pointer " + (
              accountUser
                ? "bg-[#181102] border-2 border-[#EAA352] hover:opacity-95"
                : "bg-[#EAA352] text-[#181102] hover:opacity-90"
            ),
            title: accountUser ? ("My Account (" + accountUser.firstName + ")") : "Sign In / Create Account",
            "aria-label": accountUser ? "My Account" : "Account Sign In"
          },
            accountUser
              ? React.createElement("img", {
                  src: accountUser.avatar || createDefaultAvatarDataUrl(accountUser.firstName, accountUser.lastName),
                  alt: accountUser.firstName || "Account",
                  className: "w-full h-full object-cover"
                })
              : React.createElement("svg", {
                  viewBox: "0 0 24 24",
                  width: "20",
                  height: "20",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "2",
                  strokeLinecap: "round",
                  strokeLinejoin: "round"
                },
                  React.createElement("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }),
                  React.createElement("circle", { cx: "12", cy: "7", r: "4" })
                )
          ),

          // Dropdown menu on hover (controlled cleanly by isAccountMenuOpen state)
          React.createElement("div", {
            id: "header-account-dropdown-menu",
            className: "absolute right-0 top-full pt-2 w-64 z-50 transition-all duration-200 " + (isAccountMenuOpen ? "block" : "hidden")
          },
            React.createElement("div", {
              className: "bg-[#1C1304] border border-[#5A4526] rounded-2xl shadow-2xl p-4 space-y-3 backdrop-blur-md"
            },
              accountUser
                ? [
                    // User Header Info in Dropdown
                    React.createElement("div", { key: "head", className: "flex items-center gap-3 pb-3 border-b border-[#3D2E16]" },
                      React.createElement("img", {
                        src: accountUser.avatar || createDefaultAvatarDataUrl(accountUser.firstName, accountUser.lastName),
                        alt: accountUser.firstName || "Avatar",
                        className: "w-10 h-10 rounded-xl object-cover border border-[#EAA352]"
                      }),
                      React.createElement("div", { className: "min-w-0 flex-1" },
                        React.createElement("div", { className: "font-cabinet font-extrabold text-sm text-white truncate" }, (accountUser.firstName || "Member") + (accountUser.lastName ? (" " + accountUser.lastName) : "")),
                        React.createElement("div", { className: "text-[11px] text-[#A8987E] truncate" }, accountUser.email || "Member since 2025")
                      )
                    ),
                    // Quick Navigation Links
                    React.createElement("div", { key: "links", className: "space-y-1" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setAccountTab("overview"); navigateWithFade("account"); },
                        className: "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#EBDCB9] hover:bg-white/5 hover:text-white transition flex items-center justify-between cursor-pointer"
                      },
                        React.createElement("span", null, "Overview"),
                        React.createElement("span", { className: "text-[10px] text-[#EAA352]" }, "→")
                      ),
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setAccountTab("track"); navigateWithFade("account"); },
                        className: "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#EBDCB9] hover:bg-white/5 hover:text-white transition flex items-center justify-between cursor-pointer"
                      },
                        React.createElement("span", null, "Track Order"),
                        React.createElement("span", { className: "text-[10px] text-[#EAA352]" }, "→")
                      ),
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setAccountTab("details"); navigateWithFade("account"); },
                        className: "w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#EBDCB9] hover:bg-white/5 hover:text-white transition flex items-center justify-between cursor-pointer"
                      },
                        React.createElement("span", null, "Account Details"),
                        React.createElement("span", { className: "text-[10px] text-[#EAA352]" }, "→")
                      )
                    ),
                    // Highlighted Sign Out Button
                    React.createElement("div", { key: "action", className: "pt-2 border-t border-[#3D2E16]" },
                      React.createElement("button", {
                        type: "button",
                        onClick: handleSignOut,
                        className: "w-full py-2.5 px-3 rounded-xl border border-[#EAA352]/60 bg-[#EAA352]/15 hover:bg-[#EAA352] text-[#FCECD0] hover:text-[#181102] font-bold text-xs transition duration-200 shadow-sm cursor-pointer flex items-center justify-center gap-2"
                      },
                        React.createElement("svg", {
                          viewBox: "0 0 24 24",
                          width: "14",
                          height: "14",
                          fill: "none",
                          stroke: "currentColor",
                          strokeWidth: "2",
                          strokeLinecap: "round",
                          strokeLinejoin: "round"
                        },
                          React.createElement("path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }),
                          React.createElement("polyline", { points: "16 17 21 12 16 7" }),
                          React.createElement("line", { x1: "21", y1: "12", x2: "9", y2: "12" })
                        ),
                        "Sign out"
                      )
                    )
                  ]
                : [
                    React.createElement("div", { key: "guest-info", className: "pb-2 border-b border-[#3D2E16]" },
                      React.createElement("div", { className: "font-cabinet font-extrabold text-sm text-white" }, "Welcome to Aula"),
                      React.createElement("p", { className: "text-[11px] text-[#A8987E] mt-0.5" }, "Sign in to track orders and manage details.")
                    ),
                    React.createElement("div", { key: "guest-btns", className: "space-y-2 pt-1" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setAccountTab("signin"); navigateWithFade("account"); },
                        className: "w-full py-2.5 px-3 rounded-xl bg-[#EAA352] hover:bg-[#f3b063] text-[#181102] font-bold text-xs transition shadow-sm cursor-pointer text-center block"
                      }, "Sign in"),
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setAccountTab("create"); navigateWithFade("account"); },
                        className: "w-full py-2 px-3 rounded-xl border border-[#5A4526] hover:border-[#EAA352] text-[#EBDCB9] hover:text-white font-bold text-xs transition cursor-pointer text-center block"
                      }, "Create an account")
                    )
                  ]
            )
          )
        ),
        React.createElement("button", {
          onClick: () => navigateWithFade("cart"),
          className: "relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#EAA352] text-[#181102] font-bold flex items-center justify-center hover:opacity-90 transition shadow-sm " + (
            isCartBouncing ? "animate-cart-bounce" : ""
          ),
          title: "Shopping Cart",
          "aria-label": "Shopping Cart"
        },
          React.createElement("i", { "data-lucide": "shopping-bag", className: "w-5 h-5 text-[#181102]" }),
          totalCartCount > 0 && React.createElement("span", {
            className: "absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#181102] text-[#EBDCB9] text-[10px] font-extrabold flex items-center justify-center border border-[#EAA352] shadow"
          }, totalCartCount)
        ),
        React.createElement("button", {
          onClick: () => setIsQuoteOpen(true),
          className: "hidden sm:inline-flex px-5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold min-h-[44px] items-center justify-center bg-[#C4B59E] text-[#181102] transition shadow-sm hover:opacity-90 active:scale-95"
        }, "Contact Us")
      ),

      // ========================================================
      // RESPONSIVE MOBILE HAMBURGER SLIDE-DOWN DRAWER & BACKDROP
      // ========================================================
      isMobileMenuOpen && React.createElement(React.Fragment, null,
        // Backdrop overlay
        React.createElement("div", {
          onClick: () => setIsMobileMenuOpen(false),
          className: "fixed inset-0 top-[62px] sm:top-[85px] bg-black/75 backdrop-blur-sm z-30 md:hidden transition-opacity"
        }),
        // Mobile Drawer Container
        React.createElement("div", {
          className: "absolute left-0 right-0 top-full bg-[#181102] border-b border-[#5A4526] shadow-2xl z-40 md:hidden p-4 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto animate-fade-in"
        },
          // Navigation Pills (Home & All Products)
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("button", {
              type: "button",
              onClick: () => { navigateWithFade("home"); setIsMobileMenuOpen(false); },
              className: "flex items-center justify-center gap-2 p-3 rounded-xl border text-center font-bold text-xs sm:text-sm transition " + (
                currentView === "home"
                  ? "bg-[#EBDCB9] text-[#181102] border-[#EBDCB9] shadow-sm"
                  : "bg-[#251A07]/90 text-[#EBDCB9] border-[#5A4526] hover:border-[#EAA352]"
              )
            },
              React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                React.createElement("path", { d: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }),
                React.createElement("polyline", { points: "9 22 9 12 15 12 15 22" })
              ),
              React.createElement("span", null, "Home")
            ),
            React.createElement("button", {
              type: "button",
              onClick: () => { navigateWithFade("products"); setIsMobileMenuOpen(false); },
              className: "flex items-center justify-center gap-2 p-3 rounded-xl border text-center font-bold text-xs sm:text-sm transition " + (
                (currentView === "products" || currentView === "detail")
                  ? "bg-[#EBDCB9] text-[#181102] border-[#EBDCB9] shadow-sm"
                  : "bg-[#251A07]/90 text-[#EBDCB9] border-[#5A4526] hover:border-[#EAA352]"
              )
            },
              React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                React.createElement("rect", { x: "3", y: "3", width: "7", height: "7" }),
                React.createElement("rect", { x: "14", y: "3", width: "7", height: "7" }),
                React.createElement("rect", { x: "14", y: "14", width: "7", height: "7" }),
                React.createElement("rect", { x: "3", y: "14", width: "7", height: "7" })
              ),
              React.createElement("span", null, "All Products (54)")
            )
          ),

          // Quick Category Shortcuts
          React.createElement("div", { className: "p-3.5 rounded-2xl bg-[#201505] border border-[#5A4526]/70 space-y-2.5" },
            React.createElement("div", { className: "text-[11px] font-cabinet font-extrabold tracking-wider text-[#A8987E] uppercase flex items-center justify-between" },
              React.createElement("span", null, "Shop by Category"),
              React.createElement("span", { className: "text-[10px] text-[#EAA352] font-semibold" }, "54 Products")
            ),
            React.createElement("div", { className: "grid grid-cols-2 gap-2 text-xs font-semibold" },
              [
                { label: "Royal Dates", count: "10+ Types" },
                { label: "Dry Fruits & Nuts", count: "Premium" },
                { label: "Seeds & Berries", count: "Superfoods" },
                { label: "Sweets & Bites", count: "Pure Sugarless" }
              ].map((item, idx) =>
                React.createElement("button", {
                  key: idx,
                  type: "button",
                  onClick: () => { navigateWithFade("products"); setIsMobileMenuOpen(false); },
                  className: "py-2 px-2.5 rounded-xl bg-[#2A1D09] hover:bg-[#38260E] text-[#EBDCB9] hover:text-white border border-[#48351B] text-left transition flex items-center justify-between cursor-pointer"
                },
                  React.createElement("div", { className: "truncate" },
                    React.createElement("div", { className: "font-bold text-[11px] text-[#F5E6CA]" }, item.label),
                    React.createElement("div", { className: "text-[9px] text-[#A8987E]" }, item.count)
                  ),
                  React.createElement("span", { className: "text-[#EAA352] text-xs font-bold shrink-0 ml-1" }, "→")
                )
              )
            )
          ),

          // Account & Cart Row in Mobile Menu
          React.createElement("div", { className: "grid grid-cols-2 gap-2.5" },
            React.createElement("button", {
              type: "button",
              onClick: () => {
                setAccountTab(accountUser ? "overview" : "signin");
                navigateWithFade("account");
                setIsMobileMenuOpen(false);
              },
              className: "flex items-center gap-2 p-3 rounded-xl border border-[#5A4526] bg-[#251A07]/90 text-[#EBDCB9] font-bold text-xs hover:border-[#EAA352] transition cursor-pointer text-left"
            },
              React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "2", className: "text-[#EAA352] shrink-0" },
                React.createElement("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }),
                React.createElement("circle", { cx: "12", cy: "7", r: "4" })
              ),
              React.createElement("div", { className: "min-w-0 flex-1 truncate" },
                React.createElement("div", { className: "text-[11px] text-white font-bold truncate" }, accountUser ? (accountUser.firstName || "Member") : "Sign In / Join"),
                React.createElement("div", { className: "text-[9px] text-[#A8987E] truncate" }, accountUser ? "Orders & Profile" : "Rewards & Tracking")
              )
            ),
            React.createElement("button", {
              type: "button",
              onClick: () => { navigateWithFade("cart"); setIsMobileMenuOpen(false); },
              className: "flex items-center justify-between p-3 rounded-xl border border-[#EAA352] bg-[#EAA352]/15 text-[#FCECD0] font-bold text-xs hover:bg-[#EAA352] hover:text-[#181102] transition cursor-pointer"
            },
              React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                  React.createElement("path", { d: "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" }),
                  React.createElement("line", { x1: "3", y1: "6", x2: "21", y2: "6" }),
                  React.createElement("path", { d: "M16 10a4 4 0 0 1-8 0" })
                ),
                React.createElement("span", null, "View Cart")
              ),
              React.createElement("span", { className: "px-2 py-0.5 rounded-full bg-[#EAA352] text-[#181102] text-[10px] font-extrabold" }, totalCartCount)
            )
          ),

          // Contact Us & WhatsApp
          React.createElement("div", { className: "space-y-2 pt-2 border-t border-[#3D2E16]" },
            React.createElement("button", {
              type: "button",
              onClick: () => { setIsQuoteOpen(true); setIsMobileMenuOpen(false); },
              className: "w-full py-3 px-4 rounded-xl bg-[#C4B59E] hover:bg-[#d8cbb7] text-[#181102] font-bold text-xs transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            },
              React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "2" },
                React.createElement("path", { d: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" }),
                React.createElement("polyline", { points: "22,6 12,13 2,6" })
              ),
              "Contact Us & Custom Quote"
            ),
            React.createElement("a", {
              href: "https://wa.me/919952402120?text=Hello%20Aula%20Dates,%20I%20would%20like%20to%20order%20premium%20dates%20and%20dry%20fruits.",
              target: "_blank",
              rel: "noopener noreferrer",
              onClick: () => setIsMobileMenuOpen(false),
              className: "w-full py-2.5 px-4 rounded-xl border border-[#25D366]/60 bg-[#25D366]/15 hover:bg-[#25D366] text-[#A7F3D0] hover:text-[#062615] font-bold text-xs transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            },
              React.createElement("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "currentColor" },
                React.createElement("path", { d: "M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" })
              ),
              "Chat on WhatsApp (+91 99524 02120)"
            )
          )
        )
      )
    ),

    // ========================================================
    // VIEW ROUTING WITH FADE IN/OUT TRANSITION
    // ========================================================
    React.createElement("main", {
      className: "flex-1 transition-all duration-300 ease-in-out " + (
        isViewFading ? "opacity-0 translate-y-2 scale-[0.995]" : "opacity-100 translate-y-0 scale-100"
      )
    },
      isSkeletonLoading ? React.createElement(PageSkeleton, { view: currentView }) : React.createElement(React.Fragment, null,
      currentView === "home" && React.createElement(HomeView, {
        onSelectProduct: (id) => navigateWithFade("detail", id),
        onAddToCart: handleAddToCart,
        onOpenProducts: () => navigateWithFade("products"),
        onOpenQuote: () => setIsQuoteOpen(true)
      }),

      currentView === "products" && React.createElement(ProductsCatalogView, {
        onSelectProduct: (id) => navigateWithFade("detail", id),
        onAddToCart: handleAddToCart,
        onOpenQuote: () => setIsQuoteOpen(true),
        initialFilter: productsFilter,
        onFilterChange: (cat) => {
          setProductsFilter(cat);
          if (typeof window !== "undefined" && window.history && window.history.replaceState) {
            window.history.replaceState(null, "", cat === "All" ? "#products" : "#products/" + categoryToSlug(cat));
          }
        }
      }),

      currentView === "detail" && React.createElement(ProductDetailView, {
        product: selectedProduct,
        onAddToCart: handleAddToCart,
        onOpenCart: () => navigateWithFade("cart"),
        onSelectProduct: (id) => navigateWithFade("detail", id),
        onBack: () => navigateWithFade("products")
      }),

      currentView === "cart" && React.createElement(CartView, {
        cart: cart,
        onUpdateQty: handleUpdateQty,
        onRemove: handleRemoveFromCart,
        onContinueShopping: () => navigateWithFade("products"),
        onProceedCheckout: async () => {
          if (isShopifyStorefront()) {
            try {
              await redirectToShopifyCheckout(cart);
            } catch (err) {
              console.error('[Shopify Checkout]', err);
              alert(err && err.message ? err.message : 'Unable to proceed to Shopify checkout.');
            }
            return;
          }
          // Local preview checkout with Razorpay modal
          setIsCheckoutOpen(true);
        }
      }),

      currentView === "account" && React.createElement(AccountPortalView, {
        accountUser: accountUser,
        accountTab: accountTab,
        setAccountTab: setAccountTab,
        onLoginSuccess: handleLoginSuccess,
        onUpdateAccount: handleUpdateAccount,
        onSignOut: handleSignOut,
        orders: customerOrders,
        onOpenQuote: () => setIsQuoteOpen(true),
        onNavigate: (view) => navigateWithFade(view)
      })
      )
    ),

    // ========================================================
    // FOOTER
    // ========================================================
    React.createElement(FooterSection, {
      onOpenCrm: () => setIsCrmOpen(true),
      onNavigate: (view) => setCurrentView(view),
      onNavigateSection: navigateToSection,
      onOpenProductsCategory: navigateToProductsCategory,
      onOpenQuote: () => setIsQuoteOpen(true)
    }),

    // ========================================================
    // QUOTE MODAL
    // ========================================================
    React.createElement(CrmLeadsModal, { isOpen: isCrmOpen, onClose: () => setIsCrmOpen(false) }),
    React.createElement(QuoteModal, {
      isOpen: isQuoteOpen,
      onClose: () => setIsQuoteOpen(false)
    }),

    // ========================================================
    // CHECKOUT MODAL
    // ========================================================
    React.createElement(CheckoutFlowModal, {
      isOpen: isCheckoutOpen,
      onClose: () => setIsCheckoutOpen(false),
      cart: cart,
      total: Math.round(cart.reduce((sum, item) => sum + (item.price * item.qty), 0) * 100) / 100,
      onSuccess: () => {
        setIsCheckoutOpen(false);
        setCart([]);
        navigateWithFade("home");
        if (window.confetti) {
          window.confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } });
        }
      }
    }),

    // ========================================================
    // BOUNCY TOAST NOTIFICATION
    // ========================================================
    toastMessage && React.createElement("div", {
      className: "fixed bottom-4 left-3 right-3 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-md z-50 bg-[#1B1203] border border-[#E9BA6C] text-white px-3.5 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-2.5 sm:gap-3 animate-toast-bounce"
    },
      React.createElement("div", { className: "flex items-center gap-2.5 min-w-0" },
        React.createElement("div", { className: "w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#E9BA6C]/20 flex items-center justify-center text-[#E9BA6C] font-bold shrink-0 text-xs sm:text-sm" }, "✓"),
        React.createElement("div", { className: "text-xs sm:text-sm font-medium leading-snug" }, toastMessage)
      ),
      React.createElement("button", {
        onClick: () => navigateWithFade("cart"),
        className: "bg-[#FCD34D] hover:bg-[#F59E0B] text-[#1A1205] px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold shadow shrink-0 whitespace-nowrap cursor-pointer transition"
      }, "View Cart →")
    )
  );
}

// ========================================================
// 2. HOME VIEW
// ========================================================
// ========================================================
// 1.5 ANIMATED HERO CAROUSEL COMPONENT
// ========================================================
function HeroCarousel({ onShopNow }) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const SLIDES = [
    {
      id: 1,
      image: "assets/gallery-harvest.jpg",
      title: "Royal Stuffed Medjool Platter",
      tag: "Signature Harvest",
      subtitle: "Gourmet Medjool dates stuffed with California almonds, pistachios & orange peel"
    },
    {
      id: 2,
      image: "assets/carousel-assorted-fruits.jpg",
      title: "Artisanal Rainbow Dry Fruits",
      tag: "New Orchard Harvest",
      subtitle: "Sun-ripened kiwi, whole strawberries, golden pineapple coins & blueberries"
    },
    {
      id: 3,
      image: "assets/hero-orchard.jpg",
      title: "Sacred Al-Madinah & Heritage Dates",
      tag: "100% Authentic & Natural",
      subtitle: "Plump, sun-sweetened Ajwa, Medjool, Safawi & Mabroom dates direct from heritage groves"
    },
    {
      id: 4,
      image: "assets/gallery-orchard.jpg",
      title: "Ethically Harvested at Golden Hour",
      tag: "Grove to Table",
      subtitle: "Centuries of Arabian date palm farming tradition in every luscious bite"
    },
    {
      id: 5,
      image: "assets/gallery-pack.jpg",
      title: "Bespoke Royal Festive Gift Chests",
      tag: "Luxury Gifting",
      subtitle: "Handcrafted golden gift boxes curated for grand weddings and celebrations"
    }
  ];

  // Guaranteed Automatic Animation: Auto-advances every 3.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [SLIDES.length]);

  // Re-run lucide icons on slide change
  useEffect(() => {
    if (window.lucide) {
      try { window.lucide.createIcons(); } catch (e) {}
    }
  }, [currentSlide]);

  const nextSlide = (e) => {
    e.stopPropagation();
    setCurrentSlide(prev => (prev + 1) % SLIDES.length);
  };

  const prevSlide = (e) => {
    e.stopPropagation();
    setCurrentSlide(prev => (prev - 1 + SLIDES.length) % SLIDES.length);
  };

  return React.createElement("div", {
    className: "relative w-full h-[380px] sm:h-[450px] md:h-[520px] lg:h-[580px] overflow-hidden bg-brand-surface group select-none"
  },
    // Sliding Track: Smooth continuous translateX animation
    React.createElement("div", {
      className: "flex w-full h-full transition-transform duration-700 ease-in-out",
      style: { transform: "translateX(-" + (currentSlide * 100) + "%)" }
    },
      SLIDES.map((slide, idx) =>
        React.createElement("div", {
          key: slide.id,
          className: "relative w-full h-full flex-shrink-0 flex-grow-0"
        },
          React.createElement("img", {
            src: (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset(slide.image) : slide.image),
            alt: slide.title,
            width: 1600, height: 900, className: "w-full h-full object-contain object-center drop-shadow-md",
            onError: (e) => {
              e.currentTarget.onerror = null;
              const fname = (slide.image || "").split('/').pop().toLowerCase();
              if (typeof window !== 'undefined' && window.AULA_THEME_ASSETS) {
                if (fname.includes('hero-orchard') && window.AULA_THEME_ASSETS.heroOrchard) {
    if (lowerFname.includes('hero-palms') && window.AULA_THEME_ASSETS.heroPalms) return window.AULA_THEME_ASSETS.heroPalms;
    if (lowerFname.includes('hero-chocolates') && window.AULA_THEME_ASSETS.heroChocolates) return window.AULA_THEME_ASSETS.heroChocolates;
    if (lowerFname.includes('hero-seeds') && window.AULA_THEME_ASSETS.heroSeeds) return window.AULA_THEME_ASSETS.heroSeeds;
    if (lowerFname.includes('hero-fruits') && window.AULA_THEME_ASSETS.heroFruits) return window.AULA_THEME_ASSETS.heroFruits;
                  e.currentTarget.src = window.AULA_THEME_ASSETS.heroOrchard;
    if (lowerFname.includes('hero-palms') && window.AULA_THEME_ASSETS.heroPalms) return window.AULA_THEME_ASSETS.heroPalms;
    if (lowerFname.includes('hero-chocolates') && window.AULA_THEME_ASSETS.heroChocolates) return window.AULA_THEME_ASSETS.heroChocolates;
    if (lowerFname.includes('hero-seeds') && window.AULA_THEME_ASSETS.heroSeeds) return window.AULA_THEME_ASSETS.heroSeeds;
    if (lowerFname.includes('hero-fruits') && window.AULA_THEME_ASSETS.heroFruits) return window.AULA_THEME_ASSETS.heroFruits;
                  return;
                }
                if (fname.includes('assorted-fruits') && window.AULA_THEME_ASSETS.carouselFruits) {
                  e.currentTarget.src = window.AULA_THEME_ASSETS.carouselFruits;
                  return;
                }
                if (fname.includes('gallery-harvest') && window.AULA_THEME_ASSETS.galleryHarvest) {
                  e.currentTarget.src = window.AULA_THEME_ASSETS.galleryHarvest;
                  return;
                }
                if (fname.includes('gallery-orchard') && window.AULA_THEME_ASSETS.galleryOrchard) {
                  e.currentTarget.src = window.AULA_THEME_ASSETS.galleryOrchard;
                  return;
                }
                if (fname.includes('gallery-pack') && window.AULA_THEME_ASSETS.galleryPack) {
                  e.currentTarget.src = window.AULA_THEME_ASSETS.galleryPack;
                  return;
                }
              }
              const fallbacks = [
                "https://images.unsplash.com/photo-1546548970-71785318a17b?w=1600&auto=format&fit=crop&q=80",
                "https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?w=1600&auto=format&fit=crop&q=80",
                "https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=1600&auto=format&fit=crop&q=80",
                "https://images.unsplash.com/photo-1574856344991-aaa31b6f4ce3?w=1600&auto=format&fit=crop&q=80",
                "https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?w=1600&auto=format&fit=crop&q=80"
              ];
              e.currentTarget.src = fallbacks[idx % fallbacks.length];
            }
          }),
          // Overlays
          React.createElement("div", { className: "absolute inset-0 bg-gradient-to-t from-brand-canvas/90 via-brand-canvas/30 to-brand-canvas/20 pointer-events-none" }),
          React.createElement("div", { className: "absolute inset-0 bg-gradient-to-r from-brand-canvas/60 via-transparent to-transparent pointer-events-none" }),

          // Top Left Luxury Tag & Caption (Optimized for One-Liner Title)
          React.createElement("div", { className: "absolute top-6 left-6 md:top-10 md:left-10 z-20 space-y-2 max-w-[92%] sm:max-w-xl md:max-w-3xl lg:max-w-5xl" },
            React.createElement("span", {
              className: "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-satoshi font-bold tracking-wider uppercase bg-brand-canvas/80 backdrop-blur-md text-brand-gold border border-brand-gold/30 shadow-lg"
            },
              React.createElement("span", { className: "w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" }),
              slide.tag
            ),
            React.createElement("h2", {
              className: "text-base sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-cabinet font-extrabold text-white uppercase tracking-tight drop-shadow-md leading-tight whitespace-normal sm:whitespace-nowrap"
            }, slide.title),
            React.createElement("p", {
              className: "text-xs sm:text-sm md:text-base font-satoshi text-brand-sand drop-shadow leading-relaxed hidden sm:block max-w-2xl"
            }, slide.subtitle)
          )
        )
      )
    ),

    // Animated Auto-Play Timer Progress Bar at top of banner
    React.createElement("div", { className: "absolute top-0 inset-x-0 h-1 bg-white/10 z-30 overflow-hidden" },
      React.createElement("div", {
        key: currentSlide,
        className: "h-full bg-gradient-to-r from-brand-gold to-yellow-300",
        style: {
          animation: "carouselProgressBar 3.5s linear forwards"
        }
      })
    ),

    // Left Navigation Arrow Button
    React.createElement("button", {
      onClick: prevSlide,
      "aria-label": "Previous Slide",
      className: "absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-brand-canvas/75 backdrop-blur-md border border-brand-border text-white hover:text-brand-gold hover:border-brand-gold transition-all duration-300 flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 cursor-pointer"
    },
      React.createElement("i", { "data-lucide": "chevron-left", className: "w-5 h-5 stroke-[2.5]" })
    ),

    // Right Navigation Arrow Button
    React.createElement("button", {
      onClick: nextSlide,
      "aria-label": "Next Slide",
      className: "absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-brand-canvas/75 backdrop-blur-md border border-brand-border text-white hover:text-brand-gold hover:border-brand-gold transition-all duration-300 flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 cursor-pointer"
    },
      React.createElement("i", { "data-lucide": "chevron-right", className: "w-5 h-5 stroke-[2.5]" })
    ),

    // Bottom Navigation Bar: Slide Dots + Centered Shop Now button
    React.createElement("div", {
      className: "absolute bottom-6 inset-x-0 z-30 flex flex-col items-center gap-4 px-4 pointer-events-none"
    },
      // Centered Shop Now CTA Button
      React.createElement("div", { className: "pointer-events-auto" },
        React.createElement("button", {
          onClick: onShopNow,
          className: "btn-gold px-9 py-4 rounded-full text-base font-bold shadow-2xl flex items-center gap-2.5 animate-btn-pop cursor-pointer hover:scale-105 active:scale-95 transition-transform"
        },
          React.createElement("span", null, "Shop Now"),
          React.createElement("i", { "data-lucide": "arrow-up-right", className: "w-4 h-4 stroke-[3]" })
        )
      ),

      // Interactive Carousel Dots
      React.createElement("div", {
        className: "flex items-center gap-2.5 bg-brand-canvas/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-brand-border/60 pointer-events-auto"
      },
        SLIDES.map((_, idx) =>
          React.createElement("button", {
            key: idx,
            onClick: (e) => {
              e.stopPropagation();
              setCurrentSlide(idx);
            },
            "aria-label": "Slide " + (idx + 1),
            className: "min-w-[44px] min-h-[44px] flex items-center justify-center p-2 cursor-pointer"
          },
            React.createElement("span", {
              className: "transition-all duration-300 rounded-full block " + (
                idx === currentSlide
                  ? "w-8 h-2 bg-brand-gold shadow-[0_0_10px_rgba(255,206,34,0.7)]"
                  : "w-2 h-2 bg-brand-sandMuted/60 hover:bg-white"
              )
            })
          )
        )
      )
    )
  );
}


// 5 Core Brand Category Slides for Hero Section
const HERO_SLIDES = [
  {
    id: 1,
    image: (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('hero-palms.jpg') : 'assets/hero/hero-palms.jpg'),
    title: "Sun-Drenched Arabian Date Palm Heritage Groves",
    fit: "cover",
    position: "center center",
    bg: "#1C1304"
  },
  {
    id: 2,
    image: (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('hero-chocolates.jpg') : 'assets/hero/hero-chocolates.jpg'),
    title: "Artisanal Chocolate and Roasted Almond Confections",
    fit: "cover",
    position: "center center",
    bg: "#1C1304"
  },
  {
    id: 3,
    image: (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('hero-seeds.jpg') : 'assets/hero/hero-seeds.jpg'),
    title: "Premium Superfood Seeds and Wholesome Nuts",
    fit: "cover",
    position: "center center",
    bg: "#FAF8F5"
  },
  {
    id: 4,
    image: (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('hero-fruits.jpg') : 'assets/hero/hero-fruits.jpg'),
    title: "Natural Sun-Dried Exotic Fruit Medley",
    fit: "cover",
    position: "center center",
    bg: "#FAF8F5"
  }
];


// ========================================================
// TESTIMONIALS SECTION
// ========================================================
function TestimonialsSection() {
  /* REPLACE WITH REAL CUSTOMER REVIEWS */
  const testimonials = [
    {
      name: "Priya Raman",
      city: "Coimbatore",
      rating: 5,
      quote: "The Medjool dates were soft and fresh. We ordered a gift box for Diwali and everyone at home loved it."
    },
    {
      name: "Arjun Mehta",
      city: "Bengaluru",
      rating: 5,
      quote: "The almonds are crunchy and clearly better quality than what we get at the local store. Packing was neat too."
    },
    {
      name: "Farah Sheikh",
      city: "Hyderabad",
      rating: 5,
      quote: "Delivery was on time and the cashews were whole, not broken. Will order again before Eid."
    },
    {
      name: "Karthik Subramanian",
      city: "Chennai",
      rating: 5,
      quote: "Good value for the price. I buy the mixed dry fruits every month for my parents."
    },
    {
      name: "Neha Kulkarni",
      city: "Mumbai",
      rating: 5,
      quote: "The gift box looked premium and reached my sister in Pune without a single damaged pack."
    },
    {
      name: "Divya Murugan",
      city: "Madurai",
      rating: 5,
      quote: "Unbelievable quality! The Kimia dates and roasted pistachios were fresh and vacuum-sealed to perfection."
    }
  ];

  // Uppercase initials generated in code from name: Priya Raman -> PR, single word -> 1 letter
  const getInitials = (fullName) => {
    if (!fullName) return "";
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return React.createElement("section", { id: "testimonials", className: "fade-in-section scroll-mt-24" },
    React.createElement("div", {
      className: "border border-dashed border-[#5A4526] rounded-[24px] md:rounded-[36px] overflow-hidden bg-[#181102] relative shadow-2xl"
    },
      // Header with Title, Subtitle, and Sunburst Pinwheel Ornament
      React.createElement("div", {
        className: "p-8 sm:p-10 md:p-12 border-b border-dashed border-[#5A4526] flex items-start justify-between relative bg-[#181102]"
      },
        React.createElement("div", { className: "space-y-3 w-full max-w-5xl pr-4" },
          React.createElement("h2", {
            className: "text-2xl sm:text-3xl md:text-4xl lg:text-[2.65rem] xl:text-[2.85rem] font-cabinet font-black text-white uppercase tracking-tight leading-[1.25] whitespace-normal lg:whitespace-nowrap"
          }, "THE AULA DATES TESTIMONIAL COLLECTION."),
          React.createElement("p", {
            className: "text-base sm:text-lg md:text-xl lg:text-[1.2rem] text-[#EBDCB9] font-satoshi leading-[1.6] max-w-4xl mt-3 font-normal"
          }, "At Aula Dates, our customers are the heartbeat of our brand. Verified reviews from families celebrating festivals, weddings, and healthy daily snacking across South India.")
        ),
        React.createElement("div", { className: "shrink-0 ml-4 hidden sm:block select-none" },
          React.createElement("img", {
            src: resolveShopifyAsset("assets/abstract-sun.svg"),
            alt: "",
            "aria-hidden": "true",
            className: "w-16 h-16 md:w-20 md:h-20 text-[#EAA352] opacity-90 drop-shadow"
          })
        )
      ),

      // Testimonial Cards Grid: Equal Heights, Stack on Mobile (grid-cols-1), Row on Desktop (md:grid-cols-2 lg:grid-cols-3)
      React.createElement("div", {
        className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
      },
        testimonials.map((t) => {
          const initials = getInitials(t.name);
          return React.createElement("div", {
            key: t.name,
            className: "testimonial-card p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r last:border-r-0 border-dashed border-[#5A4526] bg-[#181102] h-full min-h-[220px]"
          },
            // Top: 5 Stars + Quote
            React.createElement("div", { className: "space-y-4 mb-6" },
              // 5 Yellow Stars (no photos or icons)
              React.createElement("div", {
                className: "flex items-center gap-1 text-[#EAA352]",
                "aria-label": "5 out of 5 stars"
              },
                [...Array(t.rating || 5)].map((_, sIdx) =>
                  React.createElement("span", { key: sIdx, className: "text-base sm:text-lg text-yellow-400" }, "★")
                )
              ),
              // Quote text
              React.createElement("p", {
                className: "text-base sm:text-lg text-[#EBDCB9] font-satoshi leading-relaxed font-normal"
              }, `"${t.quote}"`)
            ),

            // Bottom: Initials Avatar on the left with Name and City beside it
            React.createElement("div", {
              className: "flex items-center gap-3.5 pt-4 border-t border-dashed border-[#5A4526]/50 mt-auto"
            },
              // 48px circle, background in site amber (#E8A04C), text in dark brown (#181102), font-semibold, centered, aria-hidden="true"
              React.createElement("div", {
                "aria-hidden": "true",
                className: "w-12 h-12 rounded-full bg-[#E8A04C] text-[#181102] font-semibold text-base flex items-center justify-center shrink-0 select-none shadow-sm"
              }, initials),
              // Customer Name and City beside avatar
              React.createElement("div", { className: "space-y-0.5 min-w-0" },
                React.createElement("div", { className: "text-base font-bold text-white font-satoshi truncate" }, t.name),
                React.createElement("div", { className: "text-xs text-[#A8987E] font-medium font-satoshi" }, t.city)
              )
            )
          );
        })
      )
    )
  );
}

function HomeView({ onSelectProduct, onAddToCart, onOpenProducts, onOpenQuote }) {
  const [activeTab, setActiveTab] = useState("All");
  const [faqTab, setFaqTab] = useState("All");
  const [toggledFaqs, setToggledFaqs] = useState({});
  const [heroSlide, setHeroSlide] = useState(0);

  // Auto-advance hero slides horizontally every 4.5 seconds
  useEffect(() => {
    const mediaQuery = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery && mediaQuery.matches) return;
    const timer = setInterval(() => {
      setHeroSlide(prev => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const filteredCollection = useMemo(() => {
    if (activeTab === "All") return PRODUCTS.slice(0, 6);
    if (activeTab === "Dates") return PRODUCTS.filter(p => p.category.includes("Dates")).slice(0, 6);
    if (activeTab === "Dry Fruits") return PRODUCTS.filter(p => p.category.includes("Dry Fruits") || p.category.includes("Nuts") || p.category.includes("Seeds") || p.category.includes("Berries")).slice(0, 6);
    if (activeTab === "Gift Boxes") return PRODUCTS.filter(p => p.category.includes("Gift") || p.category.includes("Festival")).slice(0, 6);
    return PRODUCTS.filter(p => p.category.includes("Chocolate") || p.category.includes("Gourmet") || p.category.includes("Others")).slice(0, 6);
  }, [activeTab]);

  return React.createElement("div", { className: "space-y-12 md:space-y-24 max-w-[1780px] 2xl:max-w-[1920px] mx-auto px-3 sm:px-12 lg:px-20 py-4 sm:py-6" },
    // --- 1. HERO SECTION ---
    React.createElement("section", { className: "fade-in-section" },
      // Unified Container matching Figma Node 577
      React.createElement("div", {
        className: "border border-dashed border-[#5A4526] rounded-[20px] sm:rounded-[36px] overflow-hidden bg-[#181102] relative shadow-2xl"
      },
        // 1A. Hero Images (Normal View inside Viewport)
        React.createElement("div", {
          className: "relative w-full overflow-hidden aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] max-h-[80dvh] group transition-colors duration-700 flex items-center justify-center bg-[#181102]"
        },
          // Normal View Hero Image (no blurred copy, no special-case hacks)
          React.createElement("img", {
            key: "hero-main-" + heroSlide,
            src: HERO_SLIDES[heroSlide].image,
            alt: HERO_SLIDES[heroSlide].title,
            loading: heroSlide === 0 ? "eager" : "lazy",
            fetchPriority: heroSlide === 0 ? "high" : "auto",
            width: 1920,
            height: 820,
            className: "w-full h-full object-cover object-center transition-all duration-700 ease-out",
            onError: (e) => {
              if (!e.currentTarget.dataset.triedFallback) {
                e.currentTarget.dataset.triedFallback = '1';
                e.currentTarget.src = (typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('hero-palms.jpg') : 'assets/hero/hero-palms.jpg');
              }
            }
          }),

          // Subtle Navigation Arrow: Left (z-20 so it stays above image and never covers product)
          React.createElement("button", {
            onClick: () => setHeroSlide(prev => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length),
            "aria-label": "Previous Hero Slide",
            className: "absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 min-w-[32px] sm:min-w-[44px] rounded-full bg-black/60 hover:bg-black/85 border border-[#5A4526] text-white flex items-center justify-center transition active:scale-90 cursor-pointer backdrop-blur-md shadow-xl hover:border-[#EAA352]"
          },
            React.createElement("span", { className: "text-lg sm:text-2xl font-bold leading-none mb-0.5" }, "‹")
          ),

          // Subtle Navigation Arrow: Right (z-20)
          React.createElement("button", {
            onClick: () => setHeroSlide(prev => (prev + 1) % HERO_SLIDES.length),
            "aria-label": "Next Hero Slide",
            className: "absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 min-w-[32px] sm:min-w-[44px] rounded-full bg-black/60 hover:bg-black/85 border border-[#5A4526] text-white flex items-center justify-center transition active:scale-90 cursor-pointer backdrop-blur-md shadow-xl hover:border-[#EAA352]"
          },
            React.createElement("span", { className: "text-lg sm:text-2xl font-bold leading-none mb-0.5" }, "›")
          ),

          // Slide indicator pills in top-right (z-20)
          React.createElement("div", {
            className: "absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-full border border-[#5A4526]/80"
          },
            HERO_SLIDES.map((_, idx) =>
              React.createElement("button", {
                key: idx,
                onClick: () => setHeroSlide(idx),
                "aria-label": "Go to slide " + (idx + 1),
                className: "p-1.5 cursor-pointer transition-all duration-300 flex items-center justify-center"
              },
                React.createElement("span", {
                  className: "rounded-full transition-all duration-300 block " + (
                    idx === heroSlide
                      ? "w-4 sm:w-6 h-1.5 bg-[#EAA352] shadow-[0_0_8px_rgba(234,163,82,0.8)]"
                      : "w-1.5 h-1.5 bg-[#EBDCB9]/40 hover:bg-white"
                  )
                })
              )
            )
          ),

          // Exact Inverted Tab Cutout Notch with Extended CTA Height (Flush Bottom, Even Top/Side Padding)
          React.createElement("div", {
            className: "absolute bottom-0 left-1/2 -translate-x-1/2 z-20 pt-2 px-2 pb-0 sm:pt-3 sm:px-3 sm:pb-0 bg-[#181102] rounded-t-xl sm:rounded-t-2xl flex items-center justify-center transition-all duration-300 shadow-2xl"
          },
            // Left Concave Inverted Corner Radius Fillet (Mobile + Desktop)
            React.createElement("svg", {
              className: "block absolute bottom-0 right-full -mr-[0.5px] w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#181102] pointer-events-none fill-current",
              shapeRendering: "geometricPrecision",
              viewBox: "0 0 24 24"
            },
              React.createElement("path", { d: "M0,24 C13.25,24 24,13.25 24,0 L24,24 Z" })
            ),

            // Right Concave Inverted Corner Radius Fillet (Mobile + Desktop)
            React.createElement("svg", {
              className: "block absolute bottom-0 left-full -ml-[0.5px] w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#181102] pointer-events-none fill-current",
              shapeRendering: "geometricPrecision",
              viewBox: "0 0 24 24"
            },
              React.createElement("path", { d: "M0,0 C0,13.25 10.75,24 24,24 L0,24 Z" })
            ),

            // Extended-Height CTA Button nested within the Cutout Tab
            React.createElement("button", {
              onClick: onOpenProducts,
              className: "bg-[#EAA352] hover:bg-[#f0ad5d] text-[#181102] font-bold px-5 py-3 sm:px-7 sm:py-4 min-h-[44px] sm:min-h-[56px] rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-base tracking-wide transition-all duration-300 active:scale-95 cursor-pointer border-0 outline-none whitespace-nowrap leading-none"
            },
              React.createElement("span", null, "Shop Now"),
              React.createElement("span", { className: "text-xs sm:text-base font-bold" }, "\u2197")
            )
          )
        ),

        // 1B. Sub-Bar Container directly under image with continuous dashed border (Figma Node 590)
        React.createElement("div", {
          id: "about-us",
          className: "border-t-0 p-4 sm:p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center bg-[#181102] scroll-mt-24"
        },
          // Left Column (6 cols): Dashed Filter Pills + 3-Line Sans Headline + Subtitle (Figma Node 591)
          React.createElement("div", { className: "lg:col-span-6 space-y-4 sm:space-y-6" },
            React.createElement("div", { className: "flex flex-wrap gap-2 sm:gap-3" },
              ["All", "Dates", "Dry Fruits", "Gift Boxes", "Others"].map(cat =>
                React.createElement("button", {
                  key: cat,
                  onClick: () => setActiveTab(cat),
                  className: "px-3 py-1.5 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-lg font-bold tracking-wide transition cursor-pointer active:scale-95 shadow-sm " + (
                    activeTab === cat
                      ? "bg-[#EBDCB9] text-[#181102] font-black shadow-md border border-[#EBDCB9]"
                      : "border border-dashed border-[#5A4526] text-[#D7C6B0] hover:text-white hover:border-[#EAA352] bg-[#181102]"
                  )
                }, cat)
              )
            ),

            // Two-Liner Modern Headline with Ample Line Height & Cabinet Grotesk Typography
            React.createElement("h2", {
              className: "font-cabinet text-white uppercase tracking-tight"
            },
              React.createElement("div", { className: "text-lg sm:text-2xl md:text-3xl lg:text-[2.2rem] xl:text-[2.6rem] font-extrabold text-white leading-[1.3] sm:leading-[1.35] tracking-tight pb-1 sm:pb-3" }, "STRAIGHT FROM THE ORCHARD"),
              React.createElement("div", { className: "text-lg sm:text-2xl md:text-3xl lg:text-[2.2rem] xl:text-[2.6rem] font-extrabold text-white leading-[1.3] sm:leading-[1.35] tracking-tight" }, "TO YOUR PANTRY")
            ),

            // Subtitle (Figma Node 604)
            React.createElement("p", {
              className: "text-base sm:text-lg md:text-xl text-[#EBDCB9] font-satoshi leading-relaxed max-w-xl mt-3 font-normal"
            }, "Wholesome dry fruits and succulent dates for healthy snacking, festive gifting, and everything in between.")
          ),

          // Right Column: 2x2 Stats Grid with Dashed Dividers (Figma Node 605)
          // The vertical dividing line starts at left-1/2, directly aligning with the center of the Shop Now cutout notch above!
          React.createElement("div", {
            className: "lg:col-span-6 grid grid-cols-2 border-t lg:border-t-0 lg:border-l border-dashed border-[#5A4526] pt-6 lg:pt-0"
          },
            // Cell 1: 3+ Years Of Experience
            React.createElement("div", {
              className: "p-4 sm:p-6 text-center border-r border-b border-dashed border-[#5A4526] space-y-1"
            },
              React.createElement("div", { className: "text-4xl sm:text-5xl lg:text-6xl font-sans font-black text-white tracking-tight" }, "3+"),
              React.createElement("div", { className: "text-sm sm:text-base text-[#D7C6B0] font-semibold" }, "Years Of Experience")
            ),

            // Cell 2: 1500+ Corporate Gifts
            React.createElement("div", {
              className: "p-4 sm:p-6 text-center border-b border-dashed border-[#5A4526] space-y-1"
            },
              React.createElement("div", { className: "text-4xl sm:text-5xl lg:text-6xl font-sans font-black text-white tracking-tight" }, "1500+"),
              React.createElement("div", { className: "text-sm sm:text-base text-[#D7C6B0] font-semibold" }, "Corporate Gifts")
            ),

            // Cell 3: 15% Cost Reduction
            React.createElement("div", {
              className: "p-4 sm:p-6 text-center border-r border-dashed border-[#5A4526] space-y-1"
            },
              React.createElement("div", { className: "text-4xl sm:text-5xl lg:text-6xl font-sans font-black text-white tracking-tight" }, "15%"),
              React.createElement("div", { className: "text-sm sm:text-base text-[#D7C6B0] font-semibold" }, "Cost Reduction")
            ),

            // Cell 4: 95% Customer Satisfaction Rate
            React.createElement("div", {
              className: "p-4 sm:p-6 text-center space-y-1"
            },
              React.createElement("div", { className: "text-4xl sm:text-5xl lg:text-6xl font-sans font-black text-white tracking-tight" }, "95%"),
              React.createElement("div", { className: "text-sm sm:text-base text-[#D7C6B0] font-semibold" }, "Customer Satisfaction Rate")
            )
          )
        )
      )
    ),

    // --- 2. WHY CHOOSE AULA ---
    React.createElement("section", { id: "why-us", className: "border border-dashed border-[#5A4526] rounded-2xl p-6 md:p-10 space-y-8 fade-in-section bg-[#181102] scroll-mt-24" },
      React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" },
        [
          {
            title: "Handpicked Quality",
            desc: "Every date at Aula is carefully sorted and inspected, so only plump, soft and naturally sweet fruit reaches your table.",
            icon: "star"
          },
          {
            title: "Orchard to Home",
            desc: "We source directly through trusted importers in Mumbai, Delhi and Surat, keeping the journey short and the flavour true.",
            icon: "shield"
          },
          {
            title: "Varieties for Every Taste",
            desc: "From caramel-rich Medjool to delicate Ajwa and creamy Golden Sukkari, there is a date for every mood and moment.",
            icon: "smile"
          },
          {
            title: "Naturally Sweet",
            desc: "No artificial sugar, no shortcuts. Just the rich, wholesome sweetness dates are known for, ideal for daily vitality.",
            icon: "sparkles"
          },
          {
            title: "Freshness Preserved",
            desc: "Advanced packaging locks in taste, texture and nutrients, ensuring every pack tastes as fresh as harvest day.",
            icon: "check-circle"
          },
          {
            title: "Gifting, Beautifully Done",
            desc: "Considered assortments, elegant boxes and a personal note make every gift of dates a gesture to remember.",
            icon: "gift"
          }
        ].map((item, idx) =>
          React.createElement("div", {
            key: idx,
            className: "p-6 md:p-8 space-y-4 border-b border-dashed border-[#5A4526] " + (
              (idx % 3 !== 2) ? "lg:border-r border-dashed border-[#5A4526] " : ""
            ) + (
              idx >= 3 ? "border-b-0 " : ""
            )
          },
            React.createElement("div", { className: "w-14 h-14 rounded-full border border-dashed border-[#5A4526] flex items-center justify-center text-[#E5A869] bg-[#1C1304]" },
              React.createElement("i", { "data-lucide": item.icon, className: "w-6 h-6 stroke-[1.8]" })
            ),
            React.createElement("h3", { className: "text-xl md:text-2xl font-sans font-bold text-white tracking-wide" }, item.title),
            React.createElement("p", { className: "text-base text-[#D7C6B0] leading-relaxed font-satoshi" }, item.desc)
          )
        )
      )
    ),

    // --- 3. FEATURED COLLECTION ---
    React.createElement("section", { className: "border border-dashed border-[#5A4526] rounded-2xl p-6 md:p-10 space-y-8 relative overflow-hidden bg-[#181102] fade-in-section" },
      React.createElement(CornerSunburst, { className: "absolute top-0 right-0 w-36 h-36 md:w-44 md:h-44 text-[#D7C6B0]/50 pointer-events-none select-none" }),

      // Header row: Heading on left, View All ↗ on right
      React.createElement("div", { className: "flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 w-full" },
        React.createElement("h2", {
          className: "text-xl sm:text-3xl md:text-4xl font-cabinet font-black text-white tracking-wide uppercase leading-[1.25]"
        }, "WANNA SEE ALL COLLECTION?"),
        React.createElement("button", {
          type: "button",
          onClick: onOpenProducts,
          className: "shrink-0 whitespace-nowrap min-h-[44px] px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[#1A1100] border border-[#382605] hover:border-brand-gold hover:text-brand-gold text-white font-satoshi text-xs sm:text-base font-bold flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer shadow-sm"
        },
          React.createElement("span", null, "View All"),
          React.createElement("span", { className: "text-xs sm:text-sm font-bold" }, "↗")
        )
      ),

      // 3-column product grid matching user request
      React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8" },
        filteredCollection.slice(0, 6).map(prod => {
          const categoryLabel = prod.category.includes("Dates")
            ? "Dates"
            : (prod.category.includes("Gift")
                ? "Gift Boxes"
                : (prod.category.includes("Chocolate") ? "Chocolates" : "Dry Fruits"));
          return React.createElement("div", {
            key: prod.id,
            className: "flex flex-col space-y-3.5 group"
          },
            // Top White Rounded Container matching Image 1
            React.createElement("div", {
              onClick: () => onSelectProduct(prod.id),
              className: "relative w-full aspect-[4/3] rounded-[28px] sm:rounded-[32px] overflow-hidden cursor-pointer flex items-center justify-center bg-white p-4 sm:p-5 shadow-sm hover:shadow-xl transition-all duration-300"
            },
              React.createElement("img", {
                src: resolveShopifyAsset(prod.image),
                alt: prod.name,
                width: 500,
                height: 375,
                loading: "lazy",
                className: "w-auto h-auto max-h-[80%] max-w-[82%] object-contain object-center scale-100 group-hover:scale-105 transition-transform duration-500",
                onError: (e) => {
                  e.currentTarget.onerror = null;
                  const fallback = typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('medjool-dates.jpg') : '';
                  e.currentTarget.src = fallback || (typeof resolveShopifyAsset === "function" ? resolveShopifyAsset("medjool-dates.png") : "assets/products/medjool-dates.png");
                }
              })
            ),

            // Sub-bar directly below image: Category pill on left, Shop Now ↗ on right
            React.createElement("div", { className: "flex items-center justify-between gap-2 pt-1" },
              React.createElement("span", {
                className: "px-3.5 py-1.5 rounded-xl bg-[#1A1100] border border-[#382605] text-xs font-semibold text-[#AE9B84] shadow-sm whitespace-nowrap min-h-[38px] flex items-center"
              }, categoryLabel),
              React.createElement("button", {
                type: "button",
                onClick: () => onSelectProduct(prod.id),
                className: "min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-[#1A1100] border border-[#382605] hover:bg-[#FFCE22] hover:text-[#181102] hover:border-[#FFCE22] transition text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
              },
                React.createElement("span", null, "Shop Now"),
                React.createElement("span", { className: "text-xs font-bold" }, "↗")
              )
            ),

            // Title in Cabinet Grotesk
            React.createElement("h3", {
              onClick: () => onSelectProduct(prod.id),
              className: "text-xl sm:text-2xl font-cabinet font-bold text-white hover:text-brand-gold cursor-pointer transition tracking-normal mt-1 leading-snug line-clamp-1"
            }, prod.name),

            // Metadata row: Type and Price matching Image 1
            React.createElement("div", {
              className: "flex items-center justify-between text-sm sm:text-base text-[#AE9B84] font-satoshi pt-0.5"
            },
              React.createElement("span", { className: "truncate max-w-[55%]" },
                React.createElement("span", { className: "text-[#AE9B84]" }, "Type • "),
                React.createElement("span", { className: "text-white/90" }, prod.tagline || prod.description)
              ),
              React.createElement("span", { className: "shrink-0 ml-auto" },
                React.createElement("span", { className: "text-[#AE9B84]" }, "Price • "),
                React.createElement("span", { className: "font-cabinet font-bold text-white tracking-[0.02em]" },
                  prod.category === "Imported Chocolates & Gourmet" ? "₹" + prod.price : "₹" + prod.price
                )
              )
            )
          );
        })
      )
    ),

    // --- 3B. TESTIMONIALS SECTION ---
    React.createElement(TestimonialsSection, null),

    // --- 4. FAQS ---
    React.createElement("section", { id: "faqs", className: "border border-dashed border-[#5A4526] rounded-2xl p-6 md:p-10 space-y-8 relative overflow-hidden bg-[#181102] fade-in-section scroll-mt-24" },
      React.createElement(CornerSunburst, { className: "absolute top-0 right-0 w-36 h-36 md:w-44 md:h-44 text-[#D7C6B0]/50 pointer-events-none" }),

      React.createElement("div", { className: "space-y-4 w-full max-w-5xl" },
        React.createElement("h2", {
          className: "font-cabinet font-extrabold text-xl sm:text-3xl md:text-4xl lg:text-[2.65rem] text-white uppercase tracking-wide leading-[1.25] lg:whitespace-nowrap"
        }, "HAVE QUESTIONS? WE HAVE ANSWERS."),
        // Working Category Toggle CTA Tabs
        React.createElement("div", { className: "flex flex-wrap gap-2 pt-2" },
          ["All", "Ordering", "Shipping", "Returns", "Support"].map(cat =>
            React.createElement("button", {
              key: cat,
              type: "button",
              onClick: () => setFaqTab(cat),
              className: "px-4 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-base font-bold tracking-wide transition cursor-pointer select-none active:scale-95 shadow-sm whitespace-nowrap min-h-[40px] sm:min-h-[44px] flex items-center justify-center " + (
                faqTab === cat
                  ? "bg-[#D7C6B0] text-[#181102] font-black shadow-md border border-[#D7C6B0]"
                  : "border border-dashed border-[#5A4526] text-[#D7C6B0] hover:text-white hover:border-[#EAA352] bg-[#181102]"
              )
            }, cat)
          )
        )
      ),

      // Interactive FAQ Accordion Grid with Toggle CTA
      React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2" },
        [
          { cat: "Ordering", q: "How can I place an order on Aula", a: "Ordering is easy. Browse our dates and dry fruits, add your favourites to the cart, and proceed to checkout. Follow the prompts to enter your details and complete your purchase." },
          { cat: "Ordering", q: "Can I modify or cancel my order after placing it?", a: "Once an order is confirmed and packed, changes or cancellations may not be possible. Please review your order carefully before completing the purchase." },
          { cat: "Shipping", q: "What payment methods do you accept?", a: "We accept credit/debit cards, net banking, UPI and select digital wallets via Razorpay. Choose the option that suits you best at checkout." },
          { cat: "Returns", q: "How do I initiate a return?", a: "If your pack arrives damaged or isn't as expected, contact us with your order details and a photo. Our team will guide you through the resolution process." },
          { cat: "Shipping", q: "How can I track my order?", a: "Once your order is dispatched, you'll receive tracking details by email or SMS. Use them to follow your package until it arrives." },
          { cat: "Returns", q: "Do you offer exchanges for products?", a: "Because dates and dry fruits are food items, we don't offer direct exchanges. If something isn't right, please reach out and we'll make it right." },
          { cat: "Support", q: "How do I contact customer support 24/7?", a: "You can reach us anytime via WhatsApp at +91 93601 71909 or email us at auladates@gmail.com for instant assistance." },
          { cat: "Support", q: "Do you offer customized corporate gifting boxes?", a: "Yes! We specialize in bespoke gold-foiled luxury boxes, company logos, custom wax seals, and personalized gift notes for corporate celebrations." }
        ]
        .filter(item => faqTab === "All" || item.cat === faqTab)
        .map((faq, idx, arr) => {
          const isOpen = toggledFaqs[faq.q] !== undefined ? toggledFaqs[faq.q] : true;
          return React.createElement("div", {
            key: faq.q,
            onClick: () => setToggledFaqs(prev => ({ ...prev, [faq.q]: !isOpen })),
            className: "p-6 md:p-8 space-y-3 border-b border-dashed border-[#5A4526] cursor-pointer hover:bg-white/[0.02] transition " + (
              (idx % 2 === 0) ? "md:border-r border-dashed border-[#5A4526] " : ""
            ) + (
              idx >= arr.length - 2 ? "border-b-0 " : ""
            )
          },
            React.createElement("div", { className: "flex items-start justify-between gap-4" },
              React.createElement("h3", { className: "text-base md:text-lg font-semibold text-white tracking-wide flex-1" }, faq.q),
              React.createElement("span", {
                className: "text-[#E5A869] text-lg font-mono font-bold shrink-0 transition-transform duration-200 " + (isOpen ? "rotate-45" : "rotate-0")
              }, "+")
            ),
            isOpen && React.createElement("p", {
              className: "text-sm sm:text-base text-[#D7C6B0] leading-relaxed sm:leading-[1.75] font-satoshi animate-fade-in"
            }, faq.a)
          );
        })
      )
    ),

    // --- 5. CONTACT INFORMATION ---
    React.createElement("section", { className: "border border-dashed border-[#5A4526] rounded-2xl p-6 md:p-10 space-y-8 relative overflow-hidden bg-[#181102] fade-in-section" },
      React.createElement(CornerSunburst, { className: "absolute top-0 right-0 w-36 h-36 md:w-44 md:h-44 text-[#D7C6B0]/50 pointer-events-none" }),

      React.createElement("div", { className: "space-y-2 w-full max-w-5xl" },
        React.createElement("h2", {
          className: "font-cabinet font-extrabold text-xl sm:text-3xl md:text-4xl lg:text-[2.65rem] text-white uppercase tracking-wide leading-[1.25] lg:whitespace-nowrap"
        }, "YOUR PARTNER IN GOOD TASTE."),
        React.createElement("p", { className: "text-sm md:text-base text-[#A8987E]" },
          "24/7 Assistance for Seamless Shopping and Unmatched Customer Satisfaction."
        )
      ),

      React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-dashed border-[#5A4526]" },
        [
          { label: "Email", val: "auladates@gmail.com", href: "mailto:auladates@gmail.com", icon: "mail" },
          { label: "Phone", val: "+91 93601 71909", href: "tel:+919360171909", icon: "phone" },
          { label: "Location", val: "Erode, Tamilnadu", href: "https://www.google.com/maps/dir//AULA+Dates+%26+Dry+Fruits,+48+PPD+Towers+Chinnamuthu+Main+St,+Nasiyanur+Rd,+opposite+Suryoday+Small+Finance+Bank,+Edayankattuvalasu,+Erode,+Tamil+Nadu+638011/@11.3454725,77.7108679,13z/data=!4m8!4m7!1m0!1m5!1m1!1s0x3ba96f0a705de0c9:0xf44248d212a2ced8!2m2!1d77.7155142!2d11.3414211?entry=ttu&g_ep=EgoyMDI2MTExNS4wIKXMDSoASAFQAw%3D%3D", icon: "map-pin", isExternal: true }
        ].map((c, idx) =>
          React.createElement("div", {
            key: idx,
            className: "p-6 rounded-2xl border border-dashed border-[#5A4526] bg-[#1C1304] text-center space-y-4"
          },
            React.createElement("div", { className: "w-14 h-14 mx-auto rounded-full border border-dashed border-[#5A4526] flex items-center justify-center text-[#E5A869]" },
              c.icon === "mail"
                ? React.createElement("svg", { className: "w-6 h-6 stroke-[1.8] text-[#E5A869]", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
                    React.createElement("rect", { width: "20", height: "16", x: "2", y: "4", rx: "2" }),
                    React.createElement("path", { d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" })
                  )
                : c.icon === "phone"
                  ? React.createElement("svg", { className: "w-6 h-6 stroke-[1.8] text-[#E5A869]", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
                      React.createElement("path", { d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" })
                    )
                  : React.createElement("svg", { className: "w-6 h-6 stroke-[1.8] text-[#E5A869]", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
                      React.createElement("path", { d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" }),
                      React.createElement("circle", { cx: "12", cy: "10", r: "3" })
                    )
            ),
            React.createElement("div", { className: "text-base sm:text-lg font-bold text-white" }, c.label),
            React.createElement("a", {
              href: c.href,
              target: c.isExternal ? "_blank" : undefined,
              rel: c.isExternal ? "noopener noreferrer" : undefined,
              className: "inline-block px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl text-sm sm:text-base font-semibold bg-[#140E02] border border-[#5A4526] text-[#EBDCB9] hover:border-[#EAA352] transition truncate max-w-full shadow-sm"
            }, c.val)
          )
        )
      )
    ),

    // --- 6. RETURN & CANCELLATION POLICIES ---
    React.createElement("section", { className: "space-y-6 fade-in-section" },
      React.createElement("div", { className: "border border-dashed border-[#5A4526] rounded-2xl p-6 sm:p-8 md:p-10 space-y-6 sm:space-y-8 bg-[#181102]" },
        React.createElement("div", { className: "policy-header-row flex flex-col md:flex-row md:items-center justify-between gap-4" },
          React.createElement("h3", { className: "text-xl sm:text-2xl md:text-3xl font-serif font-bold uppercase tracking-wider text-white leading-tight" }, "RETURN POLICY"),
          React.createElement("button", {
            onClick: onOpenQuote,
            className: "px-5 py-2 sm:px-6 sm:py-2.5 rounded-xl text-sm sm:text-base font-bold border border-[#5A4526] bg-[#181102] text-[#EBDCB9] hover:border-[#EAA352] hover:text-white transition flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm w-fit min-h-[44px] min-w-[44px] shrink-0"
          },
            React.createElement("span", null, "Read Return Policy"),
            React.createElement("span", { className: "text-sm sm:text-base font-bold" }, "\u2197")
          )
        ),
        React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-6 border-t border-dashed border-[#5A4526]" },
          [
            { title: "Eligibility", desc: "Items must be unused, with tags attached, and returned within 30 days of delivery.", icon: "shield" },
            { title: "Process", desc: "Initiate returns through our Return Center for a smooth and efficient process.", icon: "box" },
            { title: "Refund", desc: "Expect a refund to your original payment method within 7-10 business days.", icon: "credit-card" }
          ].map((item, idx) =>
            React.createElement("div", { key: idx, className: "flex items-start gap-4 sm:gap-5" },
              React.createElement("div", { className: "w-14 h-14 rounded-full border border-dashed border-[#5A4526] flex items-center justify-center text-[#EAA352] shrink-0 bg-[#1C1304] shadow-sm" },
                React.createElement("i", { "data-lucide": item.icon, className: "w-6 h-6 stroke-[1.8]" })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("h4", { className: "text-base sm:text-lg font-bold text-white tracking-normal" }, item.title),
                React.createElement("p", { className: "text-sm sm:text-base text-[#D7C6B0] font-satoshi leading-relaxed sm:leading-[1.75]" }, item.desc)
              )
            )
          )
        )
      ),

      React.createElement("div", { className: "border border-dashed border-[#5A4526] rounded-2xl p-6 sm:p-8 md:p-10 space-y-6 sm:space-y-8 bg-[#181102]" },
        React.createElement("div", { className: "policy-header-row flex flex-col md:flex-row md:items-center justify-between gap-4" },
          React.createElement("h3", { className: "text-xl sm:text-2xl md:text-3xl font-serif font-bold uppercase tracking-wider text-white leading-tight" }, "CANCELLATION POLICY"),
          React.createElement("button", {
            onClick: onOpenQuote,
            className: "px-5 py-2 sm:px-6 sm:py-2.5 rounded-xl text-sm sm:text-base font-bold border border-[#5A4526] bg-[#181102] text-[#EBDCB9] hover:border-[#EAA352] hover:text-white transition flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm w-fit min-h-[44px] min-w-[44px] shrink-0"
          },
            React.createElement("span", null, "Read Cancellation Policy"),
            React.createElement("span", { className: "text-sm sm:text-base font-bold" }, "\u2197")
          )
        ),
        React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-6 border-t border-dashed border-[#5A4526]" },
          [
            { title: "Cancellation Window", desc: "Orders can be canceled within 24 hours of placement for a full refund.", icon: "clock" },
            { title: "Cancellation Process", desc: "Visit our Order Management section to cancel your order effortlessly.", icon: "file-text" },
            { title: "Refund Timeline", desc: "Refunds for canceled orders are processed within 5-7 business days.", icon: "banknote" }
          ].map((item, idx) =>
            React.createElement("div", { key: idx, className: "flex items-start gap-4 sm:gap-5" },
              React.createElement("div", { className: "w-14 h-14 rounded-full border border-dashed border-[#5A4526] flex items-center justify-center text-[#EAA352] shrink-0 bg-[#1C1304] shadow-sm" },
                React.createElement("i", { "data-lucide": item.icon, className: "w-6 h-6 stroke-[1.8]" })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("h4", { className: "text-base sm:text-lg font-bold text-white tracking-normal" }, item.title),
                React.createElement("p", { className: "text-sm sm:text-base text-[#D7C6B0] font-satoshi leading-relaxed sm:leading-[1.75]" }, item.desc)
              )
            )
          )
        )
      )
    ),

    // --- 7. MARQUEE RIBBON ---
    React.createElement(MarqueeRibbon, null)
  );
}

// ========================================================
// 3. PRODUCTS CATALOG VIEW (SCREEN 3 - FIGMA FRAME 2 / NODE 915)
// ========================================================
function ProductsCatalogView({ onSelectProduct, onAddToCart, onOpenQuote, initialFilter = "All", onFilterChange }) {
  const [filter, setFilter] = useState(initialFilter || "All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setFilter(initialFilter || "All");
  }, [initialFilter]);

  const applyFilter = (cat) => {
    setFilter(cat);
    if (typeof onFilterChange === "function") onFilterChange(cat);
  };

  const filtered = useMemo(() => {
    return PRODUCTS.filter(p => {
      const matchCat = filter === "All" || p.category === filter;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                          p.tagline.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [filter, search]);

  return React.createElement("div", { className: "space-y-16 max-w-[1780px] 2xl:max-w-[1920px] mx-auto px-6 sm:px-12 lg:px-20 py-8" },
    // Header section
    React.createElement("div", { className: "figma-section p-8 md:p-12 space-y-6 relative overflow-hidden fade-in-section" },
      React.createElement(CornerSunburst, { className: "absolute top-0 right-0 w-36 h-36 md:w-44 md:h-44 text-[#D7C6B0]/50 pointer-events-none select-none" }),
      React.createElement("div", { className: "flex items-start justify-between gap-6 relative z-10" },
        React.createElement("div", { className: "space-y-2 flex-1 min-w-0" },
          React.createElement("h1", { className: "text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-cabinet font-black text-white uppercase tracking-tight leading-tight" },
            "ELEVATE YOUR TABLE WITH OUR LATEST COLLECTION"
          ),
          React.createElement("p", { className: "text-base sm:text-lg md:text-xl text-[#D7C6B0] font-satoshi leading-relaxed sm:leading-[1.75] mt-2 font-medium" },
            "Explore our complete orchard range: handpicked Medjool, rare Ajwa, creamy Sukkari, slow-roasted nuts, and handcrafted gift chests."
          )
        )
      ),

      // Filters Bar + Search (4 Pills on Top Row + 3 Pills Centered Below on Tablet/Desktop, Responsive on Mobile)
      React.createElement("div", { className: "flex flex-col gap-4 pt-5 border-t border-brand-border/80 relative z-10 w-full" },
        // Top Row: 4 Category Pills
        React.createElement("div", { className: "w-full grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-3.5" },
          ["All", "Dates", "Dry Fruits & Nuts", "Figs & Raisins"].map(cat =>
            React.createElement("button", {
              key: cat,
              onClick: () => applyFilter(cat),
              className: "px-3 py-2.5 md:px-5 md:py-3 rounded-full text-[11px] sm:text-xs md:text-sm lg:text-[15px] font-bold uppercase tracking-wider transition cursor-pointer active:scale-95 shadow-sm whitespace-nowrap min-h-[42px] md:min-h-[48px] flex items-center justify-center " + (
                filter === cat
                  ? "bg-brand-gold text-brand-canvas font-black shadow-md"
                  : "bg-brand-card text-[#D7C6B0] border border-brand-border hover:text-white hover:border-[#EAA352]"
              )
            }, cat)
          )
        ),
        // Second Row: 3 Category Pills (Centered & Balanced on Tablet/Desktop)
        React.createElement("div", { className: "w-full md:max-w-4xl md:mx-auto grid grid-cols-1 sm:grid-cols-3 gap-2.5 md:gap-3.5" },
          ["Superfood Seeds", "Dried Berries & Fruits", "Imported Chocolates"].map(cat =>
            React.createElement("button", {
              key: cat,
              onClick: () => applyFilter(cat),
              className: "px-3 py-2.5 md:px-5 md:py-3 rounded-full text-[11px] sm:text-xs md:text-sm lg:text-[15px] font-bold uppercase tracking-wider transition cursor-pointer active:scale-95 shadow-sm whitespace-nowrap min-h-[42px] md:min-h-[48px] flex items-center justify-center " + (
                filter === cat
                  ? "bg-brand-gold text-brand-canvas font-black shadow-md"
                  : "bg-brand-card text-[#D7C6B0] border border-brand-border hover:text-white hover:border-[#EAA352]"
              )
            }, cat)
          )
        ),
        // Search Bar
        React.createElement("div", { className: "relative w-full md:max-w-xl md:mx-auto flex items-center pt-1" },
          React.createElement("input", {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search dates, nuts, chocolates, gifts...",
            className: "w-full pl-5 pr-12 py-2.5 md:py-3 min-h-[44px] md:min-h-[48px] rounded-full bg-[#1C1304] border border-[#5A4526] text-white text-xs sm:text-sm md:text-base font-medium placeholder-[#C4B59E] focus:outline-none focus:border-[#EAA352] transition shadow-sm font-satoshi leading-normal"
          }),
          React.createElement("i", { "data-lucide": "search", className: "w-4 h-4 sm:w-5 sm:h-5 text-[#EAA352] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none stroke-[2]" })
        )
      )
    ),

    // 12 Product Cards Grid (3x4)
    React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" },
      filtered.map(prod =>
        React.createElement(FigmaProductCard, {
          key: prod.id,
          product: prod,
          onSelect: () => onSelectProduct(prod.id),
          onAddToCart: () => onAddToCart(prod)
        })
      )
    )
  );
}

// ========================================================
// 4. PRODUCT DETAIL VIEW (SCREEN 4 - FIGMA FRAME 3 / NODE 1656)
// ========================================================
function ProductDetailView({ product, onAddToCart, onOpenCart, onSelectProduct, onBack }) {
  if (!product) return null;

  const hasFlavours = Boolean(product.flavours && Array.isArray(product.flavours) && product.flavours.length > 0);
  const safeFlavours = hasFlavours ? product.flavours : [];

  const fallbackWeights = [
    { label: "250 g", priceMultiplier: 0.25 },
    { label: "500 g", priceMultiplier: 0.5 },
    { label: "1 kg", priceMultiplier: 1.0 }
  ];
  const safeWeights = (product.weights && Array.isArray(product.weights) && product.weights.length > 0)
    ? product.weights
    : fallbackWeights;

  const [selectedFlavour, setSelectedFlavour] = useState(hasFlavours ? safeFlavours[0] : null);
  const [selectedWeight, setSelectedWeight] = useState(safeWeights[0] || fallbackWeights[0]);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const nextHasFlavours = Boolean(product.flavours && Array.isArray(product.flavours) && product.flavours.length > 0);
    setSelectedFlavour(nextHasFlavours ? product.flavours[0] : null);
    const nextWeights = (product.weights && Array.isArray(product.weights) && product.weights.length > 0)
      ? product.weights
      : fallbackWeights;
    setSelectedWeight(nextWeights[0] || fallbackWeights[0]);
    setQuantity(1);
  }, [product.id]);

  const currentPrice = useMemo(() => {
    if (hasFlavours && selectedFlavour) {
      return selectedFlavour.price;
    }
    const mult = (selectedWeight && selectedWeight.priceMultiplier) ? selectedWeight.priceMultiplier : 1;
    return Math.round((product.price || 0) * mult * 100) / 100;
  }, [product, selectedWeight, hasFlavours, selectedFlavour]);

  const activeVariantLabel = hasFlavours && selectedFlavour ? selectedFlavour.label : selectedWeight.label;
  const activeShowcaseImage = hasFlavours && selectedFlavour ? selectedFlavour.image : product.image;

  const handleAdd = () => {
    setIsAdding(true);
    onAddToCart(product, activeVariantLabel, quantity);
    setTimeout(() => setIsAdding(false), 600);
  };

  const handleShopNow = () => {
    onAddToCart(product, activeVariantLabel, quantity);
    onOpenCart();
  };

  return React.createElement("div", {
    className: "space-y-10 max-w-[1780px] 2xl:max-w-[1920px] mx-auto px-6 sm:px-12 lg:px-20 py-8 fade-in-section"
  },
    // Back to Collection Link
    React.createElement("button", {
      onClick: onBack,
      className: "text-sm font-bold font-satoshi text-[#D7C6B0] hover:text-[#EAA352] flex items-center gap-2 transition cursor-pointer select-none"
    },
      React.createElement("span", { className: "text-lg leading-none" }, "←"),
      React.createElement("span", null, "Back to Products")
    ),

    // Unified Outer Container with Dashed Border (Figma Images 1 & 2)
    React.createElement("div", {
      className: "border border-dashed border-[#5A4526] rounded-[24px] md:rounded-[36px] bg-[#181102] overflow-hidden p-6 sm:p-10 md:p-14 space-y-10 shadow-2xl relative"
    },
      // 1. Top Bar Header: Title, Subtitle, Stock Badge + 2 Action CTAs (Image 1)
      React.createElement("div", {
        className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-b border-dashed border-[#5A4526] pb-8"
      },
        // Left: Product Name, Tagline & Stock
        React.createElement("div", { className: "space-y-2" },
          React.createElement("h1", {
            className: "text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-cabinet font-extrabold text-white uppercase tracking-tight"
          }, product.name),
          React.createElement("div", { className: "flex items-center gap-3 flex-wrap" },
            React.createElement("p", { className: "text-base sm:text-lg text-[#D7C6B0] font-satoshi font-medium" }, product.tagline),
            React.createElement("span", {
              className: "bg-emerald-950/80 border border-emerald-500/50 text-emerald-400 font-semibold px-3 py-0.5 rounded-full text-xs font-satoshi"
            }, "In stock")
          )
        ),

        // Right: 2 Action CTA Buttons (Add To Cart + Shop Now)
        React.createElement("div", { className: "w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3 flex-shrink-0" },
          React.createElement("button", {
            onClick: handleAdd,
            className: "bg-[#181102] hover:bg-[#221703] text-white border border-[#5A4526] px-4 sm:px-6 py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
          },
            React.createElement("svg", { className: "w-4 h-4 fill-current shrink-0", viewBox: "0 0 24 24" },
              React.createElement("path", { d: "M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" })
            ),
            React.createElement("span", null, isAdding ? "Added! ✓" : "Add To Cart")
          ),
          React.createElement("button", {
            onClick: handleShopNow,
            className: "bg-[#EBDCB9] hover:bg-[#dfceaa] text-[#181102] px-4 sm:px-6 py-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition active:scale-95 shadow-md cursor-pointer whitespace-nowrap"
          },
            React.createElement("svg", { className: "w-4 h-4 fill-current shrink-0", viewBox: "0 0 24 24" },
              React.createElement("path", { d: "M19 6h-2c0-2.76-2.24-5-5-5S7 3.24 7 6H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-7-3c1.66 0 3 1.34 3 3H9c0-1.66 1.34-3 3-3zm7 17H5V8h14v12z" })
            ),
            React.createElement("span", null, "Shop Now")
          )
        )
      ),

      // 2. Main Product Showcase (Updates dynamically when clicking flavour pills)
      React.createElement("div", {
        className: "relative w-full h-[360px] sm:h-[460px] md:h-[540px] rounded-2xl md:rounded-3xl overflow-hidden flex items-center justify-center bg-white p-6 sm:p-12 shadow-sm border border-[#E5DEC9]"
      },
        React.createElement("img", {
          key: activeShowcaseImage,
          src: resolveShopifyAsset(activeShowcaseImage),
          alt: product.name + (hasFlavours && selectedFlavour ? (" - " + selectedFlavour.label) : ""),
          className: "w-auto h-auto max-h-[90%] max-w-[90%] object-contain object-center"
        }),
        // Rating pill in top-right
        React.createElement("div", {
          className: "absolute top-5 right-5 bg-black/85 text-white backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[#5A4526] flex items-center gap-2 text-xs sm:text-sm font-satoshi font-semibold shadow-lg"
        },
          React.createElement("span", { className: "text-sm text-yellow-400" }, "★"),
          React.createElement("span", null, product.rating || 4.9)
        )
      ),

      // Variant / Flavour or Pack Selector Options (Responsive Non-Wrapping Pills)
      hasFlavours
        ? React.createElement("div", { className: "space-y-2.5 pt-3" },
            React.createElement("div", { className: "text-xs font-mono uppercase tracking-widest text-[#A8987E] whitespace-nowrap" },
              "Choose a Flavour: ",
              React.createElement("span", { className: "text-[#EAA352] font-bold ml-1" }, selectedFlavour ? selectedFlavour.label : "")
            ),
            React.createElement("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3" },
              safeFlavours.map(f =>
                React.createElement("button", {
                  key: f.label,
                  type: "button",
                  onClick: () => setSelectedFlavour(f),
                  className: "py-2.5 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-center transition cursor-pointer whitespace-nowrap flex items-center justify-center " + (
                    selectedFlavour && selectedFlavour.label === f.label
                      ? "bg-[#EAA352] text-[#181102] font-black shadow-md border border-[#EAA352]"
                      : "border border-dashed border-[#5A4526] text-[#D7C6B0] hover:text-white hover:border-[#EAA352] bg-[#201502]"
                  )
                }, f.label)
              )
            )
          )
        : React.createElement("div", { className: "space-y-2.5 pt-3" },
            React.createElement("div", { className: "text-xs font-mono uppercase tracking-widest text-[#A8987E] whitespace-nowrap" }, "Select Pack:"),
            React.createElement("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3" },
              safeWeights.map(w =>
                React.createElement("button", {
                  key: w.label,
                  type: "button",
                  onClick: () => setSelectedWeight(w),
                  className: "py-2.5 px-4 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-center transition cursor-pointer whitespace-nowrap flex items-center justify-center " + (
                    selectedWeight.label === w.label
                      ? "bg-[#EAA352] text-[#181102] font-black shadow-md border border-[#EAA352]"
                      : "border border-dashed border-[#5A4526] text-[#D7C6B0] hover:text-white hover:border-[#EAA352] bg-[#201502]"
                  )
                }, w.label)
              )
            )
          ),

      // 3. Specifications & Details Grid (Image 2)
      React.createElement("div", {
        className: "grid grid-cols-1 lg:grid-cols-12 border-t border-dashed border-[#5A4526] pt-10 gap-10 lg:gap-14"
      },
        // Left Column (6 cols): Origin, Quality & Care + Origin & Heritage + Taste & Texture + Platter Accent
        React.createElement("div", { className: "lg:col-span-6 space-y-8" },
          React.createElement("h2", {
            className: "text-2xl sm:text-3xl font-cabinet font-bold text-white tracking-wide"
          }, "Origin, Quality & Care"),

          React.createElement("div", { className: "space-y-3" },
            React.createElement("h3", {
              className: "text-base sm:text-lg font-bold font-satoshi text-[#EBDCB9]"
            }, "Origin & Heritage"),
            React.createElement("p", {
              className: "text-sm sm:text-base font-satoshi text-[#D7C6B0] leading-relaxed"
            }, (hasFlavours
              ? product.description
              : ("Grown in sun-drenched date palm orchards and handpicked at peak ripeness. Each " + (product.name.replace(/\([^\)]+\)/, "").trim()) + " is sorted by hand, so only plump, soft pieces reach you.")
            ) + " Includes delivery charges*.")
          ),

          React.createElement("div", { className: "space-y-3" },
            React.createElement("h3", {
              className: "text-base sm:text-lg font-bold font-satoshi text-[#EBDCB9]"
            }, "Taste & Texture"),
            React.createElement("p", {
              className: "text-sm sm:text-base font-satoshi text-[#D7C6B0] leading-relaxed"
            }, product.tasteTexture || "Rich, caramel-like sweetness with a soft, melt-in-the-mouth bite. A generous centrepiece for sharing.")
          )
        ),

        // Right Column (6 cols): Features, Price & Storage & Care
        React.createElement("div", {
          className: "lg:col-span-6 space-y-8 lg:border-l border-dashed border-[#5A4526] lg:pl-10 lg:pt-0 pt-6 border-t lg:border-t-0"
        },
          // Features Section
          React.createElement("div", { className: "space-y-4" },
            React.createElement("h2", {
              className: "text-2xl sm:text-3xl font-cabinet font-bold text-white tracking-wide"
            }, "Features"),
            React.createElement("ul", { className: "space-y-2.5 font-satoshi text-sm sm:text-base text-[#D7C6B0]" },
              (hasFlavours && product.features && product.features.length > 0 ? product.features : [
                "Plump, soft dates with natural caramel sweetness",
                "Handpicked and multi-stage quality checked",
                "No artificial sugar, no preservatives",
                "Advanced packaging that extends shelf life",
                "FSSAI certified for safety and purity",
                "Ideal for snacking, desserts, gifting and festive tables"
              ]).map((feat, i) =>
                React.createElement("li", { key: i, className: "flex items-start gap-2.5" },
                  React.createElement("span", { className: "text-[#EAA352] font-bold" }, "•"),
                  React.createElement("span", null, feat)
                )
              )
            )
          ),

          // Price Section
          React.createElement("div", { className: "space-y-3 pt-4 border-t border-dashed border-[#5A4526]" },
            React.createElement("h3", {
              className: "text-sm font-mono uppercase tracking-wider text-[#A8987E]"
            }, "Price"),
            React.createElement("div", { className: "flex items-center justify-between gap-4 flex-wrap" },
              React.createElement("div", { className: "flex items-baseline gap-2" },
                React.createElement("span", {
                  className: "text-3xl sm:text-4xl font-cabinet font-extrabold text-white"
                }, formatInr(currentPrice)),
                React.createElement("span", {
                  className: "text-xs sm:text-sm font-satoshi text-[#A8987E]"
                }, "( MRP incl. of all taxes • Includes delivery charges* )")
              ),
              React.createElement("button", {
                onClick: handleAdd,
                className: "w-full sm:w-auto bg-[#201502] hover:bg-[#281b03] text-white border border-[#5A4526] px-6 py-3 min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 transition whitespace-nowrap"
              },
                React.createElement("svg", { className: "w-4 h-4 fill-current", viewBox: "0 0 24 24" },
                  React.createElement("path", { d: "M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" })
                ),
                React.createElement("span", null, isAdding ? "Added to Cart! ✓" : "Add To Cart")
              )
            )
          ),

          // Storage & Care Section
          React.createElement("div", { className: "space-y-3 pt-4 border-t border-dashed border-[#5A4526]" },
            React.createElement("h3", {
              className: "text-sm font-mono uppercase tracking-wider text-[#A8987E]"
            }, "Storage & Care"),
            React.createElement("div", { className: "space-y-2.5" },
              hasFlavours && product.storage
                ? React.createElement("div", {
                    className: "bg-[#201502] border border-[#5A4526] text-[#D7C6B0] px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium w-fit shadow-sm"
                  }, product.storage)
                : [
                    React.createElement("div", {
                      key: "s1",
                      className: "bg-[#201502] border border-[#5A4526] text-[#D7C6B0] px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium w-fit shadow-sm"
                    }, "Store in a cool, dry place in the airtight pack."),
                    React.createElement("div", {
                      key: "s2",
                      className: "bg-[#201502] border border-[#5A4526] text-[#D7C6B0] px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium w-fit shadow-sm"
                    }, "Refrigerate after opening to keep them soft and fresh for longer.")
                  ]
            )
          )
        )
      )
    )
  );
}

// ========================================================
// 5. SHOPPING CART VIEW (SCREEN 5 - FIGMA FRAME 4 / NODE 2142)
// ========================================================
function CartView({ cart, onUpdateQty, onRemove, onContinueShopping, onProceedCheckout }) {
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoMessage, setPromoMessage] = useState("");

  const subtotal = useMemo(() => {
    return Math.round(cart.reduce((sum, item) => sum + (item.price * item.qty), 0) * 100) / 100;
  }, [cart]);

  const discount = promoApplied ? Math.round(subtotal * 0.20 * 100) / 100 : 0;
  const FREE_DELIVERY_THRESHOLD = 1500;
  const qualifiesForFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const amountLeftForFree = Math.max(0, Math.round((FREE_DELIVERY_THRESHOLD - subtotal) * 100) / 100);
  const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setPromoApplied(false);
      setPromoMessage("Enter a promo code (verified at checkout).");
      return;
    }
    if (code === "AULA20") {
      setPromoApplied(true);
      setPromoMessage("AULA20 preview applied (final discount verified at checkout).");
    } else {
      setPromoApplied(false);
      setPromoMessage("Code will be verified at checkout if valid.");
    }
  };

  return React.createElement("div", { className: "space-y-12 max-w-[1780px] 2xl:max-w-[1920px] mx-auto px-6 sm:px-12 lg:px-20 py-8" },
    React.createElement("div", { className: "figma-section p-8 md:p-12 space-y-4 fade-in-section" },
      React.createElement("h1", { className: "text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-cabinet text-white uppercase leading-[1.15] md:leading-[1.18] tracking-tight" },
        "SHOPPING CART"
      ),
      React.createElement("div", { className: "flex items-center gap-2 text-xs sm:text-sm font-satoshi text-emerald-400 bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20 w-fit flex-wrap" },
        React.createElement("i", { "data-lucide": "truck", className: "w-4 h-4 shrink-0" }),
        React.createElement("span", null,
          qualifiesForFreeDelivery
            ? "Free Delivery unlocked! (Available on purchases above ₹1,500)"
            : (subtotal > 0
                ? "Free Delivery is available on purchases above ₹1,500 — add " + formatInr(amountLeftForFree) + " more to unlock!"
                : "Free Delivery is available on purchases above ₹1,500!")
        )
      )
    ),

    React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-10 items-start" },
      // Left: Cart items list (Node 2154)
      React.createElement("div", { className: "lg:col-span-8 space-y-4" },
        cart.length === 0 ? React.createElement("div", { className: "figma-section p-12 text-center space-y-4" },
          React.createElement("i", { "data-lucide": "shopping-bag", className: "w-12 h-12 text-brand-sandMuted mx-auto" }),
          React.createElement("p", { className: "text-brand-sand font-satoshi" }, "Your basket is empty. Add royal orchard dates to begin."),
          React.createElement("button", { onClick: onContinueShopping, className: "btn-gold px-6 py-2.5 rounded-full text-xs font-bold" }, "Browse Catalog")
        ) : cart.map((item, idx) =>
          React.createElement("div", {
            key: `${item.product.id}-${item.weight}-${idx}`,
            className: "figma-section p-5 flex flex-col sm:flex-row items-center justify-between gap-5 f-card"
          },
            React.createElement("div", { className: "flex items-center gap-4 w-full sm:w-auto" },
              React.createElement("img", {
                src: resolveShopifyAsset(item.product.image),
                alt: item.product.name,
                className: "w-20 h-20 rounded-xl object-contain border border-[#E5DEC9] bg-white p-1 shrink-0",
                onError: (e) => {
                  e.currentTarget.onerror = null;
                  const fallback = typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('medjool-dates.jpg') : '';
                  e.currentTarget.src = fallback || (typeof resolveShopifyAsset === "function" ? resolveShopifyAsset("medjool-dates.png") : "assets/products/medjool-dates.png");
                }
              }),
              React.createElement("div", { className: "space-y-1 min-w-0" },
                React.createElement("h3", { className: "font-cabinet text-lg text-white tracking-wide" }, item.product.name),
                React.createElement("div", { className: "text-xs font-satoshi text-brand-sandMuted" }, `Weight: ${item.weight}`),
                React.createElement("div", { className: "text-sm font-bold font-cabinet text-brand-gold" }, formatInr(item.price))
              )
            ),

            React.createElement("div", { className: "flex items-center justify-between w-full sm:w-auto gap-6" },
              React.createElement("div", { className: "flex items-center border border-brand-border rounded-full bg-brand-surface px-3 py-1" },
                React.createElement("button", {
                  onClick: () => onUpdateQty(idx, -1),
                  className: "w-7 h-7 text-brand-sand hover:text-white flex items-center justify-center font-bold"
                }, "−"),
                React.createElement("span", { className: "w-8 text-center font-satoshi font-bold text-xs" }, item.qty),
                React.createElement("button", {
                  onClick: () => onUpdateQty(idx, 1),
                  className: "w-7 h-7 text-brand-sand hover:text-white flex items-center justify-center font-bold"
                }, "+")
              ),

              React.createElement("div", { className: "text-right font-cabinet text-lg font-bold text-white min-w-[80px]" },
                formatInr(item.price * item.qty)
              ),

              React.createElement("button", {
                onClick: () => onRemove(idx),
                className: "p-2 rounded-full text-brand-sandMuted hover:text-red-400 hover:bg-red-500/10 transition"
              },
                React.createElement("i", { "data-lucide": "trash-2", className: "w-4 h-4" })
              )
            )
          )
        )
      ),

      // Right: Order Summary (Node 2198)
      React.createElement("div", { className: "lg:col-span-4 figma-section p-7 space-y-6 sticky top-20" },
        React.createElement("h2", { className: "text-lg sm:text-xl font-cabinet text-white tracking-wide uppercase border-b border-brand-border pb-3 whitespace-nowrap" },
          "ORDER SUMMARY"
        ),

        React.createElement("div", { className: "space-y-3 text-sm font-satoshi" },
          React.createElement("div", { className: "flex justify-between text-brand-sand" },
            React.createElement("span", null, "Subtotal"),
            React.createElement("span", { className: "font-bold text-white" }, formatInr(subtotal))
          ),
          promoApplied && React.createElement("div", { className: "flex justify-between text-emerald-400" },
            React.createElement("span", null, "Promo Preview (AULA20)"),
            React.createElement("span", { className: "font-bold" }, "-" + formatInr(discount))
          ),
          React.createElement("div", { className: "flex justify-between gap-2 text-brand-sand" },
            React.createElement("span", null, "Shipping"),
            React.createElement("span", {
              className: "font-bold text-right " + (qualifiesForFreeDelivery ? "text-emerald-400" : "text-[#D7C6B0] text-xs")
            }, qualifiesForFreeDelivery ? "FREE" : "Free above ₹1,500")
          ),
          React.createElement("div", { className: "flex justify-between text-lg font-bold text-brand-gold pt-3 border-t border-brand-border font-cabinet" },
            React.createElement("span", null, "Total Payable"),
            React.createElement("span", null, formatInr(total))
          )
        ),

        // Promo Code
        React.createElement("div", { className: "space-y-2" },
          React.createElement("div", { className: "flex gap-2" },
            React.createElement("input", {
              type: "text",
              value: promoCode,
              onChange: (e) => setPromoCode(e.target.value),
              placeholder: "Promo code (optional)",
              className: "flex-1 px-4 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-white text-xs placeholder-brand-sandMuted uppercase font-satoshi focus:outline-none focus:border-brand-gold"
            }),
            React.createElement("button", {
              type: "button",
              onClick: handleApplyPromo,
              className: "px-4 py-2.5 rounded-xl bg-brand-card border border-brand-border text-xs font-bold text-brand-gold hover:bg-brand-surface font-satoshi cursor-pointer"
            }, "Apply")
          ),
          promoMessage && React.createElement("p", { className: "text-[11px] font-satoshi text-brand-sandMuted" }, promoMessage)
        ),

        React.createElement("button", {
          disabled: cart.length === 0,
          onClick: onProceedCheckout,
          type: "button", id: "proceed-to-checkout-btn", style: { background: "linear-gradient(135deg, #FFD54F 0%, #FFB300 50%, #FFA000 100%)", color: "#1C1304", border: "2px solid #FFE082", boxShadow: "0 10px 25px -5px rgba(255, 179, 0, 0.5), 0 0 15px rgba(255, 213, 79, 0.4)", cursor: cart.length === 0 ? "not-allowed" : "pointer" }, className: "w-full py-3.5 sm:py-4 px-4 sm:px-6 rounded-full font-bold text-xs min-[360px]:text-sm sm:text-base flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
        },
          React.createElement("span", null, "Proceed to Checkout"),
          React.createElement("i", { "data-lucide": "arrow-right", className: "w-4 h-4 stroke-[3]" })
        ),

      )
    )
  );
}

// ========================================================
// 6. PRODUCT CARD COMPONENT
// ========================================================
function FigmaProductCard({ product, onSelect, onAddToCart }) {
  const [isCtaFading, setIsCtaFading] = useState(false);

  const handleCtaClick = (e) => {
    e.stopPropagation();
    setIsCtaFading(true);
    onAddToCart();
    setTimeout(() => setIsCtaFading(false), 700);
  };

  const categoryLabel = product.category.includes("Dates")
    ? "Dates"
    : (product.category.includes("Gift")
        ? "Gift Boxes"
        : (product.category.includes("Chocolate") ? "Chocolates" : "Dry Fruits"));

  return React.createElement("div", {
    className: "bg-brand-card border border-brand-border rounded-2xl sm:rounded-3xl p-4 sm:p-5 f-card flex flex-col justify-between h-full transition duration-300 hover:border-[#EAA352]/60 hover:shadow-2xl"
  },
    React.createElement("div", { className: "space-y-3.5 flex-1 flex flex-col" },
      // Top image container: White rounded background container with smooth corners matching Image 1
      React.createElement("div", {
        onClick: onSelect,
        className: "relative w-full h-[220px] sm:h-[260px] rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer group flex items-center justify-center bg-white border border-[#E5DEC9] p-4 sm:p-5 shadow-sm"
      },
        // Top-right rating badge
        React.createElement("div", {
          className: "absolute top-2.5 right-2.5 bg-[#181102]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-[#5A4526] flex items-center gap-1.5 text-xs font-satoshi font-semibold text-brand-gold shadow-md z-10 select-none"
        },
          React.createElement("span", { className: "text-yellow-400 text-xs" }, "★"),
          React.createElement("span", null, product.rating || 4.9)
        ),

        // Product Image (Centered with Zoom-Out Containment)
        React.createElement("img", {
          src: resolveShopifyAsset(product.image),
          alt: product.name,
          width: 500,
          height: 500,
          loading: "lazy",
          className: "card-img w-auto h-auto max-h-[80%] max-w-[82%] object-contain object-center scale-100 group-hover:scale-105 transition-transform duration-500",
          onError: (e) => {
            e.currentTarget.onerror = null;
            const fallback = typeof resolveShopifyAsset === 'function' ? resolveShopifyAsset('medjool-dates.jpg') : '';
            e.currentTarget.src = fallback || (typeof resolveShopifyAsset === "function" ? resolveShopifyAsset("medjool-dates.png") : "assets/products/medjool-dates.png");
          }
        })
      ),

      // Sub-bar directly below image matching Image 1: Category pill on left, Shop Now ↗ on right
      React.createElement("div", { className: "flex items-center justify-between gap-2 pt-1" },
        React.createElement("span", {
          className: "px-3 py-1.5 rounded-lg bg-[#201502] border border-[#5A4526] text-xs font-semibold text-[#D7C6B0] shadow-sm whitespace-nowrap min-h-[36px] flex items-center"
        }, categoryLabel),
        React.createElement("button", {
          type: "button",
          onClick: onSelect,
          className: "min-h-[44px] min-w-[44px] px-4 py-2 rounded-lg bg-[#201502] border border-[#5A4526] hover:bg-[#EAA352] hover:text-[#181102] hover:border-[#EAA352] transition text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
        },
          React.createElement("span", null, "Shop Now"),
          React.createElement("span", { className: "text-xs font-bold" }, "↗")
        )
      ),

      // Title in Cabinet Grotesk
      React.createElement("h3", {
        onClick: onSelect,
        className: "text-lg sm:text-xl md:text-2xl font-cabinet font-black text-white hover:text-brand-gold cursor-pointer transition tracking-normal mt-1 leading-snug line-clamp-2 min-h-[3.25rem] flex items-center"
      }, product.name),

      // Metadata row: Type and Price matching Image 1
      React.createElement("div", {
        className: "flex items-center justify-between text-xs text-brand-sandMuted font-satoshi border-t border-brand-border/60 pt-3 mt-auto"
      },
        React.createElement("div", { className: "truncate mr-2 font-satoshi max-w-[60%]" },
          React.createElement("span", { className: "font-semibold text-brand-sand" }, "Type • "),
          React.createElement("span", null, product.tagline || product.description)
        ),
        React.createElement("div", {
          className: "shrink-0 ml-auto font-satoshi text-xs sm:text-sm text-brand-sandMuted"
        },
          React.createElement("span", { className: "text-brand-sandMuted" }, "Price • "),
          React.createElement("span", { className: "font-cabinet font-bold text-white tracking-[0.02em]" },
            product.name.includes("Date Bites") ? `₹${product.price} / 250g` : (product.category.includes("Imported Chocolates") ? `₹${product.price}` : `₹${product.price} / kg`)
          )
        )
      )
    ),

    // Bottom Center-Fixed "Add to Cart" CTA Button (Min 44px tap target)
    React.createElement("div", { className: "pt-4 w-full" },
      React.createElement("button", {
        type: "button",
        onClick: handleCtaClick,
        className: "min-h-[44px] w-full py-2.5 sm:py-3 px-4 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold border border-[#5A4526] bg-[#181102] text-[#EBDCB9] hover:bg-[#EAA352] hover:text-[#181102] hover:border-[#EAA352] transition-all duration-300 flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 shadow-md " + (
          isCtaFading ? "bg-[#EAA352] text-[#181102] scale-95" : ""
        )
      },
        // Outline Shopping Bag SVG matching Image 6
        React.createElement("svg", {
          viewBox: "0 0 24 24",
          width: "17",
          height: "17",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "2",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          className: "shrink-0 " + (isCtaFading ? "text-[#181102]" : "text-brand-gold")
        },
          React.createElement("path", { d: "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" }),
          React.createElement("line", { x1: "3", y1: "6", x2: "21", y2: "6" }),
          React.createElement("path", { d: "M16 10a4 4 0 0 1-8 0" })
        ),
        React.createElement("span", { className: "whitespace-nowrap tracking-wide font-bold" },
          isCtaFading ? "Added to Cart! ✓" : "Add to Cart"
        )
      )
    )
  );
}


// ========================================================
// CUSTOMER ACCOUNT & ONBOARDING PORTAL (5 SCREENS)
// ========================================================
function createDefaultAvatarDataUrl(firstName, lastName) {
  const initials = ((firstName || 'A')[0] + (lastName ? lastName[0] : '')).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#EAA352"/>
        <stop offset="100%" stop-color="#B97324"/>
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="28" fill="url(#g)"/>
    <circle cx="80" cy="58" r="24" fill="#181102" opacity="0.16"/>
    <text x="80" y="94" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="54" fill="#181102">${initials}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function resizeProfileImage(file, onDone) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const size = 180;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      onDone(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}


// ========================================================
// PREMIUM SHIMMER LOADING SKELETONS (ALL VIEWS)
// ========================================================
if (typeof document !== 'undefined' && !document.getElementById('aula-skeleton-style')) {
  const st = document.createElement('style');
  st.id = 'aula-skeleton-style';
  st.textContent = `@keyframes aulaSkeletonShimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } } .aula-skeleton { background: linear-gradient(90deg, #221705 25%, #38270D 50%, #221705 75%); background-size: 200% 100%; animation: aulaSkeletonShimmer 1.35s ease-in-out infinite; }`;
  document.head.appendChild(st);
}

function SkeletonBox({ className = "" }) {
  return React.createElement("div", { className: "aula-skeleton rounded-xl " + className });
}

function PageSkeleton({ view }) {
  if (view === "products") {
    return React.createElement("div", { className: "max-w-[1600px] mx-auto px-4 sm:px-10 lg:px-16 py-10 space-y-8" },
      React.createElement("div", { className: "flex flex-wrap gap-3" },
        [1,2,3,4,5,6].map(i => React.createElement(SkeletonBox, { key: i, className: "h-10 w-28 rounded-full" }))
      ),
      React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" },
        [1,2,3,4,5,6,7,8].map(i =>
          React.createElement("div", { key: i, className: "rounded-3xl border border-[#3D2E16] bg-[#181102] p-5 space-y-4" },
            React.createElement(SkeletonBox, { className: "h-52 w-full rounded-2xl" }),
            React.createElement("div", { className: "flex justify-between" },
              React.createElement(SkeletonBox, { className: "h-6 w-24 rounded-full" }),
              React.createElement(SkeletonBox, { className: "h-6 w-20 rounded-full" })
            ),
            React.createElement(SkeletonBox, { className: "h-6 w-3/4" }),
            React.createElement(SkeletonBox, { className: "h-11 w-full rounded-xl" })
          )
        )
      )
    );
  }

  if (view === "detail") {
    return React.createElement("div", { className: "max-w-7xl mx-auto px-4 sm:px-10 py-10 space-y-8" },
      React.createElement(SkeletonBox, { className: "h-5 w-32" }),
      React.createElement("div", { className: "rounded-3xl border border-dashed border-[#5A4526] bg-[#181102] p-8 space-y-8" },
        React.createElement("div", { className: "flex flex-col sm:flex-row justify-between gap-4" },
          React.createElement("div", { className: "space-y-3 flex-1" },
            React.createElement(SkeletonBox, { className: "h-10 w-2/3" }),
            React.createElement(SkeletonBox, { className: "h-5 w-1/2" })
          ),
          React.createElement("div", { className: "flex gap-3" },
            React.createElement(SkeletonBox, { className: "h-12 w-32" }),
            React.createElement(SkeletonBox, { className: "h-12 w-32" })
          )
        ),
        React.createElement(SkeletonBox, { className: "h-[380px] w-full rounded-3xl" }),
        React.createElement("div", { className: "flex gap-3" },
          [1,2,3,4].map(i => React.createElement(SkeletonBox, { key: i, className: "h-10 w-20" }))
        )
      )
    );
  }

  if (view === "cart") {
    return React.createElement("div", { className: "max-w-6xl mx-auto px-4 sm:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8" },
      React.createElement("div", { className: "lg:col-span-8 space-y-4" },
        [1,2,3].map(i => React.createElement(SkeletonBox, { key: i, className: "h-28 w-full rounded-2xl" }))
      ),
      React.createElement("div", { className: "lg:col-span-4" },
        React.createElement(SkeletonBox, { className: "h-80 w-full rounded-2xl" })
      )
    );
  }

  if (view === "account") {
    return React.createElement("div", { className: "max-w-[1400px] mx-auto px-4 sm:px-10 lg:px-16 py-10 sm:py-14 space-y-8" },
      React.createElement("div", { className: "space-y-3" },
        React.createElement(SkeletonBox, { className: "h-4 w-28" }),
        React.createElement(SkeletonBox, { className: "h-10 w-80" }),
        React.createElement(SkeletonBox, { className: "h-5 w-96" })
      ),
      React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-8" },
        React.createElement("div", { className: "lg:col-span-3" },
          React.createElement(SkeletonBox, { className: "h-96 w-full rounded-2xl" })
        ),
        React.createElement("div", { className: "lg:col-span-9 space-y-6" },
          React.createElement(SkeletonBox, { className: "h-32 w-full rounded-2xl" }),
          React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-5" },
            [1,2,3].map(i => React.createElement(SkeletonBox, { key: i, className: "h-28 w-full rounded-2xl" }))
          ),
          React.createElement(SkeletonBox, { className: "h-56 w-full rounded-2xl" })
        )
      )
    );
  }

  // Default Home Skeleton
  return React.createElement("div", { className: "max-w-[1780px] mx-auto px-4 sm:px-12 lg:px-20 py-10 space-y-12" },
    React.createElement(SkeletonBox, { className: "h-[380px] sm:h-[460px] w-full rounded-3xl" }),
    React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" },
      [1,2,3,4].map(i => React.createElement(SkeletonBox, { key: i, className: "h-72 w-full rounded-3xl" }))
    )
  );
}

function AccountPortalView({
  accountUser,
  accountTab,
  setAccountTab,
  onLoginSuccess,
  onUpdateAccount,
  onSignOut,
  orders,
  onOpenQuote,
  onNavigate
}) {
  const [email, setEmail] = useState(accountUser ? accountUser.email : "");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [fullName, setFullName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [signupAvatar, setSignupAvatar] = useState("");
  const [authError, setAuthError] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStep, setForgotStep] = useState(1); // 1 = enter email, 2 = verify code & set new password
  const [forgotCodeInput, setForgotCodeInput] = useState("");
  const [forgotSentCode, setForgotSentCode] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotConfirmPass, setForgotConfirmPass] = useState("");
  const [forgotSending, setForgotSending] = useState(false);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState("");
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [notifyDone, setNotifyDone] = useState(false);

  const switchAccountTab = (nextTab) => {
    setIsTabLoading(true);
    setAccountTab(nextTab);
    setTimeout(() => setIsTabLoading(false), 180);
  };

  // Account Details form state
  const [firstName, setFirstName] = useState(accountUser ? accountUser.firstName : "Sarah");
  const [lastName, setLastName] = useState(accountUser ? accountUser.lastName : "Ahmed");
  const [detailEmail, setDetailEmail] = useState(accountUser ? accountUser.email : "");
  const [detailPhone, setDetailPhone] = useState(accountUser ? accountUser.phone : "");
  const [detailAddress, setDetailAddress] = useState(accountUser ? accountUser.address : "");
  const [detailAvatar, setDetailAvatar] = useState(accountUser ? accountUser.avatar : "");
  const [currPass, setCurrPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [inboxOptIn, setInboxOptIn] = useState(accountUser ? !!accountUser.newsletterOptIn : true);
  const [saveFeedback, setSaveFeedback] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(orders && orders[0] ? orders[0].id : "AUL-10428");

  useEffect(() => {
    if (accountUser) {
      setFirstName(accountUser.firstName || "");
      setLastName(accountUser.lastName || "");
      setDetailEmail(accountUser.email || "");
      setDetailPhone(accountUser.phone || "");
      setDetailAddress(accountUser.address || "");
      setDetailAvatar(accountUser.avatar || "");
      setInboxOptIn(accountUser.newsletterOptIn !== false);
    }
  }, [accountUser]);

  const activeOrder = (orders || []).find(o => o.id === selectedOrderId) || (orders && orders[0]) || {
    id: "AUL-10428",
    placedOn: "18 Jun 2025",
    total: 1850,
    status: "On the way",
    itemsCount: 2,
    eta: "Sunday, 22 June",
    carrier: "Aramex",
    trackingNumber: "3489217604",
    productName: "Medjool Dates",
    productSub: "Premium selection • 500 g",
    productImage: "assets/products/medjool-dates.jpg",
    productQty: 2
  };

  const handleSignInSubmit = (e) => {
    e.preventDefault();
    setAuthError("");
    if (!email.trim() || !password.trim()) {
      setAuthError("Please enter your email address and password.");
      return;
    }
    const localPart = email.split("@")[0] || "Guest";
    const guessedFirst = localPart.split(".")[0].replace(/[^a-zA-Z]/g, "") || "Sarah";
    const formattedFirst = guessedFirst.charAt(0).toUpperCase() + guessedFirst.slice(1);
    const userObj = {
      firstName: formattedFirst,
      lastName: "Ahmed",
      email: email.trim(),
      phone: "+91 93601 71909",
      address: "48 PPD Towers, Chinnamuthu Main St, Erode, Tamil Nadu 638011",
      avatar: createDefaultAvatarDataUrl(formattedFirst, "A"),
      memberSince: "June 2025",
      newsletterOptIn: true
    };
    onLoginSuccess(userObj);
    setAccountTab("overview");
  };

  const handleSignUpSubmit = (e) => {
    e.preventDefault();
    setAuthError("");
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setAuthError("Please enter your full name, email, and an 8+ character password.");
      return;
    }
    const parts = fullName.trim().split(/\s+/);
    const fName = parts[0] || "Member";
    const lName = parts.slice(1).join(" ") || "";
    const userObj = {
      firstName: fName,
      lastName: lName,
      email: email.trim(),
      phone: phoneInput.trim() || "+91 93601 71909",
      address: "Erode, Tamil Nadu",
      avatar: signupAvatar || createDefaultAvatarDataUrl(fName, lName),
      memberSince: new Date().toLocaleString("en-US", { month: "long", year: "numeric" }),
      newsletterOptIn: true
    };
    onLoginSuccess(userObj);
    setAccountTab("overview");
  };

  const handleSaveDetails = (e) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (newPass && newPass !== confirmPass) {
      setSaveFeedback("New passwords do not match.");
      return;
    }
    const updated = {
      ...(accountUser || {}),
      firstName: firstName.trim() || "Member",
      lastName: lastName.trim(),
      email: detailEmail.trim(),
      phone: detailPhone.trim(),
      address: detailAddress.trim(),
      avatar: detailAvatar || createDefaultAvatarDataUrl(firstName.trim() || "M", lastName.trim()),
      newsletterOptIn: inboxOptIn
    };
    onUpdateAccount(updated);
    setCurrPass("");
    setNewPass("");
    setConfirmPass("");
    setSaveFeedback("Your account details have been saved.");
    setTimeout(() => setSaveFeedback(""), 3500);
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setAuthError("");
    const targetMail = (forgotEmail || email || "").trim();
    if (!targetMail || !targetMail.includes("@")) {
      setAuthError("Please enter a valid email address to receive your reset code.");
      return;
    }
    setForgotSending(true);
    try {
      const resp = await fetch("/api/account/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetMail })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        setForgotSentCode(data.code || "482910");
        setForgotStep(2);
      } else {
        setAuthError(data.message || "Could not send reset code.");
      }
    } catch (err) {
      // Offline / static Shopify fallback
      setForgotSentCode(String(Math.floor(100000 + Math.random() * 900000)));
      setForgotStep(2);
    } finally {
      setForgotSending(false);
    }
  };

  const handleCompletePasswordReset = async (e) => {
    e.preventDefault();
    setAuthError("");
    if (forgotCodeInput.trim() !== forgotSentCode) {
      setAuthError("Verification code does not match. Please check the code sent to " + forgotEmail + ".");
      return;
    }
    if (!forgotNewPass || forgotNewPass.length < 8) {
      setAuthError("New password must be at least 8 characters.");
      return;
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setAuthError("Passwords do not match.");
      return;
    }
    try {
      await fetch("/api/account/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim(), code: forgotCodeInput.trim(), newPassword: forgotNewPass })
      });
    } catch (err) {}
    setEmail(forgotEmail.trim());
    setForgotSuccessMsg("Password updated for " + forgotEmail.trim() + ". You can now sign in.");
    setForgotStep(1);
    setForgotCodeInput("");
    setForgotNewPass("");
    setForgotConfirmPass("");
    switchAccountTab("signin");
  };

  const PromoBanner = ({ heading, body }) =>
    React.createElement("div", {
      className: "w-full rounded-2xl bg-[#FCECD0] text-[#181102] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md"
    },
      React.createElement("div", { className: "space-y-1.5" },
        React.createElement("div", { className: "text-[11px] font-mono uppercase tracking-[0.14em] text-[#5A4526] font-semibold" }, "COMING SOON / MEMBER EXCLUSIVE"),
        React.createElement("h3", { className: "font-cabinet font-extrabold text-xl sm:text-2xl text-[#181102] tracking-tight" }, heading),
        React.createElement("p", { className: "text-xs sm:text-sm text-[#5A4526]" }, body)
      ),
      React.createElement("button", {
        type: "button",
        onClick: () => setNotifyDone(true),
        className: "px-6 py-2.5 rounded-xl border border-[#5A4526]/40 text-xs sm:text-sm font-bold text-[#181102] hover:bg-[#181102] hover:text-[#FCECD0] transition cursor-pointer shrink-0"
      }, notifyDone ? "Subscribed ✓" : "Notify me")
    );

  // ========================================================
  // UNAUTHENTICATED VIEWS: SIGN IN & CREATE ACCOUNT
  // ========================================================
  if (isTabLoading) {
    return React.createElement(PageSkeleton, { view: "account" });
  }

  if (!accountUser || accountTab === "signin" || accountTab === "signup" || accountTab === "forgot") {
    const isSignup = accountTab === "signup";
    const isForgot = accountTab === "forgot";
    return React.createElement("div", { className: "max-w-[1400px] mx-auto px-4 sm:px-10 lg:px-16 py-10 sm:py-14 space-y-10" },
      React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch" },
        // Left Feature Photo Card
        React.createElement("div", { className: "lg:col-span-5 rounded-2xl overflow-hidden bg-[#241907] border border-[#3D2E16] flex flex-col shadow-xl" },
          React.createElement("div", { className: "h-64 sm:h-72 w-full overflow-hidden" },
            React.createElement("img", {
              src: resolveShopifyAsset("assets/hero-orchard.jpg"),
              alt: "Royal Medjool Dates",
              className: "w-full h-full object-cover"
            })
          ),
          React.createElement("div", { className: "p-7 sm:p-9 space-y-3 flex-1 flex flex-col justify-center" },
            React.createElement("div", { className: "text-[11px] font-mono uppercase tracking-[0.14em] text-[#A8987E]" }, "GOODNESS, BEAUTIFULLY SHARED"),
            React.createElement("h2", { className: "font-cabinet font-extrabold text-2xl sm:text-3xl text-white leading-tight uppercase tracking-tight" },
              isForgot ? "Back to the good things, safely." : (isSignup ? "Make room for something special." : "Welcome back to the good things.")
            ),
            React.createElement("p", { className: "text-sm text-[#A8987E] leading-relaxed" },
              "Premium dates, thoughtful gifts and little moments of abundance. All in one place."
            )
          )
        ),

        // Right Auth Form
        React.createElement("div", { className: "lg:col-span-7 flex flex-col justify-center py-2 sm:px-4" },
          React.createElement("div", { className: "max-w-lg w-full mx-auto space-y-6" },
            React.createElement("div", { className: "space-y-2" },
              React.createElement("div", { className: "text-[11px] font-mono uppercase tracking-[0.14em] text-[#A8987E]" }, "YOUR AULA ACCOUNT"),
              React.createElement("h1", { className: "font-cabinet font-extrabold text-3xl sm:text-4xl text-white uppercase tracking-tight" },
                isForgot ? "Reset your password." : (isSignup ? "Join the Aula family." : "A sweeter welcome.")
              ),
              React.createElement("p", { className: "text-sm text-[#A8987E]" },
                isForgot
                  ? "Enter your email ID to receive a verification code and set a new password."
                  : (isSignup
                    ? "Create an account for a more personal shopping experience."
                    : "Sign in to track your orders and revisit your favourites.")
              )
            ),

            forgotSuccessMsg && React.createElement("div", {
              className: "p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
            }, forgotSuccessMsg),

            authError && React.createElement("div", {
              className: "p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium"
            }, authError),

            isForgot ? (
              forgotStep === 1 ? React.createElement("form", { onSubmit: handleSendResetCode, className: "space-y-4" },
                React.createElement("div", { className: "space-y-1.5" },
                  React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Email address"),
                  React.createElement("input", {
                    type: "email",
                    required: true,
                    value: forgotEmail,
                    onChange: (e) => setForgotEmail(e.target.value),
                    placeholder: "you@example.com",
                    className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  })
                ),
                React.createElement("button", {
                  type: "submit",
                  disabled: forgotSending,
                  className: "w-full py-3.5 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] font-bold text-sm transition shadow-md cursor-pointer"
                }, forgotSending ? "Sending code..." : "Send reset code to email"),
                React.createElement("div", { className: "text-center text-xs text-[#A8987E] pt-1" },
                  "Remembered your password? ",
                  React.createElement("button", {
                    type: "button",
                    onClick: () => { setAuthError(""); switchAccountTab("signin"); },
                    className: "text-[#EAA352] hover:text-white font-bold cursor-pointer"
                  }, "Back to Sign in")
                )
              ) : React.createElement("form", { onSubmit: handleCompletePasswordReset, className: "space-y-4" },
                React.createElement("div", { className: "p-3.5 rounded-xl bg-[#241907] border border-[#EAA352]/50 space-y-1.5" },
                  React.createElement("div", { className: "text-xs font-bold text-[#FCECD0]" }, "Verification code dispatched to " + forgotEmail),
                  React.createElement("div", { className: "text-[11px] text-[#A8987E]" },
                    "Demo verification code: ",
                    React.createElement("span", { className: "font-mono font-bold text-[#EAA352]" }, forgotSentCode),
                    " • ",
                    React.createElement("a", {
                      href: "mailto:" + encodeURIComponent(forgotEmail) + "?subject=" + encodeURIComponent("Aula Account Password Reset Code") + "&body=" + encodeURIComponent("Your Aula password reset verification code is: " + forgotSentCode),
                      className: "underline text-[#FCECD0] hover:text-[#EAA352]"
                    }, "Open in Mail App")
                  )
                ),
                React.createElement("div", { className: "space-y-1.5" },
                  React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "6-digit verification code"),
                  React.createElement("input", {
                    type: "text",
                    required: true,
                    value: forgotCodeInput,
                    onChange: (e) => setForgotCodeInput(e.target.value),
                    placeholder: "Enter 6-digit code",
                    className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm font-mono tracking-widest placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  })
                ),
                React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4" },
                  React.createElement("div", { className: "space-y-1.5" },
                    React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "New password"),
                    React.createElement("input", {
                      type: "password",
                      required: true,
                      value: forgotNewPass,
                      onChange: (e) => setForgotNewPass(e.target.value),
                      placeholder: "8+ characters",
                      className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                    })
                  ),
                  React.createElement("div", { className: "space-y-1.5" },
                    React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Confirm password"),
                    React.createElement("input", {
                      type: "password",
                      required: true,
                      value: forgotConfirmPass,
                      onChange: (e) => setForgotConfirmPass(e.target.value),
                      placeholder: "Re-enter password",
                      className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                    })
                  )
                ),
                React.createElement("button", {
                  type: "submit",
                  className: "w-full py-3.5 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] font-bold text-sm transition shadow-md cursor-pointer"
                }, "Reset password & Continue"),
                React.createElement("div", { className: "text-center text-xs text-[#A8987E] pt-1" },
                  React.createElement("button", {
                    type: "button",
                    onClick: () => { setForgotStep(1); setAuthError(""); },
                    className: "text-[#EAA352] hover:text-white font-bold cursor-pointer"
                  }, "Use a different email")
                )
              )
            ) : isSignup ? React.createElement("form", { onSubmit: handleSignUpSubmit, className: "space-y-4" },
              // Profile Photo Uploader during Onboarding
              React.createElement("div", { className: "flex items-center gap-4 p-3 rounded-xl bg-[#241907] border border-[#3D2E16]" },
                React.createElement("div", { className: "w-12 h-12 rounded-xl overflow-hidden bg-[#181102] border border-[#5A4526] flex items-center justify-center shrink-0" },
                  signupAvatar
                    ? React.createElement("img", { src: signupAvatar, alt: "Profile Preview", className: "w-full h-full object-cover" })
                    : React.createElement("span", { className: "text-[#EAA352] text-xs font-bold" }, "Photo")
                ),
                React.createElement("div", { className: "flex-1 min-w-0" },
                  React.createElement("div", { className: "text-xs font-bold text-white" }, "Profile photo (optional)"),
                  React.createElement("div", { className: "text-[11px] text-[#A8987E]" }, "Appears in the top header once onboarded")
                ),
                React.createElement("label", {
                  className: "px-3.5 py-2 rounded-lg bg-[#FCECD0] text-[#181102] text-xs font-bold cursor-pointer hover:bg-[#EBDCB9] transition shrink-0"
                },
                  signupAvatar ? "Change" : "Upload",
                  React.createElement("input", {
                    type: "file",
                    accept: "image/*",
                    className: "hidden",
                    onChange: (e) => resizeProfileImage(e.target.files[0], (url) => setSignupAvatar(url))
                  })
                )
              ),

              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Full name"),
                React.createElement("input", {
                  type: "text",
                  required: true,
                  value: fullName,
                  onChange: (e) => setFullName(e.target.value),
                  placeholder: "Your full name",
                  className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                })
              ),

              React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4" },
                React.createElement("div", { className: "space-y-1.5" },
                  React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Email address"),
                  React.createElement("input", {
                    type: "email",
                    required: true,
                    value: email,
                    onChange: (e) => setEmail(e.target.value),
                    placeholder: "you@example.com",
                    className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  })
                ),
                React.createElement("div", { className: "space-y-1.5" },
                  React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Phone number"),
                  React.createElement("input", {
                    type: "tel",
                    value: phoneInput,
                    onChange: (e) => setPhoneInput(e.target.value),
                    placeholder: "+91 93601 71909",
                    className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  })
                )
              ),

              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Password"),
                React.createElement("div", { className: "relative" },
                  React.createElement("input", {
                    type: showPass ? "text" : "password",
                    required: true,
                    value: password,
                    onChange: (e) => setPassword(e.target.value),
                    placeholder: "Create a password",
                    className: "w-full px-4 py-3 pr-16 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  }),
                  React.createElement("button", {
                    type: "button",
                    onClick: () => setShowPass(!showPass),
                    className: "absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#A8987E] hover:text-white cursor-pointer"
                  }, showPass ? "Hide" : "Show")
                ),
                React.createElement("div", { className: "text-[11px] text-[#7A6A55]" }, "Use 8 or more characters with a letter and a number.")
              ),

              React.createElement("p", { className: "text-[11px] text-[#A8987E] leading-relaxed" },
                "By creating an account, you agree to our Terms & Conditions and Privacy Policy."
              ),

              React.createElement("button", {
                type: "submit",
                className: "w-full py-3.5 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] font-bold text-sm transition shadow-md cursor-pointer"
              }, "Create account"),

              React.createElement("div", { className: "text-center text-xs text-[#A8987E] pt-1" },
                "Already have an account? ",
                React.createElement("button", {
                  type: "button",
                  onClick: () => { setAuthError(""); setAccountTab("signin"); },
                  className: "text-[#EAA352] hover:text-white font-bold cursor-pointer"
                }, "Sign in")
              )
            ) : React.createElement("form", { onSubmit: handleSignInSubmit, className: "space-y-4" },
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Email address"),
                React.createElement("input", {
                  type: "email",
                  required: true,
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  placeholder: "you@example.com",
                  className: "w-full px-4 py-3 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                })
              ),

              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs font-medium text-[#D7C6B0]" }, "Password"),
                React.createElement("div", { className: "relative" },
                  React.createElement("input", {
                    type: showPass ? "text" : "password",
                    required: true,
                    value: password,
                    onChange: (e) => setPassword(e.target.value),
                    placeholder: "Enter your password",
                    className: "w-full px-4 py-3 pr-16 rounded-xl bg-[#241907] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                  }),
                  React.createElement("button", {
                    type: "button",
                    onClick: () => setShowPass(!showPass),
                    className: "absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#A8987E] hover:text-white cursor-pointer"
                  }, showPass ? "Hide" : "Show")
                )
              ),

              React.createElement("div", { className: "flex items-center justify-between text-xs text-[#A8987E]" },
                React.createElement("label", { className: "inline-flex items-center gap-2 cursor-pointer" },
                  React.createElement("input", {
                    type: "checkbox",
                    checked: rememberMe,
                    onChange: (e) => setRememberMe(e.target.checked),
                    className: "accent-[#EAA352] rounded"
                  }),
                  React.createElement("span", null, "Remember me")
                ),
                React.createElement("button", {
                  type: "button",
                  onClick: () => {
                    setAuthError("");
                    setForgotSuccessMsg("");
                    setForgotEmail(email || "");
                    setForgotStep(1);
                    switchAccountTab("forgot");
                  },
                  className: "hover:text-[#EAA352] cursor-pointer underline-offset-4 hover:underline"
                }, "Forgot password?")
              ),

              React.createElement("button", {
                type: "submit",
                className: "w-full py-3.5 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] font-bold text-sm transition shadow-md cursor-pointer"
              }, "Sign in"),

              React.createElement("div", { className: "text-center text-xs text-[#A8987E] pt-1" },
                "New to Aula? ",
                React.createElement("button", {
                  type: "button",
                  onClick: () => { setAuthError(""); switchAccountTab("signup"); },
                  className: "text-[#EAA352] hover:text-white font-bold cursor-pointer"
                }, "Create an account")
              )
            )
          )
        )
      ),

      PromoBanner({
        heading: "A little more sweetness, just for you.",
        body: "Our next seasonal offer is on its way. Be the first to know."
      })
    );
  }

  // ========================================================
  // AUTHENTICATED DASHBOARD: OVERVIEW / TRACK / DETAILS
  // ========================================================
  const headerTitles = {
    overview: {
      title: "Your account, at a glance.",
      subtitle: "A little more ease, a little more abundance. Welcome back, " + (accountUser.firstName || "Member") + "."
    },
    track: {
      title: "Good things are on their way.",
      subtitle: "Follow your latest Aula delivery, from our hands to your home."
    },
    details: {
      title: "Make yourself at home.",
      subtitle: "Keep your personal details and account preferences up to date."
    }
  };
  const currentHeader = headerTitles[accountTab] || headerTitles.overview;

  return React.createElement("div", { className: "max-w-[1400px] mx-auto px-4 sm:px-10 lg:px-16 py-10 sm:py-14 space-y-8" },
    // Top Page Title
    React.createElement("div", { className: "space-y-2" },
      React.createElement("div", { className: "text-[11px] font-mono uppercase tracking-[0.14em] text-[#EAA352]" }, "MY ACCOUNT"),
      React.createElement("h1", { className: "font-cabinet font-extrabold text-3xl sm:text-4xl md:text-5xl text-white uppercase tracking-tight" }, currentHeader.title),
      React.createElement("p", { className: "text-sm sm:text-base text-[#A8987E]" }, currentHeader.subtitle)
    ),

    // Main 2-column Grid: Sidebar + Active Tab
    React.createElement("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" },
      // Left Sidebar
      React.createElement("aside", { className: "lg:col-span-3 rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-6 shadow-xl" },
        React.createElement("div", { className: "flex items-center gap-3.5 pb-5 border-b border-[#3D2E16]" },
          React.createElement("img", {
            src: accountUser.avatar || createDefaultAvatarDataUrl(accountUser.firstName, accountUser.lastName),
            alt: accountUser.firstName,
            className: "w-12 h-12 rounded-xl object-cover border border-[#EAA352]/60 shrink-0"
          }),
          React.createElement("div", { className: "min-w-0" },
            React.createElement("div", { className: "font-cabinet font-extrabold text-lg text-white truncate" }, "Hello, " + (accountUser.firstName || "Member")),
            React.createElement("div", { className: "text-xs text-[#A8987E]" }, "Member since " + (accountUser.memberSince || "June 2025"))
          )
        ),

        React.createElement("nav", { className: "space-y-1.5" },
          [
            { id: "overview", label: "Overview" },
            { id: "track", label: "Track order" },
            { id: "details", label: "Account details" }
          ].map(tab =>
            React.createElement("button", {
              key: tab.id,
              type: "button",
              onClick: () => switchAccountTab(tab.id),
              className: "w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer " + (
                accountTab === tab.id
                  ? "bg-[#FCECD0] text-[#181102] font-bold shadow-sm"
                  : "text-[#D7C6B0] hover:bg-white/5 hover:text-white"
              )
            }, tab.label)
          )
        ),

        React.createElement("div", { className: "pt-5 border-t border-[#3D2E16] space-y-3" },
          React.createElement("div", { className: "font-cabinet font-extrabold text-sm text-white uppercase tracking-wide" }, "Need a hand?"),
          React.createElement("p", { className: "text-xs text-[#A8987E] leading-relaxed" }, "We're here to help with your orders and account."),
          React.createElement("button", {
            type: "button",
            onClick: onOpenQuote,
            className: "w-full py-2.5 rounded-xl border border-[#5A4526] text-xs font-bold text-[#EBDCB9] hover:border-[#EAA352] hover:text-white transition cursor-pointer"
          }, "Contact support"),
          React.createElement("button", {
            type: "button",
            onClick: onSignOut,
            className: "w-full py-2.5 px-4 rounded-xl border border-[#EAA352]/60 bg-[#EAA352]/15 hover:bg-[#EAA352] text-[#FCECD0] hover:text-[#181102] font-bold text-xs transition duration-200 shadow-sm cursor-pointer flex items-center justify-center gap-2 group tracking-wide"
          },
            React.createElement("svg", {
              viewBox: "0 0 24 24",
              width: "14",
              height: "14",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "2",
              strokeLinecap: "round",
              strokeLinejoin: "round",
              className: "transition group-hover:translate-x-0.5"
            },
              React.createElement("path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }),
              React.createElement("polyline", { points: "16 17 21 12 16 7" }),
              React.createElement("line", { x1: "21", y1: "12", x2: "9", y2: "12" })
            ),
            "Sign out"
          )
        )
      ),

      // Right Content Area
      React.createElement("div", { className: "lg:col-span-9 space-y-6" },
        // TAB 1: OVERVIEW
        accountTab === "overview" && React.createElement("div", { className: "space-y-6" },
          PromoBanner({
            heading: "Sweet moments. Sweeter rewards.",
            body: "A new seasonal offer is on the way. We'll keep you in the know."
          }),

          // 3 Stat Cards
          React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-5" },
            [
              { label: "Total orders", val: String((orders || []).length).padStart(2, "0"), sub: "Thoughtfully chosen" },
              { label: "On the way", val: String((orders || []).filter(o => o.status === "On the way").length).padStart(2, "0"), sub: "Arriving " + (activeOrder.eta ? activeOrder.eta.split(", ").pop() : "soon") },
              { label: "Your favourites", val: "06", sub: "Saved for another day" }
            ].map((s, idx) =>
              React.createElement("div", { key: idx, className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-2" },
                React.createElement("div", { className: "text-xs text-[#A8987E]" }, s.label),
                React.createElement("div", { className: "font-cabinet font-extrabold text-3xl text-white" }, s.val),
                React.createElement("div", { className: "text-[11px] text-[#7A6A55]" }, s.sub)
              )
            )
          ),

          // Recent Orders Table
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-4 overflow-x-auto" },
            React.createElement("div", { className: "flex items-center justify-between" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-lg text-white uppercase tracking-wide" }, "Recent orders"),
              React.createElement("button", {
                type: "button",
                onClick: () => setAccountTab("track"),
                className: "text-xs text-[#EAA352] hover:text-white font-semibold cursor-pointer"
              }, "View all orders")
            ),
            React.createElement("table", { className: "w-full text-left text-xs sm:text-sm min-w-[520px]" },
              React.createElement("thead", null,
                React.createElement("tr", { className: "text-[#7A6A55] border-b border-[#3D2E16]" },
                  React.createElement("th", { className: "pb-3 font-medium" }, "Order"),
                  React.createElement("th", { className: "pb-3 font-medium" }, "Placed on"),
                  React.createElement("th", { className: "pb-3 font-medium" }, "Total"),
                  React.createElement("th", { className: "pb-3 font-medium" }, "Status"),
                  React.createElement("th", { className: "pb-3 font-medium text-right" }, "")
                )
              ),
              React.createElement("tbody", { className: "divide-y divide-[#3D2E16]/70" },
                (orders || []).map(ord =>
                  React.createElement("tr", { key: ord.id },
                    React.createElement("td", { className: "py-4 font-bold text-white" }, "#" + ord.id),
                    React.createElement("td", { className: "py-4 text-[#D7C6B0]" }, ord.placedOn),
                    React.createElement("td", { className: "py-4 text-white font-semibold" }, "₹" + Number(ord.total).toLocaleString("en-IN")),
                    React.createElement("td", { className: "py-4" },
                      React.createElement("span", {
                        className: "px-3 py-1 rounded-full text-[11px] font-bold " + (
                          ord.status === "On the way"
                            ? "bg-emerald-900/60 text-emerald-300 border border-emerald-600/40"
                            : "bg-emerald-950/60 text-emerald-400 border border-emerald-700/40"
                        )
                      }, ord.status)
                    ),
                    React.createElement("td", { className: "py-4 text-right" },
                      React.createElement("button", {
                        type: "button",
                        onClick: () => { setSelectedOrderId(ord.id); setAccountTab("track"); },
                        className: "text-xs font-bold text-[#EBDCB9] hover:text-[#EAA352] cursor-pointer"
                      }, ord.status === "On the way" ? "Track order" : "View order")
                    )
                  )
                )
              )
            )
          ),

          // Bottom 2 Cards: Account details + Default delivery address
          React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6" },
            React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-3" },
              React.createElement("div", { className: "flex items-center justify-between" },
                React.createElement("h3", { className: "font-cabinet font-extrabold text-base text-white uppercase tracking-wide" }, "Account details"),
                React.createElement("button", {
                  type: "button",
                  onClick: () => setAccountTab("details"),
                  className: "text-xs font-bold text-[#EAA352] hover:text-white cursor-pointer"
                }, "Edit")
              ),
              React.createElement("div", { className: "text-sm font-bold text-white" }, (accountUser.firstName + " " + (accountUser.lastName || "")).trim()),
              React.createElement("div", { className: "text-xs text-[#A8987E]" }, accountUser.email),
              React.createElement("div", { className: "text-xs text-[#A8987E]" }, accountUser.phone)
            ),
            React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-3" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-base text-white uppercase tracking-wide" }, "Default delivery address"),
              React.createElement("div", { className: "text-sm font-bold text-white" }, (accountUser.firstName + " " + (accountUser.lastName || "")).trim()),
              React.createElement("div", { className: "text-xs text-[#A8987E] leading-relaxed" }, accountUser.address || "48 PPD Towers, Chinnamuthu Main St, Erode, Tamil Nadu 638011")
            )
          )
        ),

        // TAB 2: TRACK ORDER
        accountTab === "track" && React.createElement("div", { className: "space-y-6" },
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 sm:p-8 space-y-6" },
            React.createElement("div", { className: "flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#3D2E16]" },
              React.createElement("div", { className: "space-y-1" },
                React.createElement("div", { className: "font-cabinet font-extrabold text-xl text-white" }, "Order #" + activeOrder.id),
                React.createElement("div", { className: "text-xs text-[#A8987E]" },
                  "Placed on " + activeOrder.placedOn + " • " + (activeOrder.itemsCount || 2) + " items • ₹" + Number(activeOrder.total).toLocaleString("en-IN")
                )
              ),
              React.createElement("span", {
                className: "px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-600/40"
              }, activeOrder.status)
            ),

            React.createElement("div", { className: "space-y-1.5" },
              React.createElement("div", { className: "text-xs text-[#A8987E]" }, "Estimated delivery"),
              React.createElement("div", { className: "font-cabinet font-extrabold text-2xl sm:text-3xl text-white uppercase tracking-tight" }, activeOrder.eta || "Sunday, 22 June"),
              React.createElement("p", { className: "text-xs sm:text-sm text-[#A8987E]" }, "Your order has left our warehouse and is on its way to you.")
            ),

            // 4-Step Progress Timeline
            React.createElement("div", { className: "pt-4" },
              React.createElement("div", { className: "relative flex items-center justify-between mb-3" },
                React.createElement("div", { className: "absolute left-0 right-0 top-1/2 h-0.5 bg-[#3D2E16] -translate-y-1/2" }),
                React.createElement("div", { className: "absolute left-0 w-2/3 top-1/2 h-0.5 bg-[#EAA352] -translate-y-1/2" }),
                [true, true, true, activeOrder.status === "Delivered"].map((done, i) =>
                  React.createElement("div", {
                    key: i,
                    className: "relative z-10 w-3.5 h-3.5 rounded-full " + (done ? "bg-[#EAA352] ring-4 ring-[#EAA352]/20" : "bg-[#5A4526]")
                  })
                )
              ),
              React.createElement("div", { className: "grid grid-cols-4 gap-2 text-xs" },
                [
                  { step: "Confirmed", time: "18 Jun • 10:32 AM", done: true },
                  { step: "Packed", time: "18 Jun • 2:15 PM", done: true },
                  { step: "Shipped", time: "19 Jun • 9:40 AM", done: true },
                  { step: "Delivered", time: "Expected 22 Jun", done: activeOrder.status === "Delivered" }
                ].map((st, idx) =>
                  React.createElement("div", { key: idx, className: idx === 3 ? "text-right" : (idx === 0 ? "text-left" : "text-center") },
                    React.createElement("div", { className: "font-bold " + (st.done ? "text-white" : "text-[#7A6A55]") }, st.step),
                    React.createElement("div", { className: "text-[11px] text-[#A8987E] mt-0.5" }, st.time)
                  )
                )
              )
            )
          ),

          // Delivery Partner Card
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" },
            React.createElement("div", { className: "space-y-1" },
              React.createElement("div", { className: "text-xs text-[#A8987E]" }, "Delivery partner"),
              React.createElement("div", { className: "font-cabinet font-extrabold text-base text-white" }, activeOrder.carrier || "Aramex"),
              React.createElement("div", { className: "text-xs text-[#A8987E]" }, "Tracking number: " + (activeOrder.trackingNumber || "3489217604"))
            ),
            React.createElement("button", {
              type: "button",
              onClick: () => alert("Tracking #" + (activeOrder.trackingNumber || "3489217604") + " — In Transit with " + (activeOrder.carrier || "Aramex")),
              className: "px-5 py-2.5 rounded-xl border border-[#5A4526] text-xs font-bold text-[#EBDCB9] hover:border-[#EAA352] hover:text-white transition cursor-pointer"
            }, "Track with carrier")
          ),

          // Bottom 2 Cards: In your order + Delivering to
          React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6" },
            React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-4" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-base text-white uppercase tracking-wide" }, "In your order"),
              React.createElement("div", { className: "flex items-center gap-4" },
                React.createElement("div", { className: "w-16 h-16 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center" },
                  React.createElement("img", {
                    src: resolveShopifyAsset(activeOrder.productImage || "assets/products/medjool-dates.jpg"),
                    alt: activeOrder.productName || "Medjool Dates",
                    className: "w-full h-full object-contain "
                  })
                ),
                React.createElement("div", { className: "space-y-0.5" },
                  React.createElement("div", { className: "text-sm font-bold text-white" }, activeOrder.productName || "Medjool Dates"),
                  React.createElement("div", { className: "text-xs text-[#A8987E]" }, activeOrder.productSub || "Premium selection • 500 g"),
                  React.createElement("div", { className: "text-xs text-[#A8987E]" }, "Quantity: " + (activeOrder.productQty || 2))
                )
              )
            ),
            React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-3" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-base text-white uppercase tracking-wide" }, "Delivering to"),
              React.createElement("div", { className: "text-sm font-bold text-white" }, (accountUser.firstName + " " + (accountUser.lastName || "")).trim()),
              React.createElement("div", { className: "text-xs text-[#A8987E] leading-relaxed" }, accountUser.address || "48 PPD Towers, Chinnamuthu Main St, Erode, Tamil Nadu 638011")
            )
          )
        ),

        // TAB 3: ACCOUNT DETAILS
        accountTab === "details" && React.createElement("form", { onSubmit: handleSaveDetails, className: "space-y-6" },
          // Personal Information Card
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 sm:p-8 space-y-5" },
            React.createElement("div", { className: "space-y-1" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-lg text-white uppercase tracking-wide" }, "Personal information"),
              React.createElement("p", { className: "text-xs text-[#A8987E]" }, "These details help us make every delivery personal.")
            ),

            // Profile Photo Editor (Converts Header Account Icon into Person's Image)
            React.createElement("div", { className: "flex flex-wrap items-center gap-4 p-4 rounded-xl bg-[#181102] border border-[#3D2E16]" },
              React.createElement("img", {
                src: detailAvatar || createDefaultAvatarDataUrl(firstName, lastName),
                alt: "Profile photo",
                className: "w-14 h-14 rounded-xl object-cover border border-[#EAA352]/70 shrink-0"
              }),
              React.createElement("div", { className: "flex-1 min-w-[180px]" },
                React.createElement("div", { className: "text-xs font-bold text-white" }, "Profile photo"),
                React.createElement("div", { className: "text-[11px] text-[#A8987E]" }, "Your photo replaces the header account icon once saved.")
              ),
              React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("label", {
                  className: "px-4 py-2 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] text-xs font-bold cursor-pointer transition"
                },
                  "Upload photo",
                  React.createElement("input", {
                    type: "file",
                    accept: "image/*",
                    className: "hidden",
                    onChange: (e) => resizeProfileImage(e.target.files[0], (url) => setDetailAvatar(url))
                  })
                ),
                detailAvatar && React.createElement("button", {
                  type: "button",
                  onClick: () => setDetailAvatar(createDefaultAvatarDataUrl(firstName, lastName)),
                  className: "px-3 py-2 rounded-xl border border-[#5A4526] text-xs text-[#A8987E] hover:text-white cursor-pointer"
                }, "Reset")
              )
            ),

            React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4" },
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { htmlFor: "account-details-first-name", className: "block text-xs text-[#A8987E]" }, "First name"),
                React.createElement("input", {
                  id: "account-details-first-name",
                  type: "text",
                  required: true,
                  value: firstName,
                  onChange: (e) => setFirstName(e.target.value),
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm focus:outline-none focus:border-[#EAA352]"
                })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Last name"),
                React.createElement("input", {
                  type: "text",
                  value: lastName,
                  onChange: (e) => setLastName(e.target.value),
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm focus:outline-none focus:border-[#EAA352]"
                })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Email address"),
                React.createElement("input", {
                  type: "email",
                  required: true,
                  value: detailEmail,
                  onChange: (e) => setDetailEmail(e.target.value),
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm focus:outline-none focus:border-[#EAA352]"
                })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Phone number"),
                React.createElement("input", {
                  type: "tel",
                  value: detailPhone,
                  onChange: (e) => setDetailPhone(e.target.value),
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm focus:outline-none focus:border-[#EAA352]"
                })
              )
            ),

            React.createElement("div", { className: "space-y-1.5" },
              React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Default delivery address"),
              React.createElement("input", {
                type: "text",
                value: detailAddress,
                onChange: (e) => setDetailAddress(e.target.value),
                placeholder: "Street, City, State, PIN",
                className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm focus:outline-none focus:border-[#EAA352]"
              })
            )
          ),

          // Change Password Card
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 sm:p-8 space-y-4" },
            React.createElement("div", { className: "space-y-1" },
              React.createElement("h3", { className: "font-cabinet font-extrabold text-lg text-white uppercase tracking-wide" }, "Change password"),
              React.createElement("p", { className: "text-xs text-[#A8987E]" }, "Leave blank to keep your current password.")
            ),
            React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-4" },
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Current password"),
                React.createElement("input", {
                  type: "password",
                  value: currPass,
                  onChange: (e) => setCurrPass(e.target.value),
                  placeholder: "Enter current password",
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "New password"),
                React.createElement("input", {
                  type: "password",
                  value: newPass,
                  onChange: (e) => setNewPass(e.target.value),
                  placeholder: "At least 8 characters",
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                })
              ),
              React.createElement("div", { className: "space-y-1.5" },
                React.createElement("label", { className: "block text-xs text-[#A8987E]" }, "Confirm new password"),
                React.createElement("input", {
                  type: "password",
                  value: confirmPass,
                  onChange: (e) => setConfirmPass(e.target.value),
                  placeholder: "Re-enter new password",
                  className: "w-full px-4 py-3 rounded-xl bg-[#181102] border border-[#3D2E16] text-white text-sm placeholder-[#7A6A55] focus:outline-none focus:border-[#EAA352]"
                })
              )
            )
          ),

          // Inbox Preferences Card
          React.createElement("div", { className: "rounded-2xl bg-[#241907] border border-[#3D2E16] p-6 space-y-3" },
            React.createElement("h3", { className: "font-cabinet font-extrabold text-base text-white uppercase tracking-wide" }, "A little goodness in your inbox"),
            React.createElement("label", { className: "inline-flex items-center gap-3 text-xs sm:text-sm text-[#D7C6B0] cursor-pointer" },
              React.createElement("input", {
                type: "checkbox",
                checked: inboxOptIn,
                onChange: (e) => setInboxOptIn(e.target.checked),
                className: "accent-[#EAA352] w-4 h-4 rounded"
              }),
              React.createElement("span", null, "Send me upcoming offers, new arrivals and gifting inspiration.")
            )
          ),

          saveFeedback && React.createElement("div", {
            className: "p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold"
          }, saveFeedback),

          // Save / Cancel Bar
          React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-4 pt-2" },
            React.createElement("div", { className: "flex items-center gap-3" },
              React.createElement("button", {
                id: "save-account-details-btn",
                type: "button",
                onClick: handleSaveDetails,
                className: "px-6 py-3 rounded-xl bg-[#FCECD0] hover:bg-[#EBDCB9] text-[#181102] text-sm font-bold transition shadow-md cursor-pointer"
              }, "Save changes"),
              React.createElement("button", {
                type: "button",
                onClick: () => setAccountTab("overview"),
                className: "px-6 py-3 rounded-xl border border-[#5A4526] text-sm font-medium text-[#D7C6B0] hover:text-white transition cursor-pointer"
              }, "Cancel")
            ),
            React.createElement("div", { className: "text-xs text-[#7A6A55]" }, "Your information is kept private and secure.")
          )
        )
      )
    )
  );
}

function QuoteModal({ isOpen, onClose }) {
  const [selectedReq, setSelectedReq] = useState("Corporate Gifts");
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leadRef, setLeadRef] = useState("");

  if (!isOpen) return null;

  const handleSubmitLead = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const utm = window.__CRM_UTM || {};
    let refId = "REF-AULA-" + Math.floor(100000 + Math.random() * 900000);

    // 1. Send direct email to proprietor inbox: auladates@gmail.com
    try {
      await fetch("https://formsubmit.co/ajax/auladates@gmail.com", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          _subject: "✨ New Aula Dates Customer Inquiry (" + selectedReq + ") - " + (name || "Guest"),
          _captcha: "false",
          _replyto: email || "auladates@gmail.com",
          _template: "table",
          "Lead Reference ID": refId,
          "Customer Name": name,
          "Phone / WhatsApp": phone,
          "Customer Email": email,
          "Requirement Type": selectedReq,
          "Notes / Custom Requirements": notes || "No additional notes",
          "Submission Timestamp": new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          "Traffic Source": utm.utm_source || "Direct"
        })
      });
    } catch (mailErr) {
      console.warn("FormSubmit proprietor email dispatch fallback:", mailErr);
    }

    // 2. Also record lead into local CRM system (/api/crm/lead)
    try {
      const res = await fetch("/api/crm/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          requirement: selectedReq,
          notes,
          utmSource: utm.utm_source || "direct",
          utmMedium: utm.utm_medium || "none",
          utmCampaign: utm.utm_campaign || "none"
        })
      });
      const data = await res.json();
      if (data && data.leadId) {
        refId = data.leadId;
      }
    } catch (err) {
      console.warn("CRM lead dispatch fallback:", err);
    }

    // Google Tag Manager / Meta Pixel Lead Event
    if (window.dataLayer) {
      window.dataLayer.push({
        event: "generate_lead",
        lead_id: refId,
        lead_type: selectedReq,
        customer_name: name,
        customer_phone: phone,
        customer_email: email
      });
    }

    setLeadRef(refId);
    setIsSubmitting(false);
    setSubmitted(true);
  };

  if (!isOpen) return null;

  return React.createElement("div", { className: "fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2.5 sm:p-6 bg-black/85 backdrop-blur-lg animate-toast-bounce overflow-y-auto" },
    React.createElement("div", { className: "bg-brand-card border-2 border-brand-border w-full max-w-2xl rounded-2xl sm:rounded-3xl p-4 sm:p-8 md:p-10 space-y-5 sm:space-y-7 relative shadow-2xl my-auto text-left" },
      // Large accessible close button
      React.createElement("button", {
        onClick: onClose,
        className: "absolute top-3.5 right-3.5 sm:top-6 sm:right-6 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-brand-surface border-2 border-brand-border flex items-center justify-center text-brand-sand hover:text-white cursor-pointer transition text-lg sm:text-xl shadow-md"
      },
        React.createElement("i", { "data-lucide": "x", className: "w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" })
      ),

      React.createElement("div", { className: "space-y-1.5 sm:space-y-2 pr-11 sm:pr-12" },
        // Responsive Header
        React.createElement("h2", { className: "text-lg sm:text-2xl md:text-3xl font-cabinet font-black text-white uppercase tracking-tight leading-snug sm:whitespace-nowrap" },
          "GET YOUR CUSTOM ORDER QUOTE"
        ),
        // Two-Liner Description
        React.createElement("p", { className: "text-xs sm:text-sm font-satoshi text-brand-sand leading-snug line-clamp-2" },
          "Direct farm-to-table corporate gifting, wedding favours & festive hampers. Clear, simple & accessible for everyone from age 6 to 60."
        )
      ),

      submitted ? (
        React.createElement("div", { className: "text-center py-12 space-y-6" },
          React.createElement("div", { className: "w-24 h-24 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-5xl font-black border-4 border-emerald-500/40" }, "✓"),
          React.createElement("h3", { className: "font-cabinet text-3xl sm:text-4xl font-black text-white" }, "Quote Request Received!"),
          React.createElement("div", { className: "inline-block px-4 py-2 rounded-full bg-brand-gold/20 border border-brand-gold text-brand-gold font-mono text-sm font-bold tracking-widest" },
            "LEAD ID: " + (leadRef || "AULA-LEAD-PENDING")
          ),
          React.createElement("p", { className: "text-base sm:text-lg text-brand-sand font-satoshi max-w-md mx-auto leading-relaxed" },
            "Thank you! Your inquiry has been delivered directly to proprietor inbox (auladates@gmail.com). Our gifting concierge will reach out to you on WhatsApp within 3 hours."
          ),
          React.createElement("a", {
            href: "https://wa.me/919360171909?text=" + encodeURIComponent("Hi Aula Dates, I just submitted an inquiry on the website (Ref: " + (leadRef || "AULA-WEB") + ")"),
            target: "_blank",
            rel: "noopener noreferrer",
            className: "inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition shadow-lg"
          },
            React.createElement("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "currentColor" },
              React.createElement("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })
            ),
            React.createElement("span", null, "Chat Directly on WhatsApp")
          ),
          React.createElement("button", {
            onClick: () => { setSubmitted(false); onClose(); },
            className: "mt-4 btn-gold px-8 py-3 rounded-full text-sm sm:text-base font-bold uppercase tracking-wider cursor-pointer shadow-lg"
          }, "Close Window")
        )
      ) : (
        React.createElement("form", {
          onSubmit: handleSubmitLead,
          className: "space-y-4 sm:space-y-5"
        },
          React.createElement("div", { className: "space-y-1.5" },
            React.createElement("label", { className: "text-xs sm:text-base font-bold font-satoshi text-brand-gold block" }, "1. Your Full Name *"),
            React.createElement("input", {
              required: true,
              type: "text",
              value: name,
              onChange: (e) => setName(e.target.value),
              placeholder: "e.g. Ramesh Kumar",
              className: "w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-brand-surface border-2 border-brand-border text-white text-sm sm:text-base font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
            })
          ),

          React.createElement("div", { className: "space-y-1.5" },
            React.createElement("label", { className: "text-xs sm:text-base font-bold font-satoshi text-brand-gold block" }, "2. Phone or WhatsApp Number *"),
            React.createElement("input", {
              required: true,
              type: "tel",
              value: phone,
              onChange: (e) => setPhone(e.target.value),
              placeholder: "e.g. +91 98765 43210",
              className: "w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-brand-surface border-2 border-brand-border text-white text-sm sm:text-base font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
            })
          ),

          React.createElement("div", { className: "space-y-1.5" },
            React.createElement("label", { className: "text-xs sm:text-base font-bold font-satoshi text-brand-gold block" }, "3. Business or Personal Email *"),
            React.createElement("input", {
              required: true,
              type: "email",
              value: email,
              onChange: (e) => setEmail(e.target.value),
              placeholder: "e.g. ramesh@company.com",
              className: "w-full px-3.5 py-2.5 sm:px-5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-brand-surface border-2 border-brand-border text-white text-sm sm:text-base font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
            })
          ),

          React.createElement("div", { className: "space-y-1.5" },
            React.createElement("label", { className: "text-xs sm:text-base font-bold font-satoshi text-brand-gold block" }, "4. Select Order Requirement *"),
            React.createElement("div", { className: "grid grid-cols-2 gap-2 sm:gap-3 pt-1" },
              ["Corporate Gifts", "Wedding Favors", "Wholesale Lot", "Retail Custom"].map(req =>
                React.createElement("button", {
                  key: req,
                  type: "button",
                  onClick: () => setSelectedReq(req),
                  className: "py-2.5 px-2 sm:py-3.5 sm:px-4 min-h-[42px] sm:min-h-[48px] rounded-xl sm:rounded-2xl text-[11px] min-[375px]:text-xs sm:text-sm md:text-base font-bold font-satoshi transition cursor-pointer text-center whitespace-nowrap flex items-center justify-center " + (
                    selectedReq === req
                      ? "bg-brand-gold text-brand-canvas shadow-xl border-2 border-brand-gold"
                      : "bg-brand-surface text-brand-sand border-2 border-brand-border hover:border-brand-gold/60"
                  )
                }, req)
              )
            )
          ),

          React.createElement("div", { className: "space-y-1.5" },
            React.createElement("label", { className: "text-xs sm:text-base font-bold font-satoshi text-brand-gold block" }, "5. Specific Requirements or Quantities (Optional)"),
            React.createElement("textarea", {
              rows: 3,
              value: notes,
              onChange: (e) => setNotes(e.target.value),
              placeholder: "e.g. Approx 150 luxury boxes for Diwali / Wedding, delivery to Chennai",
              className: "w-full px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl bg-brand-surface border-2 border-brand-border text-white text-sm sm:text-base font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold min-h-[84px]"
            })
          ),

          React.createElement("button", {
            type: "submit",
            disabled: isSubmitting,
            className: "w-full bg-[#FFCC00] hover:bg-[#e6b800] text-[#181102] font-black py-3 sm:py-4 px-4 sm:px-8 min-h-[46px] sm:min-h-[54px] rounded-xl sm:rounded-full text-[11px] min-[360px]:text-xs sm:text-sm md:text-base tracking-wide uppercase cursor-pointer flex items-center justify-center gap-2 shadow-xl transition-all hover:scale-[1.01] active:scale-95 whitespace-nowrap " + (isSubmitting ? "opacity-75" : "")
          },
            React.createElement("span", null, isSubmitting ? "Connecting to CRM..." : "SUBMIT ORDER REQUEST"),
            React.createElement("span", { className: "text-sm sm:text-base font-bold" }, "→")
          )
        )
      )
    )
  );
}

// ========================================================
// 9. CHECKOUT FLOW MODAL
// ========================================================
function CheckoutFlowModal({ isOpen, onClose, cart, total, onSuccess }) {
  const [gateway, setGateway] = useState("razorpay"); // Default to Razorpay
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("9360171909");
  const [customerEmail, setCustomerEmail] = useState("auladates@gmail.com");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [upiId, setUpiId] = useState("auladates@iob");
  const [showQr, setShowQr] = useState(false);
  const [status, setStatus] = useState("idle"); // "idle" | "processing" | "success"
  const [txRef, setTxRef] = useState("");

  if (!isOpen) return null;

  // Official Razorpay Standard Web Checkout Integration
  const handleRazorpaySubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setStatus("processing");

    if (isShopifyStorefront()) {
      try {
        await redirectToShopifyCheckout(cart);
      } catch (err) {
        console.error('[Shopify Checkout]', err);
        alert(err && err.message ? err.message : 'Unable to proceed to Shopify checkout.');
        setStatus("idle");
      }
      return;
    }

    try {
      let orderData = null;
      try {
        const orderAmountPaise = Math.max(100, Math.round(total * 100));
        const createOrderRes = await fetch("/api/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: orderAmountPaise,
            currency: "INR",
            receipt: "rcpt_" + Date.now().toString().slice(-8),
            notes: {
              customer_name: customerName || "Customer",
              customer_phone: customerPhone || "9360171909",
              customer_email: customerEmail || "auladates@gmail.com",
              delivery_address: deliveryAddress || "Self Pickup / Direct Dispatch",
              order_summary: cart.map(i => i.product.name + " (" + (i.selectedWeight || "Standard") + ") x" + i.qty).join("; ")
            }
          })
        });
        if (createOrderRes.ok) {
          orderData = await createOrderRes.json();
        }
      } catch (err) {
        console.warn("[Razorpay] Standalone checkout fallback:", err);
      }

      // 2. Configure Razorpay Standard Checkout Modal
      const rzpOptions = {
        key: (orderData && orderData.key_id) || (typeof window !== "undefined" && window.AULA_RAZORPAY_KEY) || "",
        amount: (orderData && orderData.amount) || Math.max(100, Math.round(total * 100)),
        currency: (orderData && orderData.currency) || "INR",
        name: "Aula Dates & Dry Fruits",
        description: "Order Checkout (" + cart.length + " items)",
        image: resolveShopifyAsset(AULA_LOGO_SRC),
        order_id: (orderData && orderData.order_id) || undefined, // Server-generated order ID
        prefill: {
          name: customerName || "Customer",
          email: customerEmail || "auladates@gmail.com",
          contact: customerPhone || "9360171909"
        },
        theme: {
          color: "#EAA352"
        },
        modal: {
          ondismiss: function () {
            setStatus("idle");
          }
        },
        handler: async function (response) {
          // 3. Verify Payment Signature on Backend
          try {
            setStatus("processing");
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              const paymentId = response.razorpay_payment_id;
              setTxRef(paymentId);
              setStatus("success");

              // Send order confirmation dispatch to email
              try {
                fetch("https://formsubmit.co/ajax/auladates@gmail.com", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "Accept": "application/json" },
                  body: JSON.stringify({
                    _subject: "🛒 Paid Order: " + paymentId + " (₹" + total + ") - " + (customerName || "Customer"),
                    _captcha: "false",
                    _replyto: customerEmail || "auladates@gmail.com",
                    _template: "table",
                    "Proprietor Notification": "New Paid Order via Razorpay",
                    "Payment ID": paymentId,
                    "Order ID": response.razorpay_order_id,
                    "Customer Name": customerName || "Customer",
                    "Phone": customerPhone || "Not provided",
                    "Email": customerEmail || "Not provided",
                    "Delivery Address": deliveryAddress || "Self Pickup / Direct Dispatch",
                    "Order Items": cart.map(i => i.product.name + " (" + (i.weight || "500 g") + ") x" + i.qty).join("; "),
                    "Total Amount": "₹" + total,
                    "Recipient": "auladates@gmail.com",
                    "Timestamp": new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                  })
                });
              } catch (e) {}

              if (typeof onSuccess === 'function') onSuccess(paymentId);
            } else {
              alert("Payment signature verification failed: " + (verifyData.message || "Invalid signature"));
              setStatus("idle");
            }
          } catch (verifyErr) {
            console.error("Signature verification error:", verifyErr);
            alert("Error communicating with verification server: " + verifyErr.message);
            setStatus("idle");
          }
        }
      };

      const launchModal = () => {
        try {
          const rzp = new window.Razorpay(rzpOptions);
          rzp.on('payment.failed', function (resp) {
            alert("Payment failed: " + (resp.error ? resp.error.description : "Payment declined"));
            setStatus("idle");
          });
          rzp.open();
        } catch (launchErr) {
          console.error("Razorpay modal error:", launchErr);
          alert("Could not open Razorpay checkout modal: " + launchErr.message);
          setStatus("idle");
        }
      };

      if (typeof window !== 'undefined' && window.Razorpay) {
        launchModal();
      } else {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = launchModal;
        script.onerror = () => {
          alert("Unable to load Razorpay checkout SDK. Please check your network connection.");
          setStatus("idle");
        };
        document.body.appendChild(script);
      }
    } catch (err) {
      console.error("Create order failed:", err);
      alert("Checkout error: " + err.message);
      setStatus("idle");
    }
  };

  const handleUpiSubmit = (e) => {
    e.preventDefault();
    setStatus("processing");
    const upiRef = "UPI-" + Date.now().toString().slice(-8);
    // Dispatch UPI order details directly to proprietor inbox: auladates@gmail.com
    try {
      fetch("https://formsubmit.co/ajax/auladates@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          _subject: "🛒 New UPI Order Placed: " + upiRef + " (₹" + total + ") - " + (customerName || "Customer"),
          _captcha: "false",
          _replyto: customerEmail || "auladates@gmail.com",
          _template: "table",
          "Proprietor Notification": "New Order Placed via Direct UPI",
          "Reference ID": upiRef,
          "Customer Name": customerName || "Customer",
          "Phone": customerPhone || "Not provided",
          "Email": customerEmail || "Not provided",
          "Delivery Address": deliveryAddress || "Self Pickup / Direct Dispatch",
          "Order Items": cart.map(i => i.product.name + " (" + (i.weight || "500 g") + ") x" + i.qty).join("; "),
          "Total Amount": "₹" + total,
          "Recipient": "auladates@gmail.com",
          "Timestamp": new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
        })
      });
    } catch (e) {}
    setTimeout(() => {
      setStatus("success");
      setTxRef(upiRef);
    }, 1200);
  };

  return React.createElement("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-xl animate-toast-bounce overflow-y-auto" },
    React.createElement("div", { className: "bg-brand-card border-2 border-brand-border w-full max-w-2xl rounded-3xl p-6 sm:p-10 space-y-6 relative shadow-2xl overflow-y-auto max-h-[92vh] my-auto text-left" },
      // Close button
      React.createElement("button", {
        onClick: onClose,
        className: "absolute top-5 right-5 w-10 h-10 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center text-brand-sand hover:text-white cursor-pointer transition text-lg shadow-md"
      },
        React.createElement("span", null, "✕")
      ),

      // Header
      React.createElement("div", { className: "space-y-2 pr-10" },
        React.createElement("div", { className: "flex items-center gap-2" },
          React.createElement("span", { className: "w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" }),
          React.createElement("span", { className: "text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold" }, "Razorpay 256-Bit SSL Secured")
        ),
        React.createElement("h2", { className: "text-2xl sm:text-3xl font-cabinet font-black text-white uppercase tracking-tight" },
          status === "success" ? "Payment Successful" : "Checkout & Payment"
        ),
        React.createElement("p", { className: "text-sm text-brand-sand" },
          status === "success" ? "Your order has been recorded and confirmed." : "Complete your purchase securely via Razorpay."
        )
      ),

      // SUCCESS SCREEN
      status === "success" ? (
        React.createElement("div", { className: "text-center py-8 space-y-5" },
          React.createElement("div", { className: "w-20 h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-4xl font-black border-4 border-emerald-500/40" }, "✓"),
          React.createElement("div", { className: "space-y-1" },
            React.createElement("h3", { className: "text-2xl font-bold font-cabinet text-white" }, "Payment Confirmed!"),
            React.createElement("p", { className: "text-xs font-mono text-brand-gold font-bold tracking-wider" }, "TRANSACTION ID: " + txRef)
          ),
          React.createElement("div", { className: "p-4 rounded-2xl bg-brand-surface border border-brand-border text-left space-y-2 text-sm text-brand-sand font-satoshi" },
            React.createElement("div", { className: "flex justify-between font-bold text-white border-b border-brand-border/60 pb-2" },
              React.createElement("span", null, "Total Paid:"),
              React.createElement("span", { className: "text-brand-gold" }, "₹" + total.toLocaleString("en-IN"))
            ),
            React.createElement("div", { className: "flex justify-between text-xs" },
              React.createElement("span", null, "Confirmation sent to:"),
              React.createElement("span", { className: "font-mono text-brand-sand" }, customerEmail)
            ),
            React.createElement("div", { className: "flex justify-between text-xs" },
              React.createElement("span", null, "Proprietor Account:"),
              React.createElement("span", { className: "font-mono text-emerald-400" }, "auladates@gmail.com")
            )
          ),
          React.createElement("div", { className: "flex flex-col sm:flex-row items-center justify-center gap-3 pt-2" },
            React.createElement("a", {
              href: "https://wa.me/919360171909?text=" + encodeURIComponent("Hi Aula Dates, I just placed an order (Ref: " + txRef + ", Amount: ₹" + total + ")"),
              target: "_blank",
              rel: "noopener noreferrer",
              className: "w-full sm:w-auto px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition shadow-lg flex items-center justify-center gap-2"
            },
              React.createElement("span", null, "Chat on WhatsApp (9360171909)")
            ),
            React.createElement("button", {
              onClick: onClose,
              className: "w-full sm:w-auto btn-gold px-8 py-3 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer"
            }, "Done")
          )
        )
      ) : (
        // CHECKOUT FORM & GATEWAYS
        React.createElement("div", { className: "space-y-6" },
          // Order summary banner
          React.createElement("div", { className: "p-4 rounded-2xl bg-brand-surface border border-brand-border flex items-center justify-between" },
            React.createElement("div", null,
              React.createElement("div", { className: "text-xs text-brand-sandMuted uppercase tracking-wider" }, "Amount to Pay"),
              React.createElement("div", { className: "text-2xl font-bold font-cabinet text-brand-gold" }, formatInr(total))
            ),
            React.createElement("div", { className: "text-right text-xs text-brand-sand font-satoshi" },
              React.createElement("div", { className: "font-bold text-white" }, cart.length + " item" + (cart.length > 1 ? "s" : "")),
              React.createElement("div", { className: "text-emerald-400" }, total >= 1500 ? "Free Delivery Unlocked" : "Free delivery above ₹1,500")
            )
          ),

          // Customer details form
          React.createElement("div", { className: "space-y-3 pt-2" },
            React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3" },
              React.createElement("div", { className: "space-y-1" },
                React.createElement("label", { className: "text-xs font-bold text-brand-sand block" }, "Your Name"),
                React.createElement("input", {
                  type: "text",
                  placeholder: "e.g. Ramesh Kumar",
                  value: customerName,
                  onChange: (e) => setCustomerName(e.target.value),
                  className: "w-full px-3.5 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-white text-sm font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
                })
              ),
              React.createElement("div", { className: "space-y-1" },
                React.createElement("label", { className: "text-xs font-bold text-brand-sand block" }, "Phone (WhatsApp)"),
                React.createElement("input", {
                  type: "tel",
                  value: customerPhone,
                  onChange: (e) => setCustomerPhone(e.target.value),
                  placeholder: "9360171909",
                  className: "w-full px-3.5 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-white text-sm font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
                })
              )
            ),
            React.createElement("div", { className: "space-y-1" },
              React.createElement("label", { className: "text-xs font-bold text-brand-sand block" }, "Email Address"),
              React.createElement("input", {
                type: "email",
                value: customerEmail,
                onChange: (e) => setCustomerEmail(e.target.value),
                placeholder: "auladates@gmail.com",
                className: "w-full px-3.5 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-white text-sm font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
              })
            ),
            React.createElement("div", { className: "space-y-1" },
              React.createElement("label", { className: "text-xs font-bold text-brand-sand block" }, "Delivery Address (Optional)"),
              React.createElement("input", {
                type: "text",
                value: deliveryAddress,
                onChange: (e) => setDeliveryAddress(e.target.value),
                placeholder: "Street, City, Pincode",
                className: "w-full px-3.5 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-white text-sm font-satoshi placeholder-brand-sandMuted/60 focus:outline-none focus:border-brand-gold"
              })
            )
          ),

          // Checkout CTA
          React.createElement("div", { className: "pt-2" },
            React.createElement("button", {
              type: "button",
              onClick: handleRazorpaySubmit,
              disabled: status === "processing",
              className: "w-full py-4 px-6 rounded-full bg-[#FCD34D] hover:bg-[#F59E0B] text-[#1A1205] font-extrabold text-sm sm:text-base tracking-wide shadow-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
            },
              React.createElement("span", null, status === "processing" ? "Processing..." : "Pay ₹" + total.toLocaleString("en-IN")),
              React.createElement("span", { className: "text-lg" }, "→")
            )
          )
        )
      )
    )
  );
}

// ========================================================
// 10. FOOTER COMPONENT
// ========================================================

const PAYMENT_GPAY_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAIKUlEQVR4AexYC3BU1Rn+zr37SHbz2ITQvANFagA70zo6nZZWDFkSiCFMccQKOMOEGVGktqVMJdHRgrVAGKujtlZr2yStDwqljsEasGoEnXbqtHbS8BRRkphsAoQ0j93s697T/1yy6W727t3NdjsdZ7hzzj3n/P/3//f/zvnv2XNXwmf8ukrg/72AV1fAaAXqnquzVTZX1zlbVjRSfa6yZcXj1DYua15R8bX9a9KNbBPV/U9WwPm8M9/ZXP2s2+JzMcbaAL6L6iYGvpXaXZzxDptntMfZsnyns9U5K9Fg9XApJ+Bsrf4WTPIpMHY3BZ+l99BJWR61D0OVzy5rrr6voqPCROMZl5QSqGxd/m3O8RIFn5NwJIzlcMaekrvNnZUtVdUJ200CU0bA2VxdBc6fZGBJ+pQWMUhH6B1pq2qu+gISvJJ8WKT3b7xYK2a8Nfngw/3xOgXsOKXi3poXaoxSUDNKjMAOLpXt6asrbep/rHRP30/L9vTfOXfHJ2maB7pZA4EdlDaF1E1JYYxZwNkPgn6lu7qleuua/WvkWI7jEih5vDe3LK2/gxy0Mc63MWAL7SS/VdMtHxKZO5wv1CwC2Gak4DIHVV55bggNRz/G022n8EzbScePD595ZOORzra315d/Xe8RcQnAJ7WS4RKqkYWjlMi83D3ww/d8gbnmSOXMR/OHPNj9xllW//c+XDc4Doc3ALtfQfGoP+NLrrFbyodH3+2vyX/ibM18a7h3QwKlTX2rJIaV4QbT+/5gaU7v0EMYHKmHosZN2enm2lgEL2Y9f9ynjfVuNFkMTPqenbkP8hswNWExCcx/6qyVcfxEz9l0GQfD6MRN6L60E75AyXS14Tg9oGDLX3pgDaqGuDBl7UB+waOhcUwCfo/tuwSaTzXhoqjZGBi5Bxwx3Ub5Wps9jpJ5hGdRqpgC8r+1d3mJFhtZRuPm7r1QwKE+GK2JL/EHi+D1l8cHEqLQFMTq2R5k3pIBxzoHTPkmkiZSuFmWlY0CqUuAq4FdDFJyCQ3AFyyge/xyd+4IzJSnAmkuNsFxpwPWBVYxjFs5UCVAUQRor7+Rg28QymSrLI3HNf1ymg9ftUW+tIx2+8wVGZAzosLS83etEEYiOZ0TVf4k6HVHkpfEfLBbThhaU5y4J3dUF8MsDJaFCawCp52DPEhUp8qcva51tG0unhIk0XHYD0OSPIaWK7PGMdcSiIkxOSLC0sXROz8gFFPIoh39NpWrdG4XYr0aX2aSh5FDBIyQmbKK9Q7jFFMnuJELTccYf090pgiYrPx+BlYmhMnWvIz9kCiFjOw3OMaQJamxIRS770zku6EH5ir7tZBrBMqbLmZyBrHvC1lSNc38ETLT3ze0LaO0qcl0G2K8p30IXlQMMZzjWNFh139WwAv/BgY4kORFn4r4XNZLZE3TR/dYZTO9uHIsJcl5kMNz1JggBa8yhm0E14q2Apyry7RRkrdM27uwms8bWi+2eXE9bZ1GIM9fJ6CMGqQXGTNJ/VXR666/UVcrGgFAulEbJXGTpAnkZbxiaCl+rO6i2TcCKWMqJt6fMIII3Ygs84dEJ1SvEOA86fSZZT8EWRoJ+dNtV2e5IY4NuspJoeedcfAAnxzpN/Q98qP8tguD4dorBMIlM+hb5EFk2/5kaJErK7iDDmxGoEBfEN7TfiMI6fiHQxm5T1MnomgEGNi5CGmCg7ysfWBMMUTX54zBFmfbHH9znD7yDN1AAt/2xQMno1hqBGgL/cDYPFprt3bBbu2MVoRJrrX6scxunNfeLi+Cg8EwK50u50cKXh98TUdDxEjKwfZRk3ARs56Xud8QL2bmXnpx2eRpUw/MfRzuYx49VZiMBRjw/TBBRFc8B73zCt/knJ+K0BgMVue9hbtmn0ZajODogdhER+UFtAIGbuD+sweqx3jbBFd+Vtg+cDKWH40AbmeKJNG/DcQiFjBcXl/wKtZmj+GXJRdQS7+sdolrahH4Qgr60YIhfJN2Hk0Y46YMK/B+YJxe4PxSQLI+EsOFJr5CgLrd20s6ILGd1DUsOaZRLLR/rGHyaIe5b9YIfl86gN+VDeCVOS48UXgJN8T5wRLG7g43Ta7oxa40IQ/P+WPPcGwEMEVAgHq2F+8k1rupXplSIZxWC60XIY4O4WKR59m008RKqXCs6HOmvuX7yH8bPeQTMdarKnC0IGPgF3q6cFkEAaHoaSx5gDG5loO5xHh6lUCupwtnMOagEw/Dd+g4cNDvsS4Cx4Pg6r9CLsRZh/ovp3PfKnYAxns0AaMIkAzdDYXtNmYuB0MTOfQJWaj2eul7PzRIomWQnrEuOaG9lJ9/57y3qN21i/6OL6Z5uYlztkqV5TIit25W+2X9TzZEXroEBOTM9tljlFINkJXrODB12BlRMtlxd8J/HgtXU5X8DJksStR7VnSo3yOOx8Xt/YdKX/u0b8oggU5MAiHb3vvLzvU2FN/KOHcCrAt0/ca1MuoXkcSJlEa2+MTlRICJYuISCDnqbix5u2de4fWUw/e2XV7q7hwrj/1RGzKKaNkfLBVdz0eIUjBImID2LPq96G0o+XlAka55rKf+xU99sxPKUzD1VRMfXa/5SPFtZgQmH97TOGd435ba+mOXv1KhcOkgrUrkbjGJUzlclPebTEtO3MqWnvdOilPaJEUgFMGGtXv+kba08zazolxDgW4ERxNj7Fk6Wj4AxpdbLi4oFWnDGO0xIaMUt/8VgVAszHmqmwJtNi/tajDd/M/N5orju803H3+D3X5Ad2VCdqloU0IgFYEk6+MqgWRnLlV2/wYAAP//AmonfwAAAAZJREFUAwDQ/KV/PyJ8QgAAAABJRU5ErkJggg==";
const PAYMENT_PHONEPE_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAADlElEQVR4AeyYWUhUURjH/2fG1MgltcUHrSx0fBCNtJSIMreotIgWikDHip5aSCrBMAQ1K9CHojBbVNKHiiQywy2XeijUQMnMUWh5qsheZDCXmXu75z5cZh7OrGfuFMyF786553zL/3fOzJ1zrwb/+eED8PYC+lbAtwJuzoDdr1CWrnFvtq6+Lyuu3pitaxDVMLlWbENvTnx9nj0+mwCS8KsE4jOAbCOELIFKh1xLg3RRJM+z4+orbZVlAtCZB0gxvH0QUpIT35jLksEEIBDOsYLU7hcEcxGrJhMAIklmBanfr0lh1WQDEASxgtTuJwTBrJpsAFaEjf607dG4fDMdT94exoP2fYhLiLDhzWeIK0DSpkhsyV6N0LAARK0JQcWdLERGeXYhuQLUXR9ES+OYMrVLIwJliKAQf6WPd4MrgCgCtVWDaL49ouhctS4UZbcy4LeIayklv0eyNt4Yxv3q90qRxI0rcbYsTbnm2fAIABX46O6oFcSO/bE4dCKBDnE1jwFQlRSi7toQ6FeLXh8v2oD03TGgvwlqfn7ul3crgy5xGTrG8tE5XsC0k8UpkO7jVD+IhqCkeitaBo7I1tR7AKHhgfKYqyeNq4E0zj9AK4uibVcsfPlirNWFuRKqxDgBoMQojU/DvzD87rty7WzDZBJgnJ53NszK3y0A04KAi/pOSLtF5CY1WSWmfZY2+8ckj8/PmWV/OrYr4SEmP/6W+109uQXgalGecT4AnrPpSi5uKyCYpX2EhQJPbR0sSshNbgD0jjJjXJCT0lN0TCj98LhxA6BKLe8oRRWbkZoehYTkFdhzNB6L/LXUhbtxBWh/OqkI1En/0uW1mahp3olTpanQaokyxrPBFaCn9TP62r7w1Gc3F1cAummrOv8alUX9eNP5DYYPUxgZ+CE/HyzMm+2KccWBKwAVQCH6X35F+Zk+nD7Yhgv5HaDPB4JgfZeivjyMOwAPUc7kUA2A7oGcEeaor2oAj++NYm7WjKmfM45qc8hPNQD6dJa3vgn6nBaHhDnqxAYQYXQ0iaf9RIjTrBq2AIZYQWr3i9AwtTABiFasUVsoqx4R2FqYAJ3jha3S64QrrKRq9Uv/HhXdk/o2Vj0mAA3omii8RAjJE0WhF2r+JqRaAkiPKCC326AvpVpYZhOABkmvTF50TxzL6JrQB3cZ9MQhc9dPqvXKUJBpa+apNmp2AajTv2w+AG+vjm8FvL0CfwEAAP//btWZbwAAAAZJREFUAwDIU2ZwCMOAcwAAAABJRU5ErkJggg==";
const PAYMENT_UPI_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAAyCAYAAAAeP4ixAAAEJ0lEQVR4AeyXScgdRRDHJ+47uNz0oKC4gYqguO+KB1fwIB70piKIF/UigoInb4oIevOmVxUPZg/ZE5JcEkguCVkv2ReyL7/fY+pjpmd778HAlzCP+nd1dde/eqq7p6ffZdkl8hsSmW0LOazIsCI9zcCwtXqa2KnDDisy9dT1RBxWpKeJnTrssCJTT11PxGFFeprYqcPWrcgjRDs/AX7BV3mYQt4GdJukfnX2c20BCn2XU/8MZHWJvGrHBDie+wZvbm43qdSvzv4V8hWgTa6h809wF6hN5BU7wOtgTgv+p0+ZZwHSB6KpVlK/OvtBmB+DJrmFDsd9Dz2auHRFzPIZOk+BpaBJrqZDv53oheAq8DSQtwzdJKlfky3/B4rbQCp30rAclMZLE3kKh+uAAxxFu+frcII+fZw1H96krs/b2ngn8dHPSTpGPXipTVd2M8V3oCiPYqwA9wIleJWtFcusUxd8qCW5U2zH3OxUbgudgpfasW0/xekhoLxGsQg4ESZDNQteJZEI/Dhebe/HGvoN6KxRzWICHsNo462lXxntayrBS+1v6PsXeCr9jP4QaHuwvEj9SqAEr5TIrfS4dAfQ60CT+PDhtwen4O2j3sZL/brsL4l3GjwP/gC7wLNgG3D80njFd+QlHLR90DPU694N2/bT50zNR58FwVtA/RxoktSvy95MoN+AspHCJLagUx5NWWlFYluNOjqK3fT/CJTgzexXG2uQ+nXZhvie4m/goeAJSTVLebaVEvmEljlj4nb8fE9QWfB+12hB6tdlG2ovxdvgIAhJeaN2t9KocrEX4yayg0R9P1wJqo3i8hf9wratC1sLUYPneO6Sd/K+d3NdUeMkcj+sO8Am4MmBqpUHaHXg8Aub5rHEo1XH4BXjeILdR+fXoFbGSSQ962sD0Zj6+SDOZhe+gKvENyF9mY3rjcNbxBM43gMqMk4iEdjjthKg0PByXu/yy91mVMSPUy+1jetkfJ4z3s91SXUl4lXaD5LflcUlZtlI/bQP4dL1Xtj/Jn4RX15xPO34b2Id1+wDixRdibiUN0FaCQ6DJkn9wm7yL7Z76fSma/zgrcJB+0m046Nm5L+ZWqHSlUgsc+zfArVUdR/bkG4Pb69uizb4l8APn/x0vLC9qtj/F8VXoCJdiaQPWAmQN8SAkXDYkVju1qlSnuN74/Xvs1v7IyLUXoPaErkRkrdZVOafJfdzEzxVjuDo116et2ft1bSNKylP+1rI3ny97foN8a8DTVVpS8TLo/u3yqq2+A34lma3wAtoB3YmtTHHkpR3N6w3gLdkDwRv5Zj10pbIdig3gLb9HX3+q/wJX+UfCtvfQk8iKW89ZD/Abiu/9JjN0pZIM2sW9szWRCaeqiGRiaesZ8KwIj1P8MThhxWZeMp6Jgwr0vMETxz+klmRCwAAAP//t9vGMAAAAAZJREFUAwCYrQV0NSktdgAAAABJRU5ErkJggg==";
const PAYMENT_VISA_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAFRklEQVR4AexWe1CUVRT/fcsuzwVkl914yUpBpBSLEjaNGSmOBqlRzsR/OT4wZdJqrKlJZ5qaprFpSqsRG3MsG3vaiyltGAoFAY1kRCfSdUkUSF7L+yECy9c9d/mWb3F5zMDA4uw3e+4959zX+d3zuKvALP/cAGbagW4PuD0wyRtwh9AkL3DSy+88D2g2FMzVbir4Xpd5skOXeUp0DTrZEZx56qfgjfmxI13m4AEyXqkUyxUKcR0g+MNlPsFfANIFhXCGbITscwAgKLBXBDSycddiBSHIQym+LzfKAYBCMbhSPuii/Cq5XQ4A4FJhg9G+APnACADyodnBuwHMtJ/cHnBJD2i8OrA97lvkpu5A/hPbkZf6PN5MPAiFMGi310ulwNWPHkHjwWTUZj8Krb8KR7LiuEy6xLttxSLQV4ldT0Xh992JMO1dAvO+JcjbtQibl4dD/iXdE2BfS+vDgrzkw6PyTkOo5VYAPq7IwI6SnQjRG2DUmrFt/g9YEf6XfaOU+zVQe3tw+bdyC5o7+xEd4stlairre+Dr5YFfX12IF1IjER+pRpCfEgTIaPDHXK03TbPTSEDxbI59cAzGKQBpvqndgP03PgRi9kOECov1ZmkIaxN1dv6LwjqoPATM0/lwXUN7H9p7BvB0kh6xob5cV2Rqw9r3yrHsrTK8cexfFPzTyvXUhMzxxOpFw/uRLsGgpm5cGhMArS663AaEboIQ9xVW31tDKniz8Fll1HL+WtNNFJlaYWDGEwhSmtntU69Rq6jjdOm/bpw1t6OitgsH8mqRX9HC9dSsTw7jF9Da3Y/a5l5SgbzEmXGacQH8XdOFNnab0K6B3vA43y7lAQ38WHiQcPR0PUT2Byr6Ltvtk85c10Md/qxs5z01mSzmj7NwejgmkEQ7eSoVeHZpKJd/LG1EWVUn5xOmIoRoJ+ugiDNXmBeYoDZsQIyuD08m6pkE9FtFfF1Sz3l5/EseIADv/FyFAbYHTaJEzXklAa+nR5HIKT1JB12AJ+e/KWnAxWobACoKEZrxE3lcD9DOPIyIUQZigSEcK+M1JCH3ggVNHX2cdwaABvadqOZxT4lOMtGLaZGIi1ATa69GFGIXrncyAF1cT41xnj91Y9KEAJxmCSjtQodTdSGZkpd6ImchRHoi041urM+uwC9lTSRyott9kJVaKVQorw49twBbV0TwcWqMkVMEgAywsDJJm0o3V23pReGl4UoSM1RtunqtqGu7BXoH3s6IRtrCYFDcr1ustydma/cAzrL8kJfOKL0Pr2xUnukcooSp8gAlqT2MaGdGXxbVYSi0QdUmyM9WcSobenhSL71vDrakhOPzbXGguD+weT4ig715ed34SQV8PBVYM1SKSxmYl49egURlVzvYCWCA1RAEzo7aTCiEaHUxK5XUE1FSSslLckyIrdYTXzlUgaoab+IcM4Ruu29A5OXzg+PX8dDuUhSzkJRKJ63JZmWVwlGi3IvNpGYPn+q2B48PyJoJAzjCHiv9lgIQhW0tRH1bn30bqjakJ8o6fJnrc841IW3PecS+VIyIrEKeyHtyrqGlq5+Pv8t4mk904ryF66SGEp/0RBSqkt5ZP2EAzha7gs4NYKa9cKd5QLS94zN9rWOdL2L4Dxab5+ABEcIfTOfaPwG5cgMdAMA6+Bp7hYafV/lMV+BFNFtFcafcFAcAlsPLTVarwsgmHGNkew4Z4wI/suU7K8SElkPLauX2OACggZbPkmuaPn3sGUaBjAQXIbIlY6TxZO9tAEg5m8gNwKm3plHp9sA0XrbTo9wecHot06ic9R74HwAA//83pV+nAAAABklEQVQDABmYQH9YsLmbAAAAAElFTkSuQmCC";
const PAYMENT_RUPAY_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAFN0lEQVR4AexWe0xTVxj/3YvlYQsIgwICQmZxPAaszPEYEIkozugCkThcwoziMtRkk4h/ILJsKpKQsWz8YSKyuYTFmCGZ2wxsLohL2JDnxLGQwjpGeCNF3i9puTvnoNh2LS5hoWXpTb5zz/le5/ud33duLo81/lgAmJpACwMWBlZ4ApYWWuEBrjj8/8dAi1Lp3az4o6xJoRy/p1AK5iC0FiI37is6XtCnTIeBFlL8vFpoFsAlE4O9vrOp1rQWIkkaaO7SGrXrIPqnS41a+IQD5/xUY14zUpuTWs19rF2VLgBwCdpGs5wLwi7tunQAkIXZtI12kTpzDg7aa1Kz9nLtzS0ATM2ZhQELAys8gWVbKCenEnv2lCzJ3r1fIivrFjSaBaPbXr7csORPY1NTr+PSpXqj/sYM/PwkM83Oz7C3scEogOmpR2hpGWBx2+M3Izp6EwRBILpBdP41AqVyGL2948ze1TXG1rNzatTXdTNdRLgXIiK8MDIyg5s3Fejvn8Dw8DQaG3tRdaeD+dN8NA8VGjQ9Pc/0g4OTcG4tBvp+xhd15E2NRsQogKZf+6BWL8DVVYz0d7YifoeMpQgOdkNjUx9OnChHRUUbHpGiMzLKcfLk9wxY/8AkrHgOmZkxOHhQzmLs7W1QXd2Jw4e/RmFhDQo/rWHxdXU9OHXqBzanjpSpjIwKDBCw4p4qbGg4h/quX6BUtVOzQTEKoJ4kpxFDQ1NISfkK585WwcvLEWfOxKGhoYeaEBm1CffuD2COgAgNcUPLbwNML5Ax7cgNvPteOZmBxAfD09MBhw7Jcfx4JKRSCdOLrK0gFovAE8DKPx/iDmEmIUGGl/0Am1EFpBMdiBVGUNp8lfkbGgwC0CwIaCBU04DExADs3/8inaKnZwydnaNoax/GerE1AgOlqL272DLhEd6ofQzax9cJMj9nvBrljezsbaz4oqIGlJQ0o6zsd/T1jcPOdh1CCJtikgcchyJyTxwdbZGWFgZJbxVIv7I9wzCJ3tFujM+OsbX+YBBAa+sDTEzMQSKxwZG3tyIxKYDswbHWGB2dwQK5xPPzGhR8VI3KSiXo4+/vivZ2FZ3i/Zw4XMjdidOntyE62gcXL9ay/j96NBxbtrgwH3nYRohEhAGJNctH90xPf4XtKe65zXxKOSmuSuTISTgPB1tHptMfeH0FXbe3qeDhLkFcnC8reqB/kp1iQKArOVkXODjYwNnJDj4+G+Dubg+5fCNUqmm4ScUIk3vAzW2xRWguKrR96L2gl1mlmmK5Q0LdqYkxQSfh5NLHxvqCV8/A7kE9fnTdjm+ei0POrjx4OHhSF4NiEEBychA++3wfjh2LYEEBAa4oKkpEfv5rbPNr11Jw5co+HDgQguLiJOTm7kAUaRcac56cPAvSGvLyEvDtd6mEidfZHaJ+sTG+yLvwE1pbh7DeTkTuxuJedoN1GIzMR41LNLJ3fgBHIyf/JL1BAE+M/+Wb4ziddArFEDo6HkImc8aHZ+PZ1446THvEYMxnN96UvwVrKxuqWlZWDYB+FZGR3ozlgoLdCAqSLpkFfh14jgfH80u65Sb/zmu5DCa2WQCYmABYGDArBshP8oSpC3rm/oKg80+h30K3n5nA1A4Cd0u7BB0A5AucJYD8/ml7mNd8mBcJmdol6QAI9X++TbSOCwW46xAwDnN5aC0LKOWthJdC/fwW/+Uf16YDgOqCZbJuuf/mN+QBMke5v4wzC6G1BMpS9Iun9f4DAFWuJbEAMMjWKiotDKziYRvcysKAwWNZReWaZ+BvAAAA///bAfYVAAAABklEQVQDANpoQH+JjIujAAAAAElFTkSuQmCC";
const PAYMENT_AMEX_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAEIUlEQVR4AexWe2hTZxT/3aRZH7Nt0gRdQjuHFPeyiejqcOuEMZibbuiQqXMPkGHdX2PoiIVu7OHG1rK5zSmK+AAff6j1hQ8UrYiKD5DWWnxUKmptEmxrkyZaa9vk83xXc/1uexOFYHsrN/Q0557zfef+fud3vptrwhD/GAQGW0BDAUOBFDtgjFCKDUx5+7OngGtBfYFzUX2V01sXdnrPMX1YXXiE9+wOl7fu5b6SqRTg4GNpsbNgbAYgZUM3HynbBNP0GJNOcowiLBUBZsE/EqQ8cYGefEmCDRb2t4hJRQAs9r6Y1KPPgMkiLjUBXY2NCFPwGXKEK/QhIKaGhm8QGGydDAUMBVLswBON0ChHOpr/LIK/ogi/fOxUbrliToEc4/GSwmFKPNNiwvmfXlNySoIcvlbLeP0pYx48IU0SEK/9+3QX7Ur890QESt9xQALgD/Xgs+I85GSYVRVj9OvyzSSHEptdbIMtywxGcSUoOE3t3Vh+pFVlwc5eLJtdgPEjs7B4mgvTPFZU1YTwwy6/sLO/+1gCVgLy6XgrjjXexpLqFgxLN+HzCTZVpYMXw3h3dDZGj0iHmdo3r8SBcFcUNU2dqnXxi9ZIL3af61Bs7Ylb+GrddfBGVJWOwtyJdhy6FMHCquaETYjXeiyBLybkgY/EtpoQqqlo+G4UX7/tgMVMOj+ssupYG+g9BaUE/IPXc/CS/TlsONWOyL3owxXqL97l/d8WIm6lpHDtjU5srQkiPU1CLzEp3+lHTzSBhEK5pAQ4yLlv2eXl/83KR235K8jJNMNltWBqUa4c5/8uBLpwnBSaMc6GBe8NR3cvw+rjbTylaaeu3sHEigbFlh5uwSdjrfjyTTtaSJ00UpGfgQw6S5oFhGBSAhykM9eCzWeC8G73yVa2w4eunhjmU9eEOuAq8O696syg2Q3iJgER86I/PDsNH7lzFeMj9+/MfPhC3Zi8tBErj7Zh3ItZ+J+aRlzErf38pATmldjR2R3Dz3sC2Hi6Xbb1NBrba0Pw5GfijZHPKwWrGyJobL0nzzEHoCQ0HP5UK//wBcTtO1ItQmdmzppruBnuwW/7AvL54A0sn+LUqPAolJTA1GVXUPjjeXTQ3D/aAny/zQfXonoU/3FJ/uZ5/sSZ9Ndl5JfVy0T4eg6Ir+N+3Pi1lo359SKuUAP4OjoCmL+pSa69eG+AhxJaUgIJd+koYRAYbDEMBQwFUuzAszZCLJJiQ57+doYO8SYqBWJg1WJSjz69NB4QcakImCGV0S9qUFygJ58xdksCWyhiUhHwV3oaTFHJQyy3QkJYXDioPmGhl/ct9AY/1lfpaRaxqAjwhH9J0Q1/hXtmoMKdG6h0S7owwuKvdM/qC57j7UeAB4eSGQQ01RrAoKHAADZb81aGApptGcDgkFfgPgAAAP//EJzS8wAAAAZJREFUAwBLoO9wqux3LQAAAABJRU5ErkJggg==";

function FooterSection({ onNavigate, onOpenQuote, onOpenCrm, onNavigateSection, onOpenProductsCategory }) {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleNewsletterSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }
    setIsSubscribing(true);
    // 1. Direct dispatch to proprietor inbox auladates@gmail.com
    try {
      await fetch("https://formsubmit.co/ajax/auladates@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          _subject: "📰 New Aula Dates VIP Newsletter Subscriber - " + newsletterEmail,
          _captcha: "false",
          _template: "table",
          "Proprietor Notification": "New VIP Newsletter Subscription",
          "Subscriber Email": newsletterEmail,
          "Timestamp": new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
          "Recipient": "auladates@gmail.com"
        })
      });
    } catch (err) {
      console.warn("Newsletter FormSubmit dispatch:", err);
    }
    // 2. Also record in local CRM
    try {
      await fetch("/api/crm/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Newsletter Subscriber",
          email: newsletterEmail,
          requirement: "VIP Newsletter",
          notes: "Subscribed via footer newsletter box",
          proprietorEmail: "auladates@gmail.com"
        })
      });
    } catch (err) {}
    setIsSubscribing(false);
    setNewsletterSubmitted(true);
    setNewsletterEmail("");
  };

  return React.createElement("footer", { className: "w-full max-w-[1780px] 2xl:max-w-[1920px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-10 border-t border-dashed border-[#5A4526]" },
    // Row 1: Stacked/Centered on Mobile (< md), Arabic on Left + Social Icons on Right for Tablet & Desktop (md+)
    React.createElement("div", { id: "footer-top-row", className: "flex flex-col md:flex-row items-center justify-between gap-4 py-2" },
      React.createElement("div", { className: "text-2xl sm:text-3xl md:text-4xl font-serif text-white tracking-wide select-none leading-none flex items-center h-10 my-auto" },
        "أولا للتمور والفواكه المجففة"
      ),
      React.createElement("div", { className: "flex items-center gap-3 shrink-0 h-10 my-auto" },
        // 1. Facebook (Direct crisp inline SVG)
        React.createElement("a", {
          href: "https://www.facebook.com/p/Aula-dates-dry-fruits-61556433600367/",
          target: "_blank",
          rel: "noopener noreferrer",
          className: "w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#EBDCB9] text-[#181102] flex items-center justify-center hover:opacity-90 shadow-sm transition",
          title: "Follow Aula Dates on Facebook"
        },
          React.createElement("svg", { viewBox: "0 0 24 24", width: "20", height: "20", fill: "currentColor" },
            React.createElement("path", { d: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" })
          )
        ),
        // 2. Instagram (Direct crisp inline SVG)
        React.createElement("a", {
          href: "https://www.instagram.com/aula_dates?utm_source=qr&lqvp=MTVzb2tzZnUwZzZ2cQ%3D%3D",
          target: "_blank",
          rel: "noopener noreferrer",
          className: "w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#EBDCB9] text-[#181102] flex items-center justify-center hover:opacity-90 shadow-sm transition",
          title: "Follow Aula Dates on Instagram"
        },
          React.createElement("svg", {
            viewBox: "0 0 24 24",
            width: "20",
            height: "20",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round"
          },
            React.createElement("rect", { x: "2", y: "2", width: "20", height: "20", rx: "5", ry: "5" }),
            React.createElement("path", { d: "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" }),
            React.createElement("line", { x1: "17.5", y1: "6.5", x2: "17.51", y2: "6.5" })
          )
        ),
        // 3. WhatsApp (Direct crisp inline SVG)
        React.createElement("a", {
          href: "https://wa.me/919360171909?text=Hi%20Aula%20Dates,%20I%20would%20like%20to%20inquire%20about%20your%20premium%20dates%20and%20dry%20fruits",
          target: "_blank",
          rel: "noopener noreferrer",
          className: "w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#EBDCB9] text-[#181102] flex items-center justify-center hover:opacity-90 shadow-sm transition",
          title: "Chat with Aula Dates on WhatsApp"
        },
          React.createElement("svg", { viewBox: "0 0 24 24", width: "20", height: "20", fill: "currentColor" },
            React.createElement("path", { d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" })
          )
        ),
        // 4. Gmail (Direct crisp inline SVG)
        React.createElement("a", {
          href: "mailto:auladates@gmail.com",
          className: "w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[#EBDCB9] text-[#181102] flex items-center justify-center hover:opacity-90 shadow-sm transition",
          title: "Send email to auladates@gmail.com"
        },
          React.createElement("svg", {
            viewBox: "0 0 24 24",
            width: "20",
            height: "20",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round"
          },
            React.createElement("path", { d: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" }),
            React.createElement("polyline", { points: "22,6 12,13 2,6" })
          )
        )
      )
    ),

    // Dashed divider
    React.createElement("div", { className: "border-b border-dashed border-[#5A4526]" }),

    // Row 2: HOME Section Anchors & PRODUCTS Filter Categories
    React.createElement("div", { className: "py-6 space-y-4" },
      // Horizontal row for HOME
      React.createElement("div", { className: "flex flex-wrap items-center gap-x-3 md:gap-x-4 lg:gap-x-5 gap-y-2.5 text-xs sm:text-sm text-[#A8987E] font-satoshi" },
        React.createElement("h4", { className: "font-serif text-white text-base md:text-lg tracking-wide uppercase font-bold min-w-[100px] shrink-0" }, "HOME"),
        [
          { label: "Why Us", id: "why-us" },
          { label: "About Us", id: "about-us" },
          { label: "Testimonials", id: "testimonials" },
          { label: "FAQ's", id: "faqs" }
        ].map((item, idx) =>
          React.createElement(React.Fragment, { key: item.id },
            idx > 0 && React.createElement("span", { className: "text-[#5A4526] hidden sm:inline" }, "•"),
            React.createElement("a", {
              href: "#" + item.id,
              onClick: (e) => {
                e.preventDefault();
                if (typeof onNavigateSection === "function") onNavigateSection(item.id);
                else onNavigate("home");
              },
              className: "cursor-pointer hover:text-white transition whitespace-nowrap"
            }, item.label)
          )
        )
      ),

      // Horizontal row for PRODUCTS (synced with ProductsCatalogView filter pills)
      React.createElement("div", { className: "flex flex-wrap items-center gap-x-3 md:gap-x-4 lg:gap-x-5 gap-y-2.5 text-xs sm:text-sm text-[#A8987E] font-satoshi" },
        React.createElement("h4", { className: "font-serif text-white text-base md:text-lg tracking-wide uppercase font-bold min-w-[100px] shrink-0" }, "PRODUCTS"),
        PRODUCT_FILTER_CATEGORIES.map((cat, idx) =>
          React.createElement(React.Fragment, { key: cat },
            idx > 0 && React.createElement("span", { className: "text-[#5A4526] hidden sm:inline" }, "•"),
            React.createElement("a", {
              href: "#products/" + categoryToSlug(cat),
              onClick: (e) => {
                e.preventDefault();
                if (typeof onOpenProductsCategory === "function") onOpenProductsCategory(cat);
                else onNavigate("products");
              },
              className: "cursor-pointer hover:text-white transition whitespace-nowrap"
            }, cat)
          )
        )
      )
    ),

    // Row 3: Subscribe to Newsletter on Left + Get Custom Quote CTA on Right
    React.createElement("div", {
      id: "footer-dashed-band",
      className: "border-t border-b border-dashed border-[#5A4526] py-10 md:py-14 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 md:gap-8 w-full max-w-full"
    },

      // Subscribe to Newsletter on Left
      React.createElement("div", {
        id: "footer-newsletter-box",
        className: "w-full max-w-md h-[78px] min-h-[78px] flex flex-col justify-between items-start"
      },
        React.createElement("h4", { className: "font-serif text-white text-xs sm:text-sm tracking-wider uppercase font-bold w-full text-left leading-none" }, "SUBSCRIBE TO NEWSLETTER"),
        newsletterSubmitted ? (
          React.createElement("div", { className: "w-full h-[52px] px-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2" },
            React.createElement("span", { className: "text-base font-black" }, "✓"),
            React.createElement("span", null, "Subscribed! Delivered to auladates@gmail.com")
          )
        ) : (
          React.createElement("form", {
            onSubmit: handleNewsletterSubmit,
            className: "flex items-center w-full h-[52px] bg-[#FCECD0] rounded-xl overflow-hidden px-1.5 shadow-sm"
          },
            React.createElement("input", {
              type: "email",
              required: true,
              value: newsletterEmail,
              onChange: (e) => setNewsletterEmail(e.target.value),
              placeholder: "Your Email",
              className: "flex-1 px-4 py-2 bg-transparent text-[#181102] text-sm font-satoshi placeholder-[#7A6A55] focus:outline-none"
            }),
            React.createElement("button", {
              type: "submit",
              disabled: isSubscribing,
              className: "bg-transparent text-[#181102] font-bold px-4 py-2 text-base hover:opacity-80 transition cursor-pointer"
            }, isSubscribing ? "..." : "→")
          )
        )
      ),

      // Custom Quote CTA Button on Right
      React.createElement("button", {
        type: "button",
        onClick: onOpenQuote,
        className: "px-6 py-3.5 h-[52px] rounded-xl bg-[#EAA352] hover:bg-[#dfceaa] text-[#181102] font-satoshi font-bold text-sm tracking-wide inline-flex items-center gap-2 shadow-md transition active:scale-95 cursor-pointer shrink-0 w-fit"
      }, "Get Custom Quote →")
    ),

    // Row 4: Bottom Copyright & Payment Methods
    React.createElement("div", { className: "flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#A8987E]" },
      React.createElement("div", null, "© 2026-2027 Aula Dates & Dry Fruits. All rights reserved."),
            // Monochromatic Payment Badges (Clean, Sharp & 100% Legible with Official Uploaded Logos)
      React.createElement("div", { className: "flex items-center gap-2 sm:gap-2.5 flex-wrap justify-center text-[#EBDCB9]" },
        // 1. Google Pay
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center gap-1.5 shadow-sm cursor-default",
          title: "Google Pay"
        },
          React.createElement("img", {
            src: PAYMENT_GPAY_SRC,
            alt: "Google Pay",
            className: "w-4 h-4 sm:w-5 sm:h-5 object-contain shrink-0"
          }),
          React.createElement("span", { className: "text-xs font-bold tracking-tight text-white font-sans" }, "GPay")
        ),

        // 2. PhonePe
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center gap-1.5 shadow-sm cursor-default",
          title: "PhonePe"
        },
          React.createElement("img", {
            src: PAYMENT_PHONEPE_SRC,
            alt: "PhonePe",
            className: "w-4 h-4 sm:w-5 sm:h-5 object-contain rounded shrink-0"
          }),
          React.createElement("span", { className: "text-xs font-bold tracking-tight text-[#EBDCB9] font-sans" }, "PhonePe")
        ),

        // 4. Visa
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center justify-center shadow-sm cursor-default",
          title: "Visa"
        },
          React.createElement("img", {
            src: PAYMENT_VISA_SRC,
            alt: "Visa",
            className: "h-4 sm:h-5 w-auto object-contain rounded shrink-0"
          })
        ),

        // 5. Mastercard
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center gap-1.5 shadow-sm cursor-default",
          title: "Mastercard"
        },
          React.createElement("svg", { className: "h-3.5 sm:h-4 w-5 sm:w-6 shrink-0", viewBox: "0 0 32 20" },
            React.createElement("circle", { cx: "10", cy: "10", r: "8", fill: "#EB001B" }),
            React.createElement("circle", { cx: "22", cy: "10", r: "8", fill: "#F79E1B", fillOpacity: "0.9" }),
            React.createElement("path", { d: "M16 4.3a8 8 0 0 0 0 11.4 8 8 0 0 0 0-11.4z", fill: "#FF5F00" })
          ),
          React.createElement("span", { className: "text-[11px] font-bold tracking-tight text-[#EBDCB9] lowercase font-sans hidden sm:inline" }, "mastercard")
        ),

        // 6. American Express (AMEX)
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center justify-center shadow-sm cursor-default",
          title: "American Express (AMEX)"
        },
          React.createElement("img", {
            src: PAYMENT_AMEX_SRC,
            alt: "AMEX",
            className: "h-4 sm:h-5 w-auto object-contain rounded shrink-0"
          })
        ),

        // 7. RuPay
        React.createElement("div", {
          className: "h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[#140D01] border border-[#5A4526]/80 hover:border-[#EAA352] transition flex items-center justify-center shadow-sm cursor-default",
          title: "RuPay"
        },
          React.createElement("img", {
            src: PAYMENT_RUPAY_SRC,
            alt: "RuPay",
            className: "h-4 sm:h-5 w-auto object-contain rounded shrink-0"
          })
        )
      ),
      React.createElement("div", { className: "flex items-center gap-4" },
        React.createElement("span", { className: "hover:text-white cursor-pointer whitespace-nowrap" }, "Terms & Conditions"),
        React.createElement("span", null, "|"),
        React.createElement("span", { className: "hover:text-white cursor-pointer whitespace-nowrap" }, "Privacy Policy")
      )
    )
  );
}

// ========================================================
// ERROR BOUNDARY & ROOT RENDER
// ========================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return React.createElement("div", { className: "min-h-screen bg-[#261900] text-white p-8 flex flex-col items-center justify-center space-y-4" },
        React.createElement("h1", { className: "text-2xl font-bold text-[#FFCE22]" }, "Aula Dates & Dry Fruits"),
        React.createElement("p", { className: "text-sm text-gray-300" }, "An unexpected error occurred while loading."),
        React.createElement("button", {
          onClick: () => window.location.reload(),
          className: "px-6 py-2.5 bg-[#FFCE22] text-[#261900] rounded-full font-bold text-xs"
        }, "Reload Application")
      );
    }
    return this.props.children;
  }
}

function mountAulaApp() {
  const rootElement = document.getElementById("root");
  if (!rootElement) return;
  if (typeof ReactDOM === 'undefined' || typeof React === 'undefined') {
    setTimeout(mountAulaApp, 50);
    return;
  }
  try {
    if (typeof ReactDOM.createRoot === 'function') {
      const root = ReactDOM.createRoot(rootElement);
      root.render(
        React.createElement(ErrorBoundary, null, React.createElement(App))
      );
    } else if (typeof ReactDOM.render === 'function') {
      ReactDOM.render(
        React.createElement(ErrorBoundary, null, React.createElement(App)),
        rootElement
      );
    }
  } catch (err) {
    console.error("Failed to render root:", err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAulaApp);
} else {
  mountAulaApp();
}


// ========================================================
// CRM LEADS ADMIN PORTAL MODAL
// ========================================================
function CrmLeadsModal({ isOpen, onClose }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch('/api/crm/leads')
        .then(res => res.json())
        .then(data => {
          if (data && data.leads) setLeads(data.leads);
          setLoading(false);
        })
        .catch(err => {
          console.warn('Could not load CRM leads:', err);
          setLoading(false);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return React.createElement("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-lg animate-toast-bounce overflow-y-auto"
  },
    React.createElement("div", {
      className: "bg-brand-card border-2 border-brand-border w-full max-w-4xl rounded-3xl p-6 sm:p-10 space-y-6 relative shadow-2xl my-auto text-left"
    },
      React.createElement("div", { className: "flex items-center justify-between border-b border-brand-border pb-4" },
        React.createElement("div", null,
          React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement("span", { className: "w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" }),
            React.createElement("h2", { className: "text-2xl sm:text-3xl font-cabinet font-black text-white uppercase tracking-tight" }, "CRM LEADS & CUSTOMER INQUIRIES")
          ),
          React.createElement("p", { className: "text-xs sm:text-sm text-brand-sandMuted font-satoshi mt-1" }, "Real-time CRM lead capture database (HubSpot, Zoho, Salesforce export ready)")
        ),
        React.createElement("button", {
          onClick: onClose,
          className: "w-10 h-10 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center text-brand-sand hover:text-white"
        }, React.createElement("i", { "data-lucide": "x", className: "w-5 h-5" }))
      ),

      React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-4 bg-brand-surface/60 p-4 rounded-2xl border border-brand-border" },
        React.createElement("div", { className: "flex items-center gap-3" },
          React.createElement("span", { className: "text-xs font-bold text-brand-sandMuted uppercase tracking-wider" }, "Total Captured:"),
          React.createElement("span", { className: "px-3 py-1 rounded-full bg-brand-gold text-brand-canvas font-black text-sm" }, leads.length + " Leads")
        ),
        React.createElement("a", {
          href: "/api/crm/leads/export.csv",
          download: "aula_crm_leads.csv",
          className: "btn-gold px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow"
        },
          React.createElement("i", { "data-lucide": "download", className: "w-4 h-4" }),
          React.createElement("span", null, "Download CRM Leads CSV")
        ),
        React.createElement("a", {
          href: "/shopify_products_import.csv",
          download: "aula_shopify_products_import.csv",
          className: "px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 transition shadow"
        },
          React.createElement("i", { "data-lucide": "file-spreadsheet", className: "w-4 h-4" }),
          React.createElement("span", null, "Shopify Catalog CSV (197 Variants)")
        )
      ),

      React.createElement("div", { className: "max-h-[380px] overflow-y-auto space-y-3 pr-1" },
        loading ? (
          React.createElement("div", { className: "text-center py-12 text-brand-sandMuted font-satoshi" }, "Fetching live CRM leads...")
        ) : leads.length === 0 ? (
          React.createElement("div", { className: "text-center py-12 text-brand-sandMuted font-satoshi space-y-2" },
            React.createElement("p", { className: "text-base font-bold text-white" }, "No inquiries recorded yet."),
            React.createElement("p", { className: "text-xs" }, "New requests submitted through the Quote Modal or Checkout flow will automatically appear here.")
          )
        ) : (
          leads.map((ld, i) =>
            React.createElement("div", {
              key: ld.leadId || i,
              className: "p-4 rounded-2xl bg-brand-surface border border-brand-border hover:border-brand-gold/40 transition space-y-2"
            },
              React.createElement("div", { className: "flex items-center justify-between gap-2" },
                React.createElement("div", { className: "flex items-center gap-2" },
                  React.createElement("span", { className: "font-bold text-white text-sm" }, ld.name),
                  React.createElement("span", { className: "px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-gold/20 text-brand-gold border border-brand-gold/30" }, ld.requirement)
                ),
                React.createElement("span", { className: "text-[11px] font-mono text-brand-sandMuted" }, new Date(ld.timestamp).toLocaleString())
              ),
              React.createElement("div", { className: "flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-sand" },
                ld.phone && React.createElement("span", null, "📞 " + ld.phone),
                ld.email && React.createElement("span", null, "✉️ " + ld.email),
                ld.utmSource && React.createElement("span", { className: "text-brand-sandMuted font-mono" }, "Source: " + ld.utmSource)
              ),
              ld.notes && React.createElement("p", { className: "text-xs text-brand-sand/80 italic bg-brand-card/60 p-2.5 rounded-xl border border-brand-border/60" }, "Note: " + ld.notes)
            )
          )
        )
      )
    )
  );
}
