import {
        Component,
        OnInit,
        OnDestroy,
        ViewChild,
        ElementRef,
        AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Task, ChatMessage, GeneratedReport } from '../../core/models/index';
import { TaskService } from '../../core/services/api-services/task.service';
import { ChatbotService } from '../../core/services/chatbot.service';
import { TaskModalComponent } from '../../features/tasks/components/task-modal/task-modal.component';
import { ReportModalComponent } from '../../shared/components/report-modal/report-modal.component';

@Component({
        selector: 'app-chatbot',
        standalone: true,
        imports: [
                CommonModule,
                FormsModule,
                TaskModalComponent,
                ReportModalComponent
        ],
        templateUrl: './chatbot.component.html',
        styleUrls: ['./chatbot.component.scss'],
})
export class ChatbotComponent implements OnInit, OnDestroy, AfterViewChecked {
        @ViewChild('messagesContainer') messagesContainer!: ElementRef;
        @ViewChild('messageInput') messageInput!: ElementRef;

        // Task and chat state
        task: Task | null = null;
        taskId = '';
        currentMessage = '';
        messages: ChatMessage[] = [];
        reports: any[] = [];

        // UI state
        isLoading = false;
        isConnected = false;
        isSidebarCollapsed = false;
        shouldScrollToBottom = false;
        isDeepAnalysisMode = false;
        showTaskModal = false;
        showFullDescription = false;

        // Report modal state
        showReportModal = false;
        currentReportUrl = '';
        currentReportTitle = '';

        private destroy$ = new Subject<void>();

        constructor(
                private route: ActivatedRoute,
                private router: Router,
                private taskService: TaskService,
                public chatbotService: ChatbotService,
        ) { }

        ngOnInit(): void {
                this.taskId = this.route.snapshot.paramMap.get('taskId') || '';
                this.loadTask();
                this.initializeChatbot();
        }

        ngOnDestroy(): void {
                this.destroy$.next();
                this.destroy$.complete();
                this.chatbotService.disconnect();
        }

        ngAfterViewChecked(): void {
                if (this.shouldScrollToBottom) {
                        this.scrollToBottom();
                        this.shouldScrollToBottom = false;
                }
        }

        private loadTask(): void {
                console.log(this.taskId)
                if (!this.taskId) return;

                try {
                        this.taskService.getTaskById(this.taskId).subscribe(
                                (response: Task) => {
                                        this.task = response;

                                        console.log('Task loaded:', this.task);

                                        if (this.chatbotService && this.task) {
                                                this.chatbotService.setCurrentTask(this.task);
                                        }

                                        this.loadReports(this.task);
                                },
                                (error) => {
                                        console.error('Error loading task:', error);
                                        this.router.navigate(['/dashboard']);
                                },
                        );
                } catch (error) {
                        console.error('Exception in loadTask:', error);
                        this.router.navigate(['/dashboard']);
                }
        }

        loadReports(task: Task) {
                this.reports = [];
                if (task.reports && task.reports.length > 0) {
                        this.chatbotService.initializeReportsFromTask(task.reports);
                }
        }

        private extractTimestampFromFilename(fileKey: string): Date {
                const timestampMatch = fileKey.match(/\/(\d+)-report\.html$/);
                if (timestampMatch) {
                        const timestamp = parseInt(timestampMatch[1]);
                        return new Date(timestamp);
                }
                return new Date(); // Fallback to current date
        }

        private async initializeChatbot(): Promise<void> {
                try {
                        await this.chatbotService.connect();
                        this.isConnected = true;

                        if (this.task) {
                                this.chatbotService.setCurrentTask(this.task);
                        }

                        this.setupServiceSubscriptions();
                } catch (error) {
                        this.isConnected = false;
                }
        }

        private setupServiceSubscriptions(): void {
                this.chatbotService
                        .getMessages()
                        .pipe(takeUntil(this.destroy$))
                        .subscribe((serviceMessages) => {
                                this.messages = serviceMessages;
                                this.shouldScrollToBottom = true;
                        });

                this.chatbotService.isLoading$
                        .pipe(takeUntil(this.destroy$))
                        .subscribe((loading) => (this.isLoading = loading));

                this.chatbotService.isConnected$
                        .pipe(takeUntil(this.destroy$))
                        .subscribe((connected) => (this.isConnected = connected));

                this.chatbotService.getReports()
                        .pipe(takeUntil(this.destroy$))
                        .subscribe((reports) => (this.reports = reports));
        }

        // UI interactions
        sendMessage(): void {
                if (!this.currentMessage.trim() || !this.task || this.isLoading) return;

                this.chatbotService.sendQuery(this.currentMessage, this.taskId, this.isDeepAnalysisMode);
                this.currentMessage = '';
                this.focusInput();
        }

        toggleSidebar(): void {
                this.isSidebarCollapsed = !this.isSidebarCollapsed;
        }

        resetChat(): void {
                this.chatbotService.resetChat();
        }

        goBack(): void {
                this.router.navigate(['/dashboard']);
        }

        // Report management
        openReport(report: GeneratedReport): void {
                console.log('Opening report:', report);
                // Use fileKey if available, otherwise fall back to documentUrl
                const reportUrl = report.fileKey || report.documentUrl || '';
                this.showReportInModal(report.title, reportUrl);
        }

        showReportInModal(title: string, url: string): void {
                this.currentReportUrl = url;
                this.currentReportTitle = title;
                this.showReportModal = true;
        }

        closeReportModal(): void {
                this.showReportModal = false;
                this.currentReportUrl = '';
        }

        openReportInNewTab(url: string): void {
                // If it's an S3 file key, get presigned URL first
                if (!url.startsWith('http')) {
                        this.getPresignedUrlAndOpen(url);
                } else {
                        window.open(url, '_blank');
                }
        }

        downloadReportFile(url: string): void {
                // If it's an S3 file key, get presigned URL first
                if (!url.startsWith('http')) {
                        this.getPresignedUrlAndDownload(url);
                } else {
                        // Create a hidden anchor element to trigger download
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = 'deep-analysis-report.html';
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                }
        }

        deleteReport(report: GeneratedReport, event: Event): void {
                event.stopPropagation();
                if (confirm('Are you sure you want to delete this report?')) {
                        this.chatbotService.deleteReport(report.id);
                }
        }

        private getPresignedUrlAndOpen(fileKey: string): void {
                // This will be handled by the S3Service in the report modal
                // For opening in new tab, we need to get the URL first
                // For now, we'll let the report modal handle it
                console.log('Opening S3 file key in new tab:', fileKey);
        }

        private getPresignedUrlAndDownload(fileKey: string): void {
                // This will be handled by the S3Service in the report modal
                // For download, we need to get the URL first
                // For now, we'll let the report modal handle it
                console.log('Downloading S3 file key:', fileKey);
        }

        // Task details
        viewFullTask(): void {
                if (this.task) {
                        this.showTaskModal = true;
                }
        }

        onTaskModalClose(): void {
                this.showTaskModal = false;
        }

        toggleDescription(): void {
                this.showFullDescription = !this.showFullDescription;
        }

        getCommentsCount(): number {
                return this.task?.comments?.length || 0;
        }

        getTruncatedDescription(): string {
                if (!this.task?.insightSummary) return '';
                const lines = this.task.insightSummary.split('\n');
                return lines.slice(0, 7).join('\n');
        }

        shouldShowToggle(): boolean {
                if (!this.task?.insightSummary) return false;
                return this.task.insightSummary.split('\n').length > 7;
        }

        // Add helper method to safely get status
        getTaskStatus(): string {
                if (!this.task || !this.task.status) return 'unknown';
                return typeof this.task.status === 'string' ? this.task.status.toLowerCase() : String(this.task.status).toLowerCase();
        }

        // Add helper method to safely get insight summary
        getInsightSummary(): string {
                return this.task?.insightSummary || '';
        }

        // Add helper method to check if task is loaded
        isTaskLoaded(): boolean {
                return this.task !== null && this.task !== undefined;
        }

        // Utility methods
        private scrollToBottom(): void {
                if (this.messagesContainer) {
                        const element = this.messagesContainer.nativeElement;
                        element.scrollTop = element.scrollHeight;
                }
        }

        private focusInput(): void {
                setTimeout(() => {
                        if (this.messageInput) {
                                this.messageInput.nativeElement.focus();
                        }
                }, 100);
        }

        formatTime(date: Date): string {
                return new Date(date).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                });
        }

        formatDate(date: Date): string {
                const today = new Date();
                const messageDate = new Date(date);

                if (messageDate.toDateString() === today.toDateString()) {
                        return 'Today';
                }

                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);

                if (messageDate.toDateString() === yesterday.toDateString()) {
                        return 'Yesterday';
                }

                return messageDate.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                });
        }

        onKeyDown(event: KeyboardEvent): void {
                if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        this.sendMessage();
                }
        }

        adjustTextareaHeight(event: any): void {
                const textarea = event.target;
                textarea.style.height = 'auto';
                textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
        }

        trackByMessageId(index: number, message: ChatMessage): string {
                return message.id;
        }

        trackByReportId(index: number, report: GeneratedReport): string {
                return report.id;
        }

        // Event handlers for TaskModal
        onAddAttachment(file: File): void { }
        onAddWatcher(watcherId: string): void { }

        // View HTML document message in modal
        viewDocumentInModal(message: ChatMessage): void {
                if (message.isHtmlDoc && (message.fileKey || message.documentUrl)) {
                        const reportUrl = message.fileKey || message.documentUrl || '';
                        this.showReportInModal('Deep Analysis Report', reportUrl);
                }
        }
}
