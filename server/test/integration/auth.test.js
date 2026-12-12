import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import authRoutes from '../../src/modules/auth/auth.routes.js';
import { initializeAdmin } from '../../src/modules/auth/admin-bootstrap.js';
import { authenticate } from '../../src/middleware/authenticate.js';
import { authorizeRoles } from '../../src/middleware/authorize-roles.js';
import {
  errorHandler,
  notFoundHandler,
} from '../../src/middleware/error-handler.js';
import Staff from '../../src/modules/staff/staff.model.js';

const testUri = process.env.MONGODB_TEST_URI;

if (!testUri) {
  throw new Error('Set MONGODB_TEST_URI to an isolated queuewise_test database.');
}

const databaseName = new URL(testUri).pathname.replace(/^\/+/, '').split('/')[0];

if (databaseName !== 'queuewise_test') {
  throw new Error('Integration tests only run against the queuewise_test database.');
}

const jwtSecret = 'queuewise-integration-test-secret-32-bytes';
const fixtureEmails = new Set();
const password = 'Test-Only-Password-123!';
const adminEmail = `admin-${randomUUID()}@example.test`;
const app = express();
const previousJwtSecret = process.env.JWT_SECRET;
const previousJwtExpiry = process.env.JWT_EXPIRES_IN;
let server;
let baseUrl;

app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '16kb' }));
app.use('/api/v1/auth', authRoutes);
app.get(
  '/test/admin',
  authenticate,
  authorizeRoles('admin'),
  (_request, response) => response.json({ access: 'admin' }),
);
app.use(notFoundHandler);
app.use(errorHandler);

function trackEmail(email) {
  fixtureEmails.add(email);
  return email;
}

async function createStaff({
  email = `staff-${randomUUID()}@example.test`,
  role = 'receptionist',
  active = true,
  staffPassword = password,
} = {}) {
  trackEmail(email);
  const passwordHash = await bcrypt.hash(staffPassword, 4);
  return Staff.create({ name: 'Test Staff', email, passwordHash, role, active });
}

function forwardedIp(lastOctet) {
  return `198.51.100.${lastOctet}`;
}

async function request(path, { ip = forwardedIp(1), ...options } = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'x-forwarded-for': ip,
      ...options.headers,
    },
  });
}

async function login(email, staffPassword = password, ip = forwardedIp(1)) {
  return request('/api/v1/auth/login', {
    method: 'POST',
    ip,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: staffPassword }),
  });
}

function signedToken(staffId, expiresIn = '15m') {
  return jwt.sign({}, jwtSecret, {
    algorithm: 'HS256',
    subject: String(staffId),
    issuer: 'queuewise-api',
    audience: 'queuewise-staff',
    expiresIn,
  });
}

before(async () => {
  process.env.JWT_SECRET = jwtSecret;
  process.env.JWT_EXPIRES_IN = '15m';
  await mongoose.connect(testUri);
  await Staff.init();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    server.close();
    await once(server, 'close');
  }

  if (mongoose.connection.readyState === 1 && fixtureEmails.size) {
    await Staff.deleteMany({ email: { $in: [...fixtureEmails] } });
  }

  await mongoose.disconnect();
  if (previousJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousJwtSecret;
  }
  if (previousJwtExpiry === undefined) {
    delete process.env.JWT_EXPIRES_IN;
  } else {
    process.env.JWT_EXPIRES_IN = previousJwtExpiry;
  }
});

test('logs in an active staff member and returns only public staff fields', async () => {
  const staff = await createStaff();
  const response = await login(staff.email, password, forwardedIp(2));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.tokenType, 'Bearer');
  assert.ok(body.accessToken);
  assert.deepEqual(Object.keys(body.staff).sort(), [
    'email',
    'id',
    'name',
    'role',
  ]);
  assert.equal('passwordHash' in body, false);

  const currentResponse = await request('/api/v1/auth/me', {
    ip: forwardedIp(3),
    headers: { authorization: `Bearer ${body.accessToken}` },
  });
  assert.equal(currentResponse.status, 200);
  assert.deepEqual((await currentResponse.json()).staff, body.staff);
});

test('uses the same denial for unknown emails and incorrect passwords', async () => {
  const staff = await createStaff();
  const wrongPassword = await login(staff.email, 'Wrong-Password-123!', forwardedIp(4));
  const unknownEmail = await login(
    `missing-${randomUUID()}@example.test`,
    password,
    forwardedIp(5),
  );
  const wrongBody = await wrongPassword.json();
  const unknownBody = await unknownEmail.json();

  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(wrongBody, unknownBody);
  assert.equal(wrongBody.error.code, 'INVALID_CREDENTIALS');
});

test('denies inactive staff at login and on protected requests', async () => {
  const staff = await createStaff({ active: false });
  const loginResponse = await login(staff.email, password, forwardedIp(6));
  const token = signedToken(staff._id);
  const protectedResponse = await request('/api/v1/auth/me', {
    ip: forwardedIp(7),
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(loginResponse.status, 401);
  assert.equal(protectedResponse.status, 401);
});

test('rejects missing and expired bearer tokens', async () => {
  const missing = await request('/api/v1/auth/me', { ip: forwardedIp(8) });
  const staff = await createStaff();
  const expired = await request('/api/v1/auth/me', {
    ip: forwardedIp(9),
    headers: { authorization: `Bearer ${signedToken(staff._id, -1)}` },
  });
  const malformed = await request('/api/v1/auth/me', {
    ip: forwardedIp(16),
    headers: { authorization: 'Bearer not-a-jwt' },
  });
  const validToken = signedToken(staff._id);
  const [header, payload, signature] = validToken.split('.');
  const changedSignature =
    signature.at(-1) === 'A' ? `${signature.slice(0, -1)}B` : `${signature.slice(0, -1)}A`;
  const tampered = await request('/api/v1/auth/me', {
    ip: forwardedIp(17),
    headers: { authorization: `Bearer ${header}.${payload}.${changedSignature}` },
  });

  assert.equal(missing.status, 401);
  assert.equal((await missing.json()).error.code, 'AUTHENTICATION_REQUIRED');
  assert.equal(expired.status, 401);
  assert.equal((await expired.json()).error.code, 'INVALID_TOKEN');
  assert.equal(malformed.status, 401);
  assert.equal((await malformed.json()).error.code, 'INVALID_TOKEN');
  assert.equal(tampered.status, 401);
  assert.equal((await tampered.json()).error.code, 'INVALID_TOKEN');
});

test('allows admins and denies receptionists on role-protected routes', async () => {
  const admin = await initializeAdmin({
    ADMIN_NAME: 'Test Administrator',
    ADMIN_EMAIL: trackEmail(adminEmail),
    ADMIN_PASSWORD: 'Integration-Admin-Password-123!',
  });
  assert.equal(admin.created, true);

  const adminLogin = await login(
    adminEmail,
    'Integration-Admin-Password-123!',
    forwardedIp(10),
  );
  const adminToken = (await adminLogin.json()).accessToken;
  const adminResponse = await request('/test/admin', {
    ip: forwardedIp(11),
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminResponse.status, 200);
  await Staff.updateOne({ email: adminEmail }, { role: 'receptionist' });
  const downgradedAdmin = await request('/test/admin', {
    ip: forwardedIp(18),
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(downgradedAdmin.status, 403);

  const receptionist = await createStaff();
  const receptionistLogin = await login(
    receptionist.email,
    password,
    forwardedIp(12),
  );
  const receptionistToken = (await receptionistLogin.json()).accessToken;
  const denied = await request('/test/admin', {
    ip: forwardedIp(13),
    headers: { authorization: `Bearer ${receptionistToken}` },
  });
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).error.code, 'FORBIDDEN');
  await Staff.updateOne(
    { _id: receptionist._id },
    { role: 'admin' },
  );
  const promotedReceptionist = await request('/test/admin', {
    ip: forwardedIp(19),
    headers: { authorization: `Bearer ${receptionistToken}` },
  });
  assert.equal(promotedReceptionist.status, 200);
});

test('validates login bodies and does not expose a public admin-registration route', async () => {
  const invalid = await request('/api/v1/auth/login', {
    method: 'POST',
    ip: forwardedIp(14),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', password: '' }),
  });
  const registration = await request('/api/v1/auth/register', {
    method: 'POST',
    ip: forwardedIp(15),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Public Admin',
      email: `public-${randomUUID()}@example.test`,
      password,
    }),
  });

  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'VALIDATION_ERROR');
  assert.equal(registration.status, 404);
});

test('initializes the admin idempotently without changing its existing password', async () => {
  const env = {
    ADMIN_NAME: 'Bootstrap Admin',
    ADMIN_EMAIL: trackEmail(`bootstrap-${randomUUID()}@example.test`),
    ADMIN_PASSWORD: 'Bootstrap-Admin-Password-123!',
  };
  const first = await initializeAdmin(env);
  const second = await initializeAdmin({
    ...env,
    ADMIN_PASSWORD: 'Different-Password-123!',
  });
  const staff = await Staff.findOne({ email: env.ADMIN_EMAIL }).select(
    '+passwordHash',
  );

  assert.deepEqual(first, { created: true });
  assert.deepEqual(second, { created: false });
  assert.equal(staff.role, 'admin');
  assert.equal(staff.active, true);
  assert.equal(await bcrypt.compare(env.ADMIN_PASSWORD, staff.passwordHash), true);
  assert.equal(await Staff.countDocuments({ email: env.ADMIN_EMAIL }), 1);
});

test('handles concurrent bootstrap and refuses to promote a conflicting account', async () => {
  const concurrentEnv = {
    ADMIN_NAME: 'Concurrent Admin',
    ADMIN_EMAIL: trackEmail(`concurrent-${randomUUID()}@example.test`),
    ADMIN_PASSWORD: 'Concurrent-Admin-Password-123!',
  };
  const results = await Promise.all([
    initializeAdmin(concurrentEnv),
    initializeAdmin(concurrentEnv),
  ]);
  assert.deepEqual(
    results.map((result) => result.created).sort(),
    [false, true],
  );
  assert.equal(
    await Staff.countDocuments({ email: concurrentEnv.ADMIN_EMAIL }),
    1,
  );

  const conflicting = await createStaff({ active: false });
  await assert.rejects(
    initializeAdmin({
      ADMIN_NAME: 'Conflicting Admin',
      ADMIN_EMAIL: conflicting.email,
      ADMIN_PASSWORD: 'Conflicting-Admin-Password-123!',
    }),
    /not an active admin/,
  );
  const unchanged = await Staff.findById(conflicting._id);
  assert.equal(unchanged.role, 'receptionist');
  assert.equal(unchanged.active, false);
});

test('limits repeated login attempts', async () => {
  const email = `rate-limit-${randomUUID()}@example.test`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await login(
      email,
      'Incorrect-Password-123!',
      forwardedIp(20),
    );
    assert.equal(response.status, 401);
  }

  const limited = await login(email, 'Incorrect-Password-123!', forwardedIp(20));
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error.code, 'RATE_LIMITED');
});
