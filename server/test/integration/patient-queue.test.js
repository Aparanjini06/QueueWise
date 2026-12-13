import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { after, afterEach, before, test } from 'node:test';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../../src/app.js';
import { getAverageConsultationMinutes } from '../../src/config/queue.js';
import DailyCounter from '../../src/modules/queue/daily-counter.model.js';
import QueueTicket from '../../src/modules/queue/queue-ticket.model.js';
import { getKolkataServiceDate } from '../../src/modules/queue/service-date.js';
import Patient from '../../src/modules/patients/patient.model.js';
import Staff from '../../src/modules/staff/staff.model.js';

const testUri = process.env.MONGODB_TEST_URI;

if (!testUri) {
  throw new Error('Set MONGODB_TEST_URI to an isolated queuewise_test database.');
}

const databaseName = new URL(testUri).pathname.replace(/^\/+/, '').split('/')[0];

if (databaseName !== 'queuewise_test') {
  throw new Error('Integration tests only run against the queuewise_test database.');
}

const jwtSecret = 'queuewise-phase4-integration-test-secret-32-bytes';
const staffPassword = 'Phase4-Integration-Password-123!';
const staffEmail = `phase4-${randomUUID()}@example.test`;
const trackedPatientIds = new Set();
const trackedTicketIds = new Set();
const previousJwtSecret = process.env.JWT_SECRET;
const previousJwtExpiry = process.env.JWT_EXPIRES_IN;
const serviceDate = getKolkataServiceDate();
let staff;
let staffToken;
let server;
let baseUrl;

function hashTrackingId(trackingId) {
  return createHash('sha256').update(trackingId).digest('hex');
}

async function request(path, { method = 'GET', body, authenticated = true } = {}) {
  const headers = {};
  if (authenticated && staffToken) {
    headers.authorization = `Bearer ${staffToken}`;
  }
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
  }

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function registerPatient({
  name = 'Integration Patient',
  age = 34,
  phone = `+9198${Math.floor(10000000 + Math.random() * 89999999)}`,
} = {}) {
  const response = await request('/api/v1/patients/register', {
    method: 'POST',
    authenticated: false,
    body: { name, age, phone },
  });
  const body = await response.json();

  if (response.status === 201) {
    const ticket = await QueueTicket.findOne({
      trackingIdHash: hashTrackingId(body.trackingId),
    }).select('+trackingIdHash patient');
    assert.ok(ticket);
    trackedTicketIds.add(ticket._id);
    trackedPatientIds.add(ticket.patient);
  }

  return { response, body, phone };
}

async function cleanFixtures() {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  if (trackedTicketIds.size) {
    await QueueTicket.deleteMany({ _id: { $in: [...trackedTicketIds] } });
  }
  if (trackedPatientIds.size) {
    await Patient.deleteMany({ _id: { $in: [...trackedPatientIds] } });
  }

  trackedTicketIds.clear();
  trackedPatientIds.clear();
}

async function removeLegacyCounterFixture() {
  const patient = await Patient.findOne({
    name: 'Counter test patient',
    phone: '+919876543210',
  }).select('_id');
  if (!patient) {
    return;
  }

  const ticket = await QueueTicket.findOne({
    patient: patient._id,
    serviceDate,
    tokenNumber: 1,
  }).select('_id');
  if (!ticket) {
    return;
  }

  await QueueTicket.deleteOne({ _id: ticket._id });
  if (!(await QueueTicket.exists({ patient: patient._id }))) {
    await Patient.deleteOne({ _id: patient._id });
  }
}

before(async () => {
  process.env.JWT_SECRET = jwtSecret;
  process.env.JWT_EXPIRES_IN = '15m';
  await mongoose.connect(testUri);
  await Promise.all([
    Patient.init(),
    QueueTicket.init(),
    DailyCounter.init(),
    Staff.init(),
  ]);
  await removeLegacyCounterFixture();
  staff = await Staff.create({
    name: 'Phase 4 Test Staff',
    email: staffEmail,
    passwordHash: await bcrypt.hash(staffPassword, 4),
    role: 'receptionist',
    active: true,
  });

  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const loginResponse = await request('/api/v1/auth/login', {
    method: 'POST',
    authenticated: false,
    body: { email: staffEmail, password: staffPassword },
  });
  assert.equal(loginResponse.status, 200);
  staffToken = (await loginResponse.json()).accessToken;
});

afterEach(cleanFixtures);

after(async () => {
  if (server) {
    server.close();
    await once(server, 'close');
  }

  await cleanFixtures();
  if (staff) {
    await Staff.deleteOne({ _id: staff._id });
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

test('defaults the consultation duration to ten minutes and validates overrides', () => {
  assert.equal(getAverageConsultationMinutes({}), 10);
  assert.equal(
    getAverageConsultationMinutes({ AVERAGE_CONSULTATION_MINUTES: '7' }),
    7,
  );
  assert.throws(
    () => getAverageConsultationMinutes({ AVERAGE_CONSULTATION_MINUTES: '0' }),
    /positive integer/,
  );
});

test('validates patient data and issues daily sequential tokens with the agreed estimate', async () => {
  const beforeCounter = await DailyCounter.findOne({ serviceDate });
  const previousToken = beforeCounter?.lastIssuedTokenNumber ?? 0;
  const invalid = await request('/api/v1/patients/register', {
    method: 'POST',
    authenticated: false,
    body: { name: ' ', age: 22.5, phone: 'bad' },
  });

  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'VALIDATION_ERROR');

  const first = await registerPatient({
    name: '  First Patient  ',
    phone: '+91 (98765) 43210',
  });
  const second = await registerPatient({ name: 'Second Patient' });

  assert.equal(first.response.status, 201);
  assert.equal(second.response.status, 201);
  assert.equal(first.body.tokenNumber, previousToken + 1);
  assert.equal(second.body.tokenNumber, previousToken + 2);
  assert.equal(first.body.status, 'waiting');
  assert.equal(first.body.queuePosition, 1);
  assert.equal(first.body.estimatedWaitMinutes, 0);
  assert.equal(second.body.queuePosition, 2);
  assert.equal(second.body.estimatedWaitMinutes, 10);
  assert.equal(first.body.serviceDate, serviceDate);
  assert.match(first.body.trackingId, /^[A-Za-z0-9_-]{43}$/);
  assert.equal('phone' in first.body, false);
  assert.equal('patient' in first.body, false);

  const firstTicket = await QueueTicket.findOne({
    trackingIdHash: hashTrackingId(first.body.trackingId),
  }).select('+trackingIdHash');
  assert.equal(firstTicket.trackingIdHash, hashTrackingId(first.body.trackingId));
  assert.notEqual(firstTicket.trackingIdHash, first.body.trackingId);
  assert.equal(firstTicket.serviceDate, serviceDate);
});

test('tracks a patient without personal data and includes an active consultation in ETA', async () => {
  const first = await registerPatient();
  assert.equal(first.response.status, 201);
  const callResponse = await request('/api/v1/queue/call-next', {
    method: 'POST',
  });
  assert.equal(callResponse.status, 200);

  const second = await registerPatient({ name: 'Private Tracking Patient' });
  assert.equal(second.response.status, 201);
  assert.equal(second.body.queuePosition, 1);
  assert.equal(second.body.estimatedWaitMinutes, 10);

  const statusResponse = await request(
    `/api/v1/queue/status/${second.body.trackingId}`,
    { authenticated: false },
  );
  const status = await statusResponse.json();
  assert.equal(statusResponse.status, 200);
  assert.deepEqual(Object.keys(status).sort(), [
    'estimatedWaitMinutes',
    'queuePosition',
    'serviceDate',
    'status',
    'tokenNumber',
  ]);
  assert.equal(status.status, 'waiting');
  assert.equal(status.queuePosition, 1);
  assert.equal(status.estimatedWaitMinutes, 10);
  assert.equal('name' in status, false);
  assert.equal('phone' in status, false);
  assert.equal('patient' in status, false);

  const invalidTrackingId = await request('/api/v1/queue/status/invalid', {
    authenticated: false,
  });
  assert.equal(invalidTrackingId.status, 400);

  const unknownTrackingId = await request(
    `/api/v1/queue/status/${Buffer.from(randomUUID()).toString('base64url').padEnd(43, 'x').slice(0, 43)}`,
    { authenticated: false },
  );
  assert.equal(unknownTrackingId.status, 404);
});

test('requires staff auth for today queue and returns tickets ordered by token', async () => {
  const first = await registerPatient({ name: 'Queue First' });
  const second = await registerPatient({ name: 'Queue Second' });

  const unauthorized = await request('/api/v1/queue/today', {
    authenticated: false,
  });
  const unauthorizedCall = await request('/api/v1/queue/call-next', {
    method: 'POST',
    authenticated: false,
  });
  const unauthorizedComplete = await request(
    '/api/v1/queue/000000000000000000000001/complete',
    { method: 'PATCH', authenticated: false },
  );
  const unauthorizedSkip = await request(
    '/api/v1/queue/000000000000000000000001/skip',
    { method: 'PATCH', authenticated: false },
  );
  assert.equal(unauthorized.status, 401);
  assert.equal(unauthorizedCall.status, 401);
  assert.equal(unauthorizedComplete.status, 401);
  assert.equal(unauthorizedSkip.status, 401);

  const response = await request('/api/v1/queue/today');
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.serviceDate, serviceDate);

  const ourTickets = result.queue.filter((ticket) =>
    [first.body.tokenNumber, second.body.tokenNumber].includes(ticket.tokenNumber),
  );
  assert.deepEqual(
    ourTickets.map((ticket) => ticket.tokenNumber),
    [first.body.tokenNumber, second.body.tokenNumber],
  );
  assert.deepEqual(
    ourTickets.map((ticket) => ticket.patient.name),
    ['Queue First', 'Queue Second'],
  );
});

test('atomically calls one earliest ticket and reports empty or active queues', async () => {
  const empty = await request('/api/v1/queue/call-next', { method: 'POST' });
  assert.equal(empty.status, 409);
  assert.equal((await empty.json()).error.code, 'EMPTY_QUEUE');

  const first = await registerPatient({ name: 'Call First' });
  const second = await registerPatient({ name: 'Call Second' });
  const [firstCall, concurrentCall] = await Promise.all([
    request('/api/v1/queue/call-next', { method: 'POST' }),
    request('/api/v1/queue/call-next', { method: 'POST' }),
  ]);
  const responses = await Promise.all([firstCall.json(), concurrentCall.json()]);

  assert.deepEqual(
    [firstCall.status, concurrentCall.status].sort(),
    [200, 409],
  );
  const calledResponse = firstCall.status === 200 ? responses[0] : responses[1];
  const conflictResponse =
    firstCall.status === 409 ? responses[0] : responses[1];
  assert.equal(calledResponse.ticket.tokenNumber, first.body.tokenNumber);
  assert.equal(conflictResponse.error.code, 'ACTIVE_CONSULTATION');

  const activeCount = await QueueTicket.countDocuments({
    serviceDate,
    status: 'called',
  });
  assert.equal(activeCount, 1);
  const secondStatus = await request(
    `/api/v1/queue/status/${second.body.trackingId}`,
    { authenticated: false },
  );
  assert.equal((await secondStatus.json()).status, 'waiting');
});

test('completes or skips only called tickets and rejects invalid transitions', async () => {
  const first = await registerPatient({ name: 'Complete Patient' });
  const second = await registerPatient({ name: 'Skip Patient' });
  const calledFirst = await request('/api/v1/queue/call-next', {
    method: 'POST',
  });
  const calledTicket = (await calledFirst.json()).ticket;

  const completed = await request(
    `/api/v1/queue/${calledTicket.id}/complete`,
    { method: 'PATCH' },
  );
  const completedBody = await completed.json();
  assert.equal(completed.status, 200);
  assert.equal(completedBody.ticket.status, 'completed');
  assert.ok(completedBody.ticket.completedAt);

  const repeatedComplete = await request(
    `/api/v1/queue/${calledTicket.id}/complete`,
    { method: 'PATCH' },
  );
  assert.equal(repeatedComplete.status, 409);
  assert.equal((await repeatedComplete.json()).error.code, 'INVALID_STATUS_TRANSITION');

  const calledSecond = await request('/api/v1/queue/call-next', {
    method: 'POST',
  });
  const secondCalledTicket = (await calledSecond.json()).ticket;
  assert.equal(secondCalledTicket.tokenNumber, second.body.tokenNumber);

  const skipped = await request(`/api/v1/queue/${secondCalledTicket.id}/skip`, {
    method: 'PATCH',
  });
  assert.equal(skipped.status, 200);
  assert.equal((await skipped.json()).ticket.status, 'skipped');

  const skippedComplete = await request(
    `/api/v1/queue/${secondCalledTicket.id}/complete`,
    { method: 'PATCH' },
  );
  assert.equal(skippedComplete.status, 409);

  const malformedId = await request('/api/v1/queue/not-an-id/complete', {
    method: 'PATCH',
  });
  assert.equal(malformedId.status, 400);
  assert.equal(first.response.status, 201);
});

test('requires staff auth and reports same-day dashboard totals and current token', async () => {
  const patients = await Promise.all([
    registerPatient({ name: 'Dashboard One' }),
    registerPatient({ name: 'Dashboard Two' }),
    registerPatient({ name: 'Dashboard Three' }),
    registerPatient({ name: 'Dashboard Four' }),
  ]);
  const beforeCall = await request('/api/v1/dashboard/stats', {
    authenticated: false,
  });
  assert.equal(beforeCall.status, 401);

  const firstCall = await request('/api/v1/queue/call-next', {
    method: 'POST',
  });
  const firstCalledTicket = (await firstCall.json()).ticket;
  await request(`/api/v1/queue/${firstCalledTicket.id}/complete`, {
    method: 'PATCH',
  });
  const secondCall = await request('/api/v1/queue/call-next', {
    method: 'POST',
  });
  const secondCalledTicket = (await secondCall.json()).ticket;
  await request(`/api/v1/queue/${secondCalledTicket.id}/skip`, {
    method: 'PATCH',
  });

  const response = await request('/api/v1/dashboard/stats');
  const stats = await response.json();
  const lastToken = Math.max(...patients.map(({ body }) => body.tokenNumber));

  assert.equal(response.status, 200);
  assert.equal(stats.serviceDate, serviceDate);
  assert.equal(stats.totalRegistrations, 4);
  assert.equal(stats.waiting, 2);
  assert.equal(stats.called, 0);
  assert.equal(stats.completed, 1);
  assert.equal(stats.skipped, 1);
  assert.equal(stats.currentToken, lastToken);
});

test('removes an un-ticketed patient after registration persistence fails', async () => {
  const phone = '+919876500001';
  const beforeCounter = await DailyCounter.findOne({ serviceDate });
  const previousToken = beforeCounter?.lastIssuedTokenNumber ?? 0;
  const originalCreate = QueueTicket.create;
  const originalConsoleError = console.error;
  const errorLogs = [];
  QueueTicket.create = async () => {
    throw new Error('Injected queue-ticket persistence failure.');
  };
  console.error = (...args) => errorLogs.push(args);

  let response;
  try {
    response = await request('/api/v1/patients/register', {
      method: 'POST',
      authenticated: false,
      body: { name: 'Rollback Patient', age: 45, phone },
    });
  } finally {
    QueueTicket.create = originalCreate;
    console.error = originalConsoleError;
  }

  assert.equal(response.status, 500);
  assert.deepEqual(errorLogs, [['Unhandled API error:', 'Error']]);
  assert.equal(
    await Patient.countDocuments({ phone: '+919876500001' }),
    0,
  );
  const afterCounter = await DailyCounter.findOne({ serviceDate });
  assert.equal(afterCounter.lastIssuedTokenNumber, previousToken + 1);
});
