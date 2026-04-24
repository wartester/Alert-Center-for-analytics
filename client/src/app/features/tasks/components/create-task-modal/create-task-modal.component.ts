import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  TaskService,
  DepartmentService,
} from '../../../../core/services/index';
import { Department, TaskPriority } from '../../../../core/models/task.model';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-create-task-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './create-task-modal.component.html',
  styleUrls: ['./create-task-modal.component.scss'],
})
export class CreateTaskModalComponent implements OnInit {
  @Input() isOpen = false;
  @Input() userRole: string | null = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() taskCreated = new EventEmitter<any>();

  taskForm: FormGroup;
  departments: Department[] = [];
  isSubmitting = false;
  attachments: File[] = [];
  maxFileSize = 5 * 1024 * 1024; // 5MB limit

  priorities: { value: TaskPriority; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'critical', label: 'Critical' },
  ];

  constructor(
    private fb: FormBuilder,
    private taskService: TaskService,
    private departmentService: DepartmentService,
    private toastr: ToastrService,
  ) {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(1)]],
      insightSummary: ['', Validators.required],
      departmentId: ['', Validators.required],
      priority: ['low', Validators.required],
      dueDate: [''],
    });
  }

  ngOnInit(): void {
    this.loadDepartments();
  }

  loadDepartments(searchTerm: string = ''): void {
    this.departmentService.getDepartments(1, 100, searchTerm).subscribe({
      next: (response) => {
        this.departments = (response.docs as Department[]) || [];
      },
      error: () => {
        this.toastr.error('Error loading departments');
      },
    });
  }

  close(): void {
    this.resetForm();
    this.closeModal.emit();
  }

  async createTask(): Promise<void> {
    if (this.taskForm.invalid) {
      this.markFormGroupTouched(this.taskForm);
this.toastr.error('Please fill all required fields');
this.toastr.error('Please fill all required fields');
      this.toastr.error('Please fill all required fields');
      return;
    }

    this.isSubmitting = true;
    const formData = this.taskForm.value;

    try {
      // Create the task data object
      const taskData = {
        title: formData.title,
        insightSummary: formData.insightSummary,
        departmentId: formData.departmentId,
        priority: formData.priority,
        dueDate: formData.dueDate || undefined,
      };

      // If there are attachments, handle them
      if (this.attachments.length > 0) {
        // Here you would typically upload attachments to your server
        // and get back file URLs to add to taskData.attachments
        // This depends on your backend implementation
      }

      const response = await this.taskService.createTask(taskData).toPromise();
      this.toastr.success('Task created successfully');
      this.taskCreated.emit(response);
      this.resetForm();
      this.closeModal.emit();
    } catch (error) {
      this.toastr.error('Error creating task');
      console.error('Error creating task:', error);
    } finally {
      this.isSubmitting = false;
    }
  }

  resetForm(): void {
    this.taskForm.reset({
      title: '',
      insightSummary: '',
      departmentId: '',
      priority: 'low',
      dueDate: '',
    });
    this.attachments = [];
  }
  // Helper method to mark all controls in a form group as touched
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach((control) => {
      control.markAsTouched();

      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }
}
