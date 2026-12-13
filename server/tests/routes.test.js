import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Document } from '../src/models/Document.js';
import { ShareLink } from '../src/models/ShareLink.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Household } from '../src/models/Household.js';
import { AccessRequest } from '../src/models/AccessRequest.js';
import { signAuthToken, AUTH_COOKIE_NAME } from '../src/middleware/auth.js';

describe('Express API route & middleware tests (mocked DB)', () => {
  const app = createApp();
  let passwordHash;

  const adminId = '507f1f77bcf86cd799439011';
  const ownerId = '507f1f77bcf86cd799439012';
  const houseId = '507f1f77bcf86cd799439021';

  const makeUserDoc = (overrides = {}) => ({
    _id: ownerId,
    name: 'Savita Kelaginamani',
    mobile: '9900000003',
    passwordHash,
    householdId: { _id: houseId, name: 'Main House' },
    role: 'member',
    language: 'kn',
    mustChangePassword: false,
    toSafeJSON() {
      return {
        _id: this._id,
        name: this.name,
        mobile: this.mobile,
        householdId: this.householdId,
        role: this.role,
        language: this.language,
        mustChangePassword: this.mustChangePassword,
      };
    },
    ...overrides,
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    passwordHash = await bcrypt.hash('Family@1234', 6);
    vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
  });

  it('returns 503 on /api/health when DB is disconnected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.ok).toBe(false);
  });

  it('logs in with valid credentials, sets httpOnly cookie, and enforces rate limit after 5 failed attempts', async () => {
    const userDoc = makeUserDoc();
    vi.spyOn(User, 'findOne').mockImplementation(({ mobile }) => ({
      populate: async () => (mobile === '9900000003' ? userDoc : null),
    }));

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ mobile: '9900000003', password: 'Family@1234' });
    expect(okRes.status).toBe(200);
    expect(okRes.headers['set-cookie']?.[0]).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(okRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request(app)
        .post('/api/auth/login')
        .send({ mobile: '9900000088', password: 'wrong' });
      expect(failRes.status).toBe(401);
      expect(failRes.body.error).toBe('Mobile number or password is not correct');
    }

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ mobile: '9900000088', password: 'wrong' });
    expect(blocked.status).toBe(429);
  });

  it('blocks admin from downloading or sharing another member private document', async () => {
    const adminUser = makeUserDoc({ _id: adminId, mobile: '9900000001', role: 'admin' });
    const adminToken = signAuthToken(adminUser);

    vi.spyOn(User, 'findById').mockImplementation((id) => ({
      populate: async () => (String(id) === adminId ? adminUser : null),
    }));

    vi.spyOn(Document, 'findById').mockResolvedValue({
      _id: '507f1f77bcf86cd799439099',
      title: 'Member Secret Passbook',
      ownerId,
      householdId: houseId,
      visibility: 'private',
      deletedAt: null,
      storageKey: 'vault/hh/secret.pdf',
      mimeType: 'application/pdf',
    });

    const dlRes = await request(app)
      .get('/api/documents/507f1f77bcf86cd799439099/download')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${adminToken}`]);
    expect(dlRes.status).toBe(403);

    const shareRes = await request(app)
      .post('/api/shares')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${adminToken}`])
      .send({ documentId: '507f1f77bcf86cd799439099' });
    expect(shareRes.status).toBe(403);
  });

  it('rejects expired or revoked public share links with 410', async () => {
    vi.spyOn(ShareLink, 'findOne').mockImplementation(({ token }) => ({
      populate: async () => {
        if (token === 'revoked-tok') {
          return {
            token,
            revoked: true,
            expiresAt: new Date(Date.now() + 3600000),
            documentId: { title: 'Doc', deletedAt: null },
          };
        }
        if (token === 'expired-tok') {
          return {
            token,
            revoked: false,
            expiresAt: new Date(Date.now() - 1000),
            documentId: { title: 'Doc', deletedAt: null },
          };
        }
        return null;
      },
    }));

    const r1 = await request(app).get('/api/shares/public/revoked-tok');
    expect(r1.status).toBe(410);

    const r2 = await request(app).get('/api/shares/public/expired-tok');
    expect(r2.status).toBe(410);
  });

  it('prevents non-admin from accessing /api/admin/overview and allows admin storage aggregates', async () => {
    const memberUser = makeUserDoc();
    const adminUser = makeUserDoc({ _id: adminId, role: 'admin' });
    const memberToken = signAuthToken(memberUser);
    const adminToken = signAuthToken(adminUser);

    vi.spyOn(User, 'findById').mockImplementation((id) => ({
      populate: async () => (String(id) === adminId ? adminUser : memberUser),
    }));

    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${memberToken}`]);
    expect(forbidden.status).toBe(403);

    vi.spyOn(Household, 'find').mockReturnValue({
      sort: () => ({ lean: async () => [{ _id: houseId, name: 'Main House' }] }),
    });
    vi.spyOn(User, 'find').mockReturnValue({
      select: () => ({
        populate: () => ({
          sort: () => ({ lean: async () => [memberUser.toSafeJSON()] }),
        }),
      }),
    });
    vi.spyOn(Document, 'aggregate').mockResolvedValue([
      { _id: houseId, totalBytes: 2048, documentCount: 2 },
    ]);

    const ok = await request(app)
      .get('/api/admin/overview')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${adminToken}`]);
    expect(ok.status).toBe(200);
    expect(ok.body.households[0].storageBytes).toBe(2048);
    expect(ok.body.documents).toBeUndefined();
  });

  it('requires owner approval (once or always) before another family member can open a shared document', async () => {
    const requesterUser = makeUserDoc({ _id: adminId, mobile: '9900000009', role: 'member' });
    const ownerUser = makeUserDoc({ _id: ownerId, mobile: '9900000003', role: 'member' });
    const requesterToken = signAuthToken(requesterUser);
    const ownerToken = signAuthToken(ownerUser);

    vi.spyOn(User, 'findById').mockImplementation((id) => ({
      populate: async () => (String(id) === adminId ? requesterUser : ownerUser),
    }));

    const sharedDoc = {
      _id: '507f1f77bcf86cd799439088',
      title: 'Family Land RTC',
      ownerId,
      householdId: houseId,
      visibility: 'family',
      deletedAt: null,
      storageKey: 'vault/hh/rtc.pdf',
      mimeType: 'application/pdf',
    };
    vi.spyOn(Document, 'findById').mockResolvedValue(sharedDoc);

    // 1. Without approval -> 403
    vi.spyOn(AccessRequest, 'findOne').mockResolvedValue(null);
    const blockedRes = await request(app)
      .get(`/api/documents/${sharedDoc._id}/download?mode=view`)
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${requesterToken}`]);
    expect(blockedRes.status).toBe(403);

    // 2. Requester sends request
    const upsertSpy = vi.spyOn(AccessRequest, 'findOneAndUpdate').mockResolvedValue({
      _id: 'req-1',
      documentId: sharedDoc._id,
      ownerId,
      requesterId: adminId,
      status: 'pending',
    });
    const reqRes = await request(app)
      .post('/api/access-requests')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${requesterToken}`])
      .send({ documentId: sharedDoc._id });
    expect(reqRes.status).toBe(201);
    expect(upsertSpy).toHaveBeenCalled();

    // 3. Owner grants Allow Once -> 1 download succeeds and marks request used
    const onceRecord = {
      _id: 'req-1',
      documentId: sharedDoc._id,
      ownerId,
      requesterId: adminId,
      status: 'once',
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(AccessRequest, 'findById').mockResolvedValue(onceRecord);
    const approveOnce = await request(app)
      .patch('/api/access-requests/req-1/respond')
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${ownerToken}`])
      .send({ decision: 'once' });
    expect(approveOnce.status).toBe(200);

    vi.spyOn(AccessRequest, 'findOne').mockResolvedValue(onceRecord);
    const firstView = await request(app)
      .get(`/api/documents/${sharedDoc._id}/download?mode=view`)
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${requesterToken}`]);
    expect(firstView.status).toBe(200);
    expect(firstView.body.url).toContain('/api/documents/local-blob');
    expect(onceRecord.status).toBe('used');
    expect(onceRecord.save).toHaveBeenCalled();

    // 4. Subsequent attempt after 'used' -> 403
    const secondView = await request(app)
      .get(`/api/documents/${sharedDoc._id}/download?mode=view`)
      .set('Cookie', [`${AUTH_COOKIE_NAME}=${requesterToken}`]);
    expect(secondView.status).toBe(403);
  });
});
