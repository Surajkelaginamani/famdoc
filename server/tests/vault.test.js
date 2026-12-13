import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { Household } from '../src/models/Household.js';
import { User } from '../src/models/User.js';
import { Document } from '../src/models/Document.js';
import { ShareLink } from '../src/models/ShareLink.js';
import { ActivityLog } from '../src/models/ActivityLog.js';

let mongod;
let app;

let houseA;
let houseB;
let adminUser;
let headA;
let memberA;
let headB;

const TEST_PASSWORD = 'TestPassword@123';

beforeAll(async () => {
  if (!RUN_MONGO_INTEGRATION) return;
  process.env.NODE_ENV = 'test';
  process.env.STORAGE_DRIVER = 'local';
  if (process.env.TEST_MONGO_URI) {
    await connectDB(process.env.TEST_MONGO_URI);
  } else {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
  }
  app = createApp();
}, 600000);

afterAll(async () => {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    Household.deleteMany({}),
    User.deleteMany({}),
    Document.deleteMany({}),
    ShareLink.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  houseA = await Household.create({ name: 'House A' });
  houseB = await Household.create({ name: 'House B' });
  const hash = await bcrypt.hash(TEST_PASSWORD, 8);

  adminUser = await User.create({
    name: 'Admin Owner',
    mobile: '9900000001',
    passwordHash: hash,
    householdId: houseA._id,
    role: 'admin',
  });

  headA = await User.create({
    name: 'Head A',
    mobile: '9900000002',
    passwordHash: hash,
    householdId: houseA._id,
    role: 'head',
  });

  memberA = await User.create({
    name: 'Member A',
    mobile: '9900000003',
    passwordHash: hash,
    householdId: houseA._id,
    role: 'member',
  });

  headB = await User.create({
    name: 'Head B',
    mobile: '9900000004',
    passwordHash: hash,
    householdId: houseB._id,
    role: 'head',
  });
});

async function loginAgent(mobile, password = TEST_PASSWORD) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ mobile, password });
  return { agent, res };
}

function makePdfBuffer(text = 'Sample PDF') {
  return Buffer.from(`%PDF-1.4\n%${text}\n%%EOF`, 'utf8');
}

const RUN_MONGO_INTEGRATION = Boolean(process.env.TEST_MONGO_URI || process.env.RUN_MEMORY_MONGO_TESTS);

describe.skipIf(!RUN_MONGO_INTEGRATION)('Kelaginamani Family Vault API (Full MongoDB Integration)', () => {
  it('checks /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('authenticates valid user, rejects invalid credentials, and enforces rate limit of 5 attempts per mobile', async () => {
    const { res: okRes, agent } = await loginAgent('9900000002');
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.mobile).toBe('9900000002');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Head A');

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);

    // Rate limit test on a distinct mobile number
    for (let i = 0; i < 5; i += 1) {
      const fail = await request(app)
        .post('/api/auth/login')
        .send({ mobile: '9900000003', password: 'wrong-password' });
      expect(fail.status).toBe(401);
      expect(fail.body.error).toBe('Mobile number or password is not correct');
    }

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ mobile: '9900000003', password: 'wrong-password' });
    expect(blocked.status).toBe(429);
  });

  it('enforces strict privacy: private documents cannot be read, downloaded, or shared by admin or other members', async () => {
    const { agent: memberAgent } = await loginAgent(memberA.mobile);
    const { agent: adminAgent } = await loginAgent(adminUser.mobile);
    const { agent: houseBAgent } = await loginAgent(headB.mobile);

    // Member A uploads a private document, a household document, and a family document
    const privUpload = await memberAgent
      .post('/api/documents')
      .field('title', 'Member A Secret Bank Passbook')
      .field('folder', 'Bank')
      .field('visibility', 'private')
      .attach('file', makePdfBuffer('private'), 'passbook.pdf');
    expect(privUpload.status).toBe(201);
    const privateDocId = privUpload.body.document._id;

    const houseUpload = await memberAgent
      .post('/api/documents')
      .field('title', 'House A Electricity Bill')
      .field('folder', 'Property')
      .field('visibility', 'household')
      .attach('file', makePdfBuffer('house'), 'bill.pdf');
    expect(houseUpload.status).toBe(201);
    const houseDocId = houseUpload.body.document._id;

    const familyUpload = await memberAgent
      .post('/api/documents')
      .field('title', 'Ancestral Land RTC')
      .field('folder', 'Land Records')
      .field('visibility', 'family')
      .attach('file', makePdfBuffer('family'), 'rtc.pdf');
    expect(familyUpload.status).toBe(201);
    const familyDocId = familyUpload.body.document._id;

    // Admin tries to list documents -> must NOT see Member A's private doc
    const adminList = await adminAgent.get('/api/documents?scope=all');
    expect(adminList.status).toBe(200);
    const adminIds = adminList.body.documents.map((d) => d._id);
    expect(adminIds).not.toContain(privateDocId);
    expect(adminIds).toContain(houseDocId); // admin is also in House A
    expect(adminIds).toContain(familyDocId);

    // Admin tries to download Member A's private doc -> 403
    const adminPrivDownload = await adminAgent.get(`/api/documents/${privateDocId}/download`);
    expect(adminPrivDownload.status).toBe(403);

    // Admin tries to create share link for Member A's private doc -> 403
    const adminPrivShare = await adminAgent.post('/api/shares').send({ documentId: privateDocId });
    expect(adminPrivShare.status).toBe(403);

    // Head B (different household) sees family doc, NOT House A doc, NOT private doc
    const headBList = await houseBAgent.get('/api/documents?scope=all');
    const headBIds = headBList.body.documents.map((d) => d._id);
    expect(headBIds).toContain(familyDocId);
    expect(headBIds).not.toContain(houseDocId);
    expect(headBIds).not.toContain(privateDocId);

    const headBHouseDownload = await houseBAgent.get(`/api/documents/${houseDocId}/download`);
    expect(headBHouseDownload.status).toBe(403);
  });

  it('supports upload, signed download, soft delete + 30-day restore, and rejects invalid file content', async () => {
    const { agent } = await loginAgent(headA.mobile);

    // Forged PDF (non-PDF magic bytes) must be rejected
    const badUpload = await agent
      .post('/api/documents')
      .field('title', 'Fake PDF')
      .field('folder', 'Other')
      .attach('file', Buffer.from('not-actually-a-pdf'), 'fake.pdf');
    expect(badUpload.status).toBe(400);

    const upload = await agent
      .post('/api/documents')
      .field('title', 'Head A Aadhaar')
      .field('folder', 'Aadhaar')
      .field('visibility', 'private')
      .attach('file', makePdfBuffer('aadhaar'), 'aadhaar.pdf');
    expect(upload.status).toBe(201);
    const docId = upload.body.document._id;

    // Signed download URL works
    const dlMeta = await agent.get(`/api/documents/${docId}/download`);
    expect(dlMeta.status).toBe(200);
    expect(dlMeta.body.url).toContain('/api/documents/local-blob');

    const blobRes = await request(app).get(dlMeta.body.url);
    expect(blobRes.status).toBe(200);
    expect(blobRes.headers['content-type']).toContain('application/pdf');

    // Soft delete & restore
    const delRes = await agent.delete(`/api/documents/${docId}`);
    expect(delRes.status).toBe(200);

    const afterDelList = await agent.get('/api/documents?scope=mine');
    expect(afterDelList.body.documents.map((d) => d._id)).not.toContain(docId);

    const trashList = await agent.get('/api/documents?scope=trash');
    expect(trashList.body.documents.map((d) => d._id)).toContain(docId);

    const restoreRes = await agent.post(`/api/documents/${docId}/restore`);
    expect(restoreRes.status).toBe(200);

    const afterRestoreList = await agent.get('/api/documents?scope=mine');
    expect(afterRestoreList.body.documents.map((d) => d._id)).toContain(docId);
  });

  it('handles share links, public download, revocation, and expiry', async () => {
    const { agent } = await loginAgent(headA.mobile);

    const upload = await agent
      .post('/api/documents')
      .field('title', 'Family Property Deed')
      .field('folder', 'Property')
      .field('visibility', 'family')
      .attach('file', makePdfBuffer('deed'), 'deed.pdf');
    const docId = upload.body.document._id;

    const shareRes = await agent.post('/api/shares').send({ documentId: docId });
    expect(shareRes.status).toBe(201);
    const { _id: shareId, token } = shareRes.body.shareLink;

    // Public access works without auth
    const pubMeta = await request(app).get(`/api/shares/public/${token}`);
    expect(pubMeta.status).toBe(200);
    expect(pubMeta.body.document.title).toBe('Family Property Deed');

    const pubDl = await request(app).get(`/api/shares/public/${token}/download`);
    expect(pubDl.status).toBe(200);
    expect(pubDl.body.url).toBeTruthy();

    // Revoke link -> public access returns 410
    const revokeRes = await agent.patch(`/api/shares/${shareId}/revoke`);
    expect(revokeRes.status).toBe(200);

    const pubAfterRevoke = await request(app).get(`/api/shares/public/${token}`);
    expect(pubAfterRevoke.status).toBe(410);

    // Expired link test
    const expiredShare = await ShareLink.create({
      documentId: docId,
      token: 'expired-token-test-123',
      expiresAt: new Date(Date.now() - 60 * 1000),
      createdBy: headA._id,
    });
    const pubExpired = await request(app).get(`/api/shares/public/${expiredShare.token}`);
    expect(pubExpired.status).toBe(410);
  });

  it('allows admin to manage households/members, reset passwords with forced change, and view aggregate storage without private docs', async () => {
    const { agent: adminAgent } = await loginAgent(adminUser.mobile);
    const { agent: memberAgent } = await loginAgent(memberA.mobile);

    // Non-admin cannot access admin endpoints
    const forbidden = await memberAgent.get('/api/admin/overview');
    expect(forbidden.status).toBe(403);

    // Admin adds household & member
    const hhRes = await adminAgent.post('/api/admin/households').send({ name: 'Mysuru Branch' });
    expect(hhRes.status).toBe(201);

    const newUserRes = await adminAgent.post('/api/admin/users').send({
      name: 'Kiran Kelaginamani',
      mobile: '9900000099',
      householdId: hhRes.body.household._id,
      role: 'member',
    });
    expect(newUserRes.status).toBe(201);
    expect(newUserRes.body.temporaryPassword).toBeTruthy();
    expect(newUserRes.body.user.mustChangePassword).toBe(true);

    // New user logs in with temp password and changes it
    const { agent: newAgent, res: newLogin } = await loginAgent('9900000099', newUserRes.body.temporaryPassword);
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.mustChangePassword).toBe(true);

    const changeRes = await newAgent.post('/api/auth/change-password').send({
      newPassword: 'MyNewStrongPassword@99',
    });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.user.mustChangePassword).toBe(false);

    // Overview returns storage aggregates only, no private document list
    const overview = await adminAgent.get('/api/admin/overview');
    expect(overview.status).toBe(200);
    expect(overview.body.households.length).toBeGreaterThanOrEqual(3);
    expect(overview.body.documents).toBeUndefined();
  });
});
