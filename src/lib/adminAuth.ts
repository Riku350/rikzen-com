import type { User } from 'firebase/auth';
import { auth } from './firebase';

/**
 * Single authorized administrator email for RIKZEN.
 * Mirrored strictly server-side in firestore.rules, storage.rules, and functions/src/index.ts.
 */
export const AUTHORIZED_ADMIN_EMAIL = 'godrikuop@gmail.com';

export function normalizeEmail(email: string | null | undefined): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Centralized single-admin authorization check.
 * Requires an authenticated Firebase user with a verified email matching godrikuop@gmail.com.
 */
export function isAuthorizedAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.emailVerified !== true) return false;
  return normalizeEmail(user.email) === AUTHORIZED_ADMIN_EMAIL;
}

/**
 * Verifies the active Firebase session belongs to the authorized admin
 * and refreshes the Firebase ID token when needed before performing privileged writes.
 */
export async function ensureAuthorizedAdminSession(forceTokenRefresh = true): Promise<User> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Your admin session has expired. Please sign in again with your authorized Google account.');
  }

  if (!isAuthorizedAdminUser(currentUser)) {
    throw new Error('Access Denied. You are not authorized to perform administrator actions.');
  }

  if (forceTokenRefresh) {
    try {
      await currentUser.getIdToken(true);
    } catch (tokenErr) {
      console.error('Failed to refresh Firebase admin ID token:', tokenErr);
      throw new Error('Could not verify your session token. Please sign out and sign in again.');
    }
  }

  return currentUser;
}

/**
 * Converts raw Firebase / JSON-serialized Firestore errors into clear, human-friendly messages
 * for the admin UI while logging technical details safely to the console for debugging.
 */
export function formatAdminFriendlyError(error: unknown, fallbackMessage: string): string {
  console.error('RIKZEN Admin operation error:', error);

  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  let extractedError = rawMessage;

  // Handle JSON-formatted FirestoreErrorInfo thrown by handleFirestoreError()
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as { error?: unknown; operationType?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        extractedError = parsed.error;
      }
    } catch {
      // Fall through to pattern matching on rawMessage
    }
  }

  const lower = extractedError.toLowerCase();

  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission_denied') ||
    lower.includes('storage/unauthorized')
  ) {
    return `${fallbackMessage} Please verify you are signed in with the authorized administrator account (${AUTHORIZED_ADMIN_EMAIL}) and try again.`;
  }

  if (lower.includes('unauthenticated') || lower.includes('auth/user-token-expired')) {
    return 'Your admin session has expired. Please sign in again and retry.';
  }

  if (
    lower.includes('network') ||
    lower.includes('unavailable') ||
    lower.includes('offline') ||
    lower.includes('failed to fetch')
  ) {
    return 'Unable to reach Firebase right now. Check your internet connection and try again.';
  }

  if (lower.includes('not-found') || lower.includes('no document to update')) {
    return 'This item could not be found because it may have been deleted. Refresh the page and try again.';
  }

  // If it's already a clean validation message (not raw JSON or internal Firebase jargon), show it
  if (
    rawMessage &&
    !rawMessage.trim().startsWith('{') &&
    !lower.includes('firebaseerror') &&
    !lower.includes('firestore error') &&
    rawMessage.length <= 220
  ) {
    return rawMessage;
  }

  return fallbackMessage;
}
