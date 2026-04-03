import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  Firestore,
  Unsubscribe,
  writeBatch
} from 'firebase/firestore';
import { TimeEntry, CustomCategory } from '../types';
import { safeValidateEntry } from './validation';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey !== 'your_api_key'
  );
}

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export const auth = app ? getAuth(app) : null;
export const firestore = db;
export const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle(): Promise<User> {
  if (!auth) throw new Error('Firebase not configured');
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOut(): Promise<void> {
  if (!auth) throw new Error('Firebase not configured');
  await firebaseSignOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

// ---- Firestore CRUD ----

export async function saveEntry(entry: TimeEntry): Promise<void> {
  if (!db) return;
  const ref = doc(db, 'entries', entry.id);
  await setDoc(ref, entry);
}

export async function deleteEntry(entryId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'entries', entryId));
}

export async function fetchUserEntries(userId: string): Promise<TimeEntry[]> {
  if (!db) return [];
  const q = query(
    collection(db, 'entries'),
    where('userId', '==', userId),
    orderBy('startTime', 'desc')
  );
  const snap = await getDocs(q);
  const entries: TimeEntry[] = [];
  snap.forEach(d => {
    const validated = safeValidateEntry(d.data());
    if (validated) entries.push(validated as TimeEntry);
  });
  return entries;
}

export function subscribeToEntries(
  userId: string,
  callback: (entries: TimeEntry[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const q = query(
    collection(db, 'entries'),
    where('userId', '==', userId),
    orderBy('startTime', 'desc')
  );
  return onSnapshot(q, snap => {
    const entries: TimeEntry[] = [];
    snap.forEach(d => {
      const validated = safeValidateEntry(d.data());
      if (validated) entries.push(validated as TimeEntry);
    });
    callback(entries);
  });
}

export async function saveCustomCategory(userId: string, cat: CustomCategory): Promise<void> {
  if (!db) return;
  await setDoc(doc(db, 'users', userId, 'categories', cat.id), cat);
}

export async function deleteCustomCategory(userId: string, catId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'categories', catId));
}

export async function fetchCustomCategories(userId: string): Promise<CustomCategory[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'users', userId, 'categories'));
  const cats: CustomCategory[] = [];
  snap.forEach(d => cats.push(d.data() as CustomCategory));
  return cats;
}

export async function importEntries(entries: TimeEntry[]): Promise<void> {
  if (!db) return;
  const batch = writeBatch(db);
  entries.forEach(e => {
    batch.set(doc(db!, 'entries', e.id), e);
  });
  await batch.commit();
}

export { isFirebaseConfigured };
