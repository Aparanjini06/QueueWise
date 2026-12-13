import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import Patient from '../../src/modules/patients/patient.model.js';
import DailyCounter from '../../src/modules/queue/daily-counter.model.js';
import QueueTicket from '../../src/modules/queue/queue-ticket.model.js';
import { getKolkataServiceDate } from '../../src/modules/queue/service-date.js';

const testUri = process.env.MONGODB_TEST_URI;

if (!testUri) {
  throw new Error('Set MONGODB_TEST_URI to an isolated queuewise_test database.');
}

const databaseName = new URL(testUri).pathname.replace(/^\/+/, '').split('/')[0];

if (databaseName !== 'queuewise_test') {
  throw new Error('Integration tests only run against the queuewise_test database.');
}

const serviceDate = getKolkataServiceDate(
  new Date(Date.now() - 48 * 60 * 60 * 1000),
);
const nextServiceDate = getKolkataServiceDate(
  new Date(Date.now() - 24 * 60 * 60 * 1000),
);
const patientIds = [];
const ticketIds = [];

before(async () => {
  await mongoose.connect(testUri);
  await Promise.all([Patient.init(), QueueTicket.init(), DailyCounter.init()]);
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await Promise.all([
      QueueTicket.deleteMany({ _id: { $in: ticketIds } }),
      DailyCounter.deleteMany({
        serviceDate,
      }),
      Patient.deleteMany({ _id: { $in: patientIds } }),
    ]);
  }

  await mongoose.disconnect();
});

test('allocates distinct sequential tokens during concurrent first increments', async () => {
  await DailyCounter.deleteMany({ serviceDate });

  const count = 25;
  const allocated = await Promise.all(
    Array.from({ length: count }, () =>
      DailyCounter.nextTokenNumber(serviceDate),
    ),
  );
  const expected = Array.from({ length: count }, (_, index) => index + 1);

  assert.deepEqual(allocated.sort((left, right) => left - right), expected);

  const counter = await DailyCounter.findOne({ serviceDate });
  assert.equal(counter.lastIssuedTokenNumber, count);
});

test('rejects duplicate daily tokens but allows the same number on another date', async () => {
  const patient = await Patient.create({
    name: 'Counter test patient',
    age: 30,
    phone: '+919876543210',
  });
  patientIds.push(patient._id);

  const ticket = {
    patient: patient._id,
    tokenNumber: 1,
    serviceDate,
  };

  const firstTicket = await QueueTicket.create(ticket);
  ticketIds.push(firstTicket._id);
  await assert.rejects(
    QueueTicket.create(ticket),
    (error) => error.code === 11000,
  );
  const nextDateTicket = await QueueTicket.create({
    ...ticket,
    serviceDate: nextServiceDate,
  });
  ticketIds.push(nextDateTicket._id);
});
