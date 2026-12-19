import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  updateProfile
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';

export interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export function resolveFirebaseConfig(
  envVars: Partial<ImportMetaEnv>,
  fallback: ResolvedFirebaseConfig
): { config: ResolvedFirebaseConfig; source: 'env' | 'default' } {
  const readTrimmed = (value?: string) => (typeof value === 'string' ? value.trim() : '');

  const apiKey = readTrimmed(envVars.VITE_FIREBASE_API_KEY);
  const projectId = readTrimmed(envVars.VITE_FIREBASE_PROJECT_ID);

  if (apiKey && projectId) {
    const authDomain = readTrimmed(envVars.VITE_FIREBASE_AUTH_DOMAIN) || `${projectId}.firebaseapp.com`;
    const storageBucket =
      readTrimmed(envVars.VITE_FIREBASE_STORAGE_BUCKET) || `${projectId}.firebasestorage.app`;
    const messagingSenderId = readTrimmed(envVars.VITE_FIREBASE_MESSAGING_SENDER_ID);
    const appId = readTrimmed(envVars.VITE_FIREBASE_APP_ID);
    const firestoreDatabaseId = readTrimmed(envVars.VITE_FIREBASE_FIRESTORE_DATABASE_ID) || '(default)';

    if (!appId) {
      console.warn(
        'Firebase .env config is active, but VITE_FIREBASE_APP_ID is empty. Some Firebase services may require it.'
      );
    }

    return {
      source: 'env',
      config: {
        apiKey,
        authDomain,
        projectId,
        storageBucket,
        messagingSenderId,
        appId,
        firestoreDatabaseId
      }
    };
  }

  if (apiKey || projectId) {
    console.warn(
      'Partial Firebase .env configuration detected (both VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID are required). Falling back to firebase-applet-config.json.'
    );
  }

  return { source: 'default', config: fallback };
}

const resolvedFirebase = resolveFirebaseConfig(import.meta.env, defaultFirebaseConfig);
const firebaseConfig = resolvedFirebase.config;

export const firebaseConfigSource: 'env' | 'default' = resolvedFirebase.source;
export const activeFirebaseProjectId: string = firebaseConfig.projectId;

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Pass firestoreDatabaseId when configured
export const db =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signInAsGuest = async () => {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    console.warn('Anonymous Sign In Error:', error);
    return null;
  }
};

// Complete any pending redirect sign-in from standalone mobile PWA mode
getRedirectResult(auth).catch((error) => {
  console.warn('Google Redirect Sign In Warning:', error);
});

const isStandalonePwa = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

export const signInWithGoogle = async () => {
  try {
    if (isStandalonePwa()) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    if (error?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    console.error('Google Sign In Error:', error);
    throw error;
  }
};

export const signInWithEmail = async (email: string, pass: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (error) {
    console.error('Email Sign In Error:', error);
    throw error;
  }
};

export const signUpWithEmail = async (email: string, pass: string, displayName: string) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    if (displayName) {
      await updateProfile(result.user, { displayName });
    }
    return result.user;
  } catch (error) {
    console.error('Email Sign Up Error:', error);
    throw error;
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Sign Out Error:', error);
    throw error;
  }
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection on boot against a publicly readable room document path
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'rooms', 'bbb-live'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration or internet connection.");
    }
  }
}
