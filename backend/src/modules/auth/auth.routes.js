import express from 'express';
import { authenticateLocal } from './auth.middleware.js';
const router = express.Router();
import authController from './auth.controller.js';

router.post('/login', authenticateLocal, authController.login);
router.post('/logout', authController.logout);

export default router;