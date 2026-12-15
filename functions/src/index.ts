import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

admin.initializeApp();

const db = admin.firestore();
const BOOTSTRAPPED_SUPER_ADMINS = new Set([
  'rikudatabackup@gmail.com',
  'godrikuop@gmail.com',
]);

function assertSuperAdmin(auth: { uid: string; token: admin.auth.DecodedIdToken } | undefined): void {
  if (!auth || !auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'A verified authenticated session is required.');
  }
  const email = (auth.token.email || '').toLowerCase();
  const isSuper =
    auth.token.role === 'super_admin' ||
    BOOTSTRAPPED_SUPER_ADMINS.has(email);

  if (!isSuper) {
    throw new HttpsError('permission-denied', 'Only super admins may modify admin custom claims.');
  }
}

/**
 * Trusted server-side Cloud Function to grant Firebase Auth custom claims
 * ({ admin: true, role: 'admin' | 'super_admin' }) and mirror the entry in /admins/{uid}.
 * Never grant admin privileges from a frontend role or user-editable document.
 */
export const setAdminClaim = onCall({ enforceAppCheck: true }, async (request) => {
  assertSuperAdmin(request.auth);

  const targetUid = String(request.data?.uid || '').trim();
  const role = request.data?.role === 'super_admin' ? 'super_admin' : 'admin';

  if (!targetUid || targetUid.length > 128) {
    throw new HttpsError('invalid-argument', 'A valid Firebase user UID is required.');
  }

  const userRecord = await admin.auth().getUser(targetUid);
  if (!userRecord.email || !userRecord.emailVerified) {
    throw new HttpsError('failed-precondition', 'Target user must have a verified email address.');
  }

  await admin.auth().setCustomUserClaims(targetUid, {
    admin: true,
    role,
  });

  await db.collection('admins').doc(targetUid).set({
    uid: targetUid,
    email: userRecord.email.toLowerCase(),
    role,
    addedBy: request.auth!.uid,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { ok: true, uid: targetUid, role };
});

/**
 * Trusted server-side Cloud Function to revoke Firebase Auth admin custom claims
 * and remove the user from /admins/{uid}.
 */
export const revokeAdminClaim = onCall({ enforceAppCheck: true }, async (request) => {
  assertSuperAdmin(request.auth);

  const targetUid = String(request.data?.uid || '').trim();
  if (!targetUid || targetUid === request.auth!.uid) {
    throw new HttpsError('invalid-argument', 'Cannot revoke your own super admin privileges.');
  }

  await admin.auth().setCustomUserClaims(targetUid, {
    admin: false,
    role: null,
  });
  await db.collection('admins').doc(targetUid).delete();

  return { ok: true, uid: targetUid };
});

/**
 * Ensures an admin notification exists whenever a new enquiry is recorded.
 */
export const onEnquiryCreated = onDocumentCreated('enquiries/{enquiryId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const data = snap.data();
  const enquiryId = event.params.enquiryId;
  const notifRef = db.collection('notifications').doc(`enq-${enquiryId}`);
  const existing = await notifRef.get();
  if (existing.exists) return;

  await notifRef.set({
    type: 'new_enquiry',
    title: `New Enquiry: ${enquiryId}`,
    message: `${String(data.customerName || 'Customer').slice(0, 80)} requested ${String(data.projectCategory || 'a project').slice(0, 80)}.`,
    referenceId: enquiryId,
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
});

/**
 * Ensures an admin notification exists whenever a new customer review is submitted.
 */
export const onReviewCreated = onDocumentCreated('reviews/{reviewId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const data = snap.data();
  const reviewId = event.params.reviewId;
  const notifRef = db.collection('notifications').doc(`rev-${reviewId}`);
  const existing = await notifRef.get();
  if (existing.exists) return;

  await notifRef.set({
    type: 'new_review',
    title: `New Review Pending Approval`,
    message: `${String(data.name || 'Client').slice(0, 80)} rated ${String(data.projectName || 'a project').slice(0, 80)} (${Number(data.rating || 5)}/5).`,
    referenceId: reviewId,
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
});
