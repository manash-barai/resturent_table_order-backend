import { v2 as cloudinary } from 'cloudinary';

const credentials = [
  process.env.CLOUDINARY_CLOUD_NAME,
  process.env.CLOUDINARY_API_KEY,
  process.env.CLOUDINARY_API_SECRET
];

export const cloudinaryConfigured = credentials.every(Boolean);

if (credentials.some(Boolean) && !cloudinaryConfigured) {
  throw new Error('Configure all three Cloudinary environment variables or leave all empty');
}

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: credentials[0],
    api_key: credentials[1],
    api_secret: credentials[2]
  });
}

export { cloudinary };
