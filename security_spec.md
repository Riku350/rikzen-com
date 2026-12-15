# RIKZEN Firebase Security Specification

## 1. Threat Model & Core Guarantees
- **Default Deny**: All unmatched Firestore paths and Firebase Storage paths are explicitly denied.
- **No Frontend-Only Admin Roles**: Admin privileges are NEVER read from `/users/{uid}`. `isAdmin()` verifies:
  1. Firebase Auth custom claims (`request.auth.token.admin == true || request.auth.token.role in ['admin', 'super_admin']`) set by trusted Cloud Functions (`functions/src/index.ts`), AND `email_verified == true`.
  2. Bootstrapped verified founder/owner accounts (`rikudatabackup@gmail.com`, `godrikuop@gmail.com`) with `email_verified == true`.
  3. Locked `/admins/{uid}` documents (writable strictly by existing admins or server-side Cloud Functions, never self-writable).
- **Zero PII Leakage**:
  - Reviewer emails are isolated in `/review_submissions_private/{reviewId}` (admin read only).
  - Enquiry customer contact details (`email`, `whatsapp`, `customerName`, `internalNotes`) live strictly in `/enquiries/{enquiryId}` (admin read, or verified submitting user where `resource.data.userId == request.auth.uid`).
  - Public Enquiry ID status tracking reads `/enquiryStatus/{enquiryId}` (`allow get: if true; allow list: if isAdmin();`), which contains **zero PII** (only `enquiryId`, `projectCategory`, `status`, `statusNote`, `createdAt`, `updatedAt`).
- **Atomic Integrity & Anti-Spam**:
  - Creating `/enquiries/{enquiryId}` requires `existsAfter(/databases/$(database)/documents/enquiryStatus/$(enquiryId))` and vice versa.
  - Creating `/reviews/{reviewId}` requires `existsAfter(/databases/$(database)/documents/review_submissions_private/$(reviewId))` and vice versa, with `status == 'pending'` and `verified == false`.
  - Creating `/enquiryAttachments/{attId}` requires `existsAfter(/databases/$(database)/documents/enquiries/$(enquiryId))`.
  - Public creation of `/notifications/{notifId}` is strictly bound to an atomic enquiry (`enq-{enquiryId}`) or review (`rev-{reviewId}`) creation via `existsAfter(...)`, preventing standalone notification spam.
- **Strict Input Validation**:
  - Every document validates exact allowed keys (`hasOnly`), primitive types, string min/max bounds, enum values, safe URL prefixes (`https://`, `http://`, `mailto:`, `/uploads/`), and `request.time` timestamp integrity.
- **Firebase Storage Hardening (`storage.rules`)**:
  - Public read on `projects/`, `gallery/`, `branding/`; admin-only write with strict contentType and byte caps (8 MB images, 25 MB videos).
  - Public create on `enquiries/` strictly capped at 8 MB PDF/image; admin-only read/delete so customer attachments cannot be enumerated or downloaded by strangers.
