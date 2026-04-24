import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppModalComponent } from '../app-modal/app-modal.component';
import { AppModalService } from '../../../core/services/app-modal.service';
import { Subject, takeUntil } from 'rxjs';
import { AppModalConfig } from '../../../core/models';

@Component({
  selector: 'app-modal-wrapper',
  standalone: true,
  imports: [CommonModule, AppModalComponent],
  template: `
    <app-modal
      [isOpen]="modalConfig !== null"
      [title]="modalConfig?.title || 'Confirm App'"
      [message]="
        modalConfig?.message || 'Are you sure you want to delete this item?'
      "
      [confirmText]="modalConfig?.confirmText || 'App'"
      [cancelText]="modalConfig?.cancelText || 'Cancel'"
      [itemName]="modalConfig?.itemName || ''"
      [iconType]="modalConfig?.iconType || 'warning'"
      [customClass]="modalConfig?.customClass || ''"
      [isLoading]="isLoading"
      (confirmed)="onConfirm()"
      (cancelled)="onCancel()"
      (closed)="onClose()"
    >
    </app-modal>
  `,
})
export class AppModalWrapperComponent implements OnInit, OnDestroy {
  modalConfig: AppModalConfig | null = null;
  isLoading = false;

  private destroy$ = new Subject<void>();

  constructor(private appModalService: AppModalService) {}

  ngOnInit() {
    this.appModalService.modal$
      .pipe(takeUntil(this.destroy$))
      .subscribe((config) => {
        this.modalConfig = config;
        this.isLoading = false;
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onConfirm() {
    this.isLoading = true;
    this.appModalService.confirm();
  }

  onCancel() {
    this.isLoading = false;
    this.appModalService.cancel();
  }

  onClose() {
    this.isLoading = false;
    this.appModalService.close();
  }
}
