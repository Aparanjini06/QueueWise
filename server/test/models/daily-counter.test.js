import assert from 'node:assert/strict';
import test from 'node:test';
import DailyCounter from '../../src/modules/queue/daily-counter.model.js';

test('defaults the counter to zero and uniquely indexes each service date', async () => {
  const counter = new DailyCounter({ serviceDate: '2026-06-12' });

  await assert.doesNotReject(counter.validate());
  assert.equal(counter.lastIssuedTokenNumber, 0);

  const indexes = DailyCounter.schema.indexes();
  assert.ok(
    indexes.some(
      ([fields, options]) =>
        Object.keys(fields).length === 1 &&
        fields.serviceDate === 1 &&
        options.unique === true,
    ),
  );
});

test('rejects invalid service dates and non-integer counter values', async () => {
  const counter = new DailyCounter({
    serviceDate: '2026-06-31',
    lastIssuedTokenNumber: 1.5,
  });

  await assert.rejects(counter.validate(), (validationError) => {
    assert.ok(validationError.errors.serviceDate);
    assert.ok(validationError.errors.lastIssuedTokenNumber);
    return true;
  });
});
