import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

export const hashPassword = (plainPassword) => bcrypt.hash(plainPassword, env.bcryptRounds);

export const verifyPassword = (plainPassword, passwordHash) =>
  bcrypt.compare(plainPassword, passwordHash);
