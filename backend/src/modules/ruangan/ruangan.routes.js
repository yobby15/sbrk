import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as ruanganController from './ruangan.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(ruanganController.list));
router.post('/', authorize('ADMIN'), asyncHandler(ruanganController.create));
router.get('/:id', asyncHandler(ruanganController.detail));
router.patch('/:id', authorize('ADMIN'), asyncHandler(ruanganController.update));
router.delete('/:id', authorize('ADMIN'), asyncHandler(ruanganController.remove));

export default router;
