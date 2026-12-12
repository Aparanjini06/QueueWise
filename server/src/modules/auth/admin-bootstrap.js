import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { emailSchema } from './auth.validation.js';
import Staff from '../staff/staff.model.js';

const BCRYPT_ROUNDS = 12;

const adminEnvironmentSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).max(100),
  ADMIN_EMAIL: emailSchema,
  ADMIN_PASSWORD: z
    .string()
    .min(12)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
});

function isActiveAdmin(staff) {
  return staff?.role === 'admin' && staff.active === true;
}

export async function initializeAdmin(env = process.env) {
  const parsed = adminEnvironmentSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be valid; ADMIN_PASSWORD must be 12–72 bytes.',
    );
  }

  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } =
    parsed.data;

  await Staff.init();
  const existingStaff = await Staff.findOne({ email });
  if (existingStaff) {
    if (isActiveAdmin(existingStaff)) {
      return { created: false };
    }

    throw new Error(
      'An account with ADMIN_EMAIL exists but is not an active admin.',
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    await Staff.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      active: true,
    });
    return { created: true };
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const racedStaff = await Staff.findOne({ email });
    if (isActiveAdmin(racedStaff)) {
      return { created: false };
    }

    throw new Error(
      'An account with ADMIN_EMAIL exists but is not an active admin.',
    );
  }
}
