import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getAuthConfig } from '../../config/auth.js';
import { HttpError } from '../../errors/http-error.js';
import Staff from '../staff/staff.model.js';

const BCRYPT_ROUNDS = 12;
const dummyHashPromise = bcrypt.hash(
  randomBytes(32).toString('base64url'),
  BCRYPT_ROUNDS,
);

export function toPublicStaff(staff) {
  return {
    id: String(staff._id),
    name: staff.name,
    email: staff.email,
    role: staff.role,
  };
}

export async function loginStaff({ email, password }) {
  const staff = await Staff.findOne({ email }).select('+passwordHash');
  const hash = staff?.passwordHash ?? (await dummyHashPromise);
  const passwordMatches = await bcrypt.compare(password, hash);

  if (!staff || !staff.active || !passwordMatches) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const config = getAuthConfig();
  const accessToken = jwt.sign(
    {},
    config.secret,
    {
      algorithm: 'HS256',
      subject: String(staff._id),
      issuer: config.issuer,
      audience: config.audience,
      expiresIn: config.expiresIn,
    },
  );

  return {
    accessToken,
    tokenType: 'Bearer',
    expiresIn: config.expiresIn,
    staff: toPublicStaff(staff),
  };
}
