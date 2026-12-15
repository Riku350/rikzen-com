import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Server-side HMAC signing key for anti-spam human challenges (in-memory random fallback if env unset)
const CHALLENGE_SECRET = process.env.SPAM_CHALLENGE_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

// Sliding-window in-memory rate limiter per IP
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ||
      req.socket.remoteAddress ||
      'unknown';

    const now = Date.now();
    const bucket = rateBuckets.get(clientIp) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

    if (bucket.timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a few minutes before trying again.',
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(clientIp, bucket);
    next();
  };
}

// Track used challenge nonces to block replay attacks
const usedNonces = new Map<string, number>();
function pruneUsedNonces(): void {
  const now = Date.now();
  for (const [nonce, expiresAt] of usedNonces.entries()) {
    if (expiresAt < now) {
      usedNonces.delete(nonce);
    }
  }
}

function signChallenge(payload: string): string {
  return crypto.createHmac('sha256', CHALLENGE_SECRET).update(payload).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

// Magic-byte verification for secure file uploads
interface AllowedFileSpec {
  ext: string;
  mime: string;
  checkMagic: (buf: Buffer) => boolean;
}

const ALLOWED_UPLOADS: Record<string, AllowedFileSpec> = {
  'image/png': {
    ext: 'png',
    mime: 'image/png',
    checkMagic: (buf) => buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47,
  },
  'image/jpeg': {
    ext: 'jpg',
    mime: 'image/jpeg',
    checkMagic: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
  },
  'image/webp': {
    ext: 'webp',
    mime: 'image/webp',
    checkMagic: (buf) =>
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
  },
  'image/gif': {
    ext: 'gif',
    mime: 'image/gif',
    checkMagic: (buf) =>
      buf.length >= 6 &&
      (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a'),
  },
  'application/pdf': {
    ext: 'pdf',
    mime: 'application/pdf',
    checkMagic: (buf) => buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-',
  },
  'video/mp4': {
    ext: 'mp4',
    mime: 'video/mp4',
    checkMagic: (buf) => buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp',
  },
  'video/webm': {
    ext: 'webm',
    mime: 'video/webm',
    checkMagic: (buf) => buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3,
  },
};

const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB ceiling

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (omit X-Frame-Options to remain compatible with iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '12mb' }));

  // 1. Issue server-signed anti-spam verification challenge
  app.get('/api/spam-challenge', createRateLimiter(60, 15 * 60 * 1000), (_req, res) => {
    pruneUsedNonces();
    const a = crypto.randomInt(3, 18);
    const b = crypto.randomInt(2, 15);
    const nonce = crypto.randomBytes(12).toString('hex');
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    const answerHash = signChallenge(`${nonce}:${a + b}`);
    const tokenPayload = `${nonce}.${expiresAt}.${answerHash}`;
    const signature = signChallenge(tokenPayload);

    res.json({
      question: `What is ${a} + ${b}?`,
      token: `${tokenPayload}.${signature}`,
      expiresAt,
    });
  });

  // 2. Verify anti-spam challenge, honeypot, and rate limit before enquiry/review persistence
  app.post('/api/verify-submission', createRateLimiter(12, 15 * 60 * 1000), (req, res) => {
    pruneUsedNonces();
    const { token, answer, website } = req.body ?? {};

    // Honeypot check: bots fill hidden field
    if (typeof website === 'string' && website.trim().length > 0) {
      res.status(400).json({ error: 'Verification failed. Please reload and try again.' });
      return;
    }

    if (typeof token !== 'string' || (typeof answer !== 'string' && typeof answer !== 'number')) {
      res.status(400).json({ error: 'Please complete the human verification check.' });
      return;
    }

    const parts = token.split('.');
    if (parts.length !== 4) {
      res.status(400).json({ error: 'Invalid verification token. Please refresh the challenge.' });
      return;
    }

    const [nonce, expiresAtStr, expectedAnswerHash, providedSig] = parts;
    const expiresAt = Number(expiresAtStr);
    if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
      res.status(400).json({ error: 'Verification challenge expired. Please request a new one.' });
      return;
    }

    if (usedNonces.has(nonce)) {
      res.status(400).json({ error: 'This verification challenge was already used. Please refresh it.' });
      return;
    }

    const expectedSig = signChallenge(`${nonce}.${expiresAtStr}.${expectedAnswerHash}`);
    if (!safeEqualHex(expectedSig, providedSig)) {
      res.status(400).json({ error: 'Verification signature mismatch.' });
      return;
    }

    const parsedAnswer = String(answer).trim();
    if (!/^\d{1,3}$/.test(parsedAnswer)) {
      res.status(400).json({ error: 'Please enter a valid number for the verification check.' });
      return;
    }

    const providedAnswerHash = signChallenge(`${nonce}:${parsedAnswer}`);
    if (!safeEqualHex(expectedAnswerHash, providedAnswerHash)) {
      res.status(400).json({ error: 'Incorrect verification answer. Please try again.' });
      return;
    }

    usedNonces.set(nonce, expiresAt);
    res.json({ verified: true });
  });

  // 3. Secure validated file upload endpoint (magic bytes + MIME + size cap + safe UUID filename)
  app.post('/api/uploads', createRateLimiter(25, 15 * 60 * 1000), (req, res) => {
    try {
      const { mimeType, base64Data, originalName } = req.body ?? {};

      if (typeof mimeType !== 'string' || typeof base64Data !== 'string') {
        res.status(400).json({ error: 'Missing file payload or MIME type.' });
        return;
      }

      const spec = ALLOWED_UPLOADS[mimeType.toLowerCase()];
      if (!spec) {
        res.status(400).json({
          error: 'Unsupported file type. Allowed formats: PNG, JPEG, WebP, GIF, PDF, MP4, WebM.',
        });
        return;
      }

      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        res.status(400).json({
          error: 'File size must be between 1 byte and 8 MB.',
        });
        return;
      }

      if (!spec.checkMagic(buffer)) {
        res.status(400).json({
          error: 'File content does not match the declared file type.',
        });
        return;
      }

      const fileName = `${crypto.randomUUID()}.${spec.ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, fileName);

      // Strict path-traversal boundary check
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer, { mode: 0o644 });

      res.status(201).json({
        url: `/uploads/${fileName}`,
        mimeType: spec.mime,
        size: buffer.length,
        originalName: typeof originalName === 'string' ? originalName.slice(0, 120) : fileName,
      });
    } catch (error) {
      console.error('Upload processing error:', error);
      res.status(500).json({ error: 'Failed to process file upload.' });
    }
  });

  // 4. Serve validated uploads with strict filename regex & path confinement
  app.get('/uploads/:filename', (req, res) => {
    const { filename } = req.params;
    if (!/^[a-f0-9-]+\.(png|jpg|jpeg|webp|gif|pdf|mp4|webm)$/i.test(filename)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    const ext = filename.split('.').pop()?.toLowerCase() ?? '';
    const mime = EXT_TO_MIME[ext] ?? 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (ext === 'pdf') {
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    }
    res.sendFile(resolved);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RIKZEN server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RIKZEN server:', err);
  process.exit(1);
});
