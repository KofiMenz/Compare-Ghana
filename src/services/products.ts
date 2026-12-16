import { collection, doc, getDocs, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { Product, Promotion, Shop, Enquiry, Offer } from '../types';
import { GHANA_REGIONS } from '../config/ghana';

/* ------------------------------------------------------------------ */
/* Seed data — used when Firebase is not configured so the marketplace */
/* remains browsable in demo mode. Real data lives in Firestore.       */
/* ------------------------------------------------------------------ */

const seedShops: Shop[] = [
  { id: 'shop-1', name: 'Kofi Menz Electronics', region: 'Greater Accra', location: { latitude: 5.6037, longitude: -0.187 }, phone: '+233 24 000 0001', verified: true },
  { id: 'shop-2', name: 'Accra Tech Hub', region: 'Greater Accra', location: { latitude: 5.6145, longitude: -0.205 }, phone: '+233 55 000 0002', verified: true },
  { id: 'shop-3', name: 'Kumasi Digital Store', region: 'Ashanti', location: { latitude: 6.6885, longitude: -1.6244 }, phone: '+233 20 000 0003' },
  { id: 'shop-4', name: 'Tema Mobile World', region: 'Greater Accra', location: { latitude: 5.6698, longitude: -0.0166 }, phone: '+233 27 000 0004' },
  { id: 'shop-5', name: 'Takoradi Gadgets Ltd', region: 'Western', location: { latitude: 4.8961, longitude: -1.759 }, phone: '+233 50 000 0005' },
  { id: 'shop-6', name: 'Ho Tech Point', region: 'Volta', location: { latitude: 6.6005, longitude: 0.4713 }, phone: '+233 24 000 0006' },
  { id: 'shop-7', name: 'Tamale Electronics', region: 'Northern', location: { latitude: 9.4008, longitude: -0.8393 }, phone: '+233 20 000 0007' },
  { id: 'shop-8', name: 'Cape Coast Audio & TV', region: 'Central', location: { latitude: 5.1053, longitude: -1.2466 }, phone: '+233 55 000 0008' },
];

function offer(shopId: string, price: number, extra?: Partial<Offer>): Offer {
  const shop = seedShops.find((s) => s.id === shopId)!;
  return {
    shopId,
    shopName: shop.name,
    shopRegion: shop.region,
    price,
    currency: 'GHS',
    available: true,
    ...extra,
  };
}

const seedProducts: Product[] = [
  {
    id: 'p-s24',
    name: 'Samsung Galaxy S24 256GB',
    brand: 'Samsung',
    category: 'Smartphones',
    description: 'Flagship smartphone with Galaxy AI, 50MP camera and 6.2" Dynamic AMOLED 2X.',
    specs: [
      { label: 'Display', value: '6.2" Dynamic AMOLED 2X, 120Hz' },
      { label: 'RAM', value: '8 GB' },
      { label: 'Storage', value: '256 GB' },
      { label: 'Battery', value: '4,000 mAh' },
      { label: 'Camera', value: '50MP + 12MP + 10MP' },
      { label: 'OS', value: 'Android 14' },
    ],
    offers: [
      offer('shop-1', 6499),
      offer('shop-2', 6399, { promoCode: 'TECH10', promoNote: 'Extra 10% off with code' }),
      offer('shop-4', 6599),
      offer('shop-5', 6299),
    ],
    rating: 4.6,
    reviewCount: 132,
  },
  {
    id: 'p-iphone15',
    name: 'Apple iPhone 15 128GB',
    brand: 'Apple',
    category: 'Smartphones',
    description: 'A16 Bionic chip, 48MP main camera, USB-C, Dynamic Island.',
    specs: [
      { label: 'Display', value: '6.1" Super Retina XDR OLED' },
      { label: 'RAM', value: '6 GB' },
      { label: 'Storage', value: '128 GB' },
      { label: 'Battery', value: '3,349 mAh' },
      { label: 'Camera', value: '48MP + 12MP' },
      { label: 'OS', value: 'iOS 17' },
    ],
    offers: [offer('shop-1', 7200), offer('shop-2', 7150), offer('shop-4', 7300)],
    rating: 4.8,
    reviewCount: 210,
  },
  {
    id: 'p-tecno',
    name: 'Tecno Spark 20 128GB',
    brand: 'Tecno',
    category: 'Smartphones',
    description: 'Budget-friendly 4G smartphone popular across West Africa.',
    specs: [
      { label: 'Display', value: '6.6" IPS LCD, 90Hz' },
      { label: 'RAM', value: '8 GB' },
      { label: 'Storage', value: '128 GB' },
      { label: 'Battery', value: '5,000 mAh' },
      { label: 'Camera', value: '50MP + 2MP' },
      { label: 'OS', value: 'Android 13 (HiOS)' },
    ],
    offers: [offer('shop-3', 1450), offer('shop-6', 1499), offer('shop-7', 1420)],
    rating: 4.2,
    reviewCount: 87,
  },
  {
    id: 'p-macbook',
    name: 'Apple MacBook Air M2 13"',
    brand: 'Apple',
    category: 'Laptops & Computers',
    description: 'Fanless laptop with M2 chip, 8-core CPU, up to 18 hours battery.',
    specs: [
      { label: 'Display', value: '13.6" Liquid Retina' },
      { label: 'Chip', value: 'Apple M2 (8-core CPU, 8-core GPU)' },
      { label: 'RAM', value: '8 GB unified' },
      { label: 'Storage', value: '256 GB SSD' },
      { label: 'Battery', value: 'Up to 18 hours' },
      { label: 'Weight', value: '1.24 kg' },
    ],
    offers: [offer('shop-1', 9800), offer('shop-2', 9650, { promoNote: 'Free carry case' }), offer('shop-4', 9900)],
    rating: 4.9,
    reviewCount: 98,
  },
  {
    id: 'p-laptop',
    name: 'HP Pavilion 15 15.6"',
    brand: 'Generic',
    category: 'Laptops & Computers',
    description: 'Everyday laptop for work and study with AMD Ryzen processor.',
    specs: [
      { label: 'Display', value: '15.6" FHD IPS' },
      { label: 'Processor', value: 'AMD Ryzen 5 5500U' },
      { label: 'RAM', value: '16 GB' },
      { label: 'Storage', value: '512 GB SSD' },
      { label: 'Battery', value: '41 Wh' },
      { label: 'OS', value: 'Windows 11' },
    ],
    offers: [offer('shop-3', 5200), offer('shop-4', 5350), offer('shop-7', 5100)],
    rating: 4.1,
    reviewCount: 64,
  },
  {
    id: 'p-tv',
    name: 'Samsung 55" Crystal UHD 4K Smart TV',
    brand: 'Samsung',
    category: 'TVs & Audio',
    description: '4K UHD smart TV with Tizen OS, AirSlim design, object tracking sound.',
    specs: [
      { label: 'Screen', value: '55" 4K UHD Crystal' },
      { label: 'Smart', value: 'Tizen OS' },
      { label: 'Refresh', value: '60Hz' },
      { label: 'HDMI', value: '3 ports' },
      { label: 'Audio', value: '20W, Object Tracking Sound Lite' },
      { label: 'Energy', value: 'A+ rated' },
    ],
    offers: [
      offer('shop-1', 4250),
      offer('shop-2', 4150, { promoCode: 'TVSAVE', promoNote: 'GH₵200 off till Sunday' }),
      offer('shop-5', 4300),
      offer('shop-8', 4200),
    ],
    rating: 4.4,
    reviewCount: 156,
  },
  {
    id: 'p-fridge',
    name: 'Beko 350L Double Door Fridge',
    brand: 'Beko',
    category: 'Home Appliances',
    description: 'Energy-efficient fridge with Metal Cooling and Active Fresh.',
    specs: [
      { label: 'Capacity', value: '350 L (net 315 L)' },
      { label: 'Type', value: 'Double door, no frost' },
      { label: 'Energy', value: 'A+ rated' },
      { label: 'Inverter', value: 'Yes' },
      { label: 'Noise', value: '42 dB' },
    ],
    offers: [offer('shop-3', 3800), offer('shop-4', 3950), offer('shop-6', 3700)],
    rating: 4.0,
    reviewCount: 42,
  },
  {
    id: 'p-solar',
    name: 'SunStar 200W Solar Kit + 150Ah Battery',
    brand: 'Generic',
    category: 'Power & Solar',
    description: 'Complete off-grid solar kit: panel, charge controller, inverter and battery.',
    specs: [
      { label: 'Panel', value: '200W mono-crystalline' },
      { label: 'Battery', value: '150Ah deep cycle' },
      { label: 'Inverter', value: '1,000W pure sine' },
      { label: 'Controller', value: 'MPPT 30A' },
      { label: 'Warranty', value: '12 months' },
    ],
    offers: [offer('shop-5', 6800), offer('shop-7', 7200), offer('shop-6', 6600)],
    rating: 4.3,
    reviewCount: 75,
  },
  {
    id: 'p-router',
    name: 'TP-Link Archer AX55 Wi-Fi 6 Router',
    brand: 'Generic',
    category: 'Networking & Accessories',
    description: 'Dual-band Wi-Fi 6 router, up to 3 Gbps, OFDMA and MU-MIMO.',
    specs: [
      { label: 'Wi-Fi', value: 'Wi-Fi 6 dual-band' },
      { label: 'Speed', value: 'Up to 3 Gbps' },
      { label: 'Ports', value: '4x Gigabit LAN' },
      { label: 'Antennas', value: '4 fixed' },
      { label: 'Coverage', value: 'Medium homes' },
    ],
    offers: [offer('shop-2', 850), offer('shop-1', 890), offer('shop-4', 875)],
    rating: 4.5,
    reviewCount: 118,
  },
  {
    id: 'p-cam',
    name: 'Sony ZV-E10 Mirrorless Camera Kit',
    brand: 'Sony',
    category: 'Cameras & Photography',
    description: 'Compact vlogging camera with 24.2MP APS-C sensor and 4K recording.',
    specs: [
      { label: 'Sensor', value: '24.2MP APS-C CMOS' },
      { label: 'Video', value: '4K 30p' },
      { label: 'Lens', value: '16-50mm kit lens' },
      { label: 'Screen', value: '3" vari-angle touchscreen' },
      { label: 'Stabilisation', value: 'Digital + optical' },
    ],
    offers: [offer('shop-1', 7800), offer('shop-8', 7950), offer('shop-2', 7700)],
    rating: 4.7,
    reviewCount: 54,
  },
];

const seedPromotions: Promotion[] = [
  { id: 'promo-1', title: 'TV Weekend Sale', description: 'Up to GH₵300 off selected TVs', shopName: 'Accra Tech Hub', code: 'TVSAVE', endDate: '2026-12-21', region: 'Greater Accra' },
  { id: 'promo-2', title: 'Phone Fest', description: 'Extra discounts on Samsung and Tecno phones', code: 'PHONEFEST', endDate: '2026-12-31' },
  { id: 'promo-3', title: 'Solar Season', description: 'Free installation on solar kits over GH₵5,000', shopName: 'Takoradi Gadgets Ltd', region: 'Western' },
];

/* ------------------------------------------------------------------ */
/* Firestore-backed fetch with graceful fallback to seed data          */
/* ------------------------------------------------------------------ */

function docToProduct(d: { id: string } & Record<string, unknown>): Product {
  return { ...(d as unknown as Product), id: d.id };
}

export async function getProducts(category?: string): Promise<Product[]> {
  if (!isFirebaseConfigured) {
    return category ? seedProducts.filter((p) => p.category === category) : seedProducts;
  }
  try {
    const q = category
      ? query(collection(db!, 'products'), where('category', '==', category))
      : collection(db!, 'products');
    const snap = await getDocs(q);
    if (snap.empty) return seedProducts;
    return snap.docs.map((d) => docToProduct({ id: d.id, ...d.data() }));
  } catch {
    return seedProducts;
  }
}

export async function getProduct(id: string): Promise<Product | null> {
  const all = await getProducts();
  return all.find((p) => p.id === id) ?? null;
}

export async function getShops(): Promise<Shop[]> {
  if (!isFirebaseConfigured) return seedShops;
  try {
    const snap = await getDocs(collection(db!, 'shops'));
    if (snap.empty) return seedShops;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Shop, 'id'>) }));
  } catch {
    return seedShops;
  }
}

export async function getPromotions(): Promise<Promotion[]> {
  if (!isFirebaseConfigured) return seedPromotions;
  try {
    const snap = await getDocs(collection(db!, 'promotions'));
    if (snap.empty) return seedPromotions;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Promotion, 'id'>) }));
  } catch {
    return seedPromotions;
  }
}

export async function submitEnquiry(
  enquiry: Omit<Enquiry, 'id' | 'createdAt' | 'status'>,
): Promise<void> {
  if (!isFirebaseConfigured) {
    // Demo mode: log locally. Wire to backend when Firebase is configured.
    console.log('[CompareGhana] enquiry (demo):', enquiry);
    return;
  }
  const { addDoc, serverTimestamp } = await import('firebase/firestore');
  await addDoc(collection(db!, 'enquiries'), { ...enquiry, status: 'new', createdAt: serverTimestamp() });
}

export function lowestPrice(product: Product): number {
  const available = product.offers.filter((o) => o.available);
  if (available.length === 0) return 0;
  return Math.min(...available.map((o) => o.price));
}

export { GHANA_REGIONS };
