import express from 'express';
import userController from './user.controller.js';
import { checkAuth } from '../auth/auth.middleware.js';
import { sessionHandler } from '../../util/sessionAndRequestHander.util.js';

const router = express.Router();

router.get('/profile', checkAuth(), sessionHandler(userController.getProfile));
router.post('/getUserIds', checkAuth(), sessionHandler(userController.getUserIds));
router.post('/getUsers', checkAuth(), sessionHandler(userController.getUsers));
router.get('/getUser/:EID', checkAuth(), sessionHandler(userController.getUserbyEID));

export default router;