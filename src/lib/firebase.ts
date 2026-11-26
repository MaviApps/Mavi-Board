import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import bundledConfig from '../../firebase-applet-config.json';
import type { BusinessType, ThemePreset } from '../types/workspace';

const env = import.meta.env;

const useEnvFirebase = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID);

const firebaseConfig = useEnvFirebase
  ? {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || '',
    }
  : bundledConfig;

const configuredDatabaseId = useEnvFirebase
  ? (env.VITE_FIREBASE_DATABASE_ID || '').trim()
  : (bundledConfig.firestoreDatabaseId || '').trim();

const app = initializeApp(firebaseConfig);

export const db =
  configuredDatabaseId && configuredDatabaseId !== '(default)'
    ? getFirestore(app, configuredDatabaseId)
    : getFirestore(app);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const WORKSPACE_ID = (env.VITE_WORKSPACE_ID || 'mavi-hq').trim() || 'mavi-hq';
export const BOOTSTRAPPED_MANAGER_EMAIL = (
  env.VITE_ADMIN_EMAIL || 'marinewcreater@gmail.com'
)
  .trim()
  .toLowerCase();

export const IS_CLIENT_DEPLOYMENT = env.VITE_CLIENT_DEPLOYMENT === 'true';

export const DEFAULT_BRAND_NAME = (env.VITE_DEFAULT_BRAND_NAME || 'Mavi Workspace').trim();

export const DEFAULT_BUSINESS_TYPE: BusinessType =
  env.VITE_DEFAULT_BUSINESS_TYPE === 'small_business' ? 'small_business' : 'educational_institute';

const VALID_THEMES: ThemePreset[] = [
  'mavi_guardian',
  'emerald_commerce',
  'royal_cobalt',
  'obsidian_slate',
];

export const DEFAULT_THEME_PRESET: ThemePreset = VALID_THEMES.includes(
  env.VITE_DEFAULT_THEME_PRESET as ThemePreset
)
  ? (env.VITE_DEFAULT_THEME_PRESET as ThemePreset)
  : DEFAULT_BUSINESS_TYPE === 'small_business'
  ? 'emerald_commerce'
  : 'mavi_guardian';

export const DEFAULT_SHOW_MINI_GUARDIAN = env.VITE_SHOW_MINI_GUARDIAN !== 'false';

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
      return false;
    }
    // Permission denied on /test/connection confirms online connectivity to Firestore.
    return true;
  }
}

void testConnection();
