import { addDoc, collection, getDocs, query, where, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { auth } from '../config/firebase';
import { AppUser, Offer, Product, ProductSpec, Shop } from '../types';
import { Region } from '../config/ghana';

function requireAuthUid(): string {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  return uid;
}

export function isSeller(user: AppUser | null): boolean {
  return user?.role === 'seller' || user?.role === 'admin';
}

export function isAdmin(user: AppUser | null): boolean {
  return user?.role === 'admin';
}

/** Register the signed-in user as a seller with a shop profile. */
export async function registerShop(input: {
  name: string;
  region: Region;
  phone?: string;
  address?: string;
}): Promise<string> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    throw new Error('Firebase is not configured.');
  }
  const uid = requireAuthUid();
  const shop: Omit<Shop, 'id'> = {
    name: input.name.trim(),
    ownerId: uid,
    region: input.region,
    phone: input.phone?.trim() || undefined,
    address: input.address?.trim() || undefined,
    verified: false,
  };
  const ref = await addDoc(collection(db, 'shops'), shop);

  // Upgrade the user's role to seller.
  await updateDoc(doc(db, 'users', uid), { role: 'seller' });
  return ref.id;
}

/** Fetch the shop owned by the current user (first match). */
export async function getMyShop(): Promise<Shop | null> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return null;
  const uid = requireAuthUid();
  const q = query(collection(db, 'shops'), where('ownerId', '==', uid));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...(d.data() as Omit<Shop, 'id'>) };
}

export interface NewProductInput {
  name: string;
  brand: string;
  category: string;
  description?: string;
  price: number;
  specs?: ProductSpec[];
}

/** Seller creates a product with a single offer from their shop. */
export async function addProduct(input: NewProductInput): Promise<string> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    throw new Error('Firebase is not configured.');
  }
  const uid = requireAuthUid();
  const shop = await getMyShop();
  if (!shop) throw new Error('Register your shop first.');

  const offer: Offer = {
    shopId: shop.id,
    shopName: shop.name,
    shopRegion: shop.region,
    price: input.price,
    currency: 'GHS',
    available: true,
  };
  const product: Omit<Product, 'id'> = {
    name: input.name.trim(),
    brand: input.brand.trim(),
    category: input.category,
    description: input.description?.trim() || undefined,
    specs: input.specs ?? [],
    offers: [offer],
    ownerId: uid,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(collection(db, 'products'), {
    ...product,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getMyProducts(): Promise<Product[]> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return [];
  const uid = requireAuthUid();
  const q = query(collection(db, 'products'), where('ownerId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
}

export async function setProductAvailability(productId: string, available: boolean): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  await updateDoc(doc(db, 'products', productId), {
    'offers.0.available': available,
  });
}
