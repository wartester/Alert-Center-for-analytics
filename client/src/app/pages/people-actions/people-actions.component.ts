import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  Subject,
  Observable,
  takeUntil,
  catchError,
  of,
  forkJoin,
  map,
} from 'rxjs';
import { TaskBoardComponent } from '../../features/tasks/components/task-board/task-board.component';
import { Task, TaskCard, TaskStatus, Department } from '../../core/models/task.model';
import { User } from '../../core/models/user.model';
import { ToastrService } from 'ngx-toastr';
import { Router } from '@angular/router';
import {
  TaskService,
  TaskFilters,
  DepartmentService,
  UserService,
} from '../../core/services';
import { Store } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { LoaderService } from '../../core/services/loading.service';

@Component({
  selector: 'app-people-actions',
  standalone: true,
  imports: [CommonModule, TaskBoardComponent],
  templateUrl: './people-actions.component.html',
  styleUrls: ['./people-actions.component.scss'],
})
export class PeopleActionsComponent implements OnInit, OnDestroy {
  activeTab: 'assigned' | 'watching' | 'all' = 'all';
  error: string | null = null;

  taskPages = {
    'To-Do': { tasks: [] as TaskCard[], page: 1, hasNext: true },
    'In-Progress': {
      tasks: [] as TaskCard[],
      page: 1,
      hasNext: true,
    },
    Completed: { tasks: [] as TaskCard[], page: 1, hasNext: true },
  };

  // Filters
  currentFilters: TaskFilters = {};
  availableUsers: User[] = [];
  availableDepartments: Department[] = [];

  

  private destroy$ = new Subject<void>();
  userRole: string = '';
  currentUser: User | null = null;

  constructor(
    private taskService: TaskService,
    private departmentService: DepartmentService,
    private userService: UserService,
    private toastr: ToastrService,
    private router: Router,
    private store: Store,
  ) {}

  ngOnInit(): void {
    this.store
      .select(AuthState.user)
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        if (user) {
          this.currentUser = user;
          this.userRole = user.role || '';
          this.loadInitialData();

          // Set default tab based on user role
          if (this.userRole === 'HR_HEAD') {
            this.activeTab = 'all';
          } else {
            this.activeTab = 'assigned';
          }
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  

  private loadInitialData(): void {
    // Load departments and users first, then load tasks
    forkJoin({
      departments: this.loadDepartments(),
      users: this.loadUsers(),
    })
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          return of({ departments: [], users: [] });
        }),
      )
      .subscribe({
        next: (data) => {
          this.availableDepartments = data.departments;
          this.availableUsers = data.users;

          // Now load tasks by status
          this.loadAllTaskStatuses();
        },

      });
  }

  private loadDepartments(): Observable<Department[]> {
    return this.departmentService.getDepartments().pipe(
      catchError(() => {
        return of([]);
      }),
      // Transform response to ensure we get an array
      map((response: any) => {
        if (Array.isArray(response)) {
          return response;
        }
        return response.docs || response.data || [];
      }),
    );
  }

  private loadUsers(): Observable<User[]> {
    return this.userService.getUsers().pipe(
      catchError(() => {
        return of([]);
      }),
      // Transform response to ensure we get an array
      map((response: any) => {
        if (Array.isArray(response)) {
          return response;
        }
        return response.docs || response.data || [];
      }),
    );
  }

  private loadAllTaskStatuses(): void {
    ['To-Do', 'In-Progress', 'Completed'].forEach((status) => {
      this.loadTasksByStatus(status as TaskStatus);
    });
  }

  loadTasksByStatus(status: TaskStatus): void {
    if (!(status in this.taskPages)) {
      return;
    }

    const pageInfo = this.taskPages[status as keyof typeof this.taskPages];
    if (!pageInfo.hasNext) return;

    const page = pageInfo.page;
    const limit = 5;

    // Get the appropriate observable based on active tab
    const fetch$ = this.getTasksByStatusObservable(status, page, limit);

    fetch$
      .pipe(
        map((response: any) => {
          // Handle different response structures
          const docs = response.docs || response.tasks || [];
          pageInfo.tasks = [...pageInfo.tasks, ...docs];
          pageInfo.hasNext = response.hasNextPage || false;
          pageInfo.page++;
        }),
        catchError(() => {
          return of([]);
        }),
        takeUntil(this.destroy$),
      )
      .subscribe();
  }

  private getTasksByStatusObservable(
    status: TaskStatus,
    page: number,
    limit: number,
  ): Observable<any> {
    try {
      switch (this.activeTab) {
        case 'assigned':
          return this.taskService.getMyTasksByStatus(
            status,
            page,
            limit,
            this.currentFilters,
          );

        case 'watching':
          return this.taskService.getWatchedTasksByStatus(
            status,
            page,
            limit,
            this.currentFilters,
          );

        case 'all':
          return this.taskService.getTasksByStatus(
            status,
            page,
            limit,
            this.currentFilters,
          );

        default:
          return this.taskService.getTasksByStatus(
            status,
            page,
            limit,
            this.currentFilters,
          );
      }
    } catch (error) {
      return of({ docs: [], hasNextPage: false });
    }
  }

  switchTab(tab: 'assigned' | 'watching' | 'all'): void {
    this.activeTab = tab;
    this.error = null;
    this.currentFilters={};
    this.resetPagination();
    this.loadAllTaskStatuses();
  }

  private resetPagination(): void {
    this.taskPages = {
      'To-Do': { tasks: [], page: 1, hasNext: true },
      'In-Progress': { tasks: [], page: 1, hasNext: true },
      Completed: { tasks: [], page: 1, hasNext: true },
    };
  }

  // Getter methods for the task board component
  get todoTasks(): TaskCard[] {
    return this.getTasksByStatus('To-Do');
  }

  get inProgressTasks(): TaskCard[] {
    return this.getTasksByStatus('In-Progress');
  }

  get completedTasks(): TaskCard[] {
    return this.getTasksByStatus('Completed');
  }

  getTasksByStatus(status: TaskStatus): TaskCard[] {
    // Only handle supported statuses
    if (!(status in this.taskPages)) {
      return [];
    }

    return this.taskPages[status as keyof typeof this.taskPages].tasks.filter(
      (task: TaskCard) =>
        !this.currentFilters.priority ||
        !this.currentFilters.priority.length ||
        this.currentFilters.priority.includes(task.priority || ''),
    );
  }

  onTaskStatusChanged(event: {
    taskId: string;
    newStatus: TaskStatus;
    previousStatus: TaskStatus;
  }): void {
    this.taskService
      .updateTaskStatus(event.taskId, event.newStatus)
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => {
          if (event.newStatus === 'To-Do') {
            this.toastr.info('Task cannot be updated to To-Do');
          } else {
            this.toastr.error('Failed to update task status');
          }

          return of(null);
        }),
      )
      .subscribe({
        next: (response) => {
          if (response !== null) {
            this.toastr.success('Task status updated');
            // Move task between arrays
            this.moveTaskBetweenArrays(
              event.taskId,
              event.previousStatus,
              event.newStatus,
            );
          }
        },
      });
  }

  private moveTaskBetweenArrays(
    taskId: string,
    fromStatus: TaskStatus,
    toStatus: TaskStatus,
  ): void {
    // Find and remove task from source array
    let taskToMove: TaskCard | undefined;

    if (fromStatus in this.taskPages) {
      const fromPageInfo =
        this.taskPages[fromStatus as keyof typeof this.taskPages];
      const taskIndex = fromPageInfo.tasks.findIndex(
        (task) => task._id === taskId,
      );

      if (taskIndex !== -1) {
        taskToMove = fromPageInfo.tasks.splice(taskIndex, 1)[0];
      }
    }

    if (taskToMove && toStatus in this.taskPages) {
      taskToMove.status = toStatus;
      // Add to destination array
      this.taskPages[toStatus as keyof typeof this.taskPages].tasks.push(
        taskToMove,
      );
    }
  }

  onFiltersApplied(filters: TaskFilters): void {
    this.currentFilters = filters;
    this.resetPagination();
    this.loadAllTaskStatuses();
  }

  onLoadMoreRequested(event: { status: string; page: number }): void {
    this.loadTasksByStatus(event.status as TaskStatus);
  }

  getTabTitle(): string {
    switch (this.activeTab) {
      case 'assigned':
        return 'Assigned Tasks';
      case 'watching':
        return 'Watching Tasks';
      case 'all':
        return 'All Tasks';
      default:
        return 'Tasks';
    }
  }

  getTabSubtitle(): string {
    switch (this.activeTab) {
      case 'assigned':
        return 'Tasks assigned to you';
      case 'watching':
        return 'Tasks you are watching';
      case 'all':
        return 'All available tasks';
      default:
        return '';
    }
  }

  get hasError(): boolean {
    return !!this.error;
  }

  refreshAllTasks(): void {
    this.resetPagination();
    this.loadAllTaskStatuses();
  }
}
