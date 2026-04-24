import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnChanges,
  SimpleChanges,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  TaskService,
  UserService,
  DepartmentService,
} from '../../../../core/services/index';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import {
  Subject,
  debounceTime,
  distinctUntilChanged,
  takeUntil,
} from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { Store } from '@ngxs/store';
import { AuthState } from '../../../../store/auth/auth.state';
import {
  Task,
  TaskCard,
  TaskComment,
  Attachment,
  Department,
  User,
} from '../../../../core/models/index';

@Component({
  selector: 'app-task-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, FileUploadComponent],
  templateUrl: './task-modal.component.html',
  styleUrls: ['./task-modal.component.scss'],
})
export class TaskModalComponent implements OnInit, OnChanges, OnDestroy {
  @Input() task: Task | TaskCard | null = null;
  @Input() taskId: string = '';
  @Input() isOpen: boolean = false;
  @Input() isHRHeadMode: boolean = false;

  @Output() closeModal = new EventEmitter<void>();

  private internalTaskId: string = '';
  private fullTask: Task | null = null;

  // For new comment
  newCommentText: string = '';

  // GitHub-style comments pagination
  commentsPerPage: number = 5;
  currentCommentsPage: number = 1;
  totalComments: number = 0;
  displayedComments: TaskComment[] = [];
  isLoadingComments: boolean = false;
  hasMoreComments: boolean = false;

  // For watchers
  newWatcherEmail: string = '';
  watchers: any[] = [];

  // For attachments
  uploadedAttachmentUrls: string[] = [];

  // User role-based permissions
  currentUser: User | null = null;
  userRole: string = '';

  // User and departments lists
  usersList: User[] = [];
  departmentsList: Department[] = [];

  // Expose global objects for template
  Object = Object;
  Math = Math;

  // Reassign functionality
  isReassigning: boolean = false;
  reassignData = {
    newAssigneeId: '',
    reason: '',
  };

  // Chatbot
  showChatbot: boolean = false;

  // Watcher auto-suggestion properties
  watcherSearchTerm: string = '';
  showWatcherDropdown: boolean = false;
  suggestedWatchers: User[] = [];
  isLoadingWatchers: boolean = false;
  recentUsers: User[] = [];
  private watcherSearchSubject = new Subject<string>();

  // For auto-suggestion
  private destroy$ = new Subject<void>();

  // Three-dots menu and task actions modal
  showActionsMenu: boolean = false;
  showTaskActionsModal: boolean = false;
  currentAction: 'reassign' | 'revoke' | 'delete' | null = null;
  deleteConfirmationText: string = '';

  // Description truncation
  showFullDescription: boolean = false;
  private readonly maxDescriptionLines = 3;

  constructor(
    private taskService: TaskService,
    private userService: UserService,
    private departmentService: DepartmentService,
    private toastrService: ToastrService,
    private store: Store,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.internalTaskId = this.taskId || this.task?._id || '';
    this.loadCurrentUser();
    this.loadWatchers();
    this.loadUsers();
    this.loadDepartments();
    this.setupWatcherSearch();
    this.initializeComments();
    console.log(
      'TaskModalComponent initialized with task:',
      this.task,
      this.watchers,
    );
   
    console.log(this.internalTaskId);
    this.reloadTask();
  }

  private reloadTask(): void {
    if (this.internalTaskId) {
      this.taskService.getTaskById(this.internalTaskId).subscribe({
        next: (task) => {
          this.fullTask = task;
          this.loadWatchers();
          this.initializeComments();
          this.isLoadingComments = false; 
        },
        error: (err) => {
          console.error('Error reloading task:', err);
          this.isLoadingComments = false;
        },
      });
    }
  }

  private loadCurrentUser(): void {
    this.store
      .select(AuthState.user)
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        if (user) {
          this.currentUser = user;
          this.userRole = user.role || '';
          console.log('Current user role:', this.userRole);
        } else {
          this.currentUser = null;
          this.userRole = '';
        }
      });
  }

  private loadWatchers(): void {
    if (this.internalTaskId) {
      this.taskService.getWatchersByTaskId(this.internalTaskId).subscribe((data) => {
        this.watchers = data;
      });
    }
  }

  private loadUsers(): void {
    this.userService.getUsers().subscribe({
      next: (data) => {
        this.usersList = data.docs || [];
      },
      error: (err) => {
        console.error('Error loading users:', err);
      },
    });
  }

  private loadDepartments(): void {
    this.departmentService.getDepartments().subscribe({
      next: (data) => {
        this.departmentsList = data.docs as Department[];
        console.log('Departments loaded:', this.departmentsList);
      },
      error: (err) => {
        console.error('Error loading departments:', err);
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['task'] && this.task) {
      this.internalTaskId = this.task._id;
      this.reloadTask();
    }
    if (changes['taskId'] && this.taskId) {
      this.internalTaskId = this.taskId;
      this.reloadTask();
    }
    if (changes['isOpen'] && this.isOpen) {
      this.resetForm();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get displayTask(): Task | null {
    return this.fullTask;
  }

  private resetForm(): void {
    this.isReassigning = false;
    this.reassignData = { newAssigneeId: '', reason: '' };
    this.newCommentText = '';
    this.newWatcherEmail = '';
    this.watcherSearchTerm = '';
    this.showWatcherDropdown = false;
    this.showActionsMenu = false;
    this.showTaskActionsModal = false;
    this.currentAction = null;
    this.deleteConfirmationText = '';
  }

  onClose(): void {
    this.resetForm();
    this.showChatbot = false;
    this.closeModal.emit();
  }

  onOverlayClick(event: MouseEvent): void {
    if (
      (event.target as HTMLElement).classList.contains('task-modal-overlay')
    ) {
      this.onClose();
    }
  }
  getUserImage(userId: string): string {
    if (!userId || !this.usersList || this.usersList.length === 0) {
      return 'assets/images/images.jpeg';
    }

    const user = this.usersList.find((u) => u._id === userId);
    return user?.img || 'assets/images/images.jpeg';
  }
  getUserName(userId: string | undefined): string {
    if (!userId || !this.usersList || this.usersList.length === 0) {
      return 'Unknown User';
    }

    const user = this.usersList.find((u) => u._id === userId);
    return user ? `${user.firstName} ${user.lastName}` : 'Unknown User';
  }

  // Reassign Task Functions
  startReassigning(): void {
    if (!this.isHRHeadMode) return;
    this.isReassigning = true;
  }

  cancelReassign(): void {
    this.isReassigning = false;
    this.reassignData = { newAssigneeId: '', reason: '' };
  }

  confirmReassign(): void {
    if (
      !this.isHRHeadMode ||
      !this.fullTask ||
      !this.reassignData.newAssigneeId ||
      !this.reassignData.reason.trim()
    ) {
      return;
    }

    // Remove app-modal usage, direct service call
    this.taskService
      .reassignTask(
        this.internalTaskId,
        this.reassignData.newAssigneeId,
        this.reassignData.reason,
        this.watchers.map((w) => w._id),
        [],
      )
      .subscribe({
        next: () => {
          this.toastrService.success('Task reassigned successfully');
          this.isReassigning = false;
          this.onClose();
        },
        error: (error) => {
          console.error('Error reassigning task:', error);
          this.toastrService.error('Failed to reassign task');
        },
      });
    this.cancelReassign();
  }

  // Revoke Task Function
  onRevokeTask(): void {
    if (!this.isHRHeadMode || !this.fullTask) return;

    console.log(this.fullTask);

    // Remove app-modal usage, direct service call
    this.taskService
      .revokeTask(this.internalTaskId, 'Revoke by HR Head')
      .subscribe({
        next: () => {
          this.toastrService.success('Task revoked successfully');
          this.onClose();
        },
        error: (error) => {
          console.error('Error revoking task:', error);
          this.toastrService.error('Failed to revoke task');
        },
      });
  }
  getDepartmentName(departmentId: string): string {
    if (
      !departmentId ||
      !this.departmentsList ||
      this.departmentsList.length === 0
    ) {
      return 'Unknown Department';
    }

    const department = this.departmentsList.find(
      (dept) => dept._id === departmentId,
    );
    return department?.name || 'Unknown Department';
  }

  addComment(): void {
    if (!this.newCommentText.trim() || !this.internalTaskId) return;

    this.isLoadingComments = true;

    this.userService
      .addcomment(this.internalTaskId, this.newCommentText.trim())
      .subscribe({
        next: (response) => {
          this.toastrService.success('Comment added successfully');
          console.log('Comment added successfully:', response);

          // Clear the comment input
          this.newCommentText = '';

          // Reload the task to get updated comments
          this.reloadTask();
        },
        error: (error) => {
          console.error('Error adding comment:', error);
          this.toastrService.error('Failed to add comment. Please try again.');
          this.isLoadingComments = false;
        },
      });
  }

  removeComment(index: number): void {
    if (!this.isHRHeadMode || !this.displayTask?.comments) return;

    const comment = this.displayTask.comments[index];
    // In a real application, you would call a service to delete the comment
  }

  onAttachmentsUploaded(fileUrls: string[]) {
    this.uploadedAttachmentUrls = fileUrls;
    console.log('Attachments uploaded:', fileUrls);

    // Handle attachment upload logic here
    if (this.fullTask) {
      if (!this.fullTask.attachments) {
        this.fullTask.attachments = [];
      }

      const newAttachments: Attachment[] = fileUrls.map((url) => ({
        _id: `attachment-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 9)}`,
        fileKey: url,
        fileName: url.split('/').pop() || 'Unknown file',
        fileType: url.split('.').pop()?.toLowerCase() || 'unknown',
        uploadedBy: this.currentUser?.EID || 'unknown-user',
        uploadedAt: new Date().toISOString(),
      }));

      this.fullTask.attachments.push(...newAttachments);
    }
  }

  onAttachmentFilesChanged(files: File[]) {
    console.log('Attachment files changed:', files);
  }

  onAttachmentUploadError(error: string) {
    console.error('Attachment upload error:', error);
  }

  removeAttachment(index: number): void {
    if (this.fullTask && this.fullTask.attachments) {
      this.fullTask.attachments.splice(index, 1);
    }
  }

  addWatcherToTask(): void {
    if (this.newWatcherEmail.trim() && this.isHRHeadMode && this.internalTaskId) {
      // Find the user by email to get their ID
      const user = this.usersList.find(
        (u) => u.email === this.newWatcherEmail.trim(),
      );
      if (user) {
        this.taskService.addWatcherToTask(this.internalTaskId, user._id).subscribe({
          next: () => {
            this.toastrService.success('Watcher added successfully');
            this.loadWatchers(); // Reload watchers list
            this.newWatcherEmail = '';
          },
          error: (error) => {
            console.error('Error adding watcher:', error);
            this.toastrService.error('Failed to add watcher');
          },
        });
      } else {
        this.toastrService.error('User not found with this email');
      }
    }
  }

  removeWatcher(index: number): void {
    if (this.isHRHeadMode && this.internalTaskId) {
      this.taskService
        .removeWatcherFromTask(this.internalTaskId, this.watchers[index]._id)
        .subscribe({
          next: () => {
            this.toastrService.success('Watcher removed successfully');
            this.loadWatchers(); // Reload watchers list to reflect changes
          },
          error: (error) => {
            console.error('Error removing watcher:', error);
            this.toastrService.error('Failed to remove watcher');
          },
        });
      console.log('Removing watcher at index:', index);
    }
  }

  getPriorityClass(priority: string | undefined): string {
    if (!priority) return '';
    return `priority-${priority.toLowerCase().replace(/\s+/g, '-')}`;
  }

  getStatusClass(status: string | undefined): string {
    if (!status) return '';
    return `status-${status.toLowerCase().replace(/\s+/g, '-')}`;
  }

  getStatusStepClass(status: string): string {
    if (!this.displayTask) return '';

    const currentStatus = this.displayTask.status;
    const statusOrder = [
      'new',
      'To-Do',
      'In-Progress',
      'Completed',
      'Archived',
    ];
    const currentIndex = statusOrder.indexOf(currentStatus);
    const stepIndex = statusOrder.indexOf(status);

    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return '';
  }

  getStatusDate(status: string): string | null {
    if (!this.displayTask) return null;

    switch (status) {
      case 'new':
        return this.formatDate(this.displayTask.createdAt);
      case 'To-Do':
        return this.displayTask.toDoAt
          ? this.formatDate(this.displayTask.toDoAt)
          : null;
      case 'In-Progress':
        return this.displayTask.inProgressAt
          ? this.formatDate(this.displayTask.inProgressAt)
          : null;
      case 'Completed':
        return this.displayTask.completedAt
          ? this.formatDate(this.displayTask.completedAt)
          : null;
      case 'Archived':
        return this.displayTask.isArchived && this.displayTask.lastUpdatedAt
          ? this.formatDate(this.displayTask.lastUpdatedAt)
          : null;
      default:
        return null;
    }
  }

  private formatDate(date: Date): string {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  // Watcher auto-suggestion methods
  onWatcherSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    const searchTerm = target.value;
    this.watcherSearchTerm = searchTerm;

    if (searchTerm.length >= 2) {
      this.isLoadingWatchers = true;
      this.watcherSearchSubject.next(searchTerm);
    } else {
      this.suggestedWatchers = [];
      this.showWatcherDropdown = false;
      this.isLoadingWatchers = false;
    }
  }

  private setupWatcherSearch(): void {
    this.watcherSearchSubject
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((searchTerm) => {
        this.searchUsers(searchTerm);
      });
  }

  private searchUsers(searchTerm: string): void {
    // Mock search functionality - replace with actual service call
    const filteredUsers = this.usersList.filter(
      (user) =>
        user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    this.suggestedWatchers = filteredUsers.filter(
      (user: User) => !this.isUserAlreadyWatcher(user._id || user.EID),
    );
    this.isLoadingWatchers = false;
    this.showWatcherDropdown = true;
  }

  selectWatcherFromDropdown(user: User): void {
    if (!this.isUserAlreadyWatcher(user._id || user.EID) && this.internalTaskId) {
      this.taskService.addWatcherToTask(this.internalTaskId, user._id).subscribe({
        next: () => {
          this.toastrService.success('Watcher added successfully');
        },
        error: (error) => {
          console.error('Error adding watcher:', error);
          this.toastrService.error('Failed to add watcher');
        },
      });
      this.watchers.push({
        _id: user._id || user.EID,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        image: user.img,
        role: user.role,
        departmentName: this.getDepartmentName(user.departmentId),
      });

      this.watcherSearchTerm = '';
      this.showWatcherDropdown = false;
      this.suggestedWatchers = [];

      if (
        !this.recentUsers.find(
          (u) => (u._id || u.EID) === (user._id || user.EID),
        )
      ) {
        this.recentUsers.unshift(user);
        if (this.recentUsers.length > 5) {
          this.recentUsers = this.recentUsers.slice(0, 5);
        }
      }
    }
  }

  isUserAlreadyWatcher(userId: string): boolean {
    return this.watchers.some(
      (watcher) => watcher._id === userId || watcher.EID === userId,
    );
  }

  onWatcherInputBlur(): void {
    setTimeout(() => {
      this.showWatcherDropdown = false;
    }, 200);
  }

  // GitHub-style comments pagination methods
  initializeComments(): void {
    if (this.displayTask?.comments) {
      this.totalComments = this.displayTask.comments.length;
      this.currentCommentsPage = 1;
      this.displayedComments = [...this.displayTask.comments.reverse()]; // Create a copy to avoid reference issues
      this.hasMoreComments = false;
      this.isLoadingComments = false;
      console.log(
        'Comments initialized:',
        this.displayedComments.length,
        'total:',
        this.totalComments,
      );
    } else {
      // Reset everything if no comments
      this.totalComments = 0;
      this.currentCommentsPage = 1;
      this.displayedComments = [];
      this.hasMoreComments = false;
      this.isLoadingComments = false;
      console.log('No comments found, resetting display');
    }
  }

  loadMoreComments(reset: boolean = false): void {
    if (!this.displayTask?.comments) return;

    this.isLoadingComments = true;

    if (reset) {
      this.currentCommentsPage = 1;
      this.displayedComments = [];
    }

    // Simulate loading delay for UX
    setTimeout(() => {
      const startIndex = (this.currentCommentsPage - 1) * this.commentsPerPage;
      const endIndex = startIndex + this.commentsPerPage;

      const newComments = this.displayTask!.comments!.slice(
        startIndex,
        endIndex,
      );

      if (reset) {
        this.displayedComments = newComments;
      } else {
        this.displayedComments = [...this.displayedComments, ...newComments];
      }

      this.hasMoreComments = endIndex < this.totalComments;
      this.currentCommentsPage++;
      this.isLoadingComments = false;
    }, 300);
  }

  // Event handlers for comment input focus/blur
  onCommentInputFocus(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    if (target) {
      target.classList.add('focused');
    }
  }

  onCommentInputBlur(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    if (target) {
      target.classList.remove('focused');
    }
  }

  addCommentReaction(commentId: string, reaction: string): void {
    // Implement reaction functionality
    console.log(`Adding reaction ${reaction} to comment ${commentId}`);
    // This would typically call a service to update the comment with the reaction
  }

  editComment(commentId: string): void {
    // Implement edit functionality
    console.log(`Editing comment ${commentId}`);
  }

  replyToComment(commentId: string): void {
    // Implement reply functionality
    console.log(`Replying to comment ${commentId}`);
  }

  // Three-dots menu methods
  toggleActionsMenu(event: Event): void {
    event.stopPropagation();
    this.showActionsMenu = !this.showActionsMenu;

    // Close menu when clicking outside
    if (this.showActionsMenu) {
      setTimeout(() => {
        document.addEventListener(
          'click',
          this.closeActionsMenuOnOutsideClick.bind(this),
          { once: true },
        );
      }, 0);
    }
  }

  private closeActionsMenuOnOutsideClick(): void {
    this.showActionsMenu = false;
  }

  openTaskActionsModal(action: 'reassign' | 'revoke' | 'delete'): void {
    this.currentAction = action;
    this.showTaskActionsModal = true;
    this.showActionsMenu = false;

    // Reset form data
    if (action === 'reassign') {
      this.reassignData = { newAssigneeId: '', reason: '' };
    }
    if (action === 'delete') {
      this.deleteConfirmationText = '';
    }
  }

  closeTaskActionsModal(event?: MouseEvent): void {
    if (
      event &&
      !(event.target as HTMLElement).classList.contains(
        'task-actions-modal-overlay',
      )
    ) {
      return;
    }

    this.showTaskActionsModal = false;
    this.currentAction = null;
    this.deleteConfirmationText = '';
    this.reassignData = { newAssigneeId: '', reason: '' };
  }

  getTaskActionTitle(): string {
    switch (this.currentAction) {
      case 'reassign':
        return 'Reassign Task';
      case 'revoke':
        return 'Revoke Task';
      case 'delete':
        return 'Delete Task';
      default:
        return 'Task Action';
    }
  }

  openChatbotPage(): void {
    if (this.internalTaskId) {
      this.router.navigate(['/chatbot', this.internalTaskId]);
    }
  }

  confirmTaskAction(): void {
    switch (this.currentAction) {
      case 'reassign':
        this.confirmReassign();
        break;
      case 'revoke':
        this.onRevokeTask();
        break;
      case 'delete':
        this.confirmDeleteTask();
        break;
    }
    this.closeTaskActionsModal();
  }

  private confirmDeleteTask(): void {
    if (this.internalTaskId) {
      if (!this.isHRHeadMode || !this.fullTask) return;

    console.log(this.fullTask);
    this.taskService
      .deleteTask(this.internalTaskId)
      .subscribe({
        next: () => {
          this.toastrService.success('Task Deleted successfully');
          this.onClose();
        },
        error: (error) => {
          console.error('Error Deleting task:', error);
          this.toastrService.error('Failed to delete task');
        },
      });
    }
  }

  // Description truncation methods
  isDescriptionLong(description: string | undefined): boolean {
    if (!description) return false;

    // Calculate approximate number of lines based on character count
    // Assuming average of 50 characters per line
    const averageCharsPerLine = 50;
    const estimatedLines = Math.ceil(description.length / averageCharsPerLine);

    return estimatedLines > this.maxDescriptionLines;
  }

  toggleDescription(): void {
    this.showFullDescription = !this.showFullDescription;
  }
}
