import multer from 'multer';
import { MAX_FILE_SIZE_BYTES } from '../utils/fileValidation.js';

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});
