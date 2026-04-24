import {
  Component,
  OnInit,
  OnDestroy,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Department, Task } from '../../core/models/task.model';
import { User } from '../../core/models/user.model';
import { DropdownOption, AppModalResult } from '../../core/models/shared.model';
import {
  Subject,
  debounceTime,
  distinctUntilChanged,
  takeUntil,
  map,
  Observable,
} from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  FormControl,
} from '@angular/forms';
import { PrimaryButtonComponent } from '../../shared/components/buttons/primary-button/primary-button.component';
import { DepartmentService } from '../../core/services/api-services/department.service';
import { CreateTaskModalComponent } from '../../features/tasks/components/create-task-modal/create-task-modal.component';
import { FileUploadComponent } from '../../features/tasks/components/file-upload/file-upload.component';
import { Store, Select } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';
import { UserService } from '../../core/services/api-services/user.service';
import { TaskService } from '../../core/services/api-services/task.service';
import { DropdownComponent } from '../../shared/components/dropdown/dropdown.component';
import { SecondaryButtonComponent } from '../../shared/components/buttons/secondary-button/secondary-button.component';
import { Router } from '@angular/router';
import { LoaderService } from '../../core/services/loading.service';
import { AppModalService } from '../../core/services/app-modal.service';

@Component({
  selector: 'app-dashboard',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PrimaryButtonComponent,
    CreateTaskModalComponent,
    FileUploadComponent,
    DropdownComponent,
    SecondaryButtonComponent
],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class DashboardComponent implements OnInit, OnDestroy {
  @Select(AuthState.user) user$!: Observable<User>;
  @Select(AuthState.role) userRole$!: Observable<string>;

  // User role management
  userRole: 'HR_HEAD' | 'HR_MANAGER' | null = null;
  private destroy$ = new Subject<void>();

  // Task management
  tasks: Task[] = [];
  users: User[] = [];
  departments: Department[] = [];
  selectedTasks: string[] = [];
  selectedWatchers: string[] = [];

  // Task creation
  isCreateTaskModalOpen = false;

  // Search and pagination
  taskSearchControl = new FormControl('');
  currentTaskPage = 1;
  taskPageSize = 10;
  hasMoreTasks = true;

  // Task form and selection
  taskForm: FormGroup;
  selectedTask: Task | null = null;
  selectedAssignee: string | null = null;

  // File attachments
  uploadedFileUrls: string[] = [];

  // Dropdown options
  assigneeOptions: DropdownOption[] = [];
  watcherOptions: DropdownOption[] = [];
  
  // Loading states
  isLocalLoading = false;
  isGlobalLoading = false;

  constructor(
    private taskService: TaskService,
    private userService: UserService,
    private toastr: ToastrService,
    private departmentService: DepartmentService,
    private fb: FormBuilder,
    private store: Store,
    private router: Router,
    private loadingService: LoaderService,
    private appModalService: AppModalService
  ) {
    // Subscribe to loading states
    this.loadingService.isLocalLoading$.pipe(takeUntil(this.destroy$)).subscribe((loading) => {
      this.isLocalLoading = loading;
    });
    
    this.loadingService.isLoading$.pipe(takeUntil(this.destroy$)).subscribe((loading) => {
      this.isGlobalLoading = loading;
    });

    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      insightSummary: ['', Validators.required],
      departmentId: ['', Validators.required],
      priority: ['normal', Validators.required],
      dueDate: [''],
      assignee: ['', Validators.required],
      watchers: [[]],
    });
  }

  ngOnInit() {
    this.getUserRole();
    this.taskSearchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((value) => {
        this.currentTaskPage = 1;
        this.tasks = [];
        this.loadTasks(value || '');
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private getUserRole() {
    this.store
      .select(AuthState.user)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.userRole = user?.role as 'HR_HEAD' | 'HR_MANAGER';
          if (this.userRole === 'HR_HEAD') {
            this.initializeHrHeadDashboard();
          } else {
            // HR_MANAGER users should not reach here due to route guards
            // If they do, redirect to error page
            this.router.navigate(['/error/403']);
          }
        },
        error: (error) => {
          this.toastr.error('Error getting user role');
          this.router.navigate(['/error/500']);
        },
      });
  }

  // HR_HEAD Dashboard Methods
  private initializeHrHeadDashboard() {
    this.loadTasks('');
    this.loadUsers();
    this.loadDepartments();
  }

  loadTasks(searchTerm: string) {
    this.taskService
      .getUnAssignedTasks(this.currentTaskPage, this.taskPageSize, {
        searchTerm,
      })
      .subscribe({
        next: (data) => {
          if (this.currentTaskPage === 1) {
            this.tasks = data.docs as Task[];
          } else {
            this.tasks = [...this.tasks, ...data.docs] as Task[];
          }
          this.hasMoreTasks = data.docs.length === this.taskPageSize;
        },
        error: () => {
          this.toastr.error('Error loading tasks');
        },
      });
  }

  onTaskScroll(event: Event) {
    const element = event.target as HTMLElement;
    const atBottom =
      element.scrollHeight - element.scrollTop === element.clientHeight;

    if (atBottom && this.hasMoreTasks) {
      this.currentTaskPage++;
      this.loadTasks(this.taskSearchControl.value || '');
    }
  }

  loadUsers(searchTerm: string = '') {
    this.userService
      .getUsers(1, 50, searchTerm)
      .pipe(
        map((data) =>
          data.docs.map((t: User) => ({
            name: `${t.firstName} ${t.lastName}`,
            image: t.img ? t.img : 'assets/images/images.jpeg',
            ...t,
          })),
        ),
      )
      .subscribe({
        next: (users) => {
          this.users = users;
          this.prepareDropdownOptions();
        },
        error: () => {
          this.toastr.error('Error loading users');
        },
      });
  }

  loadDepartments(searchTerm: string = '') {
    this.departmentService
      .getDepartments(1, 50, searchTerm)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.departments = response.docs as Department[];
        },
        error: () => {
          this.toastr.error('Error loading departments');
        },
      });
  }

  openCreateTaskModal() {
    this.isCreateTaskModalOpen = true;
  }

  closeCreateTaskModal() {
    this.isCreateTaskModalOpen = false;
  }

  handleTaskCreated(task: any) {
    this.currentTaskPage = 1;
    this.tasks = [];
    this.loadTasks('');
    this.toastr.success('Task created successfully');
  }

  // Handle file upload events
  onFilesUploaded(fileUrls: string[]) {
    this.uploadedFileUrls = fileUrls;
  }

  onFilesChanged(files: File[]) {
    // File change handler
  }

  onUploadError(error: string) {
    this.toastr.error(`Upload error: ${error}`);
  }

  // Handle existing attachment removal
  onAttachmentRemoved(attachmentId: string) {
    if (this.selectedTask && this.selectedTask.attachments) {
      this.selectedTask.attachments = this.selectedTask.attachments.filter(
        (attachment: any) => attachment._id !== attachmentId,
      );
    }
  }

  // Update assignTasks method to include uploaded files
  assignTasks() {
    if (!this.taskForm.valid) {
      this.toastr.error('Please fill all required fields');
      return;
    }

    const formValue = this.taskForm.value;

    if (!this.selectedTask) {
      this.toastr.error('No task selected');
      return;
    }

    const payload = {
      title: formValue.title,
      insightSummary: formValue.insightSummary,
      departmentId: formValue.departmentId,
      assigneeId: formValue.assignee,
      status: 'To-Do',
      priority: formValue.priority,
      attachments: this.uploadedFileUrls,
      addWatchers: formValue.watchers || [],
    };

    this.taskService.assignTask(this.selectedTask._id, payload).subscribe({
      next: () => {
        this.toastr.success('Task assigned successfully', 'Success', {
          positionClass: 'toast-top-center',
        });

        // Reset selections and form
        this.selectedTasks = [];
        this.selectedTask = null;
        this.selectedAssignee = null;
        this.selectedWatchers = [];
        this.uploadedFileUrls = [];

        this.taskForm.reset({
          title: '',
          insightSummary: '',
          departmentId: '',
          priority: 'normal',
          dueDate: '',
          assignee: '',
          watchers: [],
        });

        // Reset pagination and task list
        this.currentTaskPage = 1;
        this.tasks = [];
        // Refetch unassigned tasks
        this.loadTasks('');
      },
      error: () => {
        this.toastr.error('Error assigning task');
      },
    });
  }

  deleteSelectedTask() {
    if (!this.selectedTask) {
      this.toastr.error('No task selected');
      return;
    }
    
    this.appModalService
      .open({
        title: 'Delete Task',
        message: 'Are you sure you want to delete this task? This action cannot be undone.',
        itemName: this.selectedTask.title,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        iconType: 'danger',
      })
      .subscribe((result: AppModalResult) => {
        if (result.confirmed) {
          this.taskService.deleteTask(this.selectedTask!._id).subscribe({
            next: () => {
              this.toastr.success('Task deleted successfully', 'Success', {
                positionClass: 'toast-top-center',
              });

              // Reset selections and form
              this.selectedTasks = [];
              this.selectedTask = null;
              this.selectedAssignee = null;
              this.selectedWatchers = [];
              this.uploadedFileUrls = [];
              
              this.taskForm.reset({
                title: '',
                insightSummary: '',
                departmentId: '',
                priority: 'normal',
                dueDate: '',
                assignee: '',
                watchers: [],
              });

              // Reset pagination and reload tasks
              this.currentTaskPage = 1;
              this.tasks = [];
              this.loadTasks('');
            },
            error: (error) => {
              console.error('Error deleting task:', error);
              this.toastr.error('Failed to delete task', 'Error');
            },
          });
        }
      });
  }

  // Utility Methods
  getPriorityColor(priority: string): string {
    switch (priority) {
      case 'critical':
        return '#dc2626';
      case 'high':
        return '#ea580c';
      case 'medium':
        return '#ca8a04';
      case 'low':
        return '#16a34a';
      default:
        return '#64748b';
    }
  }

  trackByTaskId(index: number, task: Task): string {
    return task._id;
  }

  trackByUserId(index: number, user: User): string {
    return user._id;
  }

  toggleTaskSelection(taskId: string) {
    const index = this.selectedTasks.indexOf(taskId);
    if (index === -1) {
      this.selectedTasks = [taskId]; // single selection for detail view
      this.loadSelectedTaskDetails(taskId);
    } else {
      this.selectedTasks = [];
      this.selectedTask = null;
      this.taskForm.reset({
        title: '',
        insightSummary: '',
        departmentId: '',
        priority: 'normal',
        dueDate: '',
        assignee: '',
        watchers: [],
      });
    }
  }

  loadSelectedTaskDetails(taskId: string) {
    const task = this.tasks.find((t) => t._id === taskId);
    if (task) {
      this.selectedTask = task;
      this.uploadedFileUrls = []; // Reset attachments when selecting new task

      this.taskForm.patchValue({
        title: task.title || '',
        insightSummary: task.insightSummary || '',
        departmentId: task.departmentId || '',
        priority: task.priority || 'low',
        assignee: this.selectedAssignee || '',
        watchers: this.selectedWatchers || [],
      });
    }
  }

  getUserName(user: User) {
    return `${user.firstName} ${user.lastName}`;
  }

  getDepartmentName(departmentId: string): string {
    const department = this.departments.find((d) => d._id === departmentId);
    return department ? department.name : 'Unknown Department';
  }

  /**
   * Prepare dropdown options from user data
   */
  prepareDropdownOptions(): void {
    if (!this.users || this.users.length === 0) {
      return;
    }

    // Map users to dropdown options format
    this.assigneeOptions = this.users.map((user) => ({
      id: user._id || '',
      label: this.getUserName(user),
      data: user,
    }));

    // Use the same options for watchers
    this.watcherOptions = [...this.assigneeOptions];
  }

  /**
   * Handle assignee selection from dropdown
   */
  onAssigneeChange(selectedValue: string | string[]): void {
    // For single select, we expect a string
    if (typeof selectedValue === 'string') {
      this.selectedAssignee = selectedValue;
    }
  }

  /**
   * Handle watchers selection from dropdown
   */
  onWatchersChange(selectedValues: string | string[]): void {
    // For multi-select, we expect an array of strings
    if (Array.isArray(selectedValues)) {
      this.selectedWatchers = selectedValues;
    }
  }

  // Add missing getFileName method
  getFileName(url: string): string {
    if (!url) return '';
    const parts = url.split('/');
    return parts[parts.length - 1] || 'Unknown File';
  }
}
