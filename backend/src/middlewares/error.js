import { ApiError } from '../utils/ApiError.js';

export function notFound(_req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ApiError) {
    const payload = {
      message: error.message,
      code: error.code,
    };
    if (error.details?.length) payload.details = error.details;
    return res.status(error.status).json(payload);
  }

  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Body JSON tidak valid.',
      code: 'INVALID_JSON',
    });
  }

  if (error?.code === '23505') {
    return res.status(409).json({
      message: 'Data sudah ada.',
      code: 'DUPLICATE_DATA',
    });
  }

  console.error(error);
  return res.status(500).json({
    message: 'Terjadi kesalahan pada server.',
    code: 'INTERNAL_ERROR',
  });
}
