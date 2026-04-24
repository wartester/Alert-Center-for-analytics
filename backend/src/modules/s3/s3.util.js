import path from 'path'
import crypto from 'crypto';
import { ALLOWED_FILE_TYPES, s3, UPLOADS_FOLDER } from './s3.constants.js';


const BUCKET_NAME = process.env.S3_BUCKET_NAME;

export function isValidFileType(filename) {
    const ext = path.extname(filename).toLowerCase();
    return ALLOWED_FILE_TYPES.hasOwnProperty(ext);
}

export function getMimeType(filename) {
    const ext = path.extname(filename).toLowerCase();
    return ALLOWED_FILE_TYPES[ext] || 'application/octet-stream';
}

export function generateFileKey(originalName, folder = UPLOADS_FOLDER) {
    const timestamp = Date.now();
    const randomString = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext);
    return `${folder}${timestamp}-${randomString}-${baseName}${ext}`;
}

export async function deleteS3File(fileKey) {
    const deleteParams = {
        Bucket: BUCKET_NAME,
        Key: fileKey
    };

    return await s3.deleteObject(deleteParams).promise();
}

export async function copyS3File(sourceKey, destinationKey) {
    const copyParams = {
        Bucket: BUCKET_NAME,
        CopySource: `${BUCKET_NAME}/${sourceKey}`,
        Key: destinationKey
    };

    return await s3.copyObject(copyParams).promise();
}



