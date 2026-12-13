import { describe, it, expect } from 'vitest';
import { validateMagicBytes, validateUploadedFile } from '../src/utils/fileValidation.js';
import { canModifyDocument, canReadDocument, canShareDocument } from '../src/utils/permissions.js';
import { normalizeMobile } from '../src/middleware/auth.js';

describe('Unit tests: validation, normalization, permissions', () => {
  it('normalizes Indian mobile numbers consistently', () => {
    expect(normalizeMobile('+91 99000-00001')).toBe('9900000001');
    expect(normalizeMobile('09900000001')).toBe('9900000001');
    expect(normalizeMobile('9900000001')).toBe('9900000001');
  });

  it('validates magic bytes and rejects forged or oversized files', () => {
    const pdfBuf = Buffer.from('%PDF-1.4\nhello', 'utf8');
    expect(validateMagicBytes(pdfBuf, 'application/pdf')).toBe(true);
    expect(validateMagicBytes(Buffer.from('not-pdf'), 'application/pdf')).toBe(false);

    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateUploadedFile({ originalname: 'id.png', mimetype: 'image/png', size: pngBuf.length, buffer: pngBuf }).valid).toBe(true);

    const bad = validateUploadedFile({ originalname: 'id.png', mimetype: 'image/png', size: 10, buffer: Buffer.from('fake') });
    expect(bad.valid).toBe(false);

    const tooBig = validateUploadedFile({ originalname: 'big.pdf', mimetype: 'application/pdf', size: 26 * 1024 * 1024, buffer: pdfBuf });
    expect(tooBig.valid).toBe(false);
  });

  it('strictly isolates private documents from admin and other members', () => {
    const admin = { _id: 'u-admin', householdId: 'hh-1', role: 'admin' };
    const owner = { _id: 'u-owner', householdId: 'hh-1', role: 'member' };
    const sameHouse = { _id: 'u-same', householdId: 'hh-1', role: 'head' };
    const otherHouse = { _id: 'u-other', householdId: 'hh-2', role: 'head' };

    const privateDoc = { ownerId: 'u-owner', householdId: 'hh-1', visibility: 'private' };
    expect(canReadDocument(owner, privateDoc)).toBe(true);
    expect(canReadDocument(admin, privateDoc)).toBe(false);
    expect(canReadDocument(sameHouse, privateDoc)).toBe(false);
    expect(canShareDocument(admin, privateDoc)).toBe(false);
    expect(canModifyDocument(admin, privateDoc)).toBe(false);

    const householdDoc = { ownerId: 'u-owner', householdId: 'hh-1', visibility: 'household' };
    expect(canReadDocument(sameHouse, householdDoc)).toBe(true);
    expect(canReadDocument(otherHouse, householdDoc)).toBe(false);

    const familyDoc = { ownerId: 'u-owner', householdId: 'hh-1', visibility: 'family' };
    expect(canReadDocument(otherHouse, familyDoc)).toBe(true);
  });
});
