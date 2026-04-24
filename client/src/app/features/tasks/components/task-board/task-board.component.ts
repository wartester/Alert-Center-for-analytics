import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { Router } from '@angular/router';
import {
  CdkDragDrop,
  DragDropModule,
  transferArrayItem,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { TaskModalComponent } from '../task-modal/task-modal.component';
import { TaskCardComponent } from '../task-card/task-card.component';
import { FormsModule, ReactiveFormsModule, FormControl } from '@angular/forms';
import { SecondaryButtonComponent } from '../../../../shared/components/buttons/secondary-button/secondary-button.component';
import { PrimaryButtonComponent } from '../../../../shared/components/buttons/primary-button/primary-button.component';
import { DropdownComponent } from "../../../../shared/components/dropdown/dropdown.component";
import { LoaderComponent } from '../../../../shared/components/loader/loader.component';
import { LoaderService } from '../../../../core/services/loading.service';
import { ToastrService } from 'ngx-toastr';
import {
  TaskCard,
  Task,
  TaskStatus,
  User,
  Department,
  TaskFilters,
  KanbanColumn,
  DropdownOption,
} from '../../../../core/models/index';

@Component({
  selector: 'app-task-board',
  standalone: true,
  imports: [
    CommonModule,
    DragDropModule,
    TaskModalComponent,
    TaskCardComponent,
    FormsModule,
    ReactiveFormsModule,
    SecondaryButtonComponent,
    PrimaryButtonComponent,
    DropdownComponent,
    LoaderComponent
],
  templateUrl: './task-board.component.html',
  styleUrl: './task-board.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export class TaskBoardComponent implements OnInit, OnDestroy, OnChanges {
  @Input() title: string = 'TaskCard Board';
  @Input() subTitle: string = 'TaskCard Board';
  @Input() todoTasks: TaskCard[] = [];
  @Input() inProgressTasks: TaskCard[] = [];
  @Input() completedTasks: TaskCard[] = [];
  @Input() loading: boolean = false;
  @Input() error: string | null = null;
  @Input() enableDragDrop: boolean = true;
  @Input() isHRHeadMode: boolean = false;
  @Input() customColumns?: Partial<KanbanColumn>[];
  @Input() availableUsers: User[] = [];
  @Input() availableDepartments: Department[] = [];

  // Simplified outputs - keeping only essential ones
  @Output() taskStatusChanged = new EventEmitter<{
    taskId: string;
    newStatus: TaskStatus;
    previousStatus: TaskStatus;
  }>();
  @Output() filtersApplied = new EventEmitter<TaskFilters>();
  @Output() loadMoreRequested = new EventEmitter<{
    status: string;
    page: number;
  }>();

  columns: KanbanColumn[] = [
    {
      id: 'To-Do',
      title: 'To Do',
      tasks: [],
      color: '#ffab00',
      page: 1,
      hasMore: true,
      loading: false,
    },
    {
      id: 'In-Progress',
      title: 'In Progress',
      tasks: [],
      color: '#ff8b00',
      limit: 5,
      page: 1,
      hasMore: true,
      loading: false,
    },
    {
      id: 'Completed',
      title: 'Done',
      tasks: [],
      color: '#36b37e',
      page: 1,
      hasMore: true,
      loading: false,
    },
  ];

  // Loading states
  isLocalLoading = false;
  isGlobalLoading = false;

  showFilterBar: boolean = false;
  filters: TaskFilters = {
    priority: [],
    userIds: [],
    departmentIds: [],
    searchTerm: '',
  };

  // Form controls for dropdowns
  priorityControl = new FormControl([]);
  usersControl = new FormControl([]);
  departmentsControl = new FormControl([]);

  // Dropdown options
  readonly priorityDropdownOptions: DropdownOption[] = [
    { id: 'critical', label: 'Critical' },
    { id: 'high', label: 'High' },
    { id: 'medium', label: 'Medium' },
    { id: 'low', label: 'Low' },
  ];
  
  userDropdownOptions: DropdownOption[] = [];
  departmentDropdownOptions: DropdownOption[] = [];

  selectedTask: TaskCard | null = null;
  isModalOpen: boolean = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private toastrService: ToastrService,
    private loadingService: LoaderService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.updateColumnTasks();
    this.setupDropdownOptions();
    this.setupLoadingSubscriptions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const taskChanges = ['todoTasks', 'inProgressTasks', 'completedTasks'];
    if (taskChanges.some(change => changes[change])) {
      this.updateColumnTasks();
    }
    
    if (changes['customColumns']?.currentValue) {
      this.initializeColumns();
    }
    
    if (changes['availableUsers'] || changes['availableDepartments']) {
      this.setupDropdownOptions();
    }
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

  private setupDropdownOptions(): void {
    this.userDropdownOptions = this.availableUsers.map((user) => ({
      id: user._id,
      label: user.fullName || `${user.firstName} ${user.lastName}`,
      data: user,
    }));

    this.departmentDropdownOptions = this.availableDepartments.map((dept) => ({
      id: dept._id,
      label: dept.name,
      data: dept,
    }));
  }

  private initializeColumns(): void {
    if (!this.customColumns) return;
    
    this.columns = this.columns.map((defaultCol) => {
      const customCol = this.customColumns?.find(col => col.id === defaultCol.id);
      return customCol ? { ...defaultCol, ...customCol } : defaultCol;
    });
  }

  private updateColumnTasks(): void {
    const taskMapping = {
      'To-Do': this.todoTasks,
      'In-Progress': this.inProgressTasks,
      'Completed': this.completedTasks
    };

    Object.entries(taskMapping).forEach(([columnId, tasks]) => {
      this.updateColumnTasksById(columnId as TaskStatus, tasks || []);
    });
  }

  private updateColumnTasksById(columnId: TaskStatus, tasks: TaskCard[]): void {
    const column = this.columns.find((col) => col.id === columnId);
    if (column) {
      column.tasks = column.page === 1 ? [...tasks] : [...column.tasks, ...tasks];
    }
  }

  onScroll(event: Event, column: KanbanColumn): void {
    const element = event.target as HTMLElement;
    const threshold = 5;
    const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= threshold;

    if (atBottom && column.page !== undefined) {
      column.loading = true;
      this.loadMoreRequested.emit({ status: column.id, page: column.page + 1 });
    }
  }

  // Simplified dropdown handlers
  onPrioritySelectionChange(selectedValues: string | string[]): void {
    this.filters.priority = Array.isArray(selectedValues) ? selectedValues : [selectedValues];
  }

  onUsersSelectionChange(selectedValues: string | string[]): void {
    this.filters.userIds = Array.isArray(selectedValues) ? selectedValues : [selectedValues];
  }

  onDepartmentsSelectionChange(selectedValues: string | string[]): void {
    this.filters.departmentIds = Array.isArray(selectedValues) ? selectedValues : [selectedValues];
  }

  hasActiveFilters(): boolean {
    return !!(this.filters.priority?.length || this.filters.userIds?.length || this.filters.departmentIds?.length);
  }

  getFilterSummary(): string {
    const filterCounts = [
      { count: this.filters.priority?.length || 0, label: 'priority', plural: 'priorities' },
      { count: this.filters.userIds?.length || 0, label: 'user', plural: 'users' },
      { count: this.filters.departmentIds?.length || 0, label: 'department', plural: 'departments' }
    ];

    const activeCounts = filterCounts
      .filter(filter => filter.count > 0)
      .map(filter => `${filter.count} ${filter.count > 1 ? filter.plural : filter.label}`);

    return activeCounts.length > 0 ? `Active filters: ${activeCounts.join(', ')}` : '';
  }

  applyFilters(): void {
    this.resetColumnsForNewFilters();
    this.showFilterBar = false;
    this.filtersApplied.emit(this.filters);
  }

  clearFilters(): void {
    this.filters = { priority: [], userIds: [], departmentIds: [], searchTerm: '' };
    this.resetFormControls();
    this.applyFilters();
  }

  private resetColumnsForNewFilters(): void {
    this.columns.forEach((column) => {
      column.page = 1;
      column.hasMore = true;
      column.tasks = [];
    });
  }

  private resetFormControls(): void {
    [this.priorityControl, this.usersControl, this.departmentsControl]
      .forEach(control => control.setValue([]));
  }

  openTaskModal(task: TaskCard): void {
    this.selectedTask = task;
    this.isModalOpen = true;
  }

  onModalClose(): void {
    this.isModalOpen = false;
    this.selectedTask = null;
  }

  // Direct navigation instead of event emission
  navigateArchivedTasks(): void {
    this.router.navigate(['/archived-tasks']);
  }

  onTaskDrop(event: CdkDragDrop<TaskCard[]>) {
    if (!this.enableDragDrop) {
      this.toastrService.warning('You are not permitted to change status.', 'Warning');
      return;
    }

    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const task = event.item.data as TaskCard;
      const newStatus = event.container.id as TaskStatus;
      const previousStatus = event.previousContainer.id as TaskStatus;

      // Use the existing taskStatusChanged event instead of separate taskDropped
      this.taskStatusChanged.emit({
        taskId: task._id,
        newStatus,
        previousStatus,
      });

      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );
    }
  }

  onTaskStatusChanged(event: any) {
    const { task, status: newStatus } = event;
    this.taskStatusChanged.emit({
      taskId: task._id,
      newStatus,
      previousStatus: task.status,
    });
  }

  trackByTaskId(index: number, task: TaskCard): string {
    return task._id;
  }
}
