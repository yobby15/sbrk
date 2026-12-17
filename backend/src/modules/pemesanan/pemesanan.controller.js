import * as pemesananService from './pemesanan.service.js';

export async function available(req, res) {
  const result = await pemesananService.findAvailableRooms(req.query);
  res.json(result);
}

export async function schedule(req, res) {
  const data = await pemesananService.getRoomSchedule(req.params.id, req.query.tanggal, req.user);
  res.json({ data });
}

export async function create(req, res) {
  const data = await pemesananService.createBooking(req.body, req.user);
  res.status(201).json({ data });
}

export async function list(req, res) {
  const data = await pemesananService.listBookings(req.query, req.user);
  res.json({ data, meta: { total: data.length } });
}

export async function listStudentBookings(req, res) {
  const data = await pemesananService.listStudentBookings(req.query);
  res.json({ data, meta: { total: data.length } });
}

export async function newBookings(req, res) {
  const total = await pemesananService.countNewBookings(req.query.setelah);
  res.json({ data: { total } });
}

export async function cancelStudentBooking(req, res) {
  const data = await pemesananService.cancelBooking(req.params.id, req.user, { asAdmin: true });
  res.json({ data });
}

export async function deleteStudentBooking(req, res) {
  const data = await pemesananService.deleteStudentBooking(req.params.id);
  res.json({ data });
}

export async function detail(req, res) {
  const data = await pemesananService.getBooking(req.params.id, req.user);
  res.json({ data });
}

export async function cancel(req, res) {
  const data = await pemesananService.cancelBooking(req.params.id, req.user);
  res.json({ data });
}
