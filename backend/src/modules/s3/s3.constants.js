import AWS from 'aws-sdk';

export const BUCKET_NAME = process.env.S3_BUCKET_NAME;

export const UPLOADS_FOLDER = 'uploads/';
export const RECEIVED_FOLDER = 'received/';

export const s3 = new AWS.S3({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'ap-south-1',
    signatureVersion: 'v4'
});


export const ALLOWED_FILE_TYPES = {
    '.csv': 'text/csv',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};