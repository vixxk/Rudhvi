import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  getS3Config,
  uploadBufferToS3,
  createPresignedUploadUrl,
  createPresignedReadUrl,
  verifyS3BucketHealth,
} from '../utils/s3';
import {
  normalizeVideoBufferForStreaming,
  getOrCreateSeekableMp4FromUrl,
} from '../utils/videoNormalizer';

const router = Router();
export const MAX_MEDIA_UPLOAD_BYTES = 60 * 1024 * 1024; // 60 MB max for images/videos

// In-memory multer storage so media never touches local disk and streams directly to AWS S3
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_MEDIA_UPLOAD_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const allowedPrefixes = ['image/', 'video/', 'application/pdf'];
    const isAllowed = allowedPrefixes.some((prefix) =>
      (file.mimetype || '').toLowerCase().startsWith(prefix)
    );
    if (!isAllowed) {
      cb(new Error('Unsupported media type. Only images, videos, and PDFs are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const handleSingleMediaUpload = (req: Request, res: Response, next: NextFunction): void => {
  upload.single('file')(req, res, (err: any) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        success: false,
        message: 'Video or file size exceeds the 60 MB limit.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      message: err?.message || 'Invalid media upload request.',
    });
  });
};

/**
 * GET /api/v1/media/health
 * Verifies AWS S3 bucket connectivity
 */
router.get('/health', async (_req: Request, res: Response) => {
  try {
    const health = await verifyS3BucketHealth();
    res.json({ success: true, data: health });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err?.message || 'AWS S3 health check failed',
    });
  }
});

/**
 * POST /api/v1/media/upload
 * Uploads an image, video, or PDF directly to AWS S3
 */
router.post('/upload', handleSingleMediaUpload, async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const folder =
      (typeof req.body?.folder === 'string' && req.body.folder.trim()) ||
      (typeof req.query?.folder === 'string' && req.query.folder.trim()) ||
      'uploads';

    if (file) {
      let uploadBuf = file.buffer;
      let uploadName = file.originalname;
      let uploadMime = file.mimetype;
      let durationSeconds = 0;

      const isVideo = (file.mimetype || '').toLowerCase().startsWith('video/');
      if (isVideo && folder.includes('review') && !getS3Config().isConfigured) {
        res.status(503).json({
          success: false,
          message: 'AWS S3 storage is not configured for review videos.',
        });
        return;
      }

      if (isVideo) {
        const normalized = await normalizeVideoBufferForStreaming({
          buffer: file.buffer,
          originalName: file.originalname,
          mimeType: file.mimetype,
        });
        uploadBuf = normalized.buffer;
        uploadName = normalized.originalName;
        uploadMime = normalized.mimeType;
        durationSeconds = normalized.durationSeconds;
      }

      if (isVideo && uploadBuf.length > MAX_MEDIA_UPLOAD_BYTES) {
        res.status(413).json({
          success: false,
          message: 'Video file size must not exceed 60 MB.',
        });
        return;
      }

      const result = await uploadBufferToS3({
        buffer: uploadBuf,
        originalName: uploadName,
        mimeType: uploadMime,
        folder,
      });

      res.status(201).json({
        success: true,
        data: {
          ...result,
          name: uploadName,
          durationSeconds,
        },
      });
      return;
    }

    // Support base64 payload in JSON request body
    const base64Data = req.body?.base64 || req.body?.dataUri;
    if (base64Data && typeof base64Data === 'string') {
      let mimeType = req.body?.mimeType || 'image/jpeg';
      let rawBase64 = base64Data;
      if (base64Data.startsWith('data:')) {
        const match = base64Data.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          mimeType = match[1];
          rawBase64 = match[2];
        }
      }

      let buffer: Buffer = Buffer.from(rawBase64, 'base64');
      if (buffer.length > MAX_MEDIA_UPLOAD_BYTES) {
        res.status(413).json({
          success: false,
          message: 'Uploaded file exceeds the 60 MB size limit.',
        });
        return;
      }

      let originalName = req.body?.originalName || `media_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`;
      const isVideo = (mimeType || '').toLowerCase().startsWith('video/');

      if (isVideo && folder.includes('review') && !getS3Config().isConfigured) {
        res.status(503).json({
          success: false,
          message: 'AWS S3 storage is not configured for review videos.',
        });
        return;
      }

      if (isVideo) {
        const normalized = await normalizeVideoBufferForStreaming({
          buffer,
          originalName,
          mimeType,
        });
        buffer = normalized.buffer;
        originalName = normalized.originalName;
        mimeType = normalized.mimeType;
      }

      const result = await uploadBufferToS3({
        buffer,
        originalName,
        mimeType,
        folder,
      });

      res.status(201).json({
        success: true,
        data: {
          ...result,
          name: originalName,
        },
      });
      return;
    }

    res.status(400).json({ success: false, message: 'No media file or base64 payload provided' });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err?.message || 'Failed to upload media to AWS S3',
    });
  }
});

/**
 * POST /api/v1/media/presign
 * Generates a presigned PUT URL for direct client-to-S3 upload
 */
router.post('/presign', async (req: Request, res: Response) => {
  try {
    const { fileName, contentType, folder } = req.body || {};
    if (!fileName || !contentType) {
      res.status(400).json({
        success: false,
        message: 'fileName and contentType are required',
      });
      return;
    }

    const data = await createPresignedUploadUrl({
      fileName: String(fileName),
      contentType: String(contentType),
      folder: typeof folder === 'string' ? folder : 'uploads',
    });

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err?.message || 'Failed to generate presigned S3 URL',
    });
  }
});

/**
 * GET /api/v1/media/signed-url?key=...
 * Returns a presigned GET URL for a stored S3 object
 */
router.get('/signed-url', async (req: Request, res: Response) => {
  try {
    const key = typeof req.query?.key === 'string' ? req.query.key.trim() : '';
    if (!key) {
      res.status(400).json({ success: false, message: 'key query parameter is required' });
      return;
    }
    const url = await createPresignedReadUrl(key);
    res.json({ success: true, data: { url } });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err?.message || 'Failed to generate signed read URL',
    });
  }
});

/**
 * GET /api/v1/media/stream-video?url=...
 * Ensures legacy/unindexed S3 videos are remuxed to faststart MP4 with byte-range seeking.
 */
router.get('/stream-video', async (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ success: false, message: 'url query parameter is required' });
      return;
    }

    const cachedMp4Path = await getOrCreateSeekableMp4FromUrl(rawUrl);
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(cachedMp4Path, { acceptRanges: true, maxAge: 86400000 });
  } catch (err: any) {
    const msg = err?.message || 'Failed to prepare seekable video stream';
    const statusCode = msg.includes('not permitted') ? 403 : 500;
    res.status(statusCode).json({
      success: false,
      message: msg,
    });
  }
});

export default router;

