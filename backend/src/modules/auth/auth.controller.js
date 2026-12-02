import * as authService from './auth.service.js';
import { validateLogin } from './auth.validation.js';

export async function login(req, res) {
  const input = validateLogin(req.body);
  const result = await authService.login(input);
  res.json({ data: result });
}

export async function logout(req, res) {
  await authService.logout(req.user.user_id);
  res.status(204).end();
}

export async function me(req, res) {
  const pengguna = await authService.getProfile(req.user.user_id);
  res.json({ data: pengguna });
}
