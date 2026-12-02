import { ApiError } from '../utils/ApiError.js';

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Autentikasi diperlukan.'));
  }

  if (!roles.includes(req.user.peran)) {
    return next(new ApiError(403, 'FORBIDDEN', 'Anda tidak memiliki akses ke resource ini.'));
  }

  next();
};
