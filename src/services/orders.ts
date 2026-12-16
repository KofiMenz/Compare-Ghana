import { collection, getDocs, query, where, updateDoc, doc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { Order } from '../types';

// Orders are created exclusively by the Cloud Functions backend after a
// verified payment — the client can only read and update fulfilment status.

export async function getOrdersForShop(shopId: string): Promise<Order[]> {
  if (!isFirebaseConfigured || !db) return [];
  const q = query(collection(db, 'orders'), where('shopId', '==', shopId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

export async function getAllOrders(): Promise<Order[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, 'orders'));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

export async function updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  await updateDoc(doc(db, 'orders', orderId), { status });
}
