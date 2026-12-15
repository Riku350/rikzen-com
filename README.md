# RIKZEN — Official Technology Company Website

**Turning Ideas Into Powerful Digital Experiences.**  
Founded by **Riku Kumar** · Bettiah, Bihar, India  
Email: `godrikuop@gmail.com` · WhatsApp: `+91 6299475970`

---

## Firebase Architecture Overview

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + React Router (clean, light Apple/SaaS interface, code-split routes, SEO & Schema.org structured data).
- **Firebase Authentication**: Google Sign-In and Email/Password authentication (registration, email verification, and password reset) with custom-claim-backed admin RBAC.
- **Cloud Firestore**: Full 12-collection Firebase data architecture:
  - `users` — Private authenticated user profiles (no client-editable role fields).
  - `admins` — Locked admin registry (read/managed strictly by authorized admins & Cloud Functions).
  - `services` — RIKZEN service catalog.
  - `projects` — Published client project portfolio.
  - `projectMedia` — Dedicated project screenshots and demo videos linked by `projectId`.
  - `gallery` — Photo and video gallery items.
  - `reviews` (+ `review_submissions_private`) — Public approved reviews with private customer verification emails isolated in a split admin-only collection.
  - `enquiries` (+ `enquiryStatus`) — Private customer enquiries paired with a non-PII `enquiryStatus/{enquiryId}` status record for safe customer tracking by Enquiry ID (`RKZ-YYMMDD-XXXX`).
  - `enquiryAttachments` — Uploaded enquiry attachment metadata linked by `enquiryId`.
  - `socialLinks` — Official company social media & direct contact channels.
  - `websiteSettings` — Editable branding, hero copy, contact details, and SEO metadata.
  - `notifications` — Admin notification feed triggered when new enquiries or reviews arrive.
- **Firebase Storage (`storage.rules`)**: Stores project photos, demo videos, gallery media, branding logos, and enquiry attachments with strict MIME type and file size enforcement (with an automatic server-validated upload fallback if Storage is not yet activated in the Firebase Console).
- **Firebase App Check**: Automatically initializes with reCAPTCHA v3 when `VITE_FIREBASE_APP_CHECK_SITE_KEY` (or `firebase-applet-config.json` `recaptchaSiteKey`) is configured.
- **Firebase Cloud Functions (`/functions`)**: Trusted server-side Admin SDK functions (`setAdminClaim`, `revokeAdminClaim`, `onEnquiryCreated`, `onReviewCreated`) for setting Firebase Auth custom claims (`{ admin: true, role }`) and server-side automation.
- **Express Runtime Server (`server.ts`)**: Serves the production app, per-IP sliding-window rate limiting, HMAC anti-spam challenge tokens (`/api/spam-challenge`, `/api/verify-submission`), security headers, and magic-byte validated upload fallback.

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set a strong private `SPAM_CHALLENGE_SECRET`. Optionally set `VITE_FIREBASE_APP_CHECK_SITE_KEY` to enable reCAPTCHA v3 App Check.
3. **Run development server** (port `3000`):
   ```bash
   npm run dev
   ```
4. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   ```
5. **Start production server**:
   ```bash
   NODE_ENV=production npm start
   ```

---

## Firebase Console & Deployment Setup

1. **Enable Authentication Providers**:
   In the Firebase Console → **Authentication → Sign-in method**, enable **Google** and **Email/Password**.
2. **Enable Firebase Storage**:
   In the Firebase Console → **Storage**, initialize the default storage bucket and deploy `storage.rules`:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
3. **Enable Firebase App Check (Recommended for Production)**:
   Register your web app with reCAPTCHA v3 in Firebase Console → **App Check** and place the public site key in `VITE_FIREBASE_APP_CHECK_SITE_KEY`.
4. **Deploy Cloud Functions for Custom Claims (Blaze Plan)**:
   ```bash
   cd functions && npm install && npm run build
   firebase deploy --only functions
   ```
   Use the `setAdminClaim` callable function (only callable by existing super admins) to grant `{ admin: true, role: 'admin' | 'super_admin' }` custom claims—never grant admin access via user-editable Firestore fields.

---

## Admin & Customer Workflows

- **Admin Panel (`/admin`)**: Sign in with an authorized Google or Email/Password admin account to manage services, projects, `projectMedia`, gallery, reviews, enquiries (with public status notes & private internal notes), `enquiryAttachments`, social links, website settings, and admin notifications.
- **Customer Enquiry Tracking & Account (`/track-enquiry`)**: Customers can look up real-time enquiry progress by Enquiry ID (`RKZ-YYMMDD-XXXX`) without exposing personal contact details, or sign in with Google / Email & Password to view all enquiries submitted under their account.
- **Security Note**: Always review and harden `firestore.rules` and `storage.rules` before broad public release. Never store private service account keys in frontend code or `.env` variables prefixed with `VITE_`.
