import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

/** Connect to local Firebase emulators (see .env.example). */
const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';

export const firebaseConfigured = useEmulators
  ? Boolean(firebaseConfig.projectId)
  : Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let app: FirebaseApp | null = null;
let appCheck: AppCheck | null = null;

if (firebaseConfigured) {
  app = initializeApp({
    ...firebaseConfig,
    apiKey: useEmulators ? 'fake-api-key' : firebaseConfig.apiKey,
    appId: useEmulators ? 'fake-app-id' : firebaseConfig.appId,
    storageBucket: firebaseConfig.storageBucket ?? (useEmulators ? `${firebaseConfig.projectId}.appspot.com` : undefined),
  });
  const siteKey = import.meta.env.VITE_APPCHECK_SITE_KEY as string | undefined;
  if (siteKey && !useEmulators && typeof window !== 'undefined') {
    appCheck = initializeAppCheck(app, { provider: new ReCaptchaV3Provider(siteKey), isTokenAutoRefreshEnabled: true });
  }
}

export const firebaseApp = app;
export const appCheckInstance = appCheck;
export const auth: Auth | null = app ? getAuth(app) : null;
export const db: Firestore | null = app
  ? useEmulators
    ? initializeFirestore(app, {})
    : initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      })
  : null;
export const storage: FirebaseStorage | null = app ? getStorage(app) : null;

if (app && useEmulators) {
  const host = (import.meta.env.VITE_EMULATOR_HOST as string | undefined) ?? 'localhost';
  connectAuthEmulator(auth!, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db!, host, 8080);
  connectStorageEmulator(storage!, host, 9199);
}
