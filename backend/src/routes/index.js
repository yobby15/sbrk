import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import ruanganRoutes from '../modules/ruangan/ruangan.routes.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/ruangan', ruanganRoutes);

export default router;
