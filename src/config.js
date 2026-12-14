// Paste the "Web application" OAuth client ID from Google Cloud Console here (see README).
export const GOOGLE_WEB_CLIENT_ID = '';

// Paste your Firebase Web App config from Firebase Console -> Project Settings here.
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const isFirebaseConfigured = () => Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId && FIREBASE_CONFIG.appId);
