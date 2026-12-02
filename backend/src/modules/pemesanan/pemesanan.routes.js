import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as pemesananController from './pemesanan.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(pemesananController.list));
router.post('/', asyncHandler(pemesananController.create));
router.patch('/:id/batal', asyncHandler(pemesananController.cancel));
router.get('/:id', asyncHandler(pemesananController.detail));

export default router;
