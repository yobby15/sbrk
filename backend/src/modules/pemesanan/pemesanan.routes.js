import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as pemesananController from './pemesanan.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', asyncHandler(pemesananController.create));

export default router;
