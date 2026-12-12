import assert from 'node:assert/strict';
import test from 'node:test';
import Staff from '../../src/modules/staff/staff.model.js';

test('normalizes email and defaults new staff to inactive receptionist', async () => {
  const staff = new Staff({
    name: 'Reception',
    email: '  FRONTDESK@EXAMPLE.COM ',
    passwordHash: '$argon2id$example-hash',
  });

  await assert.doesNotReject(staff.validate());
  assert.equal(staff.email, 'frontdesk@example.com');
  assert.equal(staff.role, 'receptionist');
  assert.equal(staff.active, false);

  const indexes = Staff.schema.indexes();
  assert.ok(
    indexes.some(
      ([fields, options]) =>
        Object.keys(fields).length === 1 &&
        fields.email === 1 &&
        options.unique === true,
    ),
  );
});

test('does not expose password hashes in object or JSON serialization', () => {
  const staff = new Staff({
    name: 'Admin',
    email: 'admin@example.com',
    passwordHash: '$argon2id$secret-hash',
    role: 'admin',
  });

  assert.equal(Staff.schema.path('passwordHash').options.select, false);
  assert.equal('passwordHash' in staff.toObject(), false);
  assert.equal('passwordHash' in staff.toJSON(), false);
});

test('rejects roles outside the supported enum', async () => {
  const staff = new Staff({
    name: 'Staff',
    email: 'staff@example.com',
    passwordHash: 'hash',
    role: 'owner',
  });

  await assert.rejects(staff.validate(), (validationError) => {
    assert.ok(validationError.errors.role);
    return true;
  });
});
