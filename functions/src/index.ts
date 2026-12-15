import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

admin.initializeApp();

const db = admin.firestore();
const AUTHORIZED_ADMIN_EMAIL = 'godrikuop@gmail.com';

function assertAuthorizedAdmin(auth: { uid: string; token: admin.auth.DecodedIdToken } | undefined): void {
  if (!auth || auth.token.email_verified !== true) {
    throw new HttpsError('unauthenticated', 'A verified authenticated session is required.');
  }
  const email = (auth.token.email || '').trim().toLowerCase();
  if (email !== AUTHORIZED_ADMIN_EMAIL) {
    throw new HttpsError(
      'permission-denied',
      'Access Denied. Only the authorized RIKZEN administrator may run this action.',
    );
  }
}

/**
 * Trusted server-side Cloud Function to assign the admin custom claim ({ admin: true })
 * EXCLUSIVELY to the verified godrikuop@gmail.com account.
 * Rejects all other accounts.
 */
export const setAdminClaim = onCall({ enforceAppCheck: true }, async (request) => {
  assertAuthorizedAdmin(request.auth);

  const targetUid = String(request.data?.uid || request.auth!.uid).trim();
  if (!targetUid || targetUid.length > 128) {
    throw new HttpsError('invalid-argument', 'A valid Firebase user UID is required.');
  }

  const userRecord = await admin.auth().getUser(targetUid);
  const targetEmail = (userRecord.email || '').trim().toLowerCase();
  if (!userRecord.emailVerified || targetEmail !== AUTHORIZED_ADMIN_EMAIL) {
    throw new HttpsError(
      'permission-denied',
      'Admin privileges can only be assigned to the verified authorized administrator account.',
    );
  }

  await admin.auth().setCustomUserClaims(targetUid, {
    admin: true,
    role: 'super_admin',
  });

  return { ok: true, uid: targetUid, admin: true };
});

/**
 * Trusted server-side Cloud Function to revoke Firebase Auth admin custom claims
 * and remove the user from /admins/{uid}.
 */
export const revokeAdminClaim = onCall({ enforceAppCheck: true }, async (request) => {
  assertAuthorizedAdmin(request.auth);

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
