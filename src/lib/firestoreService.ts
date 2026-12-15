import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { ensureAuthorizedAdminSession } from './adminAuth';
import {
  DEFAULT_AI_KNOWLEDGE,
  DEFAULT_SERVICES,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_WEBSITE_SETTINGS,
} from '../data/defaults';
import {
  generateEnquiryId,
  generateSafeDocId,
  isSafeHttpUrl,
  LIMITS,
  PATTERNS,
  sanitizeText,
  toSlug,
} from './validation';
import type {
  AdminRoleItem,
  AiKnowledgeItem,
  BannerImagePosition,
  BannerObjectFit,
  BannerPublicationStatus,
  BannerTextAlignment,
  EnquiryAttachmentItem,
  EnquiryItem,
  EnquiryStatus,
  EnquiryStatusRecord,
  GalleryItem,
  HomepageBannerItem,
  HomepageBannerSnapshot,
  NotificationItem,
  ProjectItem,
  ProjectMediaItem,
  ReviewItem,
  ReviewStatus,
  ServiceItem,
  SocialLinkItem,
  WebsiteSettings,
} from '../types/rikzen';

// ============================================================================
// PUBLIC READS (Bounded & Quota-Efficient across Firebase Collections)
// ============================================================================

export async function fetchPublicServices(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_SERVICES;
    }
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ServiceItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllServicesAdmin(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ServiceItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicProjects(): Promise<ProjectItem[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProjectItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProjectById(projectId: string): Promise<ProjectItem | null> {
  const path = `projects/${projectId}`;
  try {
    const snap = await getDoc(doc(db, 'projects', projectId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ProjectItem, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchProjectMedia(projectId: string): Promise<ProjectMediaItem[]> {
  const path = 'projectMedia';
  try {
    const q = query(
      collection(db, path),
      where('projectId', '==', projectId),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProjectMediaItem, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<GalleryItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchApprovedReviews(): Promise<ReviewItem[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      limit(100),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ReviewItem, 'id'>),
    }));
    return items.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSocialLinks(): Promise<SocialLinkItem[]> {
  const path = 'socialLinks';
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_SOCIAL_LINKS;
    }
    const storedMap = new Map<string, SocialLinkItem>();
    for (const d of snap.docs) {
      storedMap.set(d.id, {
        id: d.id,
        ...(d.data() as Omit<SocialLinkItem, 'id'>),
      });
    }
    return DEFAULT_SOCIAL_LINKS.map((def) => storedMap.get(def.platform) ?? def);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWebsiteSettings(): Promise<WebsiteSettings> {
  const path = 'websiteSettings/main';
  try {
    const snap = await getDoc(doc(db, 'websiteSettings', 'main'));
    if (!snap.exists()) {
      return DEFAULT_WEBSITE_SETTINGS;
    }
    return {
      ...DEFAULT_WEBSITE_SETTINGS,
      ...(snap.data() as Partial<WebsiteSettings>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ============================================================================
// CUSTOMER ENQUIRY TRACKING & AUTHENTICATED CUSTOMER QUERIES
// ============================================================================

/**
 * Exact-ID lookup on non-PII /enquiryStatus/{enquiryId}.
 * Never exposes email, phone, name, or internal admin notes.
 */
export async function lookupEnquiryStatus(rawId: string): Promise<EnquiryStatusRecord | null> {
  const normalized = rawId.trim().toUpperCase();
  if (!PATTERNS.ENQUIRY_ID.test(normalized)) {
    throw new Error('Please enter a valid Enquiry ID (example: RKZ-261215-AB12).');
  }
  const path = `enquiryStatus/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'enquiryStatus', normalized));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<EnquiryStatusRecord, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Fetches enquiries owned by the currently signed-in verified customer.
 * Enforced in firestore.rules via resource.data.userId == request.auth.uid.
 */
export async function fetchMyEnquiries(uid: string): Promise<EnquiryItem[]> {
  const path = 'enquiries';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<EnquiryItem, 'id'>),
      }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// PUBLIC SUBMISSIONS (Atomic Batches for Enquiries, Attachments, Status,
// Reviews, Split PII, and Admin Notifications)
// ============================================================================

export interface EnquiryAttachmentInput {
  fileName: string;
  fileUrl: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
}

export interface CreateEnquiryInput {
  userId?: string;
  customerName: string;
  email: string;
  whatsapp: string;
  businessName: string;
  projectCategory: string;
  projectDescription: string;
  budget: string;
  deadline: string;
  attachmentUrls: string[];
  attachments?: EnquiryAttachmentInput[];
}

export async function submitEnquiry(input: CreateEnquiryInput): Promise<string> {
  const enquiryId = generateEnquiryId();
  const path = `enquiries/${enquiryId}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const cleanUserId = (input.userId || '').trim().slice(0, 128);
    const cleanName = sanitizeText(input.customerName, LIMITS.CUSTOMER_NAME_MAX);
    const cleanCategory = sanitizeText(input.projectCategory, LIMITS.CATEGORY_MAX);

    batch.set(doc(db, 'enquiries', enquiryId), {
      enquiryId,
      userId: cleanUserId,
      customerName: cleanName,
      email: input.email.trim().slice(0, LIMITS.EMAIL_MAX),
      whatsapp: sanitizeText(input.whatsapp, LIMITS.WHATSAPP_MAX),
      businessName: sanitizeText(input.businessName, LIMITS.BUSINESS_NAME_MAX),
      projectCategory: cleanCategory,
      projectDescription: sanitizeText(input.projectDescription, LIMITS.DESCRIPTION_MAX),
      budget: sanitizeText(input.budget, 80),
      deadline: sanitizeText(input.deadline, 80),
      attachmentUrls: input.attachmentUrls
        .map((u) => u.trim().slice(0, LIMITS.URL_MAX))
        .filter(Boolean)
        .slice(0, LIMITS.MAX_ATTACHMENTS),
      status: 'new',
      statusNote: '',
      internalNotes: '',
      createdAt: now,
      updatedAt: now,
    });

    // Non-PII status tracking document keyed by exact enquiryId
    batch.set(doc(db, 'enquiryStatus', enquiryId), {
      enquiryId,
      projectCategory: cleanCategory,
      status: 'new',
      statusNote: '',
      createdAt: now,
      updatedAt: now,
    });

    // Dedicated enquiryAttachments collection records
    const attachments = (input.attachments || []).slice(0, LIMITS.MAX_ATTACHMENTS);
    for (const att of attachments) {
      const attId = generateSafeDocId('att');
      batch.set(doc(db, 'enquiryAttachments', attId), {
        enquiryId,
        userId: cleanUserId,
        fileName: sanitizeText(att.fileName, 160) || 'attachment',
        fileUrl: att.fileUrl.trim().slice(0, LIMITS.URL_MAX),
        storagePath: att.storagePath.trim().slice(0, 400),
        mimeType: att.mimeType.trim().slice(0, 100) || 'application/octet-stream',
        fileSize: Math.max(1, Math.min(8388608, Math.round(att.fileSize || 1))),
        createdAt: now,
      });
    }

    // Atomic admin notification (prevents standalone notification spam)
    batch.set(doc(db, 'notifications', `enq-${enquiryId}`), {
      type: 'new_enquiry',
      title: `New Enquiry: ${enquiryId}`,
      message: `${cleanName} requested ${cleanCategory}.`.slice(0, 320),
      referenceId: enquiryId,
      read: false,
      createdAt: now,
    });

    await batch.commit();
    return enquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreateReviewInput {
  name: string;
  email: string;
  projectName: string;
  rating: number;
  reviewText: string;
}

export async function submitCustomerReview(input: CreateReviewInput): Promise<string> {
  const reviewId = generateSafeDocId('rev');
  const path = `reviews/${reviewId}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const cleanName = sanitizeText(input.name, LIMITS.NAME_MAX);
    const cleanProject = sanitizeText(input.projectName, 140);
    const clampedRating = Math.max(1, Math.min(5, Math.round(input.rating)));

    batch.set(doc(db, 'reviews', reviewId), {
      name: cleanName,
      projectName: cleanProject,
      rating: clampedRating,
      reviewText: sanitizeText(input.reviewText, LIMITS.REVIEW_TEXT_MAX),
      status: 'pending',
      verified: false,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'review_submissions_private', reviewId), {
      reviewId,
      email: input.email.trim().slice(0, LIMITS.EMAIL_MAX),
      createdAt: now,
    });

    batch.set(doc(db, 'notifications', `rev-${reviewId}`), {
      type: 'new_review',
      title: 'New Client Review Pending Approval',
      message: `${cleanName} rated ${cleanProject} (${clampedRating}/5).`.slice(0, 320),
      referenceId: reviewId,
      read: false,
      createdAt: now,
    });

    await batch.commit();
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// ADMIN-ONLY OPERATIONS (Protected by firestore.rules isAdmin())
// ============================================================================

export async function fetchAllEnquiriesAdmin(): Promise<EnquiryItem[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnquiryAttachmentsAdmin(): Promise<EnquiryAttachmentItem[]> {
  const path = 'enquiryAttachments';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryAttachmentItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryAdmin(
  enquiry: EnquiryItem,
  status: EnquiryStatus,
  internalNotes: string,
  statusNote = '',
): Promise<void> {
  const path = `enquiries/${enquiry.id}`;
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const cleanInternal = sanitizeText(internalNotes, LIMITS.NOTES_MAX);
    const cleanStatusNote = sanitizeText(statusNote, LIMITS.STATUS_NOTE_MAX);

    batch.update(doc(db, 'enquiries', enquiry.id), {
      status,
      statusNote: cleanStatusNote,
      internalNotes: cleanInternal,
      updatedAt: now,
    });

    // Keep public non-PII enquiryStatus synchronized atomically
    const statusRef = doc(db, 'enquiryStatus', enquiry.enquiryId);
    const existingStatus = await getDoc(statusRef);
    if (existingStatus.exists()) {
      batch.update(statusRef, {
        status,
        statusNote: cleanStatusNote,
        updatedAt: now,
      });
    } else {
      batch.set(statusRef, {
        enquiryId: enquiry.enquiryId,
        projectCategory: sanitizeText(enquiry.projectCategory, LIMITS.CATEGORY_MAX),
        status,
        statusNote: cleanStatusNote,
        createdAt: enquiry.createdAt || now,
        updatedAt: now,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEnquiryAdmin(enquiryId: string): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'enquiries', enquiryId));
    batch.delete(doc(db, 'enquiryStatus', enquiryId));

    const attSnap = await getDocs(
      query(collection(db, 'enquiryAttachments'), where('enquiryId', '==', enquiryId), limit(20)),
    );
    for (const d of attSnap.docs) {
      batch.delete(d.ref);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllReviewsAdmin(): Promise<ReviewItem[]> {
  const path = 'reviews';
  try {
    const [reviewsSnap, privateSnap] = await Promise.all([
      getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'review_submissions_private'), limit(200))),
    ]);

    const emailMap = new Map<string, string>();
    for (const d of privateSnap.docs) {
      const data = d.data() as { email?: string };
      if (data.email) emailMap.set(d.id, data.email);
    }

    return reviewsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ReviewItem, 'id'>),
      privateEmail: emailMap.get(d.id) ?? '',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function moderateReviewAdmin(
  reviewId: string,
  status: ReviewStatus,
  verified: boolean,
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewAdmin(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'reviews', reviewId));
    batch.delete(doc(db, 'review_submissions_private', reviewId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProjectAdmin(
  project: Omit<ProjectItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || generateSafeDocId('proj');
  const path = `projects/${id}`;
  const slug = toSlug(project.slug || project.title, LIMITS.SLUG_MAX);
  const screenshots = project.screenshots
    .map((u) => u.trim().slice(0, LIMITS.URL_MAX))
    .filter(Boolean)
    .slice(0, LIMITS.MAX_SCREENSHOTS);
  const demoVideos = project.demoVideos
    .map((u) => u.trim().slice(0, LIMITS.URL_MAX))
    .filter(Boolean)
    .slice(0, LIMITS.MAX_VIDEOS);

  const now = serverTimestamp();
  const payload = {
    title: sanitizeText(project.title, LIMITS.TITLE_MAX),
    slug,
    category: sanitizeText(project.category, 80),
    description: sanitizeText(project.description, LIMITS.PROJECT_DESC_MAX),
    coverImage: project.coverImage.trim().slice(0, LIMITS.URL_MAX),
    screenshots,
    demoVideos,
    techStack: project.techStack.map((t) => sanitizeText(t, 60)).filter(Boolean).slice(0, LIMITS.MAX_TECH_STACK),
    completionDate: sanitizeText(project.completionDate, 40),
    liveDemoUrl: project.liveDemoUrl.trim().slice(0, LIMITS.URL_MAX),
    status: project.status,
    featured: Boolean(project.featured),
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(doc(db, 'projects', existingId), payload);
      // Clean existing projectMedia docs for this project before syncing updated list
      const existingMedia = await getDocs(
        query(collection(db, 'projectMedia'), where('projectId', '==', existingId), limit(30)),
      );
      for (const mDoc of existingMedia.docs) {
        batch.delete(mDoc.ref);
      }
    } else {
      batch.set(doc(db, 'projects', id), {
        ...payload,
        createdAt: now,
      });
    }

    // Sync dedicated projectMedia collection documents
    let order = 0;
    for (const url of screenshots) {
      batch.set(doc(db, 'projectMedia', generateSafeDocId('pm')), {
        projectId: id,
        mediaType: 'image',
        url,
        storagePath: '',
        caption: `${payload.title} screenshot ${order + 1}`.slice(0, 240),
        sortOrder: order,
        createdAt: now,
      });
      order += 1;
    }
    for (const url of demoVideos) {
      batch.set(doc(db, 'projectMedia', generateSafeDocId('pm')), {
        projectId: id,
        mediaType: 'video',
        url,
        storagePath: '',
        caption: `${payload.title} demo video`.slice(0, 240),
        sortOrder: order,
        createdAt: now,
      });
      order += 1;
    }

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProjectAdmin(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'projects', projectId));
    const mediaSnap = await getDocs(
      query(collection(db, 'projectMedia'), where('projectId', '==', projectId), limit(30)),
    );
    for (const mDoc of mediaSnap.docs) {
      batch.delete(mDoc.ref);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveServiceAdmin(
  service: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const slug = toSlug(service.slug || service.title, 100);
  const id = existingId || slug;
  const path = `services/${id}`;
  const payload = {
    slug,
    title: sanitizeText(service.title, 120),
    sector: service.sector,
    shortDescription: sanitizeText(service.shortDescription, 360),
    fullDescription: sanitizeText(service.fullDescription, 2500),
    benefits: service.benefits.map((b) => sanitizeText(b, 220)).filter(Boolean).slice(0, 12),
    deliverables: service.deliverables.map((d) => sanitizeText(d, 220)).filter(Boolean).slice(0, 12),
    displayOrder: Number.isFinite(service.displayOrder) ? Math.max(1, Math.min(100, service.displayOrder)) : 1,
    active: Boolean(service.active),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'services', existingId), payload);
    } else {
      await setDoc(doc(db, 'services', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function initializeDefaultServicesAdmin(): Promise<void> {
  const path = 'services';
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    for (const svc of DEFAULT_SERVICES) {
      batch.set(doc(db, 'services', svc.id), {
        slug: svc.slug,
        title: svc.title.slice(0, 120),
        sector: svc.sector,
        shortDescription: svc.shortDescription.slice(0, 360),
        fullDescription: svc.fullDescription.slice(0, 2500),
        benefits: svc.benefits.slice(0, 12),
        deliverables: svc.deliverables.slice(0, 12),
        displayOrder: Math.max(1, Math.min(100, svc.displayOrder)),
        active: svc.active,
        createdAt: now,
        updatedAt: now,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteServiceAdmin(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGalleryItemAdmin(
  item: Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || generateSafeDocId('gal');
  const path = `gallery/${id}`;
  const payload = {
    title: sanitizeText(item.title, 140),
    category: sanitizeText(item.category, 60),
    mediaType: item.mediaType,
    mediaUrl: item.mediaUrl.trim().slice(0, LIMITS.URL_MAX),
    thumbnailUrl: item.thumbnailUrl.trim().slice(0, LIMITS.URL_MAX),
    description: sanitizeText(item.description, 600),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'gallery', existingId), payload);
    } else {
      await setDoc(doc(db, 'gallery', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteGalleryItemAdmin(itemId: string): Promise<void> {
  const path = `gallery/${itemId}`;
  try {
    await deleteDoc(doc(db, 'gallery', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSocialLinksAdmin(links: SocialLinkItem[]): Promise<void> {
  const path = 'socialLinks';
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    for (const link of links) {
      batch.set(doc(db, 'socialLinks', link.platform), {
        platform: link.platform,
        label: sanitizeText(link.label, 40),
        url: link.url.trim().slice(0, LIMITS.SOCIAL_URL_MAX),
        handle: sanitizeText(link.handle, 120),
        visible: Boolean(link.visible),
        updatedAt: now,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWebsiteSettingsAdmin(settings: WebsiteSettings): Promise<void> {
  const path = 'websiteSettings/main';
  try {
    await setDoc(doc(db, 'websiteSettings', 'main'), {
      companyName: sanitizeText(settings.companyName, 80),
      tagline: sanitizeText(settings.tagline, 200),
      heroHeadline: sanitizeText(settings.heroHeadline, 180),
      heroSubtitle: sanitizeText(settings.heroSubtitle, 500),
      logoUrl: settings.logoUrl.trim().slice(0, LIMITS.URL_MAX),
      contactEmail: settings.contactEmail.trim().slice(0, LIMITS.EMAIL_MAX),
      whatsappNumber: sanitizeText(settings.whatsappNumber, LIMITS.WHATSAPP_MAX),
      location: sanitizeText(settings.location, 140),
      seoTitle: sanitizeText(settings.seoTitle, 160),
      seoDescription: sanitizeText(settings.seoDescription, 320),
      seoKeywords: sanitizeText(settings.seoKeywords, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminsList(): Promise<AdminRoleItem[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminRoleItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminRole(
  uid: string,
  email: string,
  role: 'super_admin' | 'admin',
  addedBy: string,
): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: email.trim().slice(0, LIMITS.EMAIL_MAX),
      role,
      addedBy: addedBy.slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRole(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// ADMIN NOTIFICATIONS COLLECTION
// ============================================================================

export async function fetchNotificationsAdmin(): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NotificationItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationReadAdmin(notificationId: string, read = true): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotificationAdmin(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// AI KNOWLEDGE & APPROVED FAQ COLLECTION (/aiKnowledge)
// ============================================================================

export async function fetchPublicAiKnowledge(): Promise<AiKnowledgeItem[]> {
  const path = 'aiKnowledge';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_AI_KNOWLEDGE;
    }
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AiKnowledgeItem, 'id'>),
      }))
      .filter((item) => item.active);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAiKnowledgeAdmin(): Promise<AiKnowledgeItem[]> {
  const path = 'aiKnowledge';
  try {
    const q = query(collection(db, path), orderBy('displayOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AiKnowledgeItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAiKnowledgeAdmin(
  entry: Omit<AiKnowledgeItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId || generateSafeDocId('kb');
  const path = `aiKnowledge/${id}`;
  const payload = {
    category: entry.category,
    question: sanitizeText(entry.question, 240),
    answer: sanitizeText(entry.answer, 1500),
    active: Boolean(entry.active),
    displayOrder: Number.isFinite(entry.displayOrder)
      ? Math.max(1, Math.min(200, Math.round(entry.displayOrder)))
      : 1,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'aiKnowledge', existingId), payload);
    } else {
      await setDoc(doc(db, 'aiKnowledge', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function initializeDefaultAiKnowledgeAdmin(): Promise<void> {
  const path = 'aiKnowledge';
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    for (const entry of DEFAULT_AI_KNOWLEDGE) {
      batch.set(doc(db, 'aiKnowledge', entry.id), {
        category: entry.category,
        question: entry.question.slice(0, 240),
        answer: entry.answer.slice(0, 1500),
        active: entry.active,
        displayOrder: entry.displayOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAiKnowledgeAdmin(entryId: string): Promise<void> {
  const path = `aiKnowledge/${entryId}`;
  try {
    await deleteDoc(doc(db, 'aiKnowledge', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// HOMEPAGE BANNER MANAGER (/homepageBanners)
// ============================================================================

export interface HomepageBannerInput {
  title?: string;
  subtitle?: string;
  description?: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  desktopWidth?: number;
  desktopHeight?: number;
  desktopFileSize?: number;
  desktopFormat?: string;
  mobileWidth?: number;
  mobileHeight?: number;
  mobileFileSize?: number;
  mobileFormat?: string;
  objectFit?: BannerObjectFit;
  buttonText?: string;
  buttonUrl?: string;
  textAlignment?: BannerTextAlignment;
  imagePosition?: BannerImagePosition;
  overlayOpacity?: number;
  displayOrder: number;
  isActive: boolean;
  publicationStatus: BannerPublicationStatus;
}

const VALID_IMAGE_POSITIONS = new Set<BannerImagePosition>([
  'center',
  'top',
  'bottom',
  'left',
  'right',
]);

function sanitizeImagePosition(pos?: string): BannerImagePosition {
  if (pos && VALID_IMAGE_POSITIONS.has(pos as BannerImagePosition)) {
    return pos as BannerImagePosition;
  }
  return 'center';
}

function clampDim(val?: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(20000, Math.round(val!)));
}

function clampFileSize(val?: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(52428800, Math.round(val!)));
}

function buildBannerSnapshot(banner: HomepageBannerItem): HomepageBannerSnapshot {
  return {
    title: sanitizeText(banner.title || '', 140),
    subtitle: '',
    description: '',
    desktopImageUrl: (banner.desktopImageUrl || '').trim().slice(0, LIMITS.URL_MAX),
    mobileImageUrl: (banner.mobileImageUrl || '').trim().slice(0, LIMITS.URL_MAX),
    desktopWidth: clampDim(banner.desktopWidth),
    desktopHeight: clampDim(banner.desktopHeight),
    desktopFileSize: clampFileSize(banner.desktopFileSize),
    desktopFormat: sanitizeText(banner.desktopFormat || '', 24),
    mobileWidth: clampDim(banner.mobileWidth),
    mobileHeight: clampDim(banner.mobileHeight),
    mobileFileSize: clampFileSize(banner.mobileFileSize),
    mobileFormat: sanitizeText(banner.mobileFormat || '', 24),
    objectFit: banner.objectFit === 'cover' ? 'cover' : 'contain',
    buttonText: '',
    buttonUrl: '',
    textAlignment: 'left',
    imagePosition: sanitizeImagePosition(banner.imagePosition),
    overlayOpacity: 0,
    savedAt: new Date().toISOString(),
  };
}

function sanitizeExistingSnapshot(
  snap?: HomepageBannerSnapshot | null,
): HomepageBannerSnapshot | null {
  if (!snap || typeof snap !== 'object') return null;
  const desktopUrl = (snap.desktopImageUrl || '').trim().slice(0, LIMITS.URL_MAX);
  const mobileUrl = (snap.mobileImageUrl || '').trim().slice(0, LIMITS.URL_MAX);
  if (!desktopUrl || !isSafeHttpUrl(desktopUrl)) return null;
  if (mobileUrl && !isSafeHttpUrl(mobileUrl)) return null;

  return {
    title: sanitizeText(snap.title || '', 140),
    subtitle: '',
    description: '',
    desktopImageUrl: desktopUrl,
    mobileImageUrl: mobileUrl,
    desktopWidth: clampDim(snap.desktopWidth),
    desktopHeight: clampDim(snap.desktopHeight),
    desktopFileSize: clampFileSize(snap.desktopFileSize),
    desktopFormat: sanitizeText(snap.desktopFormat || '', 24),
    mobileWidth: clampDim(snap.mobileWidth),
    mobileHeight: clampDim(snap.mobileHeight),
    mobileFileSize: clampFileSize(snap.mobileFileSize),
    mobileFormat: sanitizeText(snap.mobileFormat || '', 24),
    objectFit: snap.objectFit === 'cover' ? 'cover' : 'contain',
    buttonText: '',
    buttonUrl: '',
    textAlignment: 'left',
    imagePosition: sanitizeImagePosition(snap.imagePosition),
    overlayOpacity: 0,
    savedAt: sanitizeText(snap.savedAt || new Date().toISOString(), 64),
  };
}

export function validateHomepageBanner(
  banner: Pick<
    HomepageBannerInput,
    'desktopImageUrl' | 'mobileImageUrl' | 'publicationStatus'
  >,
): string[] {
  const errors: string[] = [];
  const desktopUrl = (banner.desktopImageUrl || '').trim();
  const mobileUrl = (banner.mobileImageUrl || '').trim();

  if (desktopUrl && !isSafeHttpUrl(desktopUrl)) {
    errors.push('Desktop banner image URL must be a valid HTTPS/HTTP or uploaded image URL.');
  }
  if (mobileUrl && !isSafeHttpUrl(mobileUrl)) {
    errors.push('Mobile banner image URL must be a valid HTTPS/HTTP or uploaded image URL.');
  }

  if (banner.publicationStatus === 'published') {
    if (!desktopUrl || !isSafeHttpUrl(desktopUrl)) {
      errors.push('Upload a valid desktop banner image before publishing.');
    }
  } else if (!desktopUrl && !mobileUrl) {
    errors.push('Upload a banner image before saving.');
  }

  return errors;
}

export async function fetchPublishedHomepageBanners(): Promise<HomepageBannerItem[]> {
  const path = 'homepageBanners';
  try {
    // Public visitors can only read banners that are BOTH published AND active (enforced in firestore.rules)
    const q = query(
      collection(db, path),
      where('publicationStatus', '==', 'published'),
      where('isActive', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HomepageBannerItem, 'id'>),
      }))
      .filter(
        (b) =>
          b.isActive &&
          b.publicationStatus === 'published' &&
          (b.desktopImageUrl || '').trim().length > 0 &&
          isSafeHttpUrl(b.desktopImageUrl),
      )
      .sort((a, b) => {
        if ((a.displayOrder ?? 1) !== (b.displayOrder ?? 1)) {
          return (a.displayOrder ?? 1) - (b.displayOrder ?? 1);
        }
        return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllHomepageBannersAdmin(): Promise<HomepageBannerItem[]> {
  const path = 'homepageBanners';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HomepageBannerItem, 'id'>),
      }))
      .sort((a, b) => {
        if ((a.displayOrder ?? 1) !== (b.displayOrder ?? 1)) {
          return (a.displayOrder ?? 1) - (b.displayOrder ?? 1);
        }
        return (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHomepageBannerAdmin(
  input: HomepageBannerInput,
  existingBanner?: HomepageBannerItem | null,
): Promise<string> {
  const validationErrors = validateHomepageBanner(input);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  // Verify authorized admin session & refresh ID token before writing
  await ensureAuthorizedAdminSession(true);

  const existingId = existingBanner?.id?.trim();
  const id = existingId || generateSafeDocId('bnr');
  const path = `homepageBanners/${id}`;

  let previousPublishedVersion: HomepageBannerSnapshot | null = sanitizeExistingSnapshot(
    existingBanner?.previousPublishedVersion,
  );

  if (existingBanner && existingBanner.publicationStatus === 'published') {
    const existingDesktop = (existingBanner.desktopImageUrl || '').trim();
    const existingMobile = (existingBanner.mobileImageUrl || '').trim();
    const canSnapshotExisting =
      existingDesktop.length > 0 &&
      isSafeHttpUrl(existingDesktop) &&
      (!existingMobile || isSafeHttpUrl(existingMobile));
    if (canSnapshotExisting) {
      previousPublishedVersion = buildBannerSnapshot(existingBanner);
    }
  }

  const now = serverTimestamp();
  const payload: Record<string, unknown> = {
    title: sanitizeText(input.title || '', 140),
    subtitle: '',
    description: '',
    desktopImageUrl: input.desktopImageUrl.trim().slice(0, LIMITS.URL_MAX),
    mobileImageUrl: (input.mobileImageUrl || '').trim().slice(0, LIMITS.URL_MAX),
    desktopWidth: clampDim(input.desktopWidth),
    desktopHeight: clampDim(input.desktopHeight),
    desktopFileSize: clampFileSize(input.desktopFileSize),
    desktopFormat: sanitizeText(input.desktopFormat || '', 24),
    mobileWidth: clampDim(input.mobileWidth),
    mobileHeight: clampDim(input.mobileHeight),
    mobileFileSize: clampFileSize(input.mobileFileSize),
    mobileFormat: sanitizeText(input.mobileFormat || '', 24),
    objectFit: input.objectFit === 'cover' ? 'cover' : 'contain',
    buttonText: '',
    buttonUrl: '',
    textAlignment: 'left' as BannerTextAlignment,
    imagePosition: sanitizeImagePosition(input.imagePosition),
    overlayOpacity: 0,
    displayOrder: Number.isFinite(input.displayOrder)
      ? Math.max(1, Math.min(100, Math.round(input.displayOrder)))
      : 1,
    isActive: Boolean(input.isActive),
    publicationStatus: input.publicationStatus === 'published' ? 'published' : 'draft',
    previousPublishedVersion,
    updatedAt: now,
  };

  try {
    if (existingId) {
      const bannerRef = doc(db, 'homepageBanners', existingId);
      // Preserve createdAt for existing documents; backfill only if a legacy record lacked it
      if (!existingBanner?.createdAt) {
        payload.createdAt = now;
      }
      await updateDoc(bannerRef, payload);
    } else {
      await setDoc(doc(db, 'homepageBanners', id), {
        ...payload,
        createdAt: now,
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function publishHomepageBannerAdmin(banner: HomepageBannerItem): Promise<void> {
  const errors = validateHomepageBanner({
    ...banner,
    publicationStatus: 'published',
  });
  if (errors.length > 0) {
    throw new Error(errors[0]);
  }
  await ensureAuthorizedAdminSession(true);
  const path = `homepageBanners/${banner.id}`;
  try {
    const updatePayload: Record<string, unknown> = {
      publicationStatus: 'published',
      updatedAt: serverTimestamp(),
    };
    if (!banner.createdAt) {
      updatePayload.createdAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'homepageBanners', banner.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function revertHomepageBannerAdmin(banner: HomepageBannerItem): Promise<void> {
  const snap = sanitizeExistingSnapshot(banner.previousPublishedVersion);
  if (!snap) {
    throw new Error('No previous published version is available for this banner.');
  }
  await ensureAuthorizedAdminSession(true);
  const path = `homepageBanners/${banner.id}`;
  const nextSnapshot =
    banner.publicationStatus === 'published' &&
    (banner.desktopImageUrl || '').trim().length > 0 &&
    isSafeHttpUrl(banner.desktopImageUrl)
      ? buildBannerSnapshot(banner)
      : null;

  try {
    const updatePayload: Record<string, unknown> = {
      title: snap.title,
      subtitle: '',
      description: '',
      desktopImageUrl: snap.desktopImageUrl,
      mobileImageUrl: snap.mobileImageUrl,
      desktopWidth: snap.desktopWidth ?? 0,
      desktopHeight: snap.desktopHeight ?? 0,
      desktopFileSize: snap.desktopFileSize ?? 0,
      desktopFormat: snap.desktopFormat || '',
      mobileWidth: snap.mobileWidth ?? 0,
      mobileHeight: snap.mobileHeight ?? 0,
      mobileFileSize: snap.mobileFileSize ?? 0,
      mobileFormat: snap.mobileFormat || '',
      objectFit: snap.objectFit === 'cover' ? 'cover' : 'contain',
      buttonText: '',
      buttonUrl: '',
      textAlignment: 'left',
      imagePosition: sanitizeImagePosition(snap.imagePosition),
      overlayOpacity: 0,
      publicationStatus: 'published',
      previousPublishedVersion: nextSnapshot,
      updatedAt: serverTimestamp(),
    };
    if (!banner.createdAt) {
      updatePayload.createdAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'homepageBanners', banner.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleHomepageBannerActiveAdmin(
  bannerId: string,
  isActive: boolean,
): Promise<void> {
  await ensureAuthorizedAdminSession(true);
  const path = `homepageBanners/${bannerId}`;
  try {
    await updateDoc(doc(db, 'homepageBanners', bannerId), {
      isActive: Boolean(isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderHomepageBannersAdmin(orderedBannerIds: string[]): Promise<void> {
  await ensureAuthorizedAdminSession(true);
  const path = 'homepageBanners';
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    orderedBannerIds.forEach((id, index) => {
      batch.update(doc(db, 'homepageBanners', id), {
        displayOrder: Math.max(1, Math.min(100, index + 1)),
        updatedAt: now,
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHomepageBannerAdmin(bannerId: string): Promise<void> {
  await ensureAuthorizedAdminSession(true);
  const path = `homepageBanners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'homepageBanners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


