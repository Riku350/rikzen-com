import type { Timestamp } from 'firebase/firestore';

export type ServiceSector =
  | 'Web & Commerce'
  | 'Hospitality'
  | 'Education'
  | 'Enterprise & Automation';

export interface UserProfileItem {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  sector: ServiceSector;
  shortDescription: string;
  fullDescription: string;
  benefits: string[];
  deliverables: string[];
  displayOrder: number;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ProjectStatus = 'completed' | 'in_progress' | 'maintenance';

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  coverImage: string;
  screenshots: string[];
  demoVideos: string[];
  techStack: string[];
  completionDate: string;
  liveDemoUrl: string;
  status: ProjectStatus;
  featured: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProjectMediaItem {
  id: string;
  projectId: string;
  mediaType: 'image' | 'video';
  url: string;
  storagePath: string;
  caption: string;
  sortOrder: number;
  createdAt?: Timestamp | null;
}

export type GalleryMediaType = 'image' | 'video';

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  mediaType: GalleryMediaType;
  mediaUrl: string;
  thumbnailUrl: string;
  description: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewItem {
  id: string;
  name: string;
  projectName: string;
  rating: number;
  reviewText: string;
  status: ReviewStatus;
  verified: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  /** Populated ONLY inside the protected admin dashboard from review_submissions_private */
  privateEmail?: string;
}

export type EnquiryStatus =
  | 'new'
  | 'reviewing'
  | 'quoted'
  | 'in_progress'
  | 'completed'
  | 'archived';

export interface EnquiryItem {
  id: string;
  enquiryId: string;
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
  status: EnquiryStatus;
  statusNote?: string;
  internalNotes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EnquiryStatusRecord {
  id: string;
  enquiryId: string;
  projectCategory: string;
  status: EnquiryStatus;
  statusNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EnquiryAttachmentItem {
  id: string;
  enquiryId: string;
  userId: string;
  fileName: string;
  fileUrl: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  createdAt?: Timestamp | null;
}

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'telegram'
  | 'discord'
  | 'whatsapp'
  | 'email';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  handle: string;
  visible: boolean;
  updatedAt?: Timestamp | null;
}

export interface WebsiteSettings {
  companyName: string;
  tagline: string;
  heroHeadline: string;
  heroSubtitle: string;
  logoUrl: string;
  contactEmail: string;
  whatsappNumber: string;
  location: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  updatedAt?: Timestamp | null;
}

export interface AdminRoleItem {
  id: string;
  uid: string;
  email: string;
  role: 'super_admin' | 'admin';
  addedBy: string;
  createdAt?: Timestamp | null;
}

export type NotificationType = 'new_enquiry' | 'new_review' | 'system';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId: string;
  read: boolean;
  createdAt?: Timestamp | null;
}

export type AiKnowledgeCategory = 'FAQ' | 'Service' | 'Process' | 'Company' | 'Policy';

export interface AiKnowledgeItem {
  id: string;
  category: AiKnowledgeCategory;
  question: string;
  answer: string;
  active: boolean;
  displayOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type BannerTextAlignment = 'left' | 'center' | 'right';
export type BannerImagePosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type BannerPublicationStatus = 'draft' | 'published';
export type BannerObjectFit = 'contain' | 'cover';

export interface HomepageBannerSnapshot {
  title: string;
  subtitle: string;
  description: string;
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
  buttonText: string;
  buttonUrl: string;
  textAlignment: BannerTextAlignment;
  imagePosition: BannerImagePosition;
  overlayOpacity: number;
  savedAt: string;
}

export interface HomepageBannerItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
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
  buttonText: string;
  buttonUrl: string;
  textAlignment: BannerTextAlignment;
  imagePosition: BannerImagePosition;
  overlayOpacity: number;
  displayOrder: number;
  isActive: boolean;
  publicationStatus: BannerPublicationStatus;
  previousPublishedVersion: HomepageBannerSnapshot | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}


