// services/task.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Task,
  TaskResponse,
  TaskFilters,
  TaskUpdatePayload,
} from '../../models/task.model';
import { User } from '../../models';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { GenericHttpService } from '../generic/generic-http.service';

@Injectable({
  providedIn: 'root',
})
export class TaskService extends GenericHttpService {
  private apiUrl = environment.apiUrl;

  constructor(http: HttpClient) {
    super(http);
  }

  /**
   * Get tasks by applying various filters
   *
   */
  getTasks(
    statusArray: string[] = [],
    page: number = 1,
    limit: number = 10,
    filters?: TaskFilters,
    endpoint: string = 'tasks',
  ): Observable<TaskResponse> {
    const useLocalLoader =filters?.departmentIds || filters?.priority || filters?.departmentIds;
    
    return this.post<TaskResponse>(
      `${this.apiUrl}/${endpoint}`,
      {
        page,
        limit,
        statusArray,
        ...(filters?.priority && { priorities: filters.priority }),
        ...(filters?.userIds && { assigneeIds: filters.userIds }),
        ...(filters?.departmentIds && { departmentIds: filters.departmentIds }),
        ...(filters?.searchTerm && { title: filters.searchTerm }),
      },
      { withCredentials: true },
      !useLocalLoader,
    );
  }

  /**
   * Get task by ID
   */
  getTaskById(id: string): Observable<Task> {
    return this.post<Task>(
      `${this.apiUrl}/tasks/getTaskById/${id}`,
      {},
      { withCredentials: true },
      true
    );
  }

  /**
   * Create a new task
   */
  createTask(task: Partial<Task>): Observable<any> {
    const newTask = {
      title: task.title || '',
      insightSummary: task.insightSummary || '',
      departmentId: task.departmentId || '',
      priority: task.priority || 'low',
    };

    return this.post(
      `${this.apiUrl}/tasks/create`,
      newTask,
      { withCredentials: true }
    );
  }

  /**
   * Update task with provided data
   */
  updateTask(taskId: string, payload: TaskUpdatePayload, useLocalLoader: boolean = true): Observable<any> {
    return this.post(
      `${this.apiUrl}/tasks/updateTask/${taskId}`,
      payload,
      { withCredentials: true },
      useLocalLoader
    );
  }

  /**
   * Update task status 
   */
  updateTaskStatus(taskId: string, status: Task['status']): Observable<any> {
    return this.updateTask(taskId, { status }, false);
  }

  /**
   * Assign task to a user
   */
  assignTask(taskId: string, payload: TaskUpdatePayload): Observable<any> {
    return this.post(
      `${this.apiUrl}/tasks/updateTask/${taskId}`,
      payload,
      { withCredentials: true }
    );
  }

  /**
   * Reassign task to another user
   * @param taskId Task ID
   * @param newAssigneeId New assignee ID
   * @param reason Reason for reassignment
   * @param addWatchers Watchers to add
   * @param removeWatchers Watchers to remove
   */
  reassignTask(
    taskId: string,
    newAssigneeId: string,
    reason: string,
    addWatchers: string[] = [],
    removeWatchers: string[] = [],
  ): Observable<any> {
    return this.updateTask(taskId, {
      assigneeId: newAssigneeId,
      status: 'To-Do',
      addWatchers,
      removeWatchers,
      reassignReason: reason,
    });
  }

  /**
   * Revoke task assignment
   * @param taskId Task ID
   * @param reason Reason for revoking
   */
  revokeTask(taskId: string, reason: string = ''): Observable<any> {
    return this.updateTask(taskId, {
      status: 'new',
      reassignReason: reason,
    });
  }

  /**
   * Get watchers for a task
   * @param taskId Task ID
   */
  getWatchersByTaskId(taskId: string): Observable<User[]> {
    return this.post<User[]>(
      `${this.apiUrl}/tasks/getWatcherIds/${taskId}`,
      {},
      { withCredentials: true },
      true,
    );
  }

  /**
   * Add a watcher to a task
   * @param taskId Task ID
   * @param watcherId Watcher ID
   */
  addWatcherToTask(taskId: string, watcherId: string): Observable<any> {
    return this.updateTask(taskId, {
      addWatchers: [watcherId],
    });
  }

  /**
   * Remove a watcher from a task
   * @param taskId Task ID
   * @param watcherId Watcher ID
   */
  removeWatcherFromTask(taskId: string, watcherId: string): Observable<any> {
    return this.updateTask(taskId, {
      removeWatchers: [watcherId],
    });
  }

  /**
   * Delete a task
   * @param taskId Task ID
   */
  deleteTask(taskId: string): Observable<any> {
    return this.post(
      `${this.apiUrl}/tasks/delete/${taskId}`,
      {},
      { withCredentials: true }
    );
  }

  /**
   * Get reports data based on timeline
   * @param timeline Timeline type
   */
  getReportsData(
    timeline: 'monthly' | 'quarterly' | 'yearly',
  ): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/tasks/getReportsData`,
      { timeline },
      { withCredentials: true },
      true
    );
  }

  /**
   * Get my assigned tasks (tasks assigned to current user)
   */
  getMyTasksByStatus(
    status: string,
    page: number = 1,
    limit: number = 10,
    filters?: TaskFilters,
  ): Observable<TaskResponse> {
    return this.getTasks([status], page, limit, filters, 'tasks/myTasks');
  }

  /**
   * Get tasks by status where current user is watching
   */
  getWatchedTasksByStatus(
    status: string,
    page: number = 1,
    limit: number = 10,
    filters?: TaskFilters,
  ): Observable<TaskResponse> {
    return this.getTasks([status], page, limit, filters, 'tasks/watching');
  }

  /**
   * Get tasks by specific status (convenience method)
   */
  getTasksByStatus(
    status: string,
    page: number = 1,
    limit: number = 4,
    filters?: TaskFilters,
  ): Observable<TaskResponse> {
    return this.getTasks([status], page, limit, filters);
  }

  /**
   * Get unassigned tasks (convenience method)
   */
  getUnAssignedTasks(
    page: number = 1,
    limit: number = 10,
    filters?: TaskFilters,
  ): Observable<TaskResponse> {
    return this.getTasks(['new'], page, limit, filters);
  }

  /**
   * Get archived tasks (convenience method)
   */
  getArchivedTasks(
    page: number = 1,
    limit: number = 10,
    filters?: TaskFilters,
  ): Observable<TaskResponse> {
    return this.getTasks(['Archived'], page, limit, filters);
  }
}
