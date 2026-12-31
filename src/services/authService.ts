import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

function requireAuth() {
  if (!auth) throw new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars.');
  return auth;
}

export const authService = {
  async register(email: string, password: string, displayName: string): Promise<User> {
    const cred = await createUserWithEmailAndPassword(requireAuth(), email, password);
    await updateProfile(cred.user, { displayName });
    await sendEmailVerification(cred.user);
    return cred.user;
  },

  signIn: (email: string, password: string) =>
    signInWithEmailAndPassword(requireAuth(), email, password),

  async signInWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(requireAuth(), new GoogleAuthProvider());
    return cred.user;
  },

  signOut: () => signOut(requireAuth()),

  sendVerificationEmail: (user: User) => sendEmailVerification(user),

  sendPasswordReset: (email: string) => sendPasswordResetEmail(requireAuth(), email),

  updateProfile: (user: User, data: { displayName?: string; photoURL?: string }) =>
    updateProfile(user, data),

  changePassword: (user: User, currentPassword: string, newPassword: string) =>
    reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, currentPassword))
      .then(() => updatePassword(user, newPassword)),

  deleteAccount: async (user: User, password?: string) => {
    if (password && user.email) {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    }
    await deleteUser(user);
  },
};

/** Map Firebase auth error codes to friendly messages. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'An account already exists with this email.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed.',
    'auth/requires-recent-login': 'Please sign in again to continue.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return map[code] ?? (err instanceof Error ? err.message : 'Something went wrong.');
}
