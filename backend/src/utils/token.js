import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ISSUER = 'sbrk-api';
const AUDIENCE = 'sbrk-web';

export function createAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user.user_id),
      peran: user.peran,
      tv: user.token_version,
    },
    env.jwtSecret,
    {
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: env.jwtExpiresIn,
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}
