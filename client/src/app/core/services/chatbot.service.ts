import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { BehaviorSubject, Observable, Subject, forkJoin } from 'rxjs';
import { takeUntil, map } from 'rxjs/operators';
import { Task, User, ChatMessage, GeneratedReport, SocketResponse } from '../models/index';
import { Store } from '@ngxs/store';
import { AuthState } from '../../store/auth/auth.state';

@Injectable({
        providedIn: 'root',
})
export class ChatbotService {
        private socket!: Socket;
        private _messages = new BehaviorSubject<ChatMessage[]>([]);
        private _isConnected = new BehaviorSubject<boolean>(false);
        private _isLoading = new BehaviorSubject<boolean>(false);
        private _reports = new BehaviorSubject<GeneratedReport[]>([]);
        private destroy$ = new Subject<void>();

        public user: User | null = null;
        public currentTask: Task | null = null;

        // Observable streams
        public messages$ = this._messages.asObservable();
        public isConnected$ = this._isConnected.asObservable();
        public isLoading$ = this._isLoading.asObservable();
        public reports$ = this._reports.asObservable();

        constructor(private store: Store) {
                this.loadCurrentUser();
        }

        private loadCurrentUser(): void {
                this.store
                        .select(AuthState.user)
                        .pipe(takeUntil(this.destroy$))
                        .subscribe({
                                next: (user) => {
                                        this.user = user;
                                },
                                error: (err) => {
                                        console.error('Error fetching user:', err);
                                },
                        });
        }


        setCurrentTask(task: Task): void {
                // Check if we're switching to a different task
                const isDifferentTask = !this.currentTask || this.currentTask._id !== task._id;

                this.currentTask = task;

                // Reset chat state when switching to a different task
                if (isDifferentTask) {
                        this.resetChat();
                        // Initialize reports from the new task's data if available
                        if (task.reports && task.reports.length > 0) {
                                this.initializeReportsFromTask(task.reports);
                        } else {
                                this._reports.next([]);
                        }
                }
        }


        connect(): Promise<void> {
                return new Promise((resolve, reject) => {
                        if (this.socket?.connected) {
                                resolve();
                                return;
                        }

                        try {
                                this.socket = io('http://localhost:3000', {
                                        transports: ['websocket'],
                                        autoConnect: true,
                                        withCredentials: true,
                                        forceNew: false,
                                        timeout: 20000,
                                        reconnection: true,
                                        reconnectionAttempts: 5,
                                        reconnectionDelay: 1000,
                                });

                                this.setupSocketEvents(resolve, reject);
                        } catch (error) {
                                console.error('Failed to create socket connection:', error);
                                reject(error);
                        }
                });
        }

        private setupSocketEvents(resolve: Function, reject: Function): void {
                const connectTimeout = setTimeout(() => {
                        reject(new Error('Connection timeout'));
                }, 20000);

                this.socket.on('connect', () => {
                        clearTimeout(connectTimeout);
                        this._isConnected.next(true);
                        this.setupEventListeners();
                        resolve();
                });

                this.socket.on('connect_error', (error) => {
                        clearTimeout(connectTimeout);
                        console.error('Socket connection error:', error);
                        this._isConnected.next(false);
                        reject(error);
                });

                this.socket.on('disconnect', (reason) => {
                        this._isConnected.next(false);
                        if (reason === 'io server disconnect') {
                                this.handleSessionExpiry();
                        }
                });
        }

        private handleSessionExpiry(): void {
                this.resetChat();
                this._isConnected.next(false);
                this.addMessage({
                        id: `msg_${Date.now()}`,
                        message:
                                'Your session has expired. Please refresh the page to continue chatting.',
                        timestamp: new Date(),
                        type: 'bot',
                });
        }

        private setupEventListeners(): void {
                this.socket.removeAllListeners('result');
                this.socket.on('result', (data: SocketResponse) => this.handleBotResponse(data));
        }

        private handleBotResponse(data: SocketResponse): void {
                this._isLoading.next(false);

                const message: ChatMessage = {
                        id: `msg_${Date.now()}`,
                        message: data.msg,
                        timestamp: new Date(),
                        type: 'bot',
                };

                // Check if response is an S3 file key (reports/taskid/userid/timestamp-report.html)
                if (this.isS3FileKey(data.msg)) {
                        message.isHtmlDoc = true;
                        message.fileKey = data.msg;
                        const timestamp = this.extractTimestampFromFilename(data.msg);

                        const report: GeneratedReport = {
                                id: `report_${Date.now()}`,
                                title: `Deep Analysis Report - ${timestamp.toLocaleDateString()}`,
                                timestamp: timestamp,
                                fileKey: data.msg,
                                taskId: this.currentTask?._id || '',
                                userId: this.user?._id || '',
                        };

                        console.log('Generated report:', report);

                        const currentReports = this._reports.getValue();
                        this._reports.next([report, ...currentReports]);
                        message.message = `📊 Deep Analysis Report generated successfully!`;
                }
                this.addMessage(message);
        }

        private isS3FileKey(msg: string): boolean {
                const s3FileKeyPattern = /^reports\/[^\/]+\/[^\/]+\/\d+-report\.html$/;
                return s3FileKeyPattern.test(msg.trim());
        }

        private extractTimestampFromFilename(fileKey: string): Date {
                const timestampMatch = fileKey.match(/\/(\d+)-report\.html$/);
                if (timestampMatch) {
                        const timestamp = parseInt(timestampMatch[1]);
                        return new Date(timestamp);
                }
                return new Date();
        }

        sendQuery(message: string, taskId: string, isDeepAnalysis: boolean = false): void {
                if (!this.currentTask || !this.user) {
                        this.addMessage({
                                id: `msg_${Date.now()}`,
                                message: 'Task or user information not available',
                                timestamp: new Date(),
                                type: 'bot',
                        });
                        return;
                }

                if (!this.socket?.connected) {
                        this.addMessage({
                                id: `msg_${Date.now()}`,
                                message: 'Connection lost. Please refresh the page and try again.',
                                timestamp: new Date(),
                                type: 'bot',
                        });
                        return;
                }

                if (!message.trim() || this._isLoading.getValue()) return;

                this._isLoading.next(true);

                this.addMessage({
                        id: `msg_${Date.now()}`,
                        message,
                        timestamp: new Date(),
                        type: 'user',
                        isDeepAnalysis,
                });

                try {
                        if (isDeepAnalysis) {
                                this.socket.emit('dp_query', {
                                        query: message,
                                        taskId,
                                        userId: this.user._id,
                                });
                        } else {
                                this.socket.emit('query', {
                                        query: message,
                                        taskId,
                                        userId: this.user._id,
                                });
                        }
                } catch (error) {
                        this.handleSendError();
                }
        }

        private handleSendError(): void {
                this._isLoading.next(false);
                this.addMessage({
                        id: `msg_${Date.now()}`,
                        message:
                                'Failed to send message. Please check your connection and try again.',
                        timestamp: new Date(),
                        type: 'bot',
                });
        }

        disconnect(): void {
                if (this.socket) {
                        this.socket.removeAllListeners();
                        this.socket.disconnect();
                        this._isConnected.next(false);
                }
                this.destroy$.next();
                this.destroy$.complete();
        }

        async reconnect(): Promise<void> {
                if (this.socket) {
                        this.socket.removeAllListeners();
                        this.socket.disconnect();
                }

                try {
                        await this.connect();
                } catch (error) {
                        console.error('Manual reconnection failed:', error);
                        throw error;
                }
        }

        private addMessage(message: ChatMessage): void {
                const currentMessages = this._messages.getValue();
                this._messages.next([...currentMessages, message]);
        }

        resetChat(): void {
                this._messages.next([]);
                this._isLoading.next(false);
        }

        // Helper methods
        getMessages(): Observable<ChatMessage[]> {
                return this.messages$;
        }

        getReports(): Observable<GeneratedReport[]> {
                return this.reports$;
        }

        deleteReport(reportId: string): void {
                const currentReports = this._reports.getValue();
                const updatedReports = currentReports.filter((r) => r.id !== reportId);
                this._reports.next(updatedReports);
        }

        openReport(reportUrl: string): void {
                window.open(reportUrl, '_blank');
        }

        // Add method to initialize reports from task data
        initializeReportsFromTask(taskReports: any[]): void {
                const existingReports: GeneratedReport[] = [];

                if (taskReports && taskReports.length > 0) {
                        for (let i = 0; i < taskReports.length; i++) {
                                const report = taskReports[i];
                                const timestamp = this.extractTimestampFromFilename(report.fileKey);
                                const generatedReport: GeneratedReport = {
                                        id: `report_${Date.now()}_${i}`,
                                        title: `Deep Analysis Report - ${timestamp.toLocaleDateString()}`,
                                        timestamp: timestamp,
                                        fileKey: report.fileKey,
                                        taskId: this.currentTask?._id || '',
                                        userId: this.user?._id || '',
                                };
                                existingReports.push(generatedReport);
                        }
                }

                this._reports.next(existingReports);
        }
}
