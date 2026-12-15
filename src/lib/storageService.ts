import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';
import { ensureAuthorizedAdminSession } from './adminAuth';

export type StorageFolder = 'projects' | 'gallery' | 'branding' | 'banners' | 'enquiries';

export interface UploadedMediaResult {
  url: string;
  storagePath: string;
  mimeType: string;
  size: number;
  originalName: string;
  provider: 'firebase-storage' | 'server-fallback';
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_DOC_MIMES = new Set(['application/pdf']);

const MAX_IMAGE_OR_DOC_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB

function sanitizeFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return cleaned || 'file';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function validateUploadFile(file: File, folder: StorageFolder): void {
  const mime = file.type;
  const isImage = ALLOWED_IMAGE_MIMES.has(mime);
  const isVideo = ALLOWED_VIDEO_MIMES.has(mime);
  const isDoc = ALLOWED_DOC_MIMES.has(mime);

  if ((folder === 'branding' || folder === 'banners') && !isImage) {
    throw new Error('Banner and branding files must be PNG, JPEG, WebP, or GIF images.');
  }
  if (folder === 'enquiries' && !isImage && !isDoc) {
    throw new Error('Enquiry attachments must be a PDF, PNG, JPEG, WebP, or GIF file.');
  }
  if ((folder === 'projects' || folder === 'gallery') && !isImage && !isVideo) {
    throw new Error('Project and gallery media must be PNG, JPEG, WebP, GIF, MP4, or WebM.');
  }

  const maxSize = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_OR_DOC_BYTES;
  if (file.size <= 0 || file.size > maxSize) {
    const limitMb = Math.round(maxSize / (1024 * 1024));
    throw new Error(`File exceeds the ${limitMb} MB size limit.`);
  }
}

/**
 * Uploads media directly to Firebase Storage with strict MIME and size checks.
 * If the Firebase Storage bucket is not yet initialized in Firebase Console,
 * falls back to the magic-byte validated JSON upload endpoint (/api/uploads)
 * for files up to 8 MB so uploads remain reliable.
 */
export async function uploadMediaFile(
  file: File,
  folder: StorageFolder,
  subPath?: string,
): Promise<UploadedMediaResult> {
  validateUploadFile(file, folder);

  // Admin folders require an active verified godrikuop@gmail.com session with fresh ID token
  if (folder !== 'enquiries') {
    await ensureAuthorizedAdminSession(true);
  }

  const safeName = sanitizeFilename(file.name);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const segment = subPath ? `${subPath.replace(/[^a-zA-Z0-9_-]/g, '')}/` : '';
  const storagePath = `${folder}/${segment}${uniquePrefix}-${safeName}`;

  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        originalName: file.name.slice(0, 140),
        folder,
      },
    });
    const url = await getDownloadURL(storageRef);
    return {
      url,
      storagePath,
      mimeType: file.type,
      size: file.size,
      originalName: file.name.slice(0, 140),
      provider: 'firebase-storage',
    };
  } catch (storageErr) {
    if (file.size <= MAX_IMAGE_OR_DOC_BYTES) {
      const base64Data = await readFileAsDataUrl(file);
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: file.type,
          base64Data,
          originalName: file.name,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.url) {
        return {
          url: String(data.url),
          storagePath: `uploads/${String(data.url).split('/').pop() || safeName}`,
          mimeType: file.type,
          size: file.size,
          originalName: file.name.slice(0, 140),
          provider: 'server-fallback',
        };
      }
    }
    const message =
      storageErr instanceof Error
        ? storageErr.message
        : 'Firebase Storage upload failed. Ensure Storage is enabled in your Firebase Console.';
    throw new Error(message);
  }
}
