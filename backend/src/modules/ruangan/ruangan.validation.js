import { ApiError } from '../../utils/ApiError.js';

function asObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}

function fail(errors) {
  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Data ruangan tidak valid.', errors);
  }
}

function normalizeRoomCode(value) {
  return String(value).trim().toUpperCase();
}

function parseString(source, field, errors, { required = true, min = 1, max = 100 } = {}) {
  if (source[field] === undefined || source[field] === null) {
    if (required) errors.push({ field, message: `${field} wajib diisi.` });
    return undefined;
  }

  if (typeof source[field] !== 'string' && typeof source[field] !== 'number') {
    errors.push({ field, message: `${field} harus berupa teks.` });
    return undefined;
  }

  const value = String(source[field]).trim();
  if (value.length < min || value.length > max) {
    errors.push({ field, message: `${field} harus ${min}-${max} karakter.` });
    return undefined;
  }

  return value;
}

function parseKapasitas(value, errors, field = 'kapasitas') {
  if (value === undefined || value === null || value === '') {
    errors.push({ field, message: 'kapasitas wajib diisi.' });
    return undefined;
  }

  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0 || number > 100000) {
    errors.push({ field, message: 'kapasitas harus bilangan bulat positif.' });
    return undefined;
  }

  return number;
}

function parseFasilitas(value, errors, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) errors.push({ field: 'fasilitas', message: 'fasilitas wajib diisi.' });
    return undefined;
  }

  if (!Array.isArray(value)) {
    errors.push({ field: 'fasilitas', message: 'fasilitas harus berupa array teks.' });
    return undefined;
  }

  if (value.length > 20) {
    errors.push({ field: 'fasilitas', message: 'fasilitas maksimal 20 item.' });
    return undefined;
  }

  const items = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      errors.push({ field: 'fasilitas', message: 'Setiap fasilitas harus berupa teks.' });
      return undefined;
    }

    const text = item.trim();
    if (!text || text.length > 50) {
      errors.push({ field: 'fasilitas', message: 'Fasilitas harus 1-50 karakter.' });
      return undefined;
    }

    if (!items.some((existing) => existing.toLowerCase() === text.toLowerCase())) {
      items.push(text);
    }
  }

  return items;
}

export function validateRoomId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'ID ruangan tidak valid.', [
      { field: 'id', message: 'ID ruangan harus bilangan bulat positif.' },
    ]);
  }
  return id;
}

export function validateRoomListQuery(query = {}) {
  const errors = [];

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  if (q.length > 100) {
    errors.push({ field: 'q', message: 'q maksimal 100 karakter.' });
  }

  let kapasitasMin = 0;
  if (query.kapasitas_min !== undefined && query.kapasitas_min !== '') {
    kapasitasMin = Number(query.kapasitas_min);
    if (!Number.isInteger(kapasitasMin) || kapasitasMin < 0) {
      errors.push({
        field: 'kapasitas_min',
        message: 'kapasitas_min harus bilangan bulat tidak negatif.',
      });
    }
  }

  const rawFasilitas = Array.isArray(query.fasilitas)
    ? query.fasilitas.flatMap((item) => String(item).split(','))
    : String(query.fasilitas || '').split(',');
  const fasilitas = rawFasilitas.map((item) => item.trim()).filter(Boolean);
  if (fasilitas.length > 20) {
    errors.push({ field: 'fasilitas', message: 'fasilitas maksimal 20 item.' });
  }
  if (fasilitas.some((item) => item.length > 50)) {
    errors.push({ field: 'fasilitas', message: 'Setiap fasilitas maksimal 50 karakter.' });
  }

  let termasukNonaktif = false;
  if (query.termasuk_nonaktif !== undefined) {
    if (!['true', 'false'].includes(query.termasuk_nonaktif)) {
      errors.push({
        field: 'termasuk_nonaktif',
        message: 'termasuk_nonaktif harus true atau false.',
      });
    } else {
      termasukNonaktif = query.termasuk_nonaktif === 'true';
    }
  }

  fail(errors);

  return { q, kapasitasMin, fasilitas, termasukNonaktif };
}

export function validateCreateRoom(body) {
  const source = asObject(body);
  const errors = [];

  const kodeRuang = parseString(source, 'kode_ruang', errors, {
    min: 1,
    max: 20,
  });
  const normalizedCode = kodeRuang ? normalizeRoomCode(kodeRuang) : undefined;
  if (normalizedCode && !/^[A-Z0-9][A-Z0-9._/-]*$/.test(normalizedCode)) {
    errors.push({
      field: 'kode_ruang',
      message: 'kode_ruang hanya boleh berisi huruf, angka, titik, garis miring, dan tanda hubung.',
    });
  }

  const namaRuang = parseString(source, 'nama_ruang', errors, { max: 100 });
  const gedung = parseString(source, 'gedung', errors, { max: 100 });
  const lantai = parseString(source, 'lantai', errors, { max: 20 });
  const kapasitas = parseKapasitas(source.kapasitas, errors);
  const fasilitas = parseFasilitas(source.fasilitas, errors) ?? [];

  let statusAktif = true;
  if (source.status_aktif !== undefined) {
    if (typeof source.status_aktif !== 'boolean') {
      errors.push({ field: 'status_aktif', message: 'status_aktif harus boolean.' });
    } else {
      statusAktif = source.status_aktif;
    }
  }

  fail(errors);

  return {
    kode_ruang: normalizedCode,
    nama_ruang: namaRuang,
    gedung,
    lantai,
    kapasitas,
    fasilitas,
    status_aktif: statusAktif,
  };
}

export function validateUpdateRoom(body) {
  const source = asObject(body);
  const errors = [];
  const changes = {};

  if (source.kode_ruang !== undefined) {
    const value = parseString(source, 'kode_ruang', errors, { max: 20 });
    if (value) {
      const normalized = normalizeRoomCode(value);
      if (!/^[A-Z0-9][A-Z0-9._/-]*$/.test(normalized)) {
        errors.push({
          field: 'kode_ruang',
          message: 'kode_ruang hanya boleh berisi huruf, angka, titik, garis miring, dan tanda hubung.',
        });
      } else {
        changes.kode_ruang = normalized;
      }
    }
  }

  if (source.nama_ruang !== undefined) {
    const value = parseString(source, 'nama_ruang', errors, { max: 100 });
    if (value !== undefined) changes.nama_ruang = value;
  }

  if (source.gedung !== undefined) {
    const value = parseString(source, 'gedung', errors, { max: 100 });
    if (value !== undefined) changes.gedung = value;
  }

  if (source.lantai !== undefined) {
    const value = parseString(source, 'lantai', errors, { max: 20 });
    if (value !== undefined) changes.lantai = value;
  }

  if (source.kapasitas !== undefined) {
    const value = parseKapasitas(source.kapasitas, errors);
    if (value !== undefined) changes.kapasitas = value;
  }

  if (source.fasilitas !== undefined) {
    const value = parseFasilitas(source.fasilitas, errors);
    if (value !== undefined) changes.fasilitas = value;
  }

  if (source.status_aktif !== undefined) {
    if (typeof source.status_aktif !== 'boolean') {
      errors.push({ field: 'status_aktif', message: 'status_aktif harus boolean.' });
    } else {
      changes.status_aktif = source.status_aktif;
    }
  }

  if (!errors.length && Object.keys(changes).length === 0) {
    errors.push({ field: 'body', message: 'Tidak ada field yang dapat diubah.' });
  }

  fail(errors);

  return changes;
}
