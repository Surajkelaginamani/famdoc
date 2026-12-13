import path from 'path';

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/heic',
  'image/heif',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const EXTENSION_TO_MIME = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export function validateMagicBytes(buffer, extOrMime) {
  if (!buffer || buffer.length < 4) return false;

  // PDF: %PDF
  if (extOrMime === 'application/pdf' || extOrMime === '.pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }

  // JPEG: FF D8 FF
  if (extOrMime === 'image/jpeg' || extOrMime === 'image/jpg' || extOrMime === '.jpg' || extOrMime === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  // PNG: 89 50 4E 47
  if (extOrMime === 'image/png' || extOrMime === '.png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }

  // HEIC / HEIF: ISO Base Media File Format ('ftyp' at offset 4)
  if (extOrMime === 'image/heic' || extOrMime === 'image/heif' || extOrMime === '.heic' || extOrMime === '.heif') {
    if (buffer.length < 12) return false;
    const ftyp = buffer.subarray(4, 8).toString('ascii');
    const brand = buffer.subarray(8, 12).toString('ascii');
    return ftyp === 'ftyp' && ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'].includes(brand);
  }

  // DOCX: ZIP header PK\x03\x04
  if (
    extOrMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    extOrMime === '.docx'
  ) {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }

  return false;
}

export function validateUploadedFile(file) {
  if (!file) {
    return { valid: false, error: 'Please choose a file to upload.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File is larger than 25 MB limit.' };
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  const normalizedMime = file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;

  const expectedMime = EXTENSION_TO_MIME[ext];
  const candidateMime = ALLOWED_MIME_TYPES.has(normalizedMime) ? normalizedMime : expectedMime;

  if (!candidateMime || !ALLOWED_MIME_TYPES.has(candidateMime)) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: PDF, JPG, PNG, HEIC, DOCX.',
    };
  }

  if (!validateMagicBytes(file.buffer, candidateMime)) {
    return {
      valid: false,
      error: 'File content does not match its file type.',
    };
  }

  return {
    valid: true,
    mimeType: candidateMime,
    extension: ext || `.${candidateMime.split('/')[1] || 'bin'}`,
  };
}
