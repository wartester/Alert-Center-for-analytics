import express from 'express';
import taskController from './task.controller.js';
import { checkAuth } from '../auth/auth.middleware.js';
import { sessionHandler } from '../../util/sessionAndRequestHander.util.js';
import { ROLES } from '../users/user.constants.js';

const router = express.Router()

router.post('', checkAuth([ROLES.HR_HEAD]), sessionHandler(taskController.getAllTasks));
router.post('/updateTask/:id', checkAuth(), sessionHandler(taskController.updateTask, true));
router.post('/getWatcherIds/:id', checkAuth(), sessionHandler(taskController.getWatcherIds));
router.post('/watching', checkAuth(), sessionHandler(taskController.watchingTasks));
router.post('/myTasks', checkAuth(), sessionHandler(taskController.myTasks));
router.post('/bulkAssignTasks/:id', checkAuth(), sessionHandler(taskController.bulkAssignTasks, true));
router.post('/create', checkAuth(), sessionHandler(taskController.createTask));
router.post('/delete/:id', checkAuth(), sessionHandler(taskController.deleteTask));
router.post('/addComment/:id', checkAuth(), sessionHandler(taskController.addComment));
router.post('/getReportsData', checkAuth([ROLES.HR_HEAD]), sessionHandler(taskController.getReports));
router.post('/getTaskById/:id', checkAuth(), sessionHandler(taskController.getTaskById));

export default router;