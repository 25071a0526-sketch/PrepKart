import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';
import { getFirebase } from './firebase';

export async function loadCloudUserData(uid) {
  if (!uid || uid === 'guest') return null;
  const { db } = getFirebase();
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveCloudUserData(uid, data) {
  if (!uid || uid === 'guest') return;
  const { db } = getFirebase();
  if (!db) return;
  await setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function deleteCloudAccountAndData(uid) {
  const { auth, db } = getFirebase();
  if (db && uid && uid !== 'guest') {
    await deleteDoc(doc(db, 'users', uid));
  }
  if (auth && auth.currentUser) {
    await deleteUser(auth.currentUser);
  }
}
