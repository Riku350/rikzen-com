# RIKZEN Firebase Security Specification

## 1. Threat Model & Core Guarantees
- **Default Deny**: All unmatched Firestore paths and Firebase Storage paths are explicitly denied.
- **Strict Single-Admin Access (No Frontend-Only Admin Roles)**: Admin privileges are NEVER read from `/users/{uid}` or user-editable documents. Centralized `isAdmin()` in both `firestore.rules` and `storage.rules` verifies strictly:
  1. `request.auth != null`
  2. `request.auth.token.email_verified == true`
  3. `request.auth.token.email is string && request.auth.token.email.lower() == 'godrikuop@gmail.com'`
  - `/admins/{uid}` creation and updates are disabled (`allow create, update: if false;`) so no second admin account can ever be elevated.
- **Homepage Banners (`/homepageBanners/{bannerId}`)**:
  - Public visitors can ONLY read banners that are both published AND active (`resource.data.publicationStatus == 'published' && resource.data.isActive == true`).
  - Only verified `godrikuop@gmail.com` can create, update, replace images, toggle active state, publish, revert, reorder, or delete banners.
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
  - Every document validates exact allowed keys (`hasOnly`), primitive types, string min/max bounds, enum values, safe URL prefixes (`https://`, `http://`, `mailto:`, `/uploads/`, `/assets/`, `/src/assets/`), and `request.time` timestamp integrity.
- **Firebase Storage Hardening (`storage.rules`)**:
  - Public read on `banners/`, `projects/`, `gallery/`, `branding/`; verified `godrikuop@gmail.com` admin-only create/update/delete with strict contentType and byte caps (8 MB images, 25 MB videos).
  - Public create on `enquiries/` strictly capped at 8 MB PDF/image; admin-only read/delete so customer attachments cannot be enumerated or downloaded by strangers.
