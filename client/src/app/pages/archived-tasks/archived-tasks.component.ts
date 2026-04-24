import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskModalComponent } from '../../features/tasks/components/task-modal/task-modal.component';
import { TaskService } from '../../core/services/api-services/task.service';
import { Task, TaskFilters } from '../../core/models/task.model';
import { Subject, takeUntil, of } from 'rxjs';
import { Store, Select } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { Observable } from 'rxjs';
import { LoaderService } from '../../core/services/loading.service';

@Component({
  selector: 'app-archived-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskModalComponent],
  templateUrl: './archived-tasks.component.html',
  styleUrls: ['./archived-tasks.component.scss'],
})
export class ArchivedTasksComponent implements OnInit, OnDestroy {
  @Select(AuthState.user) user$!: Observable<any>;
  @Select(AuthState.role) userRole$!: Observable<string>;

  // User and role
  user: any = {};
  userRole: string = '';

  archivedTasks: Task[] = [];
  error: string | null = null;

  // Pagination
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;

  // Search and filters
  searchTerm: string = '';
  filters: TaskFilters = {
    priority: [],
    userIds: [],
    departmentIds: [],
    searchTerm: '',
  };

  // Modal
  selectedTask: Task | null = null;
  isModalOpen: boolean = false;

  // Loading states
  isLocalLoading = false;
  isGlobalLoading = false;

  private destroy$ = new Subject<void>();

  constructor(
    private taskService: TaskService,
    private loadingService: LoaderService
  ) {}

  ngOnInit(): void {
    this.setupLoadingSubscriptions();
    this.loadUser();
    this.loadArchivedTasks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupLoadingSubscriptions(): void {
    this.loadingService.isLocalLoading$
      .pipe(takeUntil(this.destroy$))
      .subscribe((loading) => {
        this.isLocalLoading = loading;
      });
    
    this.loadingService.isLoading$
      .pipe(takeUntil(this.destroy$))
      .subscribe((loading) => {
        this.isGlobalLoading = loading;
      });
  }

  private loadUser(): void {
    this.user$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      if (user) {
        this.user = user;
        this.userRole = user.role || '';
        console.log('User loaded from AuthState:', this.user);
      } else {
        this.user = {};
        this.userRole = '';
      }
    });
  }

  loadArchivedTasks() {
    this.getArchivedTasks();
  }

  getArchivedTasks() {
    this.taskService
      .getArchivedTasks(this.currentPage, this.itemsPerPage, this.filters)
      .subscribe({
        next: (response) => {
          this.processResponse(response);
        },
        error: (error) => {
          this.handleError(error);
        },
      });
  }

  private processResponse(response: any) {
    if (response) {
      this.archivedTasks = response.docs;
    } else {
      this.archivedTasks = [];
    }
    console.log('Archived tasks loaded:', this.archivedTasks.length);
  }

  private handleError(error: any) {
    this.error = 'Failed to load archived tasks';
    console.error('Error fetching archived tasks:', error);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.loadArchivedTasks();
  }

  onSearch() {
    this.filters.searchTerm = this.searchTerm;
    this.currentPage = 1;
    this.loadArchivedTasks();
  }

  clearSearch() {
    this.searchTerm = '';
    this.filters.searchTerm = '';
    this.loadArchivedTasks();
  }

  openTaskModal(task: Task) {
    this.selectedTask = task;
    this.isModalOpen = true;
  }

  closeTaskModal() {
    this.isModalOpen = false;
    this.selectedTask = null;
  }

  getPriorityClass(priority: string): string {
    switch (priority.toLowerCase()) {
      case 'critical':
        return 'priority-critical';
      case 'high':
        return 'priority-high';
      case 'medium':
        return 'priority-medium';
      case 'low':
        return 'priority-low';
      default:
        return 'priority-medium';
    }
  }

  formatDate(date: Date | string | undefined): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
}
