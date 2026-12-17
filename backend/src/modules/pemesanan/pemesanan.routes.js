import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as pemesananController from './pemesanan.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(pemesananController.list));
router.post('/', asyncHandler(pemesananController.create));
router.patch('/:id/batal', asyncHandler(pemesananController.cancel));
router.get('/:id', asyncHandler(pemesananController.detail));

export const adminRoutes = Router();
adminRoutes.use(authenticate, authorize('ADMIN'));
adminRoutes.get('/', asyncHandler(pemesananController.listStudentBookings));
adminRoutes.get('/baru', asyncHandler(pemesananController.newBookings));
adminRoutes.patch('/:id/batal', asyncHandler(pemesananController.cancelStudentBooking));
adminRoutes.delete('/:id', asyncHandler(pemesananController.deleteStudentBooking));

export default router;
