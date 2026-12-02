import * as pemesananService from './pemesanan.service.js';

export async function available(req, res) {
  const result = await pemesananService.findAvailableRooms(req.query);
  res.json(result);
}

export async function create(req, res) {
  const data = await pemesananService.createBooking(req.body, req.user);
  res.status(201).json({ data });
}
