import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import authRoutes from '../modules/auth/auth.routes.js';
import * as pemesananController from '../modules/pemesanan/pemesanan.controller.js';
import pemesananRoutes from '../modules/pemesanan/pemesanan.routes.js';
import ruanganRoutes from '../modules/ruangan/ruangan.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);

// Ketersediaan dimiliki modul pemesanan, tetapi path-nya berada di bawah /ruangan.
router.get('/ruangan/tersedia', authenticate, asyncHandler(pemesananController.available));
router.use('/ruangan', ruanganRoutes);

router.use('/pemesanan', pemesananRoutes);

export default router;
