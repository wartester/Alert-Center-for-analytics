import { Component, Input, Output, EventEmitter, ElementRef, ViewChild, AfterViewInit, HostListener, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SafeResourceUrl, DomSanitizer } from '@angular/platform-browser';
import { S3Service } from '../../../core/services';

@Component({
  selector: 'app-report-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './report-modal.component.html',
  styleUrls: ['./report-modal.component.scss']
})
export class ReportModalComponent implements AfterViewInit, OnInit, OnChanges {
  @ViewChild('iframe') iframeElement!: ElementRef;
  @Input() isOpen = false;
  @Input() reportUrl = '';
  @Input() reportTitle = 'Deep Analysis Report';

  @Output() closeModal = new EventEmitter<void>();
  @Output() openInNewTab = new EventEmitter<string>();
  @Output() downloadReportFile = new EventEmitter<string>();

  iframeLoading = true;
  safeSrc: SafeResourceUrl | null = null;
  signedUrl: string | null = null;
  
  constructor(private sanitizer: DomSanitizer, private s3Service: S3Service) {}

  ngOnInit(): void {
    if (this.isOpen && this.reportUrl) {
      this.loadReport();
    }
  }

  ngAfterViewInit(): void {
    if (this.isOpen && this.reportUrl) {
      this.loadReport();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['isOpen'] && changes['isOpen'].currentValue === true) || 
        (changes['reportUrl'] && changes['reportUrl'].currentValue && this.isOpen)) {
      this.loadReport();
    }
  }

  loadReport(): void {
    this.iframeLoading = true;
    this.safeSrc = null;
    
    if (!this.reportUrl) {
      console.error('Report URL is empty');
      this.iframeLoading = false;
      return;
    }
    
    // Check if reportUrl is an S3 file key (doesn't start with http)
    if (!this.reportUrl.startsWith('http')) {
      // It's an S3 file key, get presigned URL
      this.s3Service.getPreSignedUrl(this.reportUrl).subscribe({
        next: (res) => {
          if (res && res.success && res.downloadUrl) {
            this.signedUrl = res.downloadUrl;
            setTimeout(() => {
              this.safeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(this.signedUrl as string);
            });
          } else {
            console.error('Failed to get valid presigned URL', res);
            this.iframeLoading = false;
          }
        },
        error: (err) => {
          console.error('Error getting presigned URL', err);
          this.iframeLoading = false;
        }
      });
    } else {
      // It's already a direct URL (legacy support)
      this.signedUrl = this.reportUrl;
      setTimeout(() => {
        this.safeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(this.signedUrl as string);
      });
    }
  }

  onIframeLoad(): void {
    this.iframeLoading = false;
  }

  onClose(): void {
    this.closeModal.emit();
  }

  onOpenInNewTab(): void {
    if (this.signedUrl) {
      window.open(this.signedUrl, '_blank');
    } else if (!this.reportUrl.startsWith('http')) {
      // It's an S3 file key, get presigned URL first
      this.s3Service.getPreSignedUrl(this.reportUrl).subscribe({
        next: (res) => {
          if (res && res.success && res.downloadUrl) {
            window.open(res.downloadUrl, '_blank');
          }
        },
        error: (err) => {
          console.error('Error getting presigned URL for new tab:', err);
        }
      });
    } else {
      window.open(this.reportUrl, '_blank');
    }
  }

  onDownload(): void {
    this.s3Service.getDownloadUrl(this.reportUrl).subscribe({
      next: (response) => {
        const link = document.createElement('a');
        link.href = response.downloadUrl;
        link.download = 'deep-analysis-report.html';
        link.click();
      },
  })
  }

  @HostListener('document:keydown.escape', ['$event'])
  handleEscapeKey(event: KeyboardEvent): void {
    if (this.isOpen) {
      this.onClose();
    }
  }

  onOverlayClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('report-modal-overlay')) {
      this.onClose();
    }
  }
}