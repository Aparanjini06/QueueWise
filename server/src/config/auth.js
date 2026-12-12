const JWT_ISSUER = 'queuewise-api';
const JWT_AUDIENCE = 'queuewise-staff';
const expiryPattern = /^([1-9]\d*)(s|m|h)$/;
const expiryUnitSeconds = {
  s: 1,
  m: 60,
  h: 60 * 60,
};

export function getAuthConfig(env = process.env) {
  const secret = env.JWT_SECRET;
  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes of random data.');
  }

  const expiresIn = env.JWT_EXPIRES_IN;
  const match =
    typeof expiresIn === 'string' ? expiryPattern.exec(expiresIn) : null;
  if (!match) {
    throw new Error('JWT_EXPIRES_IN must be a positive value in seconds, minutes, or hours.');
  }

  const lifetimeSeconds = Number(match[1]) * expiryUnitSeconds[match[2]];
  if (!Number.isSafeInteger(lifetimeSeconds) || lifetimeSeconds > 60 * 60) {
    throw new Error('JWT_EXPIRES_IN must not exceed one hour.');
  }

  return {
    secret,
    expiresIn,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  };
}
