import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getDatabase, Database } from 'firebase-admin/database';
import { getAuth, Auth } from 'firebase-admin/auth';

interface MockUserData {
  email: string;
  role: string;
}

interface MockDatabase {
  users: Record<string, MockUserData>;
  clinics: Record<string, Record<string, unknown>>;
  [key: string]: Record<string, Record<string, unknown>> | Record<string, MockUserData>;
}

interface MockDocRef {
  id: string;
  path: string;
  get: () => Promise<{ exists: boolean; data: () => unknown }>;
  set: (data: Record<string, unknown>, options?: { merge: boolean }) => Promise<void>;
  update: (data: Record<string, unknown>) => Promise<void>;
}

interface MockTransaction {
  get: (ref: MockDocRef) => Promise<unknown>;
  set: (ref: MockDocRef, data: Record<string, unknown>, options?: { merge: boolean }) => MockTransaction;
  update: (ref: MockDocRef, data: Record<string, unknown>) => MockTransaction;
}

function getDatabaseUrl(projectIdOverride?: unknown): string | undefined {
  const configuredUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim();
  if (configuredUrl) return configuredUrl;

  const projectId = typeof projectIdOverride === 'string' && projectIdOverride.trim()
    ? projectIdOverride.trim()
    : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  return projectId ? `https://${projectId}-default-rtdb.firebaseio.com` : undefined;
}

function getAdminApp(): App {
  if (getApps().length > 0) return getApps()[0];

  const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!serviceAccountStr || serviceAccountStr === '{}') {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_KEY is missing or empty.');
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(serviceAccountStr);
    if (serviceAccount.private_key) {
      // Handle both actual escaped newlines and literal \n strings
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n').replace(/"/g, '');
    }
  } catch (e) {
    console.error('FIREBASE_SERVICE_ACCOUNT_KEY parse error:', e);
    throw new Error('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY as JSON.');
  }

  try {
    const credential = cert(serviceAccount);
    return initializeApp({
      credential,
      databaseURL: getDatabaseUrl(serviceAccount.project_id),
    });
  } catch {
    throw new Error('Failed to initialize Firebase Admin with cert. Invalid private key or service account format.');
  }
}

interface AdminServices {
  app: App;
  auth: Auth;
  db: Firestore;
  rtdb: Database;
}

/**
 * Builds the Admin SDK services (or the local-dev mocks).
 *
 * NOTE: this is intentionally NOT executed at module scope. Doing so made every
 * route that imports this file throw during `next build`'s "Collecting page data"
 * step on any environment without FIREBASE_SERVICE_ACCOUNT_KEY (e.g. a Vercel
 * build before env vars resolve), failing the whole deployment.
 */
function createAdminServices(): AdminServices {
  let adminApp: App;
  let adminAuth: Auth;
  let adminDb: Firestore;
  let adminRtdb: Database;

  try {
    adminApp = getAdminApp();
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    adminRtdb = getDatabase(adminApp);
  } catch (error) {
    // SECURITY: In production, fail hard instead of falling back to mock auth.
    // The mock decodes JWTs without signature verification, which is a critical
    // auth bypass if it ever activates in production.
    if (process.env.NODE_ENV === 'production') {
      console.error('[FATAL] Firebase Admin SDK failed to initialize in production. Exiting.', error);
      throw new Error('Firebase Admin SDK initialization failed in production. Check FIREBASE_SERVICE_ACCOUNT_KEY.');
    }
    console.warn('Firebase Admin SDK failed to initialize. Using STATEFUL mock services for local development.', error);
    adminApp = { name: '[DEFAULT]', options: {} } as App;
  
    // Persist mock state across Next.js Fast Refresh
    const globalAny = global as typeof global & { __FIREBASE_MOCK_DB?: MockDatabase };
    if (!globalAny.__FIREBASE_MOCK_DB) {
      globalAny.__FIREBASE_MOCK_DB = {
        users: {
          'local-dev-user-id': { email: 'test@example.com', role: 'user' },
          'account2-id': { email: 'test2@example.com', role: 'user' }
        },
        clinics: {}
      };
    }
    const mockDatabase = globalAny.__FIREBASE_MOCK_DB;

    adminAuth = {
      verifyIdToken: async (token: string) => {
        try {
          const payloadBase64 = token.split('.')[1];
          if (!payloadBase64) throw new Error('Invalid token format');
          const payloadStr = Buffer.from(payloadBase64, 'base64').toString('utf-8');
          const payload = JSON.parse(payloadStr);
          return { uid: payload.user_id || payload.sub, email: payload.email || '' };
        } catch {
          // SECURITY: Throw instead of returning a hardcoded dev UID
          throw new Error('Mock verifyIdToken: invalid token format');
        }
      },
      getUserByEmail: async (email: string) => {
        for (const [uid, data] of Object.entries(mockDatabase.users)) {
          if (data.email === email) return { uid, email };
        }
        // Auto-create for testing
        const newUid = 'mock-doctor-uid-' + Math.random().toString(36).substring(7);
        mockDatabase.users[newUid] = { email, role: 'user' };
        return { uid: newUid, email };
      },
    } as unknown as Auth;
  
    const createMockDocRef = (collectionPath: string, docId: string): MockDocRef => {
      return {
        id: docId,
        path: `${collectionPath}/${docId}`,
        get: async () => {
          const data = mockDatabase[collectionPath]?.[docId];
          return { exists: !!data, data: () => data || null };
        },
        set: async (data: Record<string, unknown>, options?: { merge: boolean }) => {
          if (!mockDatabase[collectionPath]) mockDatabase[collectionPath] = {};
          if (options?.merge && mockDatabase[collectionPath][docId]) {
            mockDatabase[collectionPath][docId] = { ...mockDatabase[collectionPath][docId], ...data };
          } else {
            mockDatabase[collectionPath][docId] = { ...data };
          }
        },
        update: async (data: Record<string, unknown>) => {
          if (!mockDatabase[collectionPath]) mockDatabase[collectionPath] = {};
          if (mockDatabase[collectionPath][docId]) {
            const updated = { ...mockDatabase[collectionPath][docId] } as Record<string, unknown>;
            for (const key in data) {
              if (data[key] && typeof data[key] === 'object') {
                // Naive mock handling for FieldValue.arrayUnion or serverTimestamp
                if (key === 'authorizedDoctors') {
                  const newUid = (data[key] as { _elements?: string[] })?._elements?.[0] || 'mock-doctor-uid';
                  updated[key] = [...(Array.isArray(updated[key]) ? updated[key] as string[] : []), newUid];
                } else if (key === 'updatedAt' || key === 'createdAt') {
                  updated[key] = new Date().toISOString();
                } else {
                  updated[key] = data[key];
                }
              } else {
                updated[key] = data[key];
              }
            }
            mockDatabase[collectionPath][docId] = updated;
          }
        }
      };
    };

    const mockTransaction: MockTransaction = {
      get: async (ref) => ref.get(),
      set: (ref, data, options) => { ref.set(data, options); return mockTransaction; },
      update: (ref, data) => { ref.update(data); return mockTransaction; },
    };

    adminDb = {
      collection: (path: string) => ({
        doc: (id: string) => createMockDocRef(path, id),
        where: () => ({ get: async () => ({ empty: true, docs: [] }) }),
      }),
      runTransaction: async (updateFunction: (transaction: MockTransaction) => Promise<unknown>) => {
        return await updateFunction(mockTransaction);
      },
    } as unknown as Firestore;
  
    // In-memory RTDB state for credit mock
    const rtdbData: Record<string, Record<string, unknown>> = {};

    adminRtdb = {
      ref: (pathStr?: string) => {
        const selfRef = {
          get: async () => {
            const val = pathStr ? rtdbData[pathStr] : null;
            return { val: () => val ?? null };
          },
          transaction: async (updateFn: (current: unknown) => unknown) => {
            const path = pathStr || '';
            const currentVal = rtdbData[path] ?? null;
            const newVal = updateFn(currentVal);
            if (newVal !== undefined) {
              rtdbData[path] = newVal as Record<string, unknown>;
            }
            return {
              committed: newVal !== undefined,
              snapshot: { val: () => rtdbData[path] ?? null },
            };
          }
        };
        return selfRef;
      }
    } as unknown as Database;
  }

  return { app: adminApp, auth: adminAuth, db: adminDb, rtdb: adminRtdb };
}

let cachedServices: AdminServices | null = null;

/** Initializes the Admin SDK on first use and memoizes the result. */
function getAdminServices(): AdminServices {
  if (!cachedServices) {
    cachedServices = createAdminServices();
  }
  return cachedServices;
}

/**
 * Defers initialization until a property is actually read, so importing this
 * module is always side-effect free and safe at build time.
 */
function createLazyProxy<T extends object>(pick: (services: AdminServices) => T): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      const real = pick(getAdminServices()) as unknown as Record<PropertyKey, unknown>;
      const value = real[prop];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(real) : value;
    },
    has(_target, prop) {
      return prop in (pick(getAdminServices()) as unknown as object);
    },
    getPrototypeOf() {
      return Object.getPrototypeOf(pick(getAdminServices()));
    },
  });
}

const adminApp: App = createLazyProxy((s) => s.app);
const adminAuth: Auth = createLazyProxy((s) => s.auth);
const adminDb: Firestore = createLazyProxy((s) => s.db);
const adminRtdb: Database = createLazyProxy((s) => s.rtdb);

export { adminApp, adminAuth, adminDb, adminRtdb };
