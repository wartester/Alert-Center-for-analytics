export interface UploadFile {
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  url?: string;
  error?: string;
}

export interface UploadedFile {
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  url?: string;
  error?: string;
}

export interface S3UploadResponse {
  uploadSessionId: string;
  uploadUrl: {
    url: string;
    fields: Record<string, string>;
  };
}

export interface S3ConfirmResponse {
  success: boolean;
  fileUrl?: string;
  message?: string;
}
