import { GoogleAuthProvider, signInWithCredential, signOut } from 'firebase/auth';
import { GOOGLE_WEB_CLIENT_ID, isFirebaseConfigured } from './config';
import { getFirebase } from './firebase';

// Required lazily so the app still opens where the native module is missing (Expo Go).
function google() {
  try { return require('@react-native-google-signin/google-signin').GoogleSignin; }
  catch (e) { throw new Error('Google sign-in needs the installed app, not Expo Go.'); }
}

export async function signInWithGoogle() {
  if (!GOOGLE_WEB_CLIENT_ID) throw new Error('Google sign-in is not set up yet. Add your client ID in src/config.js.');
  const g = google();
  g.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  await g.hasPlayServices();
  const r = await g.signIn();
  if (r.type !== 'success') return null;
  const u = r.data.user;
  let uid = u.id;
  if (isFirebaseConfigured() && r.data.idToken) {
    const { auth } = getFirebase();
    if (auth) {
      const cred = GoogleAuthProvider.credential(r.data.idToken);
      const res = await signInWithCredential(auth, cred);
      uid = res.user.uid;
    }
  }
  return { id: uid, name: u.name || u.email, email: u.email, photo: u.photo };
}

export async function signOutGoogle() {
  try { await google().signOut(); } catch (e) {}
  try {
    const { auth } = getFirebase();
    if (auth) await signOut(auth);
  } catch (e) {}
}
