export interface ChatMessage {
  id: string;
  message: string;
  timestamp: Date;
  type: 'user' | 'bot';
  isDeepAnalysis?: boolean;
  isHtmlDoc?: boolean;
  documentUrl?: string;
  fileKey?: string; // Add fileKey for S3 references
}

export interface GeneratedReport {
  id: string;
  title: string;
  timestamp: Date;
  documentUrl?: string; // Make optional since we'll get it from S3
  fileKey: string; // S3 file key
  taskId: string;
  userId?: string;
}

export interface SocketResponse {
  msg: string;
  isUrl?: boolean;
  documentUrl?: string;
}