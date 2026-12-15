import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  logOut,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';

const BOOTSTRAPPED_ADMIN_EMAILS = new Set([
  'rikudatabackup@gmail.com',
  'godrikuop@gmail.com',
]);

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRole: 'super_admin' | 'admin' | null;
  adminChecking: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerCustomer: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  sendVerification: () => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<'super_admin' | 'admin' | null>(null);
  const [adminChecking, setAdminChecking] = useState(false);

  const evaluateUserSession = async (nextUser: User | null, forceTokenRefresh = false) => {
    setUser(nextUser);
    setAuthReady(true);

    if (!nextUser || !nextUser.emailVerified) {
      setIsAdmin(false);
      setAdminRole(null);
      setAdminChecking(false);
      return;
    }

    setAdminChecking(true);
    try {
      // 1. Check trusted Firebase Auth custom claims first (set by server/Cloud Function)
      const tokenResult = await nextUser.getIdTokenResult(forceTokenRefresh);
      const claimRole = tokenResult.claims.role;
      let authorized =
        tokenResult.claims.admin === true ||
        claimRole === 'admin' ||
        claimRole === 'super_admin';
      let resolvedRole: 'super_admin' | 'admin' | null =
        claimRole === 'super_admin' ? 'super_admin' : authorized ? 'admin' : null;

      // 2. Bootstrapped verified founder/owner accounts
      const emailLower = (nextUser.email || '').toLowerCase();
      if (!authorized && BOOTSTRAPPED_ADMIN_EMAILS.has(emailLower)) {
        authorized = true;
        resolvedRole = 'super_admin';
      }

      // 3. Locked /admins/{uid} collection (never user-editable; managed only by admins/Cloud Functions)
      if (!authorized) {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        if (adminDoc.exists()) {
          authorized = true;
          const docRole = adminDoc.data()?.role;
          resolvedRole = docRole === 'super_admin' ? 'super_admin' : 'admin';
        }
      }

      setIsAdmin(authorized);
      setAdminRole(resolvedRole);

      // Sync private user document in /users/{uid} strictly without role/admin fields
      try {
        const userRef = doc(db, 'users', nextUser.uid);
        const existingUserDoc = await getDoc(userRef);
        const now = serverTimestamp();
        if (!existingUserDoc.exists() && nextUser.email) {
          await setDoc(userRef, {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || nextUser.email.split('@')[0]).slice(0, 120),
            email: nextUser.email.slice(0, 200),
            photoURL: (nextUser.photoURL || '').slice(0, 1000),
            createdAt: now,
            updatedAt: now,
          });
        }
      } catch (profileErr) {
        console.warn('User profile sync skipped:', profileErr);
      }
    } catch (err) {
      console.error('Auth & admin verification check failed:', err);
      setIsAdmin(false);
      setAdminRole(null);
    } finally {
      setAdminChecking(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      void evaluateUserSession(nextUser, false);
    });
    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    await signInWithGoogle();
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmail(email, password);
  };

  const registerCustomer = async (name: string, email: string, password: string) => {
    await registerWithEmail(name, email, password);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordReset(email);
  };

  const sendVerification = async () => {
    await resendVerificationEmail();
  };

  const refreshSession = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await evaluateUserSession(auth.currentUser, true);
    }
  };

  const logout = async () => {
    await logOut();
    setIsAdmin(false);
    setAdminRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminRole,
        adminChecking,
        loginWithGoogle,
        loginWithEmail,
        registerCustomer,
        resetPassword,
        sendVerification,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
