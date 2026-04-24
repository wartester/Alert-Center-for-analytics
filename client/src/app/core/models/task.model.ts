import { User } from './user.model';
import { ApiResponse } from './http.model';

export type TaskResponse = ApiResponse<Task>;
export type DepartmentResponse = ApiResponse<Department>;

export interface Task {
  _id: string;
  title: string;
  insightSummary: string;
  departmentId: string;
  assigneeId?: string;
  assignee?: User;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: Date;
  isArchived: boolean;
  assignedAt?: Date;
  toDoAt?: Date;
  inProgressAt?: Date;
  completedAt?: Date;
  lastChangedBy?: string;
  lastUpdatedAt?: Date;
  attachments?: Attachment[];
  comments?: TaskComment[];
  reports?: Report[];
  empIds?:User[];
}

export interface Report{
  _id?: string;
  fileKey: string;
}

export type TaskStatus =
  | 'new'
  | 'To-Do'
  | 'In-Progress'
  | 'Completed'
  | 'Archived';

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';

export interface Department {
  _id: string;
  name: string;
  location: string;
}

export interface TaskFilters {
  priority?: string[];
  userIds?: string[];
  departmentIds?: string[];
  searchTerm?: string;
}

export interface TaskUpdatePayload {
  status?: string;
  title?: string;
  insightSummary?: string;
  priority?: string;
  departmentId?: string;
  assigneeId?: string;
  watcherIds?: string[];
  addWatchers?: string[];
  removeWatchers?: string[];
  dueDate?: string;
  completionDate?: string;
  files?: string[];
  reassignReason?: string;
}

export interface TaskComment {
  _id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: Date;
  user?: User;
}

export interface Attachment {
  _id: string;
  fileKey: string;
  fileType: string;
  uploadedAt: string;
  fileName?: string;
  fileSize?: number;
  fileUrl?: string;
  uploadedBy?: string;
}

export interface TaskCard {
  _id: string;
  title: string;
  insightSummary: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  lastUpdatedAt: string;
  assignee?: User;
  noOfAttachments: number;
  noOfComments: number;
  departmentId?:string;
}
