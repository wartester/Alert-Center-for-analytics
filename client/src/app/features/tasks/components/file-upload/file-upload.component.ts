import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { S3Service } from '../../../../core/services/api-services/s3.service';
import { ToastrService } from 'ngx-toastr';
import { AppModalService } from '../../../../core/services/app-modal.service';
import {
  UploadFile,
  UploadedFile,
  Attachment,
  User,
  AppModalResult,
} from '../../../../core/models/index';

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
})
export class FileUploadComponent implements OnInit {
  @Input() taskId: string = '';
  @Input() existingAttachments: Attachment[] = [];
  @Input() maxFiles: number = 5;
  @Input() maxFileSize: number = 10 * 1024 * 1024; // 10MB
  @Input() allowedTypes: string[] = [
    'image/*',
    'application/pdf',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx',
    '.txt',
  ];
  @Input() disabled: boolean = false;
  @Input() multiple: boolean = true;
  @Input() acceptedTypes: string = '*';
  @Input() placeholder: string = 'Click or drag files to upload';
  @Input() userIds: User[] = [];

  @Output() filesUploaded = new EventEmitter<string[]>();
  @Output() filesChanged = new EventEmitter<File[]>();
  @Output() uploadError = new EventEmitter<string>();
  @Output() attachmentsUpdated = new EventEmitter<Attachment[]>();
  @Output() attachmentRemoved = new EventEmitter<string>();

  uploadedFiles: UploadFile[] = [];
  isDragOver: boolean = false;

  constructor(
    private s3Service: S3Service,
    private toastr: ToastrService,
    private appModalService: AppModalService,
  ) {}

  ngOnInit(): void {}

  // File handling
  onFileSelect(event: Event) {
    const files = Array.from((event.target as HTMLInputElement).files || []);
    this.handleFiles(files);
    (event.target as HTMLInputElement).value = '';
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    if (!this.disabled) this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
    if (!this.disabled) {
      const files = Array.from(event.dataTransfer?.files || []);
      this.handleFiles(files);
    }
  }

  private handleFiles(files: File[]) {
    if (!files.length || !this.canUploadMore()) return;

    const validFiles = files.filter((file) => this.validateFile(file));
    if (!validFiles.length) return;

    const newUploads = validFiles.map((file) => ({
      file,
      progress: 0,
      status: 'uploading' as const,
    }));

    this.uploadedFiles.push(...newUploads);
    newUploads.forEach((upload) => this.uploadFile(upload));

    // Emit the files changed event with File[] array
    this.filesChanged.emit(validFiles);
  }

  private validateFile(file: File): boolean {
    if (file.size > this.maxFileSize) {
      this.toastr.error(
        ' ',
        `File too large can only upload up to ` +
          this.getFileSize(this.maxFileSize),
      );
      return false;
    }

    if (this.acceptedTypes !== '*') {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!this.acceptedTypes.includes(ext)) {
        this.toastr.error(`File type not allowed: ${ext}`);
        return false;
      }
    }
    return true;
  }

  private uploadFile(uploadFile: UploadFile) {
    this.s3Service.uploadFile(uploadFile.file, this.taskId).subscribe({
      next: (response) => {
        uploadFile.status = 'success';
        uploadFile.progress = 100;
        uploadFile.url = response.url;

        // Move to existing attachments
        const newAttachment: Attachment = {
          _id: response._id || Date.now().toString(),
          fileKey: response.fileKey,
          fileType: uploadFile.file.type,
          uploadedAt: new Date().toISOString(),
          fileName: uploadFile.file.name,
          fileUrl: response.url,
          uploadedBy: '',
        };

        this.existingAttachments.unshift(newAttachment);
        this.attachmentsUpdated.emit(this.existingAttachments);

        // Remove from uploads
        this.uploadedFiles = this.uploadedFiles.filter((f) => f !== uploadFile);

        this.toastr.success(`Uploaded: ${uploadFile.file.name}`);
        this.filesUploaded.emit([response.url]);
        this.filesChanged.emit(this.uploadedFiles.map((f) => f.file));
      },
      error: (error) => {
        uploadFile.status = 'error';
        uploadFile.error = error.message;
        this.toastr.error(`Upload failed: ${uploadFile.file.name}`);
        this.uploadError.emit(`Upload failed: ${uploadFile.file.name}`);
      },
    });

    this.simulateProgress(uploadFile);
  }

  private simulateProgress(upload: UploadFile) {
    const interval = setInterval(() => {
      if (upload.status !== 'uploading') {
        clearInterval(interval);
        return;
      }
      upload.progress = Math.min(95, upload.progress + Math.random() * 10);
    }, 200);
  }

  // Actions
  removeFile(index: number) {
    if (this.uploadedFiles[index].status === 'uploading') {
      this.toastr.info('Cannot remove uploading file');
      return;
    }
    this.uploadedFiles.splice(index, 1);
    this.filesChanged.emit(this.uploadedFiles.map((f) => f.file));
  }

  retryUpload(index: number) {
    const upload = this.uploadedFiles[index];
    if (upload.status === 'error') {
      upload.status = 'uploading';
      upload.progress = 0;
      upload.error = undefined;
      this.uploadFile(upload);
    }
  }

  removeAttachment(attachment: Attachment) {
    this.appModalService
      .open({
        title: 'Delete Attachment',
        message: 'Delete this attachment?',
        itemName: this.getFileName(attachment),
        confirmText: 'Delete',
        cancelText: 'Cancel',
        iconType: 'warning',
      })
      .subscribe((result:AppModalResult) => {
        if (result.confirmed) {
          if (
            this.existingAttachments.find(
              (a) => a.fileKey === attachment.fileKey,
            )
          ) {
            this.s3Service.deleteFile(attachment.fileKey).subscribe({
              next: () => {
                this.existingAttachments = this.existingAttachments.filter(
                  (a) => a._id !== attachment._id,
                );
                this.attachmentsUpdated.emit(this.existingAttachments);
                this.attachmentRemoved.emit(attachment._id);
                this.toastr.success('Attachment deleted');
              },
              error: () => this.toastr.error('Delete failed'),
            });
          }
        }
      });
  }

  downloadAttachment(attachment: Attachment) {
    this.s3Service.getDownloadUrl(attachment.fileKey).subscribe({
      next: (response) => {
        const link = document.createElement('a');
        link.href = response.downloadUrl;
        link.download = this.getFileName(attachment);
        link.click();
      },
      error: () => this.toastr.error('Download failed'),
    });
  }

  clearAll() {
    if (!this.hasUploading()) {
      this.uploadedFiles = [];
    }
  }

  // Utilities
  getFileName(attachment: any): string {
    if (attachment.fileName) {
      return attachment.fileName;
    }
    const parts = attachment.fileKey.split('/');
    const lastPart = parts[parts.length - 1];

    const match = lastPart.match(/^\d+-[a-f0-9]+-(.+)$/);
    return match ? match[1] : lastPart;
  }

  getUserName(attachment: Attachment): string {
    const parts = attachment.fileKey.split('/');
    const userIdPart = parts[2];
    const user = this.userIds.find((user: User) => user._id === userIdPart);
    return user ? `${user.firstName} ${user.lastName}` : 'Unknown User';
  }

  getFileIcon(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase();
    const icons: Record<string, string> = {
      pdf: 'fa-file-pdf',
      doc: 'fa-file-word',
      docx: 'fa-file-word',
      xls: 'fa-file-excel',
      xlsx: 'fa-file-excel',
      jpg: 'fa-file-image',
      png: 'fa-file-image',
      gif: 'fa-file-image',
      mp4: 'fa-file-video',
      avi: 'fa-file-video',
      zip: 'fa-file-archive',
      rar: 'fa-file-archive',
    };
    return icons[ext || ''] || 'fa-file';
  }

  getFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // Template helpers
  canUploadMore() {
    return (
      this.existingAttachments.length + this.uploadedFiles.length <
      this.maxFiles
    );
  }
  hasUploading() {
    return this.uploadedFiles.some((f) => f.status === 'uploading');
  }
  getStatusColor(status: string) {
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      uploading: '#3b82f6',
    };
    return colors[status as keyof typeof colors] || '#6b7280';
  }
}
