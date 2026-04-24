import express from 'express';
import { checkAuth } from '../auth/auth.middleware.js';
import { sessionHandler } from '../../util/sessionAndRequestHander.util.js';
import departmentController from './department.controller.js';

const router = express.Router();

router.post('/departmentIds', checkAuth(), sessionHandler(departmentController.getDepartmentIds));

export default router;