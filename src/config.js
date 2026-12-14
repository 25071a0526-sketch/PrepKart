// Paste the "Web application" OAuth client ID from Google Cloud Console here (see README).
export const GOOGLE_WEB_CLIENT_ID = '649848579379-0bcmfrb1no0fomq6n22oa91ht5hjnbs8.apps.googleusercontent.com';

// Paste your Firebase Web App config from Firebase Console -> Project Settings here.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAkRjHh34EiH6XXnjT9BICfCMa5ABRTXn8',
  authDomain: 'prepkart-144e2.firebaseapp.com',
  projectId: 'prepkart-144e2',
  storageBucket: 'prepkart-144e2.firebasestorage.app',
  messagingSenderId: '649848579379',
  appId: '1:649848579379:web:0796d6eef6a4f0eb504a46',
};

export const isFirebaseConfigured = () => Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
