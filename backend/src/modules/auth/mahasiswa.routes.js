import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as authController from './auth.controller.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/', asyncHandler(authController.listStudents));
router.patch('/:id', asyncHandler(authController.updateStudent));
router.delete('/:id', asyncHandler(authController.deleteStudent));

export default router;
