import assert from 'node:assert/strict';
import test from 'node:test';
import Patient from '../../src/modules/patients/patient.model.js';

test('validates patient fields and normalizes phone formatting', async () => {
  const patient = new Patient({
    name: '  Asha Rao  ',
    age: 34,
    phone: ' +91 (98765) 43210 ',
  });

  await assert.doesNotReject(patient.validate());
  assert.equal(patient.name, 'Asha Rao');
  assert.equal(patient.phone, '+919876543210');
  assert.ok(Patient.schema.path('createdAt'));
  assert.ok(Patient.schema.path('updatedAt'));
});

test('rejects invalid age and phone values', async () => {
  const patient = new Patient({
    name: 'Patient',
    age: 34.5,
    phone: '123',
  });

  await assert.rejects(patient.validate(), (validationError) => {
    assert.ok(validationError.errors.age);
    assert.ok(validationError.errors.phone);
    return true;
  });
});

test('does not make phone numbers unique', () => {
  const indexes = Patient.schema.indexes();

  assert.equal(
    indexes.some(([fields, options]) => fields.phone && options.unique),
    false,
  );
});
