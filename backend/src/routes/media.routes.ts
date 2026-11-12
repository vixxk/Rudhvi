import { Router, Request, Response } from 'express';
import multer from 'multer';
import {
  uploadBufferToS3,
  createPresignedUploadUrl,
  createPresignedReadUrl,
  verifyS3BucketHealth,
} from '../utils/s3';

const router = Router();

// In-memory multer storage so media never touches local disk and streams directly to AWS S3
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max for images/videos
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
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const folder =
      (typeof req.body?.folder === 'string' && req.body.folder.trim()) ||
      (typeof req.query?.folder === 'string' && req.query.folder.trim()) ||
      'uploads';

    if (file) {
      const result = await uploadBufferToS3({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        folder,
      });

      res.status(201).json({
        success: true,
        data: {
          ...result,
          name: file.originalname,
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

      const buffer = Buffer.from(rawBase64, 'base64');
      const originalName = req.body?.originalName || `media_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`;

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

export default router;

