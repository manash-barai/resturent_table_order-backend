import { Router } from 'express';
import multer from 'multer';
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

const router = Router();
const imageFilter = (req, file, callback) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
    return callback(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'));
  }
  callback(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFilter
}).single('image');

router.post('/image', requireAuth, requireAdmin, (req, res, next) => {
  if (!cloudinaryConfigured) return next(new ApiError(503, 'Image upload is not configured'));
  upload(req, res, next);
}, asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Image file is required');
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder: 'restaurant-pos/products',
      resource_type: 'image'
    }, (error, uploaded) => error ? reject(error) : resolve(uploaded));
    stream.end(req.file.buffer);
  });
  sendSuccess(res, { url: result.secure_url, publicId: result.public_id }, 'Image uploaded', 201);
}));

export default router;
