import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import authRoutes from '../modules/auth/auth.routes.js';
import mahasiswaRoutes from '../modules/auth/mahasiswa.routes.js';
import * as pemesananController from '../modules/pemesanan/pemesanan.controller.js';
import pemesananRoutes, { adminRoutes as adminPemesananRoutes } from '../modules/pemesanan/pemesanan.routes.js';
import ruanganRoutes from '../modules/ruangan/ruangan.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));

router.use('/auth', authRoutes);
router.use('/mahasiswa', mahasiswaRoutes);

// Ketersediaan dan jadwal menggunakan data pemesanan di bawah /ruangan.
router.get('/ruangan/tersedia', authenticate, asyncHandler(pemesananController.available));
router.get('/ruangan/:id/jadwal', authenticate, asyncHandler(pemesananController.schedule));
router.use('/ruangan', ruanganRoutes);

router.use('/pemesanan', pemesananRoutes);
router.use('/admin/pemesanan', adminPemesananRoutes);

export default router;
