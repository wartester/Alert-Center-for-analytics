import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app-modal.component.html',
  styleUrls: ['./app-modal.component.scss'],
})
export class AppModalComponent {
  @Input() isOpen: boolean = false;
  @Input() title: string = 'Confirm Delete';
  @Input() message: string =
    'Are you sure you want to delete this item? This action cannot be undone.';
  @Input() confirmText: string = 'Delete';
  @Input() cancelText: string = 'Cancel';
  @Input() itemName: string = '';
  @Input() isLoading: boolean = false;
  @Input() showIcon: boolean = true;
  @Input() iconType: 'warning' | 'danger' = 'warning';
  @Input() customClass: string = '';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  onConfirm(): void {
    if (!this.isLoading) {
      this.confirmed.emit();
    }
  }

  onCancel(): void {
    if (!this.isLoading) {
      this.cancelled.emit();
      this.onClose();
    }
  }

  onClose(): void {
    if (!this.isLoading) {
      this.closed.emit();
    }
  }

  onOverlayClick(event: MouseEvent): void {
    if (
      (event.target as HTMLElement).classList.contains('delete-modal-overlay')
    ) {
      this.onCancel();
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.onCancel();
    } else if (event.key === 'Enter' && event.ctrlKey) {
      this.onConfirm();
    }
  }
}
