import crypto from 'crypto';
import path from 'path';
import { client } from '../../database/connection.js';
import { validateTaskId } from '../tasks/task.validator.js';
import { isValidFileType, generateFileKey, getMimeType, deleteS3File, copyS3File } from './s3.util.js';
import { UPLOADS_FOLDER, RECEIVED_FOLDER, s3 } from './s3.constants.js';
import { HTTP_STATUS } from '../auth/auth.constants.js';
import Task from '../tasks/task.schema.js';
import User from '../users/user.schema.js';
import Watcher from '../watchers/watchers.schema.js';
import mongoose from 'mongoose';
import { ROLES } from '../users/user.constants.js';
import AWS from 'aws-sdk';

const BUCKET_NAME = process.env.S3_BUCKET_NAME;

class S3Controller {

        async uploadUrl(req, res) {
                if (!req.body) req.body = {};
                const { filename, taskId } = req.body;

                if (!filename) throw new Error("filename is required");
                if (!taskId) throw new Error("taskId is required");

                if (!validateTaskId(taskId)) throw new Error("Invalid task Id");

                if (!isValidFileType(filename)) {
                        throw new Error('Invalid file type. Only CSV, Excel (.xlsx, .xls), PDF, and DOCX files are allowed.')
                }

                const task = await Task.findOne({ _id: taskId });
                const user = await User.findOne({ EID: req.user.EID });
                const watchers = await Watcher.find({ taskId });
                const watcherIds = watchers.map((watcher) => watcher._id.toString());
                const userId = user._id.toString();
                const taskAssigneeId = task.assigneeId ? task.assigneeId.toString() : null;

                if (taskAssigneeId !== userId && !(watcherIds.includes(userId)) && (req.user.role !== ROLES.HR_HEAD)) throw new Error("Unauthorized operation");

                const uploadsKey = generateFileKey(filename, `${UPLOADS_FOLDER}${taskId}/${user._id}/`);
                const receivedKey = generateFileKey(filename, `${RECEIVED_FOLDER}${taskId}/${user._id}/`);
                const contentType = getMimeType(filename);

                const conditions = [
                        ['content-length-range', 1, 50 * 1024 * 1024],
                        ['eq', '$Content-Type', contentType]
                ];

                const params = {
                        Bucket: BUCKET_NAME,
                        Fields: {
                                Key: uploadsKey,
                                ContentType: contentType
                        },
                        Conditions: conditions,
                        Expires: 300
                };



                const s3 = new AWS.S3({
                        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                        region: process.env.AWS_REGION || 'ap-south-1',
                        signatureVersion: 'v4'
                });

                const uploadUrl = await new Promise((resolve, reject) => {
                        s3.createPresignedPost(params, (err, data) => {
                                if (err) {
                                        return reject(err);
                                }
                                resolve(data);
                        });
                });

                if (!uploadUrl) throw new Error('Failed to generate upload URL');

                const uploadSessionId = crypto.randomBytes(16).toString('hex');

                const uploadInfo = {
                        uploadSessionId: uploadSessionId,
                        uploadsKey: uploadsKey,
                        receivedKey: receivedKey,
                        filename: filename,
                        contentType: contentType,
                        uploadUrl: uploadUrl,
                        taskId: taskId,
                };

                await client.set(`uploadSessionId:${uploadSessionId}`, JSON.stringify(uploadInfo), {
                        EX: 60 * 5
                })

                setTimeout(async () => {
                        await deleteS3File(uploadsKey);
                }, 6 * 60 * 1000);

                return {
                        status: HTTP_STATUS.OK,
                        data: {
                                uploadUrl: uploadUrl,
                                uploadSessionId: uploadSessionId,
                                uploadsKey: uploadsKey,
                                expiresIn: 300,
                                allowedContentType: contentType
                        }
                };
        };

        async confirmUpload(req, res) {
                const { uploadSessionId } = req.body;

                if (!uploadSessionId) {
                        throw new Error('Upload session ID is required');
                }

                const uploadInfoStr = await client.get(`uploadSessionId:${uploadSessionId}`);
                const uploadInfo = JSON.parse(uploadInfoStr);

                if (!uploadInfo) {
                        throw new Error('Upload session not found or expired');
                }

                const s3 = new AWS.S3({
                        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                        region: process.env.AWS_REGION || 'ap-south-1',
                        signatureVersion: 'v4'
                });


                const uploadedFileInfo = await s3.headObject({
                        Bucket: BUCKET_NAME,
                        Key: uploadInfo.uploadsKey
                }).promise();

                if (!uploadedFileInfo) {
                        throw new Error('File not found in uploads folder. Upload may have failed.');
                }


                const result = await copyS3File(uploadInfo.uploadsKey, uploadInfo.receivedKey);
                if (!result) throw new Error('Failed to move file to received folder');


                const finalReceivedFileInfo = await s3.headObject({
                        Bucket: BUCKET_NAME,
                        Key: uploadInfo.receivedKey
                }).promise();


                await deleteS3File(uploadInfo.uploadsKey);

                await client.del(`uploadSessionId:${uploadSessionId}`);

                const taskObjId = new mongoose.Types.ObjectId(uploadInfo.taskId);
                await Task.updateOne({ _id: taskObjId }, {
                        $push: { attachments: { fileKey: uploadInfo.receivedKey, fileName: uploadInfo.fileName, fileType: uploadInfo.contentType } }
                })

                return {
                        status: HTTP_STATUS.CREATED,
                        data: {
                                message: 'File uploaded successfully',
                                fileKey: uploadInfo.receivedKey,
                                originalName: uploadInfo.filename,
                                size: finalReceivedFileInfo.ContentLength,
                                uploadedAt: new Date(uploadedFileInfo.LastModified).toISOString(),
                        }
                };
        };

        async getDownloadUrl(req, res) {
                const { fileKey } = req.body;

                if (!fileKey) {
                        throw new Error('File key is required');
                }

                // Ensure file key is from received folder
                // if (!fileKey.startsWith(RECEIVED_FOLDER)) {
                //     throw new Error('Can only download files from received folder');
                // }

                // const userId = fileKey.split('/')[2];
                // const currentUserId = ((await User.findOne({ EID: req.user.EID }))._id).toString();

                let headResult;
                try {
                        headResult = await s3.headObject({
                                Bucket: BUCKET_NAME,
                                Key: fileKey
                        }).promise();
                } catch (err) {
                        if (err.code === 'NotFound' || err.code === 'NoSuchKey') {
                                throw new Error('File not found in S3');
                        } else {
                                console.error('Error during headObject:', err);
                                throw new Error('Could not verify file existence');
                        }
                }

                if (!headResult) {
                        throw new Error('File not found');
                }

                // Generate presigned URL for download
                const downloadUrl = s3.getSignedUrl('getObject', {
                        Bucket: BUCKET_NAME,
                        Key: fileKey,
                        Expires: 300,
                        ResponseContentDisposition: 'attachment',
                });

                return {
                        success: true,
                        downloadUrl: downloadUrl,
                        filename: path.basename(fileKey),
                        size: headResult.ContentLength,
                        lastModified: headResult.LastModified,
                        expiresIn: 300
                };
        };

        async deleteFile(req, res) {
                if (!req.body) req.body = {};
                const fileKey = req.body.fileKey;

                if (!fileKey) {
                        throw new Error('File key is required');
                }

                if (!fileKey.startsWith(RECEIVED_FOLDER)) {
                        throw new Error('Can only delete files from received folder');
                }

                const taskObjId = new mongoose.Types.ObjectId(fileKey.split('/')[1]);

                const fileExists = await s3.headObject({
                        Bucket: BUCKET_NAME,
                        Key: fileKey
                }).promise();

                if (!fileExists) {
                        throw new Error('File not found in received folder');
                }

                await Task.updateOne({ _id: taskObjId }, {
                        $pull: {
                                "attachments": {
                                        fileKey: fileKey
                                }
                        }
                })

                await deleteS3File(fileKey);


                return {
                        success: true,
                        message: 'File deleted successfully from received folder',
                        fileKey: fileKey
                };
        };

        async getUploadSession(req, res) {
                const { uploadSessionId } = req.params;

                if (!uploadSessionId) {
                        throw new Error('Upload session ID is required');
                }

                const uploadInfoStr = await client.get(`uploadSessionId:${uploadSessionId}`);
                if (!uploadInfoStr) {
                        throw new Error('Upload session not found');
                }

                const uploadInfo = JSON.parse(uploadInfoStr);

                return {
                        success: true,
                        status: {
                                uploadSessionId: uploadSessionId,
                                filename: uploadInfo.filename,
                                confirmed: uploadInfo.confirmed,
                                expired: Date.now() > (uploadInfo.createdAt + (5 * 60 * 1000)), // 5 minutes expiry
                                createdAt: new Date(uploadInfo.createdAt || Date.now()).toISOString(),
                                expiresAt: new Date((uploadInfo.createdAt || Date.now()) + (5 * 60 * 1000)).toISOString()
                        }
                };
        };


        async getReportDownloadUrl(req, res) {


                const { fileKey } = req.body;

                if (!fileKey) {
                        throw new Error('File key is required');
                }

                const userId = fileKey.split('/')[2];
                const currentUserId = ((await User.findOne({ EID: req.user.EID }))._id).toString();
                if (userId !== currentUserId) return {
                        status: HTTP_STATUS.FORBIDDEN,
                        data: {
                                msg: "no permission to access"
                        }
                }

                // Verify file exists in received folder
                const headResult = await s3.headObject({
                        Bucket: BUCKET_NAME,
                        Key: fileKey
                }).promise();

                if (!headResult) {
                        throw new Error('File not found');
                }

                // Generate presigned URL for download
                const downloadUrl = s3.getSignedUrl('getObject', {
                        Bucket: BUCKET_NAME,
                        Key: fileKey,
                        Expires: 300,
                        ResponseContentDisposition: `inline`,

                });

                return {
                        success: true,
                        downloadUrl: downloadUrl,
                        filename: path.basename(fileKey),
                        size: headResult.ContentLength,
                        lastModified: headResult.LastModified,
                        expiresIn: 300
                };
        };


}

export default new S3Controller();