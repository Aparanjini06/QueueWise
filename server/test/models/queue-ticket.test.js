import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import QueueTicket from '../../src/modules/queue/queue-ticket.model.js';
import {
  getKolkataServiceDate,
  isValidServiceDate,
} from '../../src/modules/queue/service-date.js';

test('derives service dates across the Asia/Kolkata midnight boundary', () => {
  assert.equal(
    getKolkataServiceDate(new Date('2026-06-11T18:29:59.999Z')),
    '2026-06-11',
  );
  assert.equal(
    getKolkataServiceDate(new Date('2026-06-11T18:30:00.000Z')),
    '2026-06-12',
  );
  assert.equal(isValidServiceDate('2026-02-29'), false);
  assert.equal(isValidServiceDate('2026-06-12'), true);
});

test('validates ticket fields and declares the required indexes', async () => {
  const ticket = new QueueTicket({
    patient: new mongoose.Types.ObjectId(),
    tokenNumber: 1,
    serviceDate: '2026-06-12',
    status: 'waiting',
  });

  await assert.doesNotReject(ticket.validate());
  assert.ok(ticket.registeredAt instanceof Date);
  assert.equal(ticket.calledAt, null);
  assert.equal(ticket.completedAt, null);

  const indexes = QueueTicket.schema.indexes();
  assert.ok(
    indexes.some(
      ([fields, options]) =>
        fields.serviceDate === 1 &&
        fields.tokenNumber === 1 &&
        options.unique === true,
    ),
  );
  assert.ok(
    indexes.some(
      ([fields]) =>
        fields.serviceDate === 1 &&
        fields.status === 1 &&
        fields.tokenNumber === 1,
    ),
  );
  assert.ok(
    indexes.some(
      ([fields]) => fields.patient === 1 && fields.serviceDate === -1,
    ),
  );
});

test('rejects invalid token numbers, statuses, and calendar dates', async () => {
  const ticket = new QueueTicket({
    patient: new mongoose.Types.ObjectId(),
    tokenNumber: 0.5,
    serviceDate: '2026-02-30',
    status: 'in-progress',
  });

  await assert.rejects(ticket.validate(), (validationError) => {
    assert.ok(validationError.errors.tokenNumber);
    assert.ok(validationError.errors.serviceDate);
    assert.ok(validationError.errors.status);
    return true;
  });
});
