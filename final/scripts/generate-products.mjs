/**
 * Generates public/api/products.json — the "database" of the TechVault fake API.
 *
 * Products #1–#24 are the hand-written SKUs from the earlier homeworks; #25–#120 are
 * generated from templates with a seeded random generator, so every run produces
 * exactly the same file.
 *
 * Run:  node scripts/generate-products.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = resolve(root, 'public/api/products.json');

/* Seeded PRNG (mulberry32) so the output is deterministic. */
function createRandom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = createRandom(20261202);
const pick = (list) => list[Math.floor(random() * list.length)];
const between = (min, max) => min + random() * (max - min);
const intBetween = (min, max) => Math.floor(between(min, max + 1));

/* Connectivity of the original 24 SKUs (they were written before this field existed). */
const DEFAULT_CONNECTIVITY = {
  Laptops: ['USB-C', 'HDMI', 'Bluetooth', 'Wi-Fi'],
  Smartphones: ['USB-C', 'Bluetooth', 'NFC', '5G'],
  Tablets: ['USB-C', 'Bluetooth', 'Wi-Fi'],
  Audio: ['Bluetooth'],
  Accessories: ['USB-C'],
  Wearables: ['Bluetooth', 'NFC'],
};

const TEMPLATES = {
  Laptops: {
    count: 10,
    code: 'LPT',
    models: ['Lenovo ThinkBook 14 G7', 'ASUS Zenbook S 14', 'Dell XPS 13 Plus', 'HP Spectre x360 16', 'Acer Swift Go 16', 'MSI Stealth 17', 'Razer Blade 15', 'Framework Laptop 13 DIY', 'ASUS Vivobook Pro 15', 'Dell Inspiron 16 Plus'],
    price: [699, 3299],
    weight: [1.1, 2.6],
    specs: () => `${pick(['Intel Core Ultra 7', 'Intel Core Ultra 9', 'AMD Ryzen 7', 'AMD Ryzen 9'])}, ${pick([16, 32, 64])}GB RAM, ${pick(['512GB', '1TB', '2TB'])} NVMe SSD, ${pick(['14" OLED', '15.6" IPS 165Hz', '16" Mini-LED', '13.4" OLED Touch'])}`,
    connectivity: () => pick([
      ['USB-C', 'HDMI', 'USB-A', 'Bluetooth', 'Wi-Fi'],
      ['USB-C', 'Bluetooth', 'Wi-Fi'],
      ['USB-C', 'Thunderbolt', 'HDMI', 'Bluetooth', 'Wi-Fi'],
    ]),
    tags: ['ultrabook', 'gaming', 'creator', 'business', 'student', 'oled'],
  },
  Smartphones: {
    count: 10,
    code: 'PHN',
    models: ['Samsung Galaxy A56', 'Google Pixel 9a', 'Xiaomi Redmi Note 14 Pro', 'OnePlus 13R', 'Nothing Phone (3a)', 'Motorola Edge 50 Pro', 'Sony Xperia 10 VI', 'Honor Magic 7 Lite', 'Samsung Galaxy Z Flip 6', 'Google Pixel 9 Pro Fold'],
    price: [299, 1799],
    weight: [0.17, 0.26],
    specs: () => `${pick(['Snapdragon 8 Gen 3', 'Dimensity 8300', 'Tensor G4', 'Exynos 1580'])}, ${pick([8, 12, 16])}GB RAM, ${pick(['128GB', '256GB', '512GB'])}, ${pick(['6.1"', '6.5"', '6.7"'])} AMOLED 120Hz, ${pick([4500, 5000, 5500])}mAh`,
    connectivity: () => ['USB-C', 'Bluetooth', 'NFC', '5G'],
    tags: ['android', '5g', 'camera', 'foldable', 'budget', 'flagship'],
  },
  Tablets: {
    count: 8,
    code: 'TAB',
    models: ['Samsung Galaxy Tab S10 FE', 'Lenovo Tab P12 Pro', 'Xiaomi Pad 7 Pro', 'Microsoft Surface Go 4', 'OnePlus Pad 2', 'Huawei MatePad 11.5', 'Samsung Galaxy Tab S9+', 'Lenovo Tab Extreme'],
    price: [329, 1599],
    weight: [0.45, 0.9],
    specs: () => `${pick(['11"', '12.4"', '13"', '14.5"'])} ${pick(['LCD 144Hz', 'AMOLED', 'OLED'])}, ${pick([8, 12, 16])}GB RAM, ${pick(['128GB', '256GB', '512GB'])}, stylus support`,
    connectivity: () => pick([['USB-C', 'Bluetooth', 'Wi-Fi'], ['USB-C', 'Bluetooth', 'Wi-Fi', '5G']]),
    tags: ['tablet', 'stylus', 'note-taking', 'media', 'student'],
  },
  Audio: {
    count: 12,
    code: 'AUD',
    models: ['Sony WH-CH720N', 'Bose QuietComfort Ultra', 'Sennheiser Momentum 4', 'JBL Tour One M2', 'Audio-Technica ATH-M50xBT2', 'Shure MV7+ Podcast Mic', 'Beyerdynamic DT 770 Pro', 'Rode NT-USB+ Mic', 'JBL Charge 5 Speaker', 'Sennheiser HD 600', 'JBL Live Pro 2', 'Rode PodMic USB'],
    price: [79, 649],
    weight: [0.05, 1.1],
    specs: (model) =>
      /mic/i.test(model)
        ? `${pick(['Cardioid capsule', 'Dynamic capsule', 'Condenser capsule'])}, ${pick(['24-bit/48kHz', '32-bit float', 'Built-in headphone output'])}`
        : /speaker/i.test(model)
          ? `${pick(['360° sound', 'Deep bass radiator'])}, ${pick(['IP67 rated', '20h battery'])}`
          : `${pick(['Active noise cancelling', 'Studio reference tuning', 'Spatial audio'])}, ${pick(['30h battery', '50h battery', 'wired monitoring'])}`,
    connectivity: () => pick([['Bluetooth'], ['Bluetooth', '3.5mm'], ['USB-C'], ['3.5mm'], ['USB-C', 'XLR']]),
    tags: ['headphones', 'anc', 'microphone', 'studio', 'podcast', 'speaker'],
  },
  Accessories: {
    count: 12,
    code: 'ACC',
    models: ['Anker 7-in-1 USB-C Hub', 'CalDigit Thunderbolt 4 Dock', 'Satechi Multiport Adapter V2', 'Ugreen 100W GaN Charger', 'CalDigit Element Hub', 'Logitech C920 Pro Webcam', 'Elgato Facecam MK.2', 'Elgato Key Light Air', 'Belkin MagSafe Stand', 'Satechi Laptop Riser Pro', 'Elgato Stream Deck MK.2', 'Elgato 4K Capture Card'],
    price: [29, 399],
    weight: [0.08, 1.2],
    specs: (model) =>
      /hub|dock|adapter/i.test(model)
        ? `${pick(['Aluminium body', 'Compact travel design'])}, ${pick(['100W pass-through', '4K@60Hz HDMI', 'Dual 4K displays'])}, USB 3.2 Gen 2`
        : /webcam|facecam/i.test(model)
          ? `${pick(['1080p60', '4K30'])} video, ${pick(['auto-focus', 'HDR', 'privacy shutter'])}`
          : /charger/i.test(model)
            ? `${pick(['GaN', 'Fast-charge PD 3.1'])}, ${pick(['3 ports', '4 ports'])}`
            : `${pick(['Aluminium body', 'Desk-mounted', 'Plug-and-play'])}, ${pick(['adjustable height', 'app control', 'USB-C powered'])}`,
    connectivity: (model) =>
      /hub|dock|adapter/i.test(model) ? ['USB-C', 'HDMI', 'USB-A', 'DisplayPort'] : pick([['USB-C'], ['USB-A'], ['USB-C', 'USB-A']]),
    tags: ['hub', 'charger', 'webcam', 'streaming', 'desk', 'travel'],
  },
  Wearables: {
    count: 8,
    code: 'WRB',
    models: ['Garmin Forerunner 265', 'Samsung Galaxy Watch 7', 'Fitbit Charge 6', 'Huawei Watch GT 5', 'Amazfit Balance 2', 'Polar Vantage V3', 'Garmin Venu 3', 'Samsung Galaxy Ring'],
    price: [99, 699],
    weight: [0.003, 0.06],
    specs: () => `${pick(['AMOLED display', 'Transflective display', 'Sapphire lens'])}, ${pick(['GPS dual-band', 'ECG + SpO2', 'Sleep coaching'])}, ${pick(['7-day', '11-day', '14-day'])} battery`,
    connectivity: () => ['Bluetooth', 'NFC'],
    tags: ['fitness', 'gps', 'health', 'smartwatch', 'running'],
  },
  Monitors: {
    count: 18,
    code: 'MON',
    models: ['Dell UltraSharp U2724D', 'LG UltraGear 27GR95QE', 'ASUS ProArt PA279CRV', 'Samsung Odyssey G7 32"', 'BenQ PD2706U', 'Gigabyte M27Q X', 'AOC Q27G3XMN', 'ViewSonic VX2758A-2K-PRO', 'Dell S2722DC', 'LG 32UQ850-W', 'ASUS ROG Swift PG27AQDM', 'Samsung ViewFinity S9', 'BenQ SW272U', 'Gigabyte AORUS FO32U2P', 'AOC CU34G2X Ultrawide', 'ViewSonic VP2786-4K', 'Dell P2425HE', 'Samsung Smart Monitor M8'],
    price: [179, 1599],
    weight: [3.5, 9.5],
    specs: () => `${pick(['24"', '27"', '32"', '34" ultrawide'])} ${pick(['IPS', 'OLED', 'VA', 'Nano IPS'])}, ${pick(['1440p', '4K', '5K', '1080p'])} @ ${pick([60, 75, 144, 165, 240])}Hz, ${pick(['99% sRGB', '98% DCI-P3', 'HDR400', 'HDR True Black 400'])}`,
    connectivity: () => pick([['HDMI', 'DisplayPort'], ['USB-C', 'HDMI', 'DisplayPort'], ['HDMI'], ['USB-C', 'HDMI']]),
    tags: ['monitor', '4k', 'gaming', 'color-accurate', 'usb-c', 'ultrawide'],
  },
  Peripherals: {
    count: 18,
    code: 'PER',
    models: ['Logitech MX Keys S', 'Logitech MX Anywhere 3S', 'Keychron V1 Max', 'Keychron K2 Pro', 'Razer DeathAdder V3', 'Razer Basilisk V3 Pro', 'SteelSeries Apex Pro TKL', 'SteelSeries Aerox 5 Wireless', 'Corsair K70 RGB Pro', 'Corsair M75 Wireless', 'Microsoft Ergonomic Keyboard', 'Microsoft Arc Mouse', 'HyperX Alloy Origins 65', 'HyperX Pulsefire Haste 2', 'NuPhy Air75 V2', 'NuPhy Halo75', 'Logitech G Pro X Superlight 2', 'Logitech Lift Vertical Mouse'],
    price: [39, 249],
    weight: [0.06, 1.3],
    specs: (model) =>
      /mouse|anywhere|deathadder|basilisk|aerox|m75|pulsefire|superlight|lift/i.test(model)
        ? `${pick(['26K DPI optical sensor', '8K DPI sensor', 'Ergonomic grip'])}, ${pick(['70-day battery', 'PTFE feet', 'Multi-device pairing'])}`
        : `${pick(['Mechanical hot-swap switches', 'Low-profile switches', 'Gasket-mounted'])}, ${pick(['RGB backlight', 'Multi-device pairing', '75% layout'])}`,
    connectivity: () => pick([['Bluetooth', '2.4GHz', 'USB-C'], ['USB-A'], ['Bluetooth'], ['USB-C', 'Bluetooth']]),
    tags: ['keyboard', 'mouse', 'mechanical', 'ergonomic', 'gaming', 'wireless'],
  },
};

const DESCRIPTION_HINTS = {
  Laptops: 'a portable workstation for coding, design and everyday work.',
  Smartphones: 'a daily-driver phone with a strong camera and all-day battery.',
  Tablets: 'a tablet for notes, drawing and media on the go.',
  Audio: 'audio gear for focused work, calls, music and content creation.',
  Accessories: 'a desk accessory that connects and powers the rest of your setup.',
  Wearables: 'a wearable for health tracking and notifications.',
  Monitors: 'an external display that turns a laptop into a full desk setup.',
  Peripherals: 'an input device for comfortable typing, gaming and precise control.',
};
const WARRANTIES = ['1-Year Limited Warranty', '2-Year Manufacturer Warranty', '3-Year Advanced Exchange'];
const SHIPPING = ['Ships within 24 hours', 'Ships in 2–3 business days', 'Ships in 1 week'];
const RETURNS = ['14-Day Return Policy', '30-Day Return Policy', '30-Day Zero-Restocking-Fee Return'];
const REVIEWERS = ['Aidar K.', 'Dana S.', 'Timur B.', 'Aruzhan M.', 'Elena V.', 'Marat Z.', 'Saule T.', 'Ilya P.'];
const COMMENTS = [
  'Exactly what my desk setup needed. Build quality is excellent.',
  'Great value for the price, setup took two minutes.',
  'Solid performance, a bit pricey but worth it.',
  'Works perfectly with my laptop over USB-C.',
  'Battery life is better than advertised.',
  'Good, but the software could be better.',
];

const round = (value, step) => Math.round(value / step) * step;

function generateItem(id, category, index) {
  const t = TEMPLATES[category];
  const title = t.models[index % t.models.length];
  const brand = title.split(' ')[0];
  const model = title.slice(brand.length + 1);
  const price = Math.max(19, round(between(...t.price), 10) - 1);
  const stock = random() < 0.08 ? 0 : intBetween(2, 80);
  const rating = Number(between(3.6, 5).toFixed(2));
  const reviewCount = intBetween(1, 3);

  return {
    id,
    title,
    sku: `TV-${t.code}-${String(id).padStart(3, '0')}`,
    category,
    brand,
    price,
    discountPercentage: random() < 0.4 ? intBetween(5, 25) : 0,
    rating,
    stock,
    weight: `${between(...t.weight).toFixed(2)} kg`,
    dimensions: `${between(5, 60).toFixed(1)} x ${between(3, 40).toFixed(1)} x ${between(0.5, 8).toFixed(1)} cm`,
    warrantyInformation: pick(WARRANTIES),
    shippingInformation: pick(SHIPPING),
    returnPolicy: pick(RETURNS),
    minimumOrderQuantity: 1,
    releaseYear: intBetween(2022, 2026),
    specs: t.specs(title),
    description: `${title}: ${DESCRIPTION_HINTS[category]} Picked by the TechVault team for modern work, study and play setups.`,
    connectivity: t.connectivity(model),
    tags: [...new Set([pick(t.tags), pick(t.tags), category.toLowerCase()])],
    reviews: Array.from({ length: reviewCount }, () => ({
      reviewer: pick(REVIEWERS),
      rating: intBetween(3, 5),
      date: `2026-${String(intBetween(1, 11)).padStart(2, '0')}-${String(intBetween(1, 28)).padStart(2, '0')}`,
      comment: pick(COMMENTS),
    })),
  };
}

const existing = JSON.parse(readFileSync(outFile, 'utf8'));
const original = existing
  .filter((item) => item.id <= 24)
  .map(({ availabilityStatus, thumbnail, ...item }) => ({
    ...item,
    connectivity: item.connectivity ?? DEFAULT_CONNECTIVITY[item.category] ?? ['USB-C'],
  }));

const generated = [];
let nextId = 25;
for (const category of Object.keys(TEMPLATES)) {
  for (let i = 0; i < TEMPLATES[category].count; i += 1) {
    generated.push(generateItem(nextId, category, i));
    nextId += 1;
  }
}

/* ------------------------------ Product photos ------------------------------
 * Every product gets a photo of its device type (see scripts/product-images.json,
 * downloaded by scripts/download-images.mjs). Photos of one type are used in turn. */
const photoSources = JSON.parse(readFileSync(resolve(root, 'scripts/product-images.json'), 'utf8'));

function photoType({ title, category }) {
  const t = title.toLowerCase();
  if (/\bring\b/.test(t)) return 'ring';
  if (/glasses|xreal/.test(t)) return 'glasses';
  if (/\bssd\b/.test(t)) return 'storage';
  if (category === 'Wearables') return /charge \d|band/.test(t) ? 'band' : 'smartwatch';
  if (/hub|dock|adapter/.test(t)) return 'hub';
  if (/webcam|facecam/.test(t)) return 'webcam';
  if (/charger|magsafe/.test(t)) return 'charger';
  if (/\bmic\b|sm7|podmic|nt-usb/.test(t)) return 'microphone'; // \b: not "Beyerdynamic" / "Ergonomic"
  if (/speaker/.test(t)) return 'speaker';
  if (/airpods pro|live pro|earbuds|buds/.test(t)) return 'earbuds';
  if (/mouse|mx master|anywhere|deathadder|basilisk|aerox|m75|pulsefire|superlight|lift/.test(t)) return 'mouse';
  if (/keyboard|keychron|mx keys|apex|k70|alloy|air75|halo75/.test(t) || category === 'Peripherals') return 'keyboard';
  return { Laptops: 'laptop', Smartphones: 'phone', Tablets: 'tablet', Monitors: 'monitor', Audio: 'headphones' }[category] ?? 'desk';
}

const photoCounters = {};
const all = [...original, ...generated].map((product) => {
  const type = photoType(product);
  const index = (photoCounters[type] = (photoCounters[type] ?? 0) + 1);
  const variant = ((index - 1) % photoSources[type].length) + 1;
  return { ...product, image: `images/products/${type}-${variant}.jpg` };
});

writeFileSync(outFile, `${JSON.stringify(all, null, 2)}\n`);
console.log(`Wrote ${all.length} products to ${outFile}`, photoCounters);
