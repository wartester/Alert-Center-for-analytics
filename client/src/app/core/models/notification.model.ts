export interface Notification {
  id: number | string;
  title: string;
  description?: string;
  createdAt: Date;
  isRead: boolean;
  taskId?: string;
  type?: 'task_update' | 'connected' | 'session_expired' | 'system';
  userId?: string;
  message?: string;
}
