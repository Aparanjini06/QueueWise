import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { getAuthConfig } from '../config/auth.js';
import { HttpError } from '../errors/http-error.js';
import Staff from '../modules/staff/staff.model.js';

export async function authenticate(request, _response, next) {
  const authorization = request.get('authorization') ?? '';
  const bearerMatch = /^Bearer\s+([^\s]+)$/i.exec(authorization);

  if (!bearerMatch) {
    return next(
      new HttpError(401, 'AUTHENTICATION_REQUIRED', 'Authentication required.'),
    );
  }

  let payload;
  try {
    const config = getAuthConfig();
    payload = jwt.verify(bearerMatch[1], config.secret, {
      algorithms: ['HS256'],
      issuer: config.issuer,
      audience: config.audience,
    });
  } catch {
    return next(
      new HttpError(401, 'INVALID_TOKEN', 'Invalid or expired access token.'),
    );
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !mongoose.isValidObjectId(payload.sub)
  ) {
    return next(
      new HttpError(401, 'INVALID_TOKEN', 'Invalid or expired access token.'),
    );
  }

  const staff = await Staff.findById(payload.sub);
  if (!staff?.active) {
    return next(
      new HttpError(401, 'INVALID_TOKEN', 'Invalid or expired access token.'),
    );
  }

  request.staff = staff;
  return next();
}
