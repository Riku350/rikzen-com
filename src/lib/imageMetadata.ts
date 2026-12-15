export interface DetectedImageMetadata {
  width: number;
  height: number;
  aspectRatioLabel: string;
  numericRatio: number;
  fileSize: number;
  format: string;
}

export const BANNER_RECOMMENDATIONS = {
  desktop: {
    label: 'Desktop Banner',
    dimensions: '1920 × 700 px (or 1920 × 800 px)',
    ratio: 'Wide landscape (16:9 to 2.7:1)',
    formats: 'WebP, JPEG, or PNG up to 8 MB',
  },
  tablet: {
    label: 'Tablet Display',
    dimensions: 'Automatic responsive scaling',
    ratio: 'Maintains original desktop ratio with zero distortion',
  },
  mobile: {
    label: 'Mobile Banner (Optional)',
    dimensions: '1080 × 1080 px or 1080 × 720 px',
    ratio: 'Square (1:1) or compact landscape (3:2 / 4:3)',
    formats: 'WebP, JPEG, or PNG up to 8 MB',
  },
} as const;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatAspectRatio(width: number, height: number): string {
  if (!width || !height || width <= 0 || height <= 0) return 'Auto';
  const divisor = gcd(width, height);
  const rw = Math.round(width / divisor);
  const rh = Math.round(height / divisor);
  const decimal = (width / height).toFixed(2);
  if (rw <= 32 && rh <= 32) {
    return `${rw}:${rh} (${decimal}:1)`;
  }
  return `${decimal}:1`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function detectFormatFromMimeOrName(mimeType?: string, fileNameOrUrl?: string): string {
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('webp')) return 'WebP';
  if (mime.includes('png')) return 'PNG';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'JPEG';
  if (mime.includes('gif')) return 'GIF';

  const clean = (fileNameOrUrl || '').split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.webp')) return 'WebP';
  if (clean.endsWith('.png')) return 'PNG';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'JPEG';
  if (clean.endsWith('.gif')) return 'GIF';
  return 'Image';
}

export function detectImageMetadataFromFile(file: File): Promise<DetectedImageMetadata> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 0;
      const height = img.naturalHeight || 0;
      URL.revokeObjectURL(objectUrl);
      resolve({
        width,
        height,
        aspectRatioLabel: formatAspectRatio(width, height),
        numericRatio: width > 0 && height > 0 ? width / height : 0,
        fileSize: file.size,
        format: detectFormatFromMimeOrName(file.type, file.name),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image dimensions. Please choose a valid PNG, JPEG, WebP, or GIF image.'));
    };
    img.src = objectUrl;
  });
}

export function detectImageMetadataFromUrl(url: string): Promise<DetectedImageMetadata> {
  return new Promise((resolve, reject) => {
    const trimmed = url.trim();
    if (!trimmed) {
      reject(new Error('Empty image URL.'));
      return;
    }
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || 0;
      const height = img.naturalHeight || 0;
      resolve({
        width,
        height,
        aspectRatioLabel: formatAspectRatio(width, height),
        numericRatio: width > 0 && height > 0 ? width / height : 0,
        fileSize: 0,
        format: detectFormatFromMimeOrName('', trimmed),
      });
    };
    img.onerror = () => {
      reject(new Error('Unable to load image from the provided URL.'));
    };
    img.src = trimmed;
  });
}
