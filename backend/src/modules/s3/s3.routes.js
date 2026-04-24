import express from 'express';
import S3Controller from './s3.controller.js';
import { checkAuth } from '../auth/auth.middleware.js';
import { sessionHandler } from '../../util/sessionAndRequestHander.util.js';

const router = express.Router();

router.post('/getUploadUrl', checkAuth(), sessionHandler(S3Controller.uploadUrl));
router.post('/confirmUpload', checkAuth(), sessionHandler(S3Controller.confirmUpload));
router.post('/getDownloadUrl', checkAuth(), sessionHandler(S3Controller.getDownloadUrl));
router.post('/getReportDownloadUrl', checkAuth(), sessionHandler(S3Controller.getReportDownloadUrl));
router.post('/deleteFile', checkAuth(), sessionHandler(S3Controller.deleteFile));
router.get('/getUploadSession', checkAuth(), sessionHandler(S3Controller.getUploadSession));

export default router;
