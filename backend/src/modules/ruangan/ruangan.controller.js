import * as ruanganService from './ruangan.service.js';

export async function list(req, res) {
  const data = await ruanganService.listRooms(req.query, req.user);
  res.json({ data, meta: { total: data.length } });
}

export async function detail(req, res) {
  const data = await ruanganService.getRoom(req.params.id, req.user);
  res.json({ data });
}

export async function create(req, res) {
  const data = await ruanganService.createRoom(req.body);
  res.status(201).json({ data });
}

export async function update(req, res) {
  const data = await ruanganService.updateRoom(req.params.id, req.body);
  res.json({ data });
}

export async function remove(req, res) {
  const data = await ruanganService.deleteRoom(req.params.id);
  res.json({ data });
}
