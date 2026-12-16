import 'dotenv/config';
import { randomBytes } from 'node:crypto';

if (!process.env.TZ) process.env.TZ = 'Asia/Jakarta';

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(
      `Environment variable ${name} belum diisi. Salin .env.example menjadi .env lalu lengkapi nilainya.`,
    );
  }
  return value.trim();
}

function parsePort(value) {
  const port = Number(value || 4000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('PORT harus berupa angka antara 1 dan 65535.');
  }
  return port;
}

function parsePoolMax(value) {
  const poolMax = Number(value || 10);
  if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 50) {
    throw new Error('DB_POOL_MAX harus berupa angka antara 1 dan 50.');
  }
  return poolMax;
}

function readDatabaseUrl() {
  const value = required('DATABASE_URL');
  try {
    const parsed = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
      throw new Error('protokol tidak didukung');
    }
  } catch {
    throw new Error('DATABASE_URL harus berupa URL PostgreSQL yang valid.');
  }
  return value;
}

const dummy = process.argv.includes('--dummy');
if (dummy && process.env.NODE_ENV === 'production') {
  throw new Error('Mode dummy hanya tersedia untuk pengembangan.');
}

const databaseUrl = dummy ? undefined : readDatabaseUrl();
const jwtSecret = dummy ? randomBytes(32).toString('hex') : required('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET minimal 32 karakter agar token tidak mudah ditebak.');
}

const maxActiveBookings = Number(process.env.MAX_ACTIVE_BOOKINGS || 3);
if (!Number.isSafeInteger(maxActiveBookings) || maxActiveBookings < 1) {
  throw new Error('MAX_ACTIVE_BOOKINGS harus berupa bilangan bulat positif.');
}

const frontendUrls = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  dummy,
  port: parsePort(process.env.PORT),
  databaseUrl,
  dbSsl: process.env.DB_SSL === 'true',
  dbPoolMax: dummy ? undefined : parsePoolMax(process.env.DB_POOL_MAX),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  maxActiveBookings,
  frontendUrls,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
});
