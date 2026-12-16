import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { AppUser } from '../types';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

function toAppUser(user: User, data?: Partial<AppUser>): AppUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName ?? data?.displayName ?? null,
    role: data?.role ?? 'customer',
    region: data?.region,
    phone: data?.phone,
    pushToken: data?.pushToken,
    createdAt: data?.createdAt,
  };
}

export async function fetchUserProfile(user: User): Promise<AppUser> {
  if (!db) return toAppUser(user);
  const snap = await getDoc(doc(db, 'users', user.uid));
  return toAppUser(user, snap.exists() ? (snap.data() as Partial<AppUser>) : undefined);
}

export function subscribeAuth(cb: (user: AppUser | null) => void): () => void {
  if (!auth) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return cb(null);
    try {
      cb(await fetchUserProfile(user));
    } catch {
      cb(toAppUser(user));
    }
  });
}

export async function signIn(email: string, password: string): Promise<AppUser> {
  if (!auth) throw new Error('Firebase is not configured. See .env.example.');
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return fetchUserProfile(cred.user);
}

export async function signUp(
  email: string,
  password: string,
  displayName: string,
  region?: string,
): Promise<AppUser> {
  if (!auth || !db) throw new Error('Firebase is not configured. See .env.example.');
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName });
  const profile: AppUser = {
    uid: cred.user.uid,
    email: cred.user.email,
    displayName,
    role: 'customer',
    region: region as AppUser['region'],
  };
  await setDoc(doc(db, 'users', cred.user.uid), {
    ...profile,
    createdAt: serverTimestamp(),
  });
  return profile;
}

export async function signOutUser(): Promise<void> {
  if (auth) await fbSignOut(auth);
}

export function isFirebaseReady(): boolean {
  return isFirebaseConfigured && Boolean(auth && db);
}
