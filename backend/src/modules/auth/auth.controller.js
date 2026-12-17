import * as authService from './auth.service.js';
import {
  validateLogin, validateRegistration, validateStudentId, validateStudentUpdate,
} from './auth.validation.js';

export async function register(req, res) {
  const input = validateRegistration(req.body);
  const data = await authService.registerStudent(input);
  res.status(201).json({ data });
}

export async function listStudents(_req, res) {
  const data = await authService.listStudents();
  res.json({ data, meta: { total: data.length } });
}

export async function updateStudent(req, res) {
  const id = validateStudentId(req.params.id);
  const data = await authService.updateStudent(id, validateStudentUpdate(req.body));
  res.json({ data });
}

export async function deleteStudent(req, res) {
  const data = await authService.deleteStudent(validateStudentId(req.params.id));
  res.json({ data });
}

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
